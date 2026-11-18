import { useRef } from 'react';
import type { MouseEvent as RMouseEvent, PointerEvent as RPointerEvent, RefObject } from 'react';
import { addDaysISO, dateToX, diffDays, taskDurationDays, todayISO, xToISO } from '@cinee/core';
import type { HeaderModel, Task } from '@cinee/core';
import { useStore } from '../store';
import { BAR_H, TASK_H, rowAtY } from '../rows';
import type { Row } from '../rows';

const HANDLE = 8;

function textOn(hex: string): string {
  const c = hex.replace('#', '');
  if (c.length !== 6) return '#3d3d3d';
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#3d3d3d' : '#ffffff';
}

interface DragState {
  mode: 'move' | 'l' | 'r';
  taskId: string;
  x0: number;
  origStart: string;
  origEnd: string;
  lastDays: number;
}

interface Props {
  rows: Row[];
  header: HeaderModel;
  width: number;
  height: number;
  scrollRef: RefObject<HTMLDivElement | null>;
}

export default function Chart({ rows, header, width, height, scrollRef }: Props) {
  const originISO = useStore((s) => s.originISO);
  const pxPerDay = useStore((s) => s.pxPerDay);
  const selectedId = useStore((s) => s.selectedId);
  const select = useStore((s) => s.select);
  const updateTask = useStore((s) => s.updateTask);
  const addTask = useStore((s) => s.addTask);
  const groups = useStore((s) => s.project.groups);

  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const panRef = useRef<{ x0: number; y0: number; sl: number; st: number; moved: boolean } | null>(null);

  const todayX = dateToX(todayISO(), originISO, pxPerDay) + pxPerDay / 2;

  function barPointerDown(e: RPointerEvent<SVGGElement>, task: Task) {
    e.stopPropagation();
    select(task.id);
    const rect = svgRef.current!.getBoundingClientRect();
    const barX = dateToX(task.start, originISO, pxPerDay);
    const barW = taskDurationDays(task) * pxPerDay;
    const localX = e.clientX - rect.left - barX;
    const mode = localX < HANDLE ? 'l' : localX > barW - HANDLE ? 'r' : 'move';
    dragRef.current = { mode, taskId: task.id, x0: e.clientX, origStart: task.start, origEnd: task.end, lastDays: 0 };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 指针已释放时捕获失败可忽略
    }
  }

  function barPointerMove(e: RPointerEvent<SVGGElement>) {
    const d = dragRef.current;
    if (!d) return;
    const dxDays = Math.round((e.clientX - d.x0) / pxPerDay);
    if (dxDays === d.lastDays) return;
    d.lastDays = dxDays;
    if (d.mode === 'move') {
      updateTask(d.taskId, { start: addDaysISO(d.origStart, dxDays), end: addDaysISO(d.origEnd, dxDays) });
    } else if (d.mode === 'l') {
      const ns = addDaysISO(d.origStart, dxDays);
      updateTask(d.taskId, { start: diffDays(ns, d.origEnd) <= 0 ? ns : d.origEnd });
    } else {
      const ne = addDaysISO(d.origEnd, dxDays);
      updateTask(d.taskId, { end: diffDays(ne, d.origStart) >= 0 ? ne : d.origStart });
    }
  }

  function barPointerUp(e: RPointerEvent<SVGGElement>, task: Task) {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || d.mode !== 'move') return;
    const rect = svgRef.current!.getBoundingClientRect();
    const row = rowAtY(rows, e.clientY - rect.top);
    const gid = row?.type === 'task' ? row.task.groupId : row?.type === 'group' ? row.group.id : undefined;
    if (gid && gid !== task.groupId) updateTask(task.id, { groupId: gid });
  }

  function bgPointerDown(e: RPointerEvent<SVGSVGElement>) {
    const el = scrollRef.current;
    if (!el) return;
    panRef.current = { x0: e.clientX, y0: e.clientY, sl: el.scrollLeft, st: el.scrollTop, moved: false };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 同上
    }
  }

  function bgPointerMove(e: RPointerEvent<SVGSVGElement>) {
    const p = panRef.current;
    const el = scrollRef.current;
    if (!p || !el) return;
    const dx = e.clientX - p.x0;
    const dy = e.clientY - p.y0;
    if (Math.abs(dx) + Math.abs(dy) > 3) p.moved = true;
    el.scrollLeft = p.sl - dx;
    el.scrollTop = p.st - dy;
  }

  function bgPointerUp() {
    const p = panRef.current;
    panRef.current = null;
    if (p && !p.moved) select(null);
  }

  function doubleClick(e: RMouseEvent<SVGSVGElement>) {
    const rect = svgRef.current!.getBoundingClientRect();
    const row = rowAtY(rows, e.clientY - rect.top);
    const gid =
      row?.type === 'task' ? row.task.groupId : row?.type === 'group' ? row.group.id : groups[groups.length - 1]?.id;
    if (!gid) return;
    const task = addTask(gid, xToISO(e.clientX - rect.left, originISO, pxPerDay));
    select(task.id);
  }

  return (
    <svg
      ref={svgRef}
      className="chart"
      width={width}
      height={height}
      onPointerDown={bgPointerDown}
      onPointerMove={bgPointerMove}
      onPointerUp={bgPointerUp}
      onDoubleClick={doubleClick}
    >
      {rows.map((r) =>
        r.type === 'group' ? (
          <rect key={'g' + r.group.id} x={0} y={r.y} width={width} height={r.h} fill="#fafaf9" />
        ) : null,
      )}
      {header.weekends.map((w, i) => (
        <rect key={'w' + i} x={w.x} y={0} width={w.width} height={height} fill="#f4f4f5" />
      ))}
      {header.minor.map((s) => (
        <line key={'v' + s.start} x1={s.x} y1={0} x2={s.x} y2={height} stroke="#ececee" />
      ))}
      {rows.map((r) => (
        <line key={'h' + r.y} x1={0} y1={r.y + r.h} x2={width} y2={r.y + r.h} stroke="#f0f0f1" />
      ))}
      {todayX >= 0 && todayX <= width && (
        <line x1={todayX} y1={0} x2={todayX} y2={height} stroke="#e5484d" strokeWidth={1.5} />
      )}
      {rows.map((r) => {
        if (r.type !== 'task') return null;
        const t = r.task;
        const x = dateToX(t.start, originISO, pxPerDay);
        const w = taskDurationDays(t) * pxPerDay;
        const y = r.y + (TASK_H - BAR_H) / 2;
        const selected = t.id === selectedId;
        const inside = w >= 90;
        const label = t.name.length > 24 ? t.name.slice(0, 23) + '…' : t.name;
        return (
          <g
            key={t.id}
            className={'task-bar' + (selected ? ' selected' : '')}
            onPointerDown={(e) => barPointerDown(e, t)}
            onPointerMove={barPointerMove}
            onPointerUp={(e) => barPointerUp(e, t)}
            onDoubleClick={(e) => e.stopPropagation()}
          >
            <rect
              x={x}
              y={y}
              width={w}
              height={BAR_H}
              rx={(t.radius * BAR_H) / 2}
              fill={t.color}
              stroke={selected ? '#1c1c1c' : 'none'}
              strokeWidth={selected ? 1.5 : 0}
            />
            <text
              x={inside ? x + 10 : x + w + 8}
              y={y + BAR_H / 2}
              dominantBaseline="central"
              fontSize={12}
              fill={inside ? textOn(t.color) : '#6b6b6b'}
            >
              {label}
            </text>
            <rect className="handle" x={x} y={y} width={HANDLE} height={BAR_H} fill="transparent" />
            <rect className="handle" x={x + w - HANDLE} y={y} width={HANDLE} height={BAR_H} fill="transparent" />
            {selected && (
              <g className="grips" pointerEvents="none">
                <line x1={x + 3.5} y1={y + 7} x2={x + 3.5} y2={y + BAR_H - 7} />
                <line x1={x + w - 3.5} y1={y + 7} x2={x + w - 3.5} y2={y + BAR_H - 7} />
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}