import { darken, lighten, resolveBorderColor } from '@cinee/core';
import type { Task } from '@cinee/core';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function textOn(hex: string): string {
  const c = hex.replace('#', '');
  if (c.length !== 6) return '#3d3d3d';
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#3d3d3d' : '#ffffff';
}

/** Liquid Glass 中心背景模糊 / 边缘折射轻微模糊 */
export const LIQUID_BLUR_DEF =
  '<filter id="lg-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.5"/></filter>';
export const LIQUID_EDGE_BLUR_DEF =
  '<filter id="lg-edge-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.5"/></filter>';


const GRAD_COORD: Record<string, [number, number, number, number]> = {
  lr: [0, 0, 1, 0],
  tb: [0, 0, 0, 1],
  d1: [0, 0, 1, 1],
  d2: [0, 1, 1, 0],
};

/** 圆角矩形 path（用于 clip / 折射环） */
export function roundedRectPath(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  return (
    `M${x + rr} ${y} h${w - 2 * rr} a${rr} ${rr} 0 0 1 ${rr} ${rr} v${h - 2 * rr} ` +
    `a${rr} ${rr} 0 0 1 ${-rr} ${rr} h${-(w - 2 * rr)} a${rr} ${rr} 0 0 1 ${-rr} ${-rr} ` +
    `v${-(h - 2 * rr)} a${rr} ${rr} 0 0 1 ${rr} ${-rr} z`
  );
}

export function barDefs(t: Task): string {
  const f = t.fill;
  if (f.type === 'gradient') {
    const [x1, y1, x2, y2] = GRAD_COORD[f.dir] ?? GRAD_COORD.lr;
    return `<linearGradient id="g-${t.id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${t.color}"/><stop offset="1" stop-color="${f.color2}"/></linearGradient>`;
  }
  if (f.type === 'frosted') {
    return (
      `<linearGradient id="f-${t.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.5"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.08"/><stop offset="1" stop-color="#fff" stop-opacity="0.22"/></linearGradient>` +
      `<filter id="n-${t.id}" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.3 0"/></filter>`
    );
  }
  if (f.type === 'refract') {
    return `<linearGradient id="s-${t.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.7"/><stop offset="0.35" stop-color="#fff" stop-opacity="0.05"/><stop offset="0.65" stop-color="#fff" stop-opacity="0.15"/><stop offset="1" stop-color="#fff" stop-opacity="0.5"/></linearGradient>`;
  }
  if (f.type === 'aqua') {
    return (
      `<linearGradient id="aq-${t.id}" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0" stop-color="${lighten(t.color, 0.4)}"/>` +
      `<stop offset="0.45" stop-color="${lighten(t.color, 0.08)}"/>` +
      `<stop offset="0.55" stop-color="${t.color}"/>` +
      `<stop offset="1" stop-color="${lighten(t.color, 0.45)}" stop-opacity="0.55"/>` +
      `</linearGradient>` +
      `<linearGradient id="aqs-${t.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.95"/><stop offset="1" stop-color="#fff" stop-opacity="0.1"/></linearGradient>`
    );
  }
  if (f.type === 'liquid') {
    return (
      `<linearGradient id="lgr-${t.id}" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0" stop-color="#fff" stop-opacity="0.95"/>` +
      `<stop offset="0.5" stop-color="${lighten(t.color, 0.6)}" stop-opacity="0.4"/>` +
      `<stop offset="1" stop-color="#fff" stop-opacity="0.85"/>` +
      `</linearGradient>` +
      `<linearGradient id="lgs-${t.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.4"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.05"/><stop offset="1" stop-color="#fff" stop-opacity="0.22"/></linearGradient>`
    );
  }
  return '';
}

export interface BarGeom {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function barBody(
  t: Task,
  g: BarGeom,
  label: string,
  inside: boolean,
  outsideColor: string,
  theme: 'light' | 'dark' = 'light',
): string {
  const rx = (t.radius * g.h) / 2;
  const op = t.opacity;
  const border =
    t.borderWidth > 0
      ? ` stroke="${resolveBorderColor(t, theme)}" stroke-width="${t.borderWidth}" stroke-opacity="${op}"`
      : '';
  const base = `x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="${rx}"`;
  const parts: string[] = [];
  const f = t.fill;

  if (f.type === 'gradient') {
    parts.push(`<rect ${base} fill="url(#g-${t.id})" fill-opacity="${op}"${border}/>`);
  } else if (f.type === 'frosted') {
    parts.push(`<clipPath id="fr-${t.id}"><rect ${base}/></clipPath>`);
    parts.push(`<rect ${base} fill="url(#f-${t.id})"/>`);
    parts.push(`<rect ${base} fill="#fff" filter="url(#n-${t.id})" opacity="0.15"/>`);
  } else if (f.type === 'refract') {
    parts.push(`<rect ${base} fill="${t.color}" fill-opacity="${0.25 * op}"${border}/>`);
    parts.push(`<rect ${base} fill="url(#s-${t.id})"/>`);
  } else if (f.type === 'aqua') {
    // 窄高光条：顶部与圆角同心，下半圆角随条体圆角（方形时为方底）
    parts.push(`<clipPath id="aqc-${t.id}"><rect ${base}/></clipPath>`);
    const rim = t.borderWidth > 0 ? border : ` stroke="${darken(t.color, 0.18)}" stroke-width="0.75"`;
    parts.push(`<rect ${base} fill="url(#aq-${t.id})" fill-opacity="${t.opacity}"${rim}/>`);
    const mx = Math.max(1, Math.min(2, g.h * 0.06));
    const sh = g.h * 0.5;
    const sx = g.x + mx;
    const sy = g.y + mx;
    const sw = Math.max(0, g.w - 2 * mx);
    // 裁剪仅顶部同心圆角、侧边垂直向下延伸 → 不切割高光底部圆弧
    const rt = Math.max(0, Math.min(rx - mx, sw / 2));
    const clip =
      `M${sx + rt} ${sy} H${sx + sw - rt} A${rt} ${rt} 0 0 1 ${sx + sw} ${sy + rt} ` +
      `V${sy + g.h} H${sx} V${sy + rt} A${rt} ${rt} 0 0 1 ${sx + rt} ${sy} Z`;
    parts.push(`<clipPath id="aqin-${t.id}"><path d="${clip}"/></clipPath>`);
    // 胶囊条（统一圆角，四角圆润过渡无折角），顶部由同心裁剪贴合条顶
    const shineRx = rx > 0 ? sh / 2 : 1;
    parts.push(
      `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="${shineRx}" fill="url(#aqs-${t.id})" clip-path="url(#aqin-${t.id})"/>`,
    );
  } else if (f.type === 'liquid') {
    // 折射环（外减内）与中心模糊区 clip；背景放大/模糊层由 Chart/导出渲染
    const inner = roundedRectPath(g.x + 2, g.y + 2, Math.max(0, g.w - 4), Math.max(0, g.h - 4), Math.max(0, rx - 2));
    const ringInner = roundedRectPath(g.x + 3, g.y + 3, Math.max(0, g.w - 6), Math.max(0, g.h - 6), Math.max(0, rx - 3));
    const outer = roundedRectPath(g.x, g.y, g.w, g.h, rx);
    parts.push(`<clipPath id="lgbody-${t.id}"><path d="${inner}"/></clipPath>`);
    parts.push(`<clipPath id="lgring-${t.id}"><path d="${outer} ${ringInner}" clip-rule="evenodd"/></clipPath>`);
    parts.push(`<rect ${base} fill="url(#lgs-${t.id})"/>`);
    parts.push(`<rect ${base} fill="none" stroke="url(#lgr-${t.id})" stroke-width="1"/>`);
    parts.push(
      `<rect x="${g.x + 1}" y="${g.y + 1}" width="${Math.max(0, g.w - 2)}" height="${Math.max(0, g.h - 2)}" rx="${Math.max(0, rx - 1)}" fill="none" stroke="#fff" stroke-opacity="0.18" stroke-width="0.6"/>`,
    );
  } else {
    parts.push(`<rect ${base} fill="${t.color}" fill-opacity="${op}"${border}/>`);
  }

  const tx = inside ? g.x + 10 : g.x + g.w + 8;
  const fill = inside ? textOn(t.color) : outsideColor;
  parts.push(
    `<text x="${tx}" y="${g.y + g.h / 2}" dominant-baseline="central" font-size="12" fill="${fill}">${esc(label)}</text>`,
  );
  return parts.join('');
}

export function glassBlendMode(theme: 'light' | 'dark'): 'multiply' | 'color' {
  return theme === 'light' ? 'multiply' : 'color';
}

/** 玻璃颜色层：供折射/磨砂背景副本使用，使叠加的玻璃颜色参与折射 */
export function glassTint(t: Task, g: BarGeom, theme: 'light' | 'dark'): string {
  if (t.fill.type !== 'liquid' && t.fill.type !== 'frosted') return '';
  const rx = (t.radius * g.h) / 2;
  return `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="${rx}" fill="${t.color}" style="mix-blend-mode:${glassBlendMode(theme)}" opacity="${t.opacity}"/>`;
}

/** 折射弯曲线：把条体背后的网格线画成向外鼓的曲线（实时随缩放/滚动重算） */
export function lensedGrid(
  g: BarGeom,
  xs: number[],
  ys: number[],
  stroke: string,
  todayX?: number,
  todayStroke?: string,
): string {
  const cx = g.x + g.w / 2;
  const cy = g.y + g.h / 2;
  const bv = Math.min(18, g.w * 0.25);
  const bh = Math.min(10, g.h * 0.7);
  const cl = (v: number) => Math.max(-1, Math.min(1, v));
  const out: string[] = [];
  for (const x of xs) {
    if (x < g.x || x > g.x + g.w) continue;
    const t = cl((x - cx) / (g.w / 2));
    const o = bv * t * t * t;
    // 单弧弓形：中段偏移最大、两端归零（不是 S/波浪）
    out.push(
      `<path d="M${x} ${g.y} C${x + o} ${g.y + g.h * 0.25} ${x + o} ${g.y + g.h * 0.75} ${x} ${g.y + g.h}" fill="none" stroke="${stroke}"/>`,
    );
  }
  for (const y of ys) {
    if (y < g.y || y > g.y + g.h) continue;
    const u = cl((y - cy) / (g.h / 2));
    const o = bh * u * u * u;
    out.push(
      `<path d="M${g.x} ${y} C${g.x + g.w * 0.25} ${y + o} ${g.x + g.w * 0.75} ${y + o} ${g.x + g.w} ${y}" fill="none" stroke="${stroke}"/>`,
    );
  }
  if (todayX !== undefined && todayStroke && todayX >= g.x && todayX <= g.x + g.w) {
    const t = cl((todayX - cx) / (g.w / 2));
    const o = bv * t * t * t;
    out.push(
      `<path d="M${todayX} ${g.y} C${todayX + o} ${g.y + g.h * 0.25} ${todayX + o} ${g.y + g.h * 0.75} ${todayX} ${g.y + g.h}" fill="none" stroke="${todayStroke}" stroke-width="1.5"/>`,
    );
  }
  return out.join('');
}

/** 统一透镜位移场：中心零、边缘最大、左右/上下镜像对称、平滑弯曲 */
const hex2 = (v: number) =>
  Math.round(Math.max(0, Math.min(1, v)) * 255)
    .toString(16)
    .padStart(2, '0');
// signed + 中心死区 + 边界归零：|u|<0.45 恒 0；边界 |u|=1 也归 0（与外部连续不台阶）；
// 峰值在靠近边缘内侧（正弦鼓包），镜像对称 → 弯曲只出现在边缘内侧且边界不错位
const signedStops = Array.from({ length: 41 }, (_, i) => {
  const t = i / 40;
  const u = 2 * t - 1;
  const a = Math.abs(u);
  const w = a < 0.45 ? 0 : Math.sin((Math.PI * (a - 0.45)) / 0.55);
  return `${t}:${hex2(0.5 + 0.5 * Math.sign(u) * w)}`;
}).join(',');
// 正弦 bow：两端 0、中段 1 → 竖线/横线圆滑弯曲
const bowStops = Array.from({ length: 41 }, (_, i) => {
  const t = i / 40;
  return `${t}:${hex2(Math.sin(Math.PI * t))}`;
}).join(',');
const gUri = (stops: string, horiz: boolean, channel: 'r' | 'g') => {
  const col = (v: string) => (channel === 'r' ? `#${v}0000` : `#00${v}00`);
  const s = stops
    .split(',')
    .map((p) => {
      const [o, v] = p.split(':');
      return `<stop offset="${o}" stop-color="${col(v)}"/>`;
    })
    .join('');
  const coords = horiz ? 'x1="0" y1="0" x2="1" y2="0"' : 'x1="0" y1="0" x2="0" y2="1"';
  return (
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><defs><linearGradient id="g" ${coords}>${s}</linearGradient></defs><rect width="200" height="200" fill="url(#g)"/></svg>`,
    )
  );
};
const RH = gUri(signedStops, true, 'r');
const GV = gUri(signedStops, false, 'g');
const BY = gUri(bowStops, false, 'r');
const BX = gUri(bowStops, true, 'g');
// 通道隔离：避免 arithmetic 的 k4 残留到另一通道造成恒定偏移(不对称根因)
const KEEP_R = '<feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0 1"/>';
const KEEP_G = '<feColorMatrix type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 0 1"/>';

// 圆角 feather 遮罩：位移在圆角边界归零，避免端盖处玻璃内外割裂
const maskUri = (w: number, h: number, rx: number) => {
  const f = h * 0.25;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">` +
    `<defs><filter id="b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${f / 2}"/></filter></defs>` +
    `<rect width="${w}" height="${h}" fill="#000"/>` +
    `<rect x="${f / 2}" y="${f / 2}" width="${Math.max(0, w - f)}" height="${Math.max(0, h - f)}" rx="${Math.max(0, rx - f / 2)}" fill="#fff" filter="url(#b)"/>` +
    `</svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
};

export function lensFilterDef(id: string, x: number, y: number, w: number, h: number, blur = 0.5, rx = 0): string {
  const img = (href: string, res: string) =>
    `<feImage href="${href}" preserveAspectRatio="none" x="${x}" y="${y}" width="${w}" height="${h}" result="${res}"/>`;
  return (
    `<filter id="${id}" filterUnits="userSpaceOnUse" x="${x - w * 0.2}" y="${y - h * 0.2}" width="${w * 1.4}" height="${h * 1.4}" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
    img(RH, 'rh') +
    img(BY, 'by') +
    `<feComposite in="rh" in2="by" operator="arithmetic" k1="1" k2="0" k3="-0.5" k4="0.5" result="dx0"/>` +
    KEEP_R.replace('/>', ' in="dx0" result="dx"/>') +
    img(GV, 'gv') +
    img(BX, 'bx') +
    `<feComposite in="gv" in2="bx" operator="arithmetic" k1="1" k2="0" k3="-0.5" k4="0.5" result="dy0"/>` +
    KEEP_G.replace('/>', ' in="dy0" result="dy"/>') +
    img(maskUri(w, h, rx), 'msk') +
    `<feComposite in="dx" in2="msk" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="dxm"/>` +
    `<feComposite in="dy" in2="msk" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="dym"/>` +
    `<feComposite in="dxm" in2="dym" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="map"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="map" scale="28" xChannelSelector="R" yChannelSelector="G" result="d"/>` +
    `<feGaussianBlur in="d" stdDeviation="${blur}"/>` +
    `</filter>`
  );
}

/** 与 lensedGrid 同一扭曲场的弯曲矩形（色块/组行），保证与网格线重叠不分离 */
export function warpedRect(
  x: number,
  y: number,
  w: number,
  h: number,
  gcx: number,
  gcy: number,
  gw: number,
  gh: number,
  fill: string,
): string {
  const bv = Math.min(18, gw * 0.25);
  const bh = Math.min(10, gh * 0.7);
  const cl = (v: number) => Math.max(-1, Math.min(1, v));
  const tl = cl((x - gcx) / (gw / 2));
  const tr = cl((x + w - gcx) / (gw / 2));
  const ut = cl((y - gcy) / (gh / 2));
  const ub = cl((y + h - gcy) / (gh / 2));
  const oL = bv * tl * tl * tl;
  const oR = bv * tr * tr * tr;
  const oT = bh * ut * ut * ut;
  const oB = bh * ub * ub * ub;
  const d =
    `M${x} ${y} C${x + w * 0.25} ${y + oT} ${x + w * 0.75} ${y + oT} ${x + w} ${y} ` +
    `C${x + w + oR} ${y + h * 0.25} ${x + w + oR} ${y + h * 0.75} ${x + w} ${y + h} ` +
    `C${x + w * 0.75} ${y + h + oB} ${x + w * 0.25} ${y + h + oB} ${x} ${y + h} ` +
    `C${x + oL} ${y + h * 0.75} ${x + oL} ${y + h * 0.25} ${x} ${y} Z`;
  return `<path d="${d}" fill="${fill}"/>`;
}

/** 被透镜扭曲的其它任务条：圆角胶囊+四边弓形弯曲，颜色向玻璃色偏移（透过偏玻璃色） */
export function warpedBar(
  t: Task,
  g: BarGeom,
  gcx: number,
  gcy: number,
  gw: number,
  gh: number,
  glassColor?: string,
): string {
  const bv = Math.min(18, gw * 0.25);
  const bh = Math.min(10, gh * 0.7);
  const cl = (v: number) => Math.max(-1, Math.min(1, v));
  const tl = cl((g.x - gcx) / (gw / 2));
  const tr = cl((g.x + g.w - gcx) / (gw / 2));
  const ut = cl((g.y - gcy) / (gh / 2));
  const ub = cl((g.y + g.h - gcy) / (gh / 2));
  const oL = bv * tl * tl * tl;
  const oR = bv * tr * tr * tr;
  const oT = bh * ut * ut * ut;
  const oB = bh * ub * ub * ub;
  const { x, y, w, h } = g;
  const rx = Math.min((t.radius * h) / 2, w / 2, h / 2);
  const d =
    `M${x + rx} ${y} C${x + w * 0.25} ${y + oT} ${x + w * 0.75} ${y + oT} ${x + w - rx} ${y} ` +
    `A${rx} ${rx} 0 0 1 ${x + w} ${y + rx} ` +
    `C${x + w + oR} ${y + h * 0.25} ${x + w + oR} ${y + h * 0.75} ${x + w} ${y + h - rx} ` +
    `A${rx} ${rx} 0 0 1 ${x + w - rx} ${y + h} ` +
    `C${x + w * 0.75} ${y + h + oB} ${x + w * 0.25} ${y + h + oB} ${x + rx} ${y + h} ` +
    `A${rx} ${rx} 0 0 1 ${x} ${y + h - rx} ` +
    `C${x + oL} ${y + h * 0.75} ${x + oL} ${y + h * 0.25} ${x} ${y + rx} ` +
    `A${rx} ${rx} 0 0 1 ${x + rx} ${y} Z`;
  const base = t.fill.type === 'gradient' ? t.color : t.color;
  const fill = glassColor ? mixHex(base, glassColor, 0.45) : base;
  const op = t.fill.type === 'frosted' || t.fill.type === 'refract' ? 0.5 : t.opacity;
  return `<path d="${d}" fill="${fill}" fill-opacity="${op}"/>`;
}

function mixHex(a: string, b: string, f: number): string {
  const pa = a.replace('#', '');
  const pb = b.replace('#', '');
  if (pa.length !== 6 || pb.length !== 6) return a;
  const ch = (i: number) => {
    const va = parseInt(pa.slice(i, i + 2), 16);
    const vb = parseInt(pb.slice(i, i + 2), 16);
    return Math.round(va + (vb - va) * f)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${ch(0)}${ch(2)}${ch(4)}`;
}