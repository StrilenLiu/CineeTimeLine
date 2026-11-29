import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { buildHeader, clampPxPerDay, dateToX, diffDays, todayISO } from '@cinee/core';
import { useStore } from './store';
import { resolveTheme, useSettings, comboFromEvent } from './settings';
import { bodyHeight, buildRows, visibleTaskIds } from './rows';
import { exportJSON } from './export';
import { isTauri, listenCloseRequest } from './desktop';
import { log } from './logger';
import Toolbar from './components/Toolbar';
import type { ModalKind } from './components/Toolbar';
import TimeHeader from './components/TimeHeader';
import Sidebar from './components/Sidebar';
import Chart from './components/Chart';
import Inspector from './components/Inspector';
import SettingsModal from './components/SettingsModal';
import { ChangelogModal, HelpModal } from './components/InfoModals';
import { useT } from './i18n';

function isTyping(e: KeyboardEvent): boolean {
  const el = e.target as HTMLElement;
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable;
}

export default function App() {
  const project = useStore((s) => s.project);
  const setProjectName = useStore((s) => s.setProjectName);
  const beginBatch = useStore((s) => s.beginBatch);
  const endBatch = useStore((s) => s.endBatch);
  const originISO = useStore((s) => s.originISO);
  const pxPerDay = useStore((s) => s.pxPerDay);
  const lang = useSettings((s) => s.lang);
  const t = useT();
  const theme = useSettings((s) => s.theme);
  const rowHeight = useSettings((s) => s.rowHeight);
  const sidebarWidth = useSettings((s) => s.sidebarWidth);
  const projectNameAlign = useSettings((s) => s.projectNameAlign);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [modal, setModal] = useState<ModalKind | null>(null);

  const tRef = useRef(t);
  tRef.current = t;
  useEffect(() => {
    if (!isTauri()) return;
    let alive = true;
    let un: (() => void) | undefined;
    // 仅注册一次，避免随渲染反复卸载导致关闭提示漏触发
    void listenCloseRequest(() => {
      if (window.confirm(tRef.current('confirmExportBeforeClose'))) exportJSON(useStore.getState().project);
    }).then((u) => {
      if (alive) un = u;
      else u();
    });
    return () => {
      alive = false;
      un?.();
    };
  }, []);

  const rows = useMemo(() => buildRows(project, rowHeight), [project, rowHeight]);
  const totalDays = useMemo(() => {
    const maxEnd = project.tasks.reduce((m, t) => (diffDays(t.end, m) > 0 ? t.end : m), originISO);
    return Math.max(diffDays(maxEnd, originISO) + 45, Math.ceil(1600 / pxPerDay));
  }, [project.tasks, originISO, pxPerDay]);
  const header = useMemo(
    () => buildHeader(originISO, totalDays, pxPerDay, lang),
    [originISO, totalDays, pxPerDay, lang],
  );
  const totalWidth = totalDays * pxPerDay;
  const height = Math.max(bodyHeight(rows), 240);

  useEffect(() => {
    const apply = () => {
      document.documentElement.dataset.theme = resolveTheme(theme);
    };
    apply();
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [theme]);

  useEffect(() => {
    const onError = (e: ErrorEvent) => log(`页面错误：${e.message}`, 'error');
    const onRej = (e: PromiseRejectionEvent) => log(`未处理异常：${String(e.reason)}`, 'error');
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRej);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRej);
    };
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isTyping(e)) {
        e.preventDefault();
        setSpaceHeld(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceHeld(false);
    };
    const blur = () => setSpaceHeld(false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const st = useSettings.getState();
      if (st.listening) return; // 设置窗正在录入快捷键
      if (e.key === 'Escape' && modal) {
        setModal(null);
        return;
      }
      if (isTyping(e)) return;
      const combo = comboFromEvent(e);
      const b = st.bindings;
      const s = useStore.getState();
      if (combo === b.undo) {
        e.preventDefault();
        s.undo();
      } else if (combo === b.redo) {
        e.preventDefault();
        s.redo();
      } else if (combo === b.save) {
        e.preventDefault();
        exportJSON(s.project);
      } else if (combo === b.selectAll) {
        e.preventDefault();
        s.selectMany(visibleTaskIds(s.project));
      } else if (combo === b.delete) {
        if (s.selectedIds.length) {
          e.preventDefault();
          s.deleteTasks(s.selectedIds);
        }
      } else if (combo === b.deselect) {
        s.clearSelection();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const anchorToday = () => {
      const { originISO: o, pxPerDay: px } = useStore.getState();
      const sw = useSettings.getState().sidebarWidth;
      el.scrollLeft = Math.max(0, dateToX(todayISO(), o, px) - (el.clientWidth - sw) * 0.3);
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
      if (e.shiftKey && !e.ctrlKey && !e.metaKey) {
        // Shift + 滚轮：调整行高（与设置窗行高一致）
        e.preventDefault();
        const { rowHeight, set } = useSettings.getState();
        const next = Math.max(24, Math.min(64, rowHeight + (e.deltaY < 0 ? 1 : -1)));
        if (next !== rowHeight) set({ rowHeight: next });
        return;
      }
      if (!e.ctrlKey && !e.metaKey) return; // 普通滚轮保留滚动
      e.preventDefault();
      const { pxPerDay: px, setPxPerDay } = useStore.getState();
      const sw = useSettings.getState().sidebarWidth;
      const rect = el.getBoundingClientRect();
      const anchorDays = (e.clientX - rect.left + el.scrollLeft - sw) / px;
      const next = clampPxPerDay(px * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
      setPxPerDay(next);
      requestAnimationFrame(() => {
        el.scrollLeft = anchorDays * next - (e.clientX - rect.left - sw);
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  return (
    <div className="app" style={{ '--sidebar-w': `${sidebarWidth}px` } as CSSProperties}>
      <Toolbar scrollRef={scrollRef} onOpen={setModal} />
      <div className="main">
        <div className="grid-scroll" ref={scrollRef}>
          <div className="grid-inner" style={{ width: sidebarWidth + totalWidth }}>
            <div className="header-row">
              <div className="corner">
                <input
                  className="project-name corner-project"
                  value={project.name}
                  onChange={(e) => setProjectName(e.target.value)}
                  onFocus={() => beginBatch()}
                  onBlur={() => endBatch(true)}
                  title={t('name')}
                  style={{ textAlign: projectNameAlign }}
                />
                <span className="corner-label">{lang === 'zh' ? '任务 / 分组' : 'Tasks / Groups'}</span>
              </div>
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
                spaceHeld={spaceHeld}
              />
            </div>
          </div>
        </div>
        <Inspector />
      </div>
      {modal === 'settings' && <SettingsModal onClose={() => setModal(null)} />}
      {modal === 'help' && <HelpModal onClose={() => setModal(null)} />}
      {modal === 'changelog' && <ChangelogModal onClose={() => setModal(null)} />}
    </div>
  );
}