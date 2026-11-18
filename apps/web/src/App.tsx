import { useEffect, useMemo, useRef } from 'react';
import { buildHeader, clampPxPerDay, dateToX, diffDays, todayISO } from '@cinee/core';
import { useStore } from './store';
import { SIDEBAR_W, bodyHeight, buildRows } from './rows';
import Toolbar from './components/Toolbar';
import TimeHeader from './components/TimeHeader';
import Sidebar from './components/Sidebar';
import Chart from './components/Chart';
import Inspector from './components/Inspector';

export default function App() {
  const project = useStore((s) => s.project);
  const originISO = useStore((s) => s.originISO);
  const pxPerDay = useStore((s) => s.pxPerDay);
  const scrollRef = useRef<HTMLDivElement>(null);

  const rows = useMemo(() => buildRows(project), [project]);
  const totalDays = useMemo(() => {
    const maxEnd = project.tasks.reduce((m, t) => (diffDays(t.end, m) > 0 ? t.end : m), originISO);
    return Math.max(diffDays(maxEnd, originISO) + 45, Math.ceil(1600 / pxPerDay));
  }, [project.tasks, originISO, pxPerDay]);
  const header = useMemo(
    () => buildHeader(originISO, totalDays, pxPerDay),
    [originISO, totalDays, pxPerDay],
  );
  const totalWidth = totalDays * pxPerDay;
  const height = Math.max(bodyHeight(rows), 240);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const anchorToday = () => {
      const { originISO: o, pxPerDay: px } = useStore.getState();
      el.scrollLeft = Math.max(0, dateToX(todayISO(), o, px) - (el.clientWidth - SIDEBAR_W) * 0.3);
    };
    anchorToday();
    // 容器挂载初期可能仍在展开动画中，宽度稳定前持续锚定今天
    let settled = false;
    const ro = new ResizeObserver(() => {
      if (!settled) anchorToday();
    });
    ro.observe(el);
    const timer = setTimeout(() => {
      settled = true;
      ro.disconnect();
    }, 800);
    return () => {
      clearTimeout(timer);
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const { pxPerDay: px, setPxPerDay } = useStore.getState();
      const rect = el.getBoundingClientRect();
      const anchorDays = (e.clientX - rect.left + el.scrollLeft - SIDEBAR_W) / px;
      const next = clampPxPerDay(px * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
      setPxPerDay(next);
      requestAnimationFrame(() => {
        el.scrollLeft = anchorDays * next - (e.clientX - rect.left - SIDEBAR_W);
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const { selectedId, deleteTask, select } = useStore.getState();
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) deleteTask(selectedId);
      if (e.key === 'Escape') select(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="app">
      <Toolbar scrollRef={scrollRef} />
      <div className="main">
        <div className="grid-scroll" ref={scrollRef}>
          <div className="grid-inner" style={{ width: SIDEBAR_W + totalWidth }}>
            <div className="header-row">
              <div className="corner">任务 / 分组</div>
              <TimeHeader header={header} width={totalWidth} pxPerDay={pxPerDay} originISO={originISO} />
            </div>
            <div className="body-row">
              <Sidebar rows={rows} height={height} />
              <Chart
                rows={rows}
                header={header}
                width={totalWidth}
                height={height}
                scrollRef={scrollRef}
              />
            </div>
          </div>
        </div>
        <Inspector />
      </div>
    </div>
  );
}