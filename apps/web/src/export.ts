import { jsPDF } from 'jspdf';
import { addDaysISO, buildHeader, dateToX, diffDays, resolveBorderColor, taskDurationDays, todayISO } from '@cinee/core';
import type { Lang, Project } from '@cinee/core';
import { barHeight, bodyHeight, buildRows } from './rows';
import type { Row } from './rows';
import { barBody, barDefs, lensFilterDef, glassTint, glassBlendMode, textOn } from './fill';
import { log } from './logger';
import { exportFileName } from './filename';
import { saveBinaryFile } from './desktop';

export interface ExportOpts {
  pxPerDay: number;
  rowHeight: number;
  sidebarWidth: number;
  lang: Lang;
  theme: 'light' | 'dark';
  showRowLines: boolean;
  showToday: boolean;
  nameAlign: 'left' | 'center' | 'right';
  dpi: number;
  scope: 'all' | 'selected';
  selectedIds: string[];
  includeCollapsed: boolean;
}

const PALETTES = {
  light: {
    bg: '#ffffff', soft: '#fafaf9', weekend: '#f4f4f5', border: '#e8e8e8',
    grid: '#ececee', rowline: '#f0f0f1', text: '#2b2b2b', softText: '#6b6b6b',
    faint: '#9a9a9a', today: '#e5484d',
  },
  dark: {
    bg: '#1b1d20', soft: '#22252a', weekend: '#23262b', border: '#33373d',
    grid: '#2c3036', rowline: '#26292e', text: '#e6e6e6', softText: '#a8a8a8',
    faint: '#7a7a7a', today: '#ff6b6e',
  },
};

const FONT = `-apple-system,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif`;

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fitText(s: string, maxPx: number, fontPx: number): string {
  // 粗估：CJK 全宽，其余半宽
  let w = 0;
  for (let i = 0; i < s.length; i++) {
    w += s.charCodeAt(i) > 0xff ? fontPx : fontPx * 0.55;
    if (w > maxPx) return s.slice(0, Math.max(0, i - 1)) + '…';
  }
  return s;
}

export function buildExportSVG(project: Project, o: ExportOpts): { svg: string; width: number; height: number } {
  let tasks = o.scope === 'selected' ? project.tasks.filter((t) => o.selectedIds.includes(t.id)) : project.tasks;
  if (!o.includeCollapsed) {
    const collapsedIds = new Set(project.groups.filter((g) => g.collapsed).map((g) => g.id));
    tasks = tasks.filter((t) => !collapsedIds.has(t.groupId));
  }
  if (!tasks.length) throw new Error('no tasks');
  const groups =
    o.scope === 'selected' ? project.groups.filter((g) => tasks.some((t) => t.groupId === g.id)) : project.groups;
  const scoped: Project = { ...project, tasks, groups };
  const minStart = tasks.reduce((m, t) => (diffDays(t.start, m) < 0 ? t.start : m), tasks[0].start);
  const maxEnd = tasks.reduce((m, t) => (diffDays(t.end, m) > 0 ? t.end : m), tasks[0].end);
  const origin = addDaysISO(minStart, -2);
  const totalDays = diffDays(maxEnd, origin) + 4;
  const header = buildHeader(origin, totalDays, o.pxPerDay, o.lang);
  // 导出包含全部内容：忽略分组折叠，避免折叠组内任务漏导
  const rows = buildRows(
    { ...scoped, groups: scoped.groups.map((g) => ({ ...g, collapsed: o.includeCollapsed ? false : g.collapsed })) },
    o.rowHeight,
  );
  const barH = barHeight(o.rowHeight);
  const headerH = 52;
  const bodyH = Math.max(bodyHeight(rows), 80);
  const chartW = totalDays * o.pxPerDay;
  const W = o.sidebarWidth + chartW;
  const H = headerH + bodyH;
  const p = PALETTES[o.theme];
  const today = todayISO();
  const todayX = dateToX(today, origin, o.pxPerDay) + o.pxPerDay / 2;
  const parts: string[] = [];

  parts.push(`<rect width="${W}" height="${H}" fill="${p.bg}"/>`);

  // 图表区（平移 sidebarWidth）：底色与网格线分离，供 Liquid Glass 折射
  const bgFills: string[] = [];
  for (const r of rows) {
    if (r.type === 'group') bgFills.push(`<rect x="0" y="${r.y}" width="${chartW}" height="${r.h}" fill="${p.soft}"/>`);
  }
  for (const w of header.weekends) {
    bgFills.push(`<rect x="${w.x}" y="0" width="${w.width}" height="${bodyH}" fill="${p.weekend}"/>`);
  }
  const bgLines: string[] = [];
  for (const s of header.minor) {
    bgLines.push(`<line x1="${s.x}" y1="0" x2="${s.x}" y2="${bodyH}" stroke="${p.grid}"/>`);
  }
  if (o.showRowLines) {
    for (const r of rows) {
      bgLines.push(`<line x1="0" y1="${r.y + r.h}" x2="${chartW}" y2="${r.y + r.h}" stroke="${p.rowline}"/>`);
    }
  }
  const glassOrder = new Map(
    rows
      .filter(
        (r): r is Extract<Row, { type: 'task' }> =>
          r.type === 'task' && (r.task.fill.type === 'liquid' || r.task.fill.type === 'frosted'),
      )
      .map((r, i) => [r.task.id, i] as [string, number]),
  );
  // 背景副本只含位于当前条之后（下方）的条，避免前方条颜色/文字渗入
  const bodiesExcept = (exceptId: string) => {
    const exceptFrosted = rows.some(
      (r) => r.type === 'task' && r.task.id === exceptId && r.task.fill.type === 'frosted',
    );
    if (exceptFrosted) return '';
    const ei = glassOrder.get(exceptId) ?? Number.MAX_SAFE_INTEGER;
    return rows
      .filter(
        (r): r is Extract<Row, { type: 'task' }> =>
          r.type === 'task' &&
          r.task.id !== exceptId &&
          (r.task.fill.type !== 'liquid' && r.task.fill.type !== 'frosted'
            ? true
            : (glassOrder.get(r.task.id) ?? 0) < ei),
      )
      .map((r) => {
        const x = dateToX(r.task.start, origin, o.pxPerDay);
        const w = taskDurationDays(r.task) * o.pxPerDay;
        const y = r.y + (r.h - barH) / 2;
        const label = fitText(r.task.name, w >= 90 ? w - 20 : 200, 12);
        const body = barBody(r.task, { x, y, w, h: barH }, label, w >= 90, p.softText, o.theme);
        if (r.task.fill.type === 'frosted') {
          const rx = (r.task.radius * barH) / 2;
          const outline =
            r.task.borderWidth > 0
              ? `<rect x="${x}" y="${y}" width="${w}" height="${barH}" rx="${rx}" fill="none" stroke="${resolveBorderColor(r.task, o.theme)}" stroke-width="${r.task.borderWidth}"/>`
              : '';
          return `<rect x="${x}" y="${y}" width="${w}" height="${barH}" rx="${rx}" fill="${r.task.color}" fill-opacity="${0.6 * r.task.opacity}"/>${outline}`;
        }
        return glassTint(r.task, { x, y, w, h: barH }, o.theme) + body;
      })
      .join('');
  };
  const vRect = (r: Extract<Row, { type: 'task' }>) => ({
    x: dateToX(r.task.start, origin, o.pxPerDay),
    y: r.y + (r.h - barH) / 2,
    w: taskDurationDays(r.task) * o.pxPerDay,
    h: barH,
  });
  const overlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const baseBg = `<rect x="0" y="0" width="${chartW}" height="${bodyH}" fill="${p.bg}"/>`;
  const fg: string[] = [];
  const glassFg: string[] = [];
  if (o.showToday && todayX >= 0 && todayX <= chartW) {
    fg.push(`<line x1="${todayX}" y1="0" x2="${todayX}" y2="${bodyH}" stroke="${p.today}" stroke-width="1.5"/>`);
  }
  for (const r of rows) {
    if (r.type !== 'task') continue;
    const t = r.task;
    const x = dateToX(t.start, origin, o.pxPerDay);
    const w = taskDurationDays(t) * o.pxPerDay;
    const y = r.y + (r.h - barH) / 2;
    const inside = w >= 90;
    const label = fitText(t.name, inside ? w - 20 : 200, 12);
    const body = barBody(t, { x, y, w, h: barH }, label, inside, p.softText, o.theme);
    if (t.fill.type === 'liquid' || t.fill.type === 'frosted') glassFg.push(body);
    else fg.push(body);
  }
  const liquid = rows.filter(
    (r): r is Extract<Row, { type: 'task' }> => r.type === 'task' && r.task.fill.type === 'liquid',
  );
  const holeRows = rows.filter(
    (r): r is Extract<Row, { type: 'task' }> =>
      r.type === 'task' && (r.task.fill.type === 'liquid' || r.task.fill.type === 'frosted'),
  );
  const tf = `translate(${o.sidebarWidth},${headerH})`;
  const hole = holeRows.length
    ? `<mask id="lg-hole" maskUnits="userSpaceOnUse" x="0" y="0" width="${chartW}" height="${bodyH}"><rect width="${chartW}" height="${bodyH}" fill="#fff"/>${holeRows
        .map((r) => {
          const x = dateToX(r.task.start, origin, o.pxPerDay);
          const w = taskDurationDays(r.task) * o.pxPerDay;
          const y = r.y + (r.h - barH) / 2;
          return `<rect x="${x}" y="${y}" width="${w}" height="${barH}" rx="${(r.task.radius * barH) / 2}" fill="#000"/>`;
        })
        .join('')}</mask>`
    : '';
  parts.push(
    `<defs>${rows.map((r) => (r.type === 'task' ? barDefs(r.task) : '')).join('')}${liquid
      .map((r) => {
        const x = dateToX(r.task.start, origin, o.pxPerDay);
        const y = r.y + (r.h - barH) / 2;
        return lensFilterDef(`lens-${r.task.id}`, x, y, taskDurationDays(r.task) * o.pxPerDay, barH);
      })
      .join('')}${holeRows
      .filter((r) => r.task.fill.type === 'frosted')
      .map((r) => {
        const x = dateToX(r.task.start, origin, o.pxPerDay);
        const y = r.y + (r.h - barH) / 2;
        return lensFilterDef(`frlens-${r.task.id}`, x, y, taskDurationDays(r.task) * o.pxPerDay, barH, 4);
      })
      .join('')}${hole}</defs>`,
  );
  parts.push(`<g transform="${tf}"${holeRows.length ? ' mask="url(#lg-hole)"' : ''}>${bgFills.join('')}${bgLines.join('')}</g>`);
  parts.push(`<g transform="${tf}">${fg.join('')}</g>`);
  for (const r of holeRows) {
    const x = dateToX(r.task.start, origin, o.pxPerDay);
    const w = taskDurationDays(r.task) * o.pxPerDay;
    const y = r.y + (r.h - barH) / 2;
    const rx = (r.task.radius * barH) / 2;
    const tintAttr = ` style="mix-blend-mode:${glassBlendMode(o.theme)}" opacity="${r.task.opacity}"`;
    const tint =
      `<rect x="${x}" y="${y}" width="${w}" height="${barH}" rx="${rx}" fill="${r.task.color}"${tintAttr}/>` +
      (r.task.borderWidth > 0
        ? `<rect x="${x}" y="${y}" width="${w}" height="${barH}" rx="${rx}" fill="none" stroke="${resolveBorderColor(r.task, o.theme)}" stroke-width="${r.task.borderWidth}"/>`
        : '');
    if (r.task.fill.type === 'frosted') {
      const frTint =
        `<rect x="${x}" y="${y}" width="${w}" height="${barH}" rx="${rx}" fill="${r.task.color}" fill-opacity="${0.6 * r.task.opacity}"/>` +
        (r.task.borderWidth > 0
          ? `<rect x="${x}" y="${y}" width="${w}" height="${barH}" rx="${rx}" fill="none" stroke="${resolveBorderColor(r.task, o.theme)}" stroke-width="${r.task.borderWidth}"/>`
          : '');
      parts.push(`<clipPath id="frv-${r.task.id}"><rect x="${x}" y="${y}" width="${w}" height="${barH}" rx="${rx}"/></clipPath>`);
      parts.push(
        `<g transform="${tf}" clip-path="url(#frv-${r.task.id})" filter="url(#frlens-${r.task.id})">${baseBg}${bgFills.join('')}${bgLines.join('')}${bodiesExcept(r.task.id)}${frTint}</g>`,
      );
      continue;
    }
    parts.push(`<clipPath id="lgv-${r.task.id}"><rect x="${x}" y="${y}" width="${w}" height="${barH}" rx="${rx}"/></clipPath>`);
    parts.push(
      `<g transform="${tf}" clip-path="url(#lgv-${r.task.id})"><g filter="url(#lens-${r.task.id})">${baseBg}${bgFills.join('')}${bgLines.join('')}${bodiesExcept(r.task.id)}${
        o.showToday && todayX >= 0 && todayX <= chartW
          ? `<line x1="${todayX}" y1="0" x2="${todayX}" y2="${bodyH}" stroke="${p.today}" stroke-width="1.5"/>`
          : ''
      }</g></g>`,
    );
    parts.push(`<g transform="${tf}">${tint}</g>`);
  }
  parts.push(
    `<g transform="${tf}">${holeRows
      .filter((r, i) => !holeRows.some((h, j) => j > i && overlap(vRect(r), vRect(h))))
      .map((r) => {
        const x = dateToX(r.task.start, origin, o.pxPerDay);
        const w = taskDurationDays(r.task) * o.pxPerDay;
        const y = r.y + (r.h - barH) / 2;
        const label = fitText(r.task.name, w >= 90 ? w - 20 : 200, 12);
        return barBody(r.task, { x, y, w, h: barH }, label, w >= 90, p.softText, o.theme, true);
      })
      .join('')}</g>`,
  );
  // 玻璃条文字独立层：始终绘制，避免因遮挡跳过清晰体而丢字
  parts.push(
    `<g transform="${tf}">${holeRows
      .map((r) => {
        const x = dateToX(r.task.start, origin, o.pxPerDay);
        const w = taskDurationDays(r.task) * o.pxPerDay;
        const y = r.y + (r.h - barH) / 2;
        const inside = w >= 90;
        const label = fitText(r.task.name, inside ? w - 20 : 200, 12);
        const tx = inside ? x + 10 : x + w + 8;
        const fill = inside ? textOn(r.task.color) : p.softText;
        return `<text x="${tx}" y="${y + barH / 2}" dominant-baseline="central" font-size="12" fill="${fill}">${esc(label)}</text>`;
      })
      .join('')}</g>`,
  );

  // 表头
  const head: string[] = [];
  head.push(`<rect x="0" y="0" width="${chartW}" height="${headerH}" fill="${p.bg}"/>`);
  for (const s of header.major) {
    head.push(`<line x1="${s.x}" y1="0" x2="${s.x}" y2="22" stroke="${p.grid}"/>`);
    head.push(`<text x="${s.x + 6}" y="11" dominant-baseline="central" font-size="11" font-weight="600" fill="${p.text}">${esc(s.label)}</text>`);
  }
  head.push(`<line x1="0" y1="22" x2="${chartW}" y2="22" stroke="${p.rowline}"/>`);
  for (const s of header.minor) {
    const isToday = o.showToday && header.tier === 'day' && s.start === today;
    const color = isToday ? p.today : p.softText;
    head.push(`<line x1="${s.x}" y1="22" x2="${s.x}" y2="${headerH}" stroke="${p.grid}"/>`);
    if (header.tier === 'day') {
      head.push(`<text x="${s.x + s.width / 2}" y="33" text-anchor="middle" font-size="12" font-weight="600" fill="${color}">${esc(s.label)}</text>`);
      if (s.sub) head.push(`<text x="${s.x + s.width / 2}" y="45" text-anchor="middle" font-size="10" fill="${isToday ? p.today : p.faint}">${esc(s.sub)}</text>`);
    } else {
      head.push(`<text x="${s.x + 6}" y="37" dominant-baseline="central" font-size="11" fill="${color}">${esc(s.label)}</text>`);
    }
  }
  head.push(`<line x1="0" y1="${headerH}" x2="${chartW}" y2="${headerH}" stroke="${p.border}"/>`);
  parts.push(`<g transform="translate(${o.sidebarWidth},0)">${head.join('')}</g>`);

  // 左侧任务列
  const side: string[] = [];
  side.push(`<rect x="0" y="0" width="${o.sidebarWidth}" height="${H}" fill="${p.bg}"/>`);
  const nameX = o.nameAlign === 'center' ? o.sidebarWidth / 2 : o.nameAlign === 'right' ? o.sidebarWidth - 12 : 12;
  const nameAnchor = o.nameAlign === 'center' ? 'middle' : o.nameAlign === 'right' ? 'end' : 'start';
  side.push(`<text x="${nameX}" y="${headerH - 32}" text-anchor="${nameAnchor}" font-size="13" font-weight="600" fill="${p.text}">${esc(fitText(project.name || 'cinee', o.sidebarWidth - 24, 13))}</text>`);
  side.push(`<text x="12" y="${headerH - 10}" font-size="11" letter-spacing="1" fill="${p.faint}">${o.lang === 'zh' ? '任务 / 分组' : 'Tasks / Groups'}</text>`);
  for (const r of rows) {
    const cy = headerH + r.y + r.h / 2;
    if (r.type === 'group') {
      side.push(`<rect x="0" y="${headerH + r.y}" width="${o.sidebarWidth}" height="${r.h}" fill="${p.soft}"/>`);
      side.push(`<text x="24" y="${cy}" dominant-baseline="central" font-size="12" font-weight="700" fill="${p.softText}">${esc(fitText(r.group.name, o.sidebarWidth - 60, 12))}</text>`);
    } else {
      const dotR = 5;
      side.push(`<rect x="${12}" y="${cy - dotR}" width="${dotR * 2}" height="${dotR * 2}" rx="${r.task.radius * dotR}" fill="${r.task.color}"/>`);
      side.push(`<text x="30" y="${cy}" dominant-baseline="central" font-size="13" fill="${p.text}">${esc(fitText(r.task.name, o.sidebarWidth - 42, 13))}</text>`);
    }
    if (o.showRowLines) {
      side.push(`<line x1="0" y1="${headerH + r.y + r.h}" x2="${o.sidebarWidth}" y2="${headerH + r.y + r.h}" stroke="${p.rowline}"/>`);
    }
  }
  side.push(`<line x1="${o.sidebarWidth}" y1="0" x2="${o.sidebarWidth}" y2="${H}" stroke="${p.border}"/>`);
  side.push(`<line x1="0" y1="${headerH}" x2="${o.sidebarWidth}" y2="${headerH}" stroke="${p.border}"/>`);
  parts.push(side.join(''));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="geometricPrecision" font-family="${FONT}">${parts.join('')}</svg>`;
  return { svg, width: W, height: H };
}

function download(blob: Blob, filename: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

async function rasterize(svg: string, w: number, h: number, type: 'image/png' | 'image/jpeg', bg: string, dpi = 72): Promise<Blob> {
  // data URL 优先（WKWebView 对 blob SVG 解码不稳定），失败回退 blob URL
  const dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const blobUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  const load = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('SVG rasterize failed'));
      i.src = src;
    });
  try {
    let img: HTMLImageElement;
    try {
      img = await load(dataUrl);
    } catch {
      img = await load(blobUrl);
    }
    const scale = Math.min(dpi / 72, 10000 / w, 10000 / h);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas toBlob failed'))), type, 0.92),
    );
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

/** 桌面端走原生"另存为"命名弹窗；Web 端回退浏览器下载 */
async function saveOrDownload(blob: Blob, name: string, ext: string): Promise<void> {
  const handled = await saveBinaryFile(name, blob, ext);
  if (!handled) download(blob, name);
}

export function exportJSON(project: Project): void {
  download(new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' }), exportFileName(project.name || 'Cinee Project', 'json'));
  log('导出 JSON 项目');
}

export async function exportChart(project: Project, format: 'png' | 'jpg' | 'pdf', o: ExportOpts): Promise<void> {
  const { svg, width, height } = buildExportSVG(project, o);
  const base = exportFileName(project.name || 'Cinee Chart', format);
  const bg = PALETTES[o.theme].bg;
  if (format === 'pdf') {
    const blob = await rasterize(svg, width, height, 'image/png', bg, o.dpi);
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.onerror = () => reject(new Error('read blob failed'));
      r.readAsDataURL(blob);
    });
    const pdf = new jsPDF({
      orientation: width >= height ? ('landscape' as const) : ('portrait' as const),
      unit: 'px' as const,
      format: [width, height],
      hotfixes: ['px_scaling'],
    });
    pdf.addImage(dataUrl, 'PNG', 0, 0, width, height);
    await saveOrDownload(pdf.output('blob'), base, 'pdf');
  } else {
    const blob = await rasterize(svg, width, height, format === 'png' ? 'image/png' : 'image/jpeg', bg, o.dpi);
    await saveOrDownload(blob, base, format);
  }
  log(`导出 ${format.toUpperCase()}（${Math.round(width)}×${Math.round(height)}px，${o.pxPerDay}px/天）`);
}