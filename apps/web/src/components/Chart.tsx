import { useRef, useState } from 'react';
import type { MouseEvent as RMouseEvent, PointerEvent as RPointerEvent, RefObject } from 'react';
import { addDaysISO, dateToX, diffDays, resolveBorderColor, taskDurationDays, todayISO, xToISO } from '@cinee/core';
import type { HeaderModel, Task } from '@cinee/core';
import { useStore } from '../store';
import { resolveTheme, useSettings } from '../settings';
import { useT } from '../i18n';
import { log } from '../logger';
import { barHeight, rowAtY } from '../rows';
import type { Row } from '../rows';
import { barBody, barDefs, lensFilterDef, glassTint, glassBlendMode, textOn } from '../fill';

const HANDLE = 8;

interface DragState {
  mode: 'move' | 'l' | 'r';
  taskId: string;
  x0: number;
  origStart: string;
  origEnd: string;
  lastDays: number;
  multi: boolean;
  shifted: number;
  freeDx: number;
  y0: number;
  vert: boolean;
  srcAuto: boolean;
  lastKey: string;
}

interface Marquee {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  additive: boolean;
}

interface Props {
  rows: Row[];
  header: HeaderModel;
  width: number;
  height: number;
  scrollRef: RefObject<HTMLDivElement | null>;
  spaceHeld: boolean;
}

export default function Chart({ rows, header, width, height, scrollRef, spaceHeld }: Props) {
  const originISO = useStore((s) => s.originISO);
  const pxPerDay = useStore((s) => s.pxPerDay);
  const selectedIds = useStore((s) => s.selectedIds);
  const select = useStore((s) => s.select);
  const selectMany = useStore((s) => s.selectMany);
  const clearSelection = useStore((s) => s.clearSelection);
  const updateTasks = useStore((s) => s.updateTasks);
  const shiftTasks = useStore((s) => s.shiftTasks);
  const addTask = useStore((s) => s.addTask);
  const reorderTask = useStore((s) => s.reorderTask);
  const setAutoSort = useStore((s) => s.setAutoSort);
  const beginBatch = useStore((s) => s.beginBatch);
  const endBatch = useStore((s) => s.endBatch);
  const groups = useStore((s) => s.project.groups);
  const rowHeight = useSettings((s) => s.rowHeight);
  const showRowLines = useSettings((s) => s.showRowLines);
  const theme = resolveTheme(useSettings((s) => s.theme));
  const dragSnap = useSettings((s) => s.dragSnap);
  const t = useT();

  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const panRef = useRef<{ x0: number; y0: number; sl: number; st: number; moved: boolean } | null>(null);
  const marqueeRef = useRef<Marquee | null>(null);
  const [marquee, setMarquee] = useState<Marquee | null>(null);
  const [freeDrag, setFreeDrag] = useState<{ ids: string[]; dx: number; pointerY: number | null } | null>(null);

  const barH = barHeight(rowHeight);
  const selectedSet = new Set(selectedIds);
  const todayX = dateToX(todayISO(), originISO, pxPerDay) + pxPerDay / 2;

  const freeOff = (id: string, ry: number, rh: number) => {
    if (!freeDrag || !freeDrag.ids.includes(id)) return { dx: 0, dy: 0 };
    const dy = freeDrag.pointerY != null ? freeDrag.pointerY - (ry + rh / 2) : 0;
    return { dx: freeDrag.dx, dy };
  };

  function chartPoint(e: { clientX: number; clientY: number }) {
    const rect = svgRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function barPointerDown(e: RPointerEvent<SVGGElement>, task: Task) {
    if (spaceHeld || e.button !== 0) return; // 让事件冒泡到背景进入平移
    e.stopPropagation();
    if (e.ctrlKey || e.metaKey) {
      select(task.id, 'toggle');
      return;
    }
    if (e.shiftKey) {
      select(task.id, 'range');
      return;
    }
    const multi = selectedSet.has(task.id) && selectedIds.length > 1;
    if (!selectedSet.has(task.id)) select(task.id, 'replace');
    const { x } = chartPoint(e);
    const barX = dateToX(task.start, originISO, pxPerDay);
    const barW = taskDurationDays(task) * pxPerDay;
    const localX = x - barX;
    const mode = localX < HANDLE ? 'l' : localX > barW - HANDLE ? 'r' : 'move';
    beginBatch();
    dragRef.current = {
      mode,
      taskId: task.id,
      x0: e.clientX,
      y0: e.clientY,
      origStart: task.start,
      origEnd: task.end,
      lastDays: 0,
      multi: multi && mode === 'move',
      shifted: 0,
      freeDx: 0,
      vert: false,
      srcAuto: !!groups.find((g) => g.id === task.groupId)?.autoSort,
      lastKey: '',
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 指针已释放时捕获失败可忽略
    }
  }

  function barPointerMove(e: RPointerEvent<SVGGElement>) {
    const d = dragRef.current;
    if (!d) return;
    const dxPx = e.clientX - d.x0;
    if (d.mode === 'move') {
      const dyPx = e.clientY - d.y0;
      const vert = Math.abs(dyPx) > 8 && !d.multi && !d.srcAuto;
      d.vert = vert;
      let pointerY: number | null = null;
      if (vert) {
        const { y } = chartPoint(e);
        pointerY = y;
        const others = rows.filter(
          (r): r is Extract<Row, { type: 'task' }> => r.type === 'task' && r.task.id !== d.taskId,
        );
        let idx = others.length;
        for (let i = 0; i < others.length; i++) {
          if (y < others[i].y + others[i].h / 2) {
            idx = i;
            break;
          }
        }
        const target = others[idx];
        const gid = target ? target.task.groupId : groups[groups.length - 1]?.id;
        const before = target ? target.task.id : null;
        if (gid) {
          const key = `${gid}:${before ?? 'end'}`;
          if (key !== d.lastKey) {
            d.lastKey = key;
            reorderTask(d.taskId, gid, before);
          }
        }
      }
      const ids = d.multi ? selectedIds : [d.taskId];
      if (!dragSnap) {
        d.freeDx = dxPx;
        setFreeDrag({ ids, dx: dxPx, pointerY });
        return;
      }
      const dxDays = Math.round(dxPx / pxPerDay);
      if (dxDays !== d.lastDays) {
        d.lastDays = dxDays;
        if (d.multi) {
          shiftTasks(selectedIds, dxDays - d.shifted);
          d.shifted = dxDays;
        } else {
          updateTasks([d.taskId], { start: addDaysISO(d.origStart, dxDays), end: addDaysISO(d.origEnd, dxDays) });
        }
      }
      setFreeDrag({ ids, dx: 0, pointerY });
      return;
    }
    const dxDays = Math.round(dxPx / pxPerDay);
    if (dxDays === d.lastDays) return;
    d.lastDays = dxDays;
    if (d.mode === 'l') {
      const ns = addDaysISO(d.origStart, dxDays);
      updateTasks([d.taskId], { start: diffDays(ns, d.origEnd) <= 0 ? ns : d.origEnd });
    } else {
      const ne = addDaysISO(d.origEnd, dxDays);
      updateTasks([d.taskId], { end: diffDays(ne, d.origStart) >= 0 ? ne : d.origStart });
    }
  }

  function dropTarget(y: number, draggedId: string): { gid: string; before: string | null } | null {
    const row = rowAtY(rows, y);
    if (row?.type === 'group') return { gid: row.group.id, before: null };
    if (row?.type === 'task') {
      if (row.task.id === draggedId) return null;
      if (y < row.y + row.h / 2) return { gid: row.task.groupId, before: row.task.id };
      const idx = rows.indexOf(row);
      for (let i = idx + 1; i < rows.length; i++) {
        const r = rows[i];
        if (r.type === 'group') break;
        if (r.task.groupId === row.task.groupId) return { gid: row.task.groupId, before: r.task.id };
      }
      return { gid: row.task.groupId, before: null };
    }
    const lastGroup = groups[groups.length - 1];
    return lastGroup ? { gid: lastGroup.id, before: null } : null;
  }

  function barPointerUp(e: RPointerEvent<SVGGElement>, task: Task) {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d) return;
    if (d.mode === 'move' && !dragSnap) {
      const days = Math.round(d.freeDx / pxPerDay);
      if (days !== 0) {
        if (d.multi) shiftTasks(selectedIds, days);
        else updateTasks([d.taskId], { start: addDaysISO(d.origStart, days), end: addDaysISO(d.origEnd, days) });
        d.lastDays = days;
      }
    }
    if (d.mode === 'move') {
      setFreeDrag(null);
      if (d.vert || dragSnap) {
        endBatch(true);
        if (d.lastDays !== 0 || d.vert) log('调整任务时间/排列');
        return;
      }
    }
    if (d.mode !== 'move' || d.multi) {
      endBatch(true);
      if (d.lastDays !== 0) log(`调整 ${d.multi ? selectedIds.length : 1} 个任务时间`);
      return;
    }
    const { y } = chartPoint(e);
    const target = dropTarget(y, task.id);
    const currentRowIdx = rows.findIndex((r) => r.type === 'task' && r.task.id === task.id);
    let currentNext: string | null = null;
    for (let i = currentRowIdx + 1; i < rows.length; i++) {
      const r = rows[i];
      if (r.type === 'group') break;
      if (r.task.groupId === task.groupId) {
        currentNext = r.task.id;
        break;
      }
    }
    const samePlace = !target || (target.gid === task.groupId && target.before === currentNext);
    if (samePlace || !target) {
      endBatch(true);
      if (d.lastDays !== 0) log('调整任务时间');
      return;
    }
    const sourceAuto = groups.find((g) => g.id === task.groupId)?.autoSort;
    if (sourceAuto && !window.confirm(t('reorderDisableSort'))) {
      endBatch(false);
      return;
    }
    if (sourceAuto) setAutoSort([task.groupId], false);
    reorderTask(task.id, target.gid, target.before);
    const targetAutoNow = useStore.getState().project.groups.find((g) => g.id === target.gid)?.autoSort;
    if (targetAutoNow) setAutoSort([target.gid], true);
    endBatch(true);
  }

  function bgPointerDown(e: RPointerEvent<SVGSVGElement>) {
    if (e.button !== 0) return;
    const el = scrollRef.current;
    if (!el) return;
    if (spaceHeld) {
      panRef.current = { x0: e.clientX, y0: e.clientY, sl: el.scrollLeft, st: el.scrollTop, moved: false };
    } else {
      const { x, y } = chartPoint(e);
      marqueeRef.current = { x0: x, y0: y, x1: x, y1: y, additive: e.ctrlKey || e.metaKey };
      setMarquee(marqueeRef.current);
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 同上
    }
  }

  function bgPointerMove(e: RPointerEvent<SVGSVGElement>) {
    const p = panRef.current;
    if (p) {
      const el = scrollRef.current!;
      const dx = e.clientX - p.x0;
      const dy = e.clientY - p.y0;
      if (Math.abs(dx) + Math.abs(dy) > 3) p.moved = true;
      el.scrollLeft = p.sl - dx;
      el.scrollTop = p.st - dy;
      return;
    }
    const m = marqueeRef.current;
    if (!m) return;
    const { x, y } = chartPoint(e);
    m.x1 = x;
    m.y1 = y;
    setMarquee({ ...m });
    const [lx, hx] = m.x0 < m.x1 ? [m.x0, m.x1] : [m.x1, m.x0];
    const [ly, hy] = m.y0 < m.y1 ? [m.y0, m.y1] : [m.y1, m.y0];
    const hits: string[] = [];
    for (const r of rows) {
      if (r.type !== 'task') continue;
      const bx = dateToX(r.task.start, originISO, pxPerDay);
      const bw = taskDurationDays(r.task) * pxPerDay;
      const by = r.y + (r.h - barH) / 2;
      if (bx < hx && bx + bw > lx && by < hy && by + barH > ly) hits.push(r.task.id);
    }
    selectMany(hits, m.additive);
  }

  function bgPointerUp() {
    const p = panRef.current;
    panRef.current = null;
    if (p) {
      if (!p.moved) clearSelection();
      return;
    }
    const m = marqueeRef.current;
    marqueeRef.current = null;
    setMarquee(null);
    if (m && Math.abs(m.x1 - m.x0) < 4 && Math.abs(m.y1 - m.y0) < 4 && !m.additive) clearSelection();
  }

  function doubleClick(e: RMouseEvent<SVGSVGElement>) {
    const { x, y } = chartPoint(e);
    const row = rowAtY(rows, y);
    const gid =
      row?.type === 'task' ? row.task.groupId : row?.type === 'group' ? row.group.id : groups[groups.length - 1]?.id;
    if (!gid) return;
    addTask(gid, xToISO(x, originISO, pxPerDay));
  }

  const liquidRows = rows.filter(
    (r): r is Extract<Row, { type: 'task' }> => r.type === 'task' && r.task.fill.type === 'liquid',
  );
  const holeRows = rows.filter(
    (r): r is Extract<Row, { type: 'task' }> =>
      r.type === 'task' && (r.task.fill.type === 'liquid' || r.task.fill.type === 'frosted'),
  );
  const frostedRows = holeRows.filter((r) => r.task.fill.type === 'frosted');
  // 被拖拽的玻璃条始终置于最前，避免拖拽方向影响前后层序
  const drawRows = freeDrag
    ? [
        ...holeRows.filter((r) => !freeDrag.ids.includes(r.task.id)),
        ...holeRows.filter((r) => freeDrag.ids.includes(r.task.id)),
      ]
    : holeRows;
  const solidRows = rows.filter(
    (r): r is Extract<Row, { type: 'task' }> =>
      r.type === 'task' && r.task.fill.type !== 'liquid' && r.task.fill.type !== 'frosted',
  );
  const glassOrder = new Map(drawRows.map((r, i) => [r.task.id, i] as [string, number]));
  // 背景副本只包含"位于当前条之后（下方）"的条，避免前方条的颜色/文字渗进当前条
  const bodiesExcept = (exceptId: string) => {
    // 磨砂背景只含网格/底纹，不含任务条 → 颜色恒定，不随其它条拖拽变色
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
        const x = dateToX(r.task.start, originISO, pxPerDay);
        const w = taskDurationDays(r.task) * pxPerDay;
        const y = r.y + (r.h - barH) / 2;
        const label = r.task.name.length > 24 ? r.task.name.slice(0, 23) + '…' : r.task.name;
        const body = barBody(r.task, { x, y, w, h: barH }, label, w >= 90, 'var(--text-soft)', theme);
        if (r.task.fill.type === 'frosted') {
          const rx = (r.task.radius * barH) / 2;
          const outline =
            r.task.borderWidth > 0
              ? `<rect x="${x}" y="${y}" width="${w}" height="${barH}" rx="${rx}" fill="none" stroke="${resolveBorderColor(r.task, theme)}" stroke-width="${r.task.borderWidth}"/>`
              : '';
          return `<rect x="${x}" y="${y}" width="${w}" height="${barH}" rx="${rx}" fill="${r.task.color}" fill-opacity="${0.6 * r.task.opacity}"/>${outline}`;
        }
        return glassTint(r.task, { x, y, w, h: barH }, theme) + body;
      })
      .join('');
  };
  const overlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const baseBg = <rect x={0} y={0} width={width} height={height} style={{ fill: 'var(--bg)' }} />;
  const renderBar = (r: Extract<Row, { type: 'task' }>, omitText = false) => {
    const task = r.task;
    const x = dateToX(task.start, originISO, pxPerDay);
    const w = taskDurationDays(task) * pxPerDay;
    const y = r.y + (r.h - barH) / 2;
    const selected = selectedSet.has(task.id);
    const inside = w >= 90;
    const off = freeOff(task.id, r.y, r.h);
    const label = task.name.length > 24 ? task.name.slice(0, 23) + '…' : task.name;
    const rx = (task.radius * barH) / 2;
    return (
      <g
        key={task.id}
        className={'task-bar' + (selected ? ' selected' : '')}
        transform={off.dx !== 0 || off.dy !== 0 ? `translate(${off.dx} ${off.dy})` : undefined}
        onPointerDown={(e) => barPointerDown(e, task)}
        onPointerMove={barPointerMove}
        onPointerUp={(e) => barPointerUp(e, task)}
        onDoubleClick={(e) => e.stopPropagation()}
      >
        <g
          dangerouslySetInnerHTML={{
            __html: barBody(task, { x, y, w, h: barH }, label, inside, 'var(--text-soft)', theme, omitText),
          }}
        />
        <rect className="handle" x={x} y={y} width={HANDLE} height={barH} fill="transparent" />
        <rect className="handle" x={x + w - HANDLE} y={y} width={HANDLE} height={barH} fill="transparent" />
        {selected && (
          <rect
            x={x - 2.5}
            y={y - 2.5}
            width={w + 5}
            height={barH + 5}
            rx={rx + 2.5}
            fill="none"
            style={{ stroke: 'var(--accent)' }}
            strokeWidth={1.5}
            pointerEvents="none"
          />
        )}
      </g>
    );
  };
  const bgFills = (
    <>
      {rows.map((r) =>
        r.type === 'group' ? (
          <rect key={'g' + r.group.id} x={0} y={r.y} width={width} height={r.h} style={{ fill: 'var(--bg-soft)' }} />
        ) : null,
      )}
      {header.weekends.map((w, i) => (
        <rect key={'w' + i} x={w.x} y={0} width={w.width} height={height} style={{ fill: 'var(--bg-weekend)' }} />
      ))}
    </>
  );
  const bgLines = (
    <>
      {header.minor.map((s) => (
        <line key={'v' + s.start} x1={s.x} y1={0} x2={s.x} y2={height} style={{ stroke: 'var(--grid)' }} />
      ))}
      {showRowLines &&
        rows.map((r) => (
          <line key={'h' + r.y} x1={0} y1={r.y + r.h} x2={width} y2={r.y + r.h} style={{ stroke: 'var(--rowline)' }} />
        ))}
    </>
  );

  return (
    <svg
      ref={svgRef}
      className={'chart' + (spaceHeld ? ' pan-mode' : '')}
      shapeRendering="geometricPrecision"
      width={width}
      height={height}
      onPointerDown={bgPointerDown}
      onPointerMove={bgPointerMove}
      onPointerUp={bgPointerUp}
      onDoubleClick={doubleClick}
    >
      <defs
        dangerouslySetInnerHTML={{
          __html:
            rows.map((r) => (r.type === 'task' ? barDefs(r.task) : '')).join('') +
            liquidRows
              .map((r) => {
                const off = freeOff(r.task.id, r.y, r.h);
                const x = dateToX(r.task.start, originISO, pxPerDay) + off.dx;
                const y = r.y + (r.h - barH) / 2 + off.dy;
                return lensFilterDef(`lens-${r.task.id}`, x, y, taskDurationDays(r.task) * pxPerDay, barH);
              })
              .join('') +
            frostedRows
              .map((r) => {
                const off = freeOff(r.task.id, r.y, r.h);
                const x = dateToX(r.task.start, originISO, pxPerDay) + off.dx;
                const y = r.y + (r.h - barH) / 2 + off.dy;
                return lensFilterDef(`frlens-${r.task.id}`, x, y, taskDurationDays(r.task) * pxPerDay, barH, 4);
              })
              .join('') +
            (holeRows.length
              ? `<mask id="lg-hole" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="#fff"/>${holeRows
                  .map((r) => {
                    const off = freeOff(r.task.id, r.y, r.h);
                    const x = dateToX(r.task.start, originISO, pxPerDay) + off.dx;
                    const w = taskDurationDays(r.task) * pxPerDay;
                    const y = r.y + (r.h - barH) / 2 + off.dy;
                    return `<rect x="${x}" y="${y}" width="${w}" height="${barH}" rx="${(r.task.radius * barH) / 2}" fill="#000"/>`;
                  })
                  .join('')}</mask>`
              : ''),
        }}
      />
      <g mask={holeRows.length ? 'url(#lg-hole)' : undefined}>
        {bgFills}
        {bgLines}
      </g>
      {todayX >= 0 && todayX <= width && (
        <line x1={todayX} y1={0} x2={todayX} y2={height} style={{ stroke: 'var(--today)' }} strokeWidth={1.5} />
      )}
      {solidRows.map((r) => renderBar(r))}
      {drawRows.map((r) => {
        const off = freeOff(r.task.id, r.y, r.h);
        const x = dateToX(r.task.start, originISO, pxPerDay);
        const w = taskDurationDays(r.task) * pxPerDay;
        const y = r.y + (r.h - barH) / 2;
        const vx = x + off.dx;
        const vy = y + off.dy;
        const tintStyle = { mixBlendMode: glassBlendMode(theme), opacity: r.task.opacity, pointerEvents: 'none' } as const;
        const vclip = <rect x={vx} y={vy} width={w} height={barH} rx={(r.task.radius * barH) / 2} />;
        const tint = (
          <>
            <rect x={vx} y={vy} width={w} height={barH} rx={(r.task.radius * barH) / 2} fill={r.task.color} style={tintStyle} />
            {r.task.borderWidth > 0 && (
              <rect
                x={vx}
                y={vy}
                width={w}
                height={barH}
                rx={(r.task.radius * barH) / 2}
                fill="none"
                stroke={resolveBorderColor(r.task, theme)}
                strokeWidth={r.task.borderWidth}
                pointerEvents="none"
              />
            )}
          </>
        );
        if (r.task.fill.type === 'frosted') {
          const frx = (r.task.radius * barH) / 2;
          return (
            <g key={'fr' + r.task.id}>
              <clipPath id={`frv-${r.task.id}`}>{vclip}</clipPath>
              <g clipPath={`url(#frv-${r.task.id})`} filter={`url(#frlens-${r.task.id})`}>
                {baseBg}
                {bgFills}
                {bgLines}
                <g dangerouslySetInnerHTML={{ __html: bodiesExcept(r.task.id) }} />
                <rect x={vx} y={vy} width={w} height={barH} rx={frx} fill={r.task.color} fillOpacity={0.6 * r.task.opacity} />
                {r.task.borderWidth > 0 && (
                  <rect x={vx} y={vy} width={w} height={barH} rx={frx} fill="none" stroke={resolveBorderColor(r.task, theme)} strokeWidth={r.task.borderWidth} />
                )}
              </g>
            </g>
          );
        }
        return (
          <g key={'lg' + r.task.id}>
            <clipPath id={`lgv-${r.task.id}`}>{vclip}</clipPath>
            <g clipPath={`url(#lgv-${r.task.id})`} pointerEvents="none">
              <g filter={`url(#lens-${r.task.id})`}>
                {baseBg}
                {bgFills}
                {bgLines}
                <g dangerouslySetInnerHTML={{ __html: bodiesExcept(r.task.id) }} />
                {todayX >= 0 && todayX <= width && (
                  <line x1={todayX} y1={0} x2={todayX} y2={height} style={{ stroke: 'var(--today)' }} strokeWidth={1.5} />
                )}
              </g>
            </g>
            {tint}
          </g>
        );
      })}
      {drawRows
        .filter((r, i) => {
          const mr = (q: Extract<Row, { type: 'task' }>) => {
            const off = freeOff(q.task.id, q.y, q.h);
            return {
              x: dateToX(q.task.start, originISO, pxPerDay) + off.dx,
              y: q.y + (q.h - barH) / 2 + off.dy,
              w: taskDurationDays(q.task) * pxPerDay,
              h: barH,
            };
          };
          return !drawRows.some((h, j) => j > i && overlap(mr(r), mr(h)));
        })
        .map((r) => renderBar(r, true))}
      {holeRows.map((r) => {
        const off = freeOff(r.task.id, r.y, r.h);
        const x = dateToX(r.task.start, originISO, pxPerDay) + off.dx;
        const w = taskDurationDays(r.task) * pxPerDay;
        const y = r.y + (r.h - barH) / 2 + off.dy;
        const inside = w >= 90;
        const label = r.task.name.length > 24 ? r.task.name.slice(0, 23) + '…' : r.task.name;
        return (
          <text
            key={'gt' + r.task.id}
            x={inside ? x + 10 : x + w + 8}
            y={y + barH / 2}
            dominantBaseline="central"
            fontSize={12}
            fill={inside ? textOn(r.task.color) : 'var(--text-soft)'}
            pointerEvents="none"
          >
            {label}
          </text>
        );
      })}
      {marquee && (
        <rect
          x={Math.min(marquee.x0, marquee.x1)}
          y={Math.min(marquee.y0, marquee.y1)}
          width={Math.abs(marquee.x1 - marquee.x0)}
          height={Math.abs(marquee.y1 - marquee.y0)}
          style={{ fill: 'var(--accent)', stroke: 'var(--accent)' }}
          fillOpacity={0.08}
          strokeWidth={1}
          strokeDasharray="5 4"
          pointerEvents="none"
        />
      )}
    </svg>
  );
}