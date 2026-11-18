import { useRef } from 'react';
import type { RefObject } from 'react';
import { TIER_LABEL_ZH, clampPxPerDay, dateToX, tierForPxPerDay, todayISO } from '@cinee/core';
import type { Project } from '@cinee/core';
import { useStore } from '../store';
import { SIDEBAR_W } from '../rows';

export default function Toolbar({ scrollRef }: { scrollRef: RefObject<HTMLDivElement | null> }) {
  const projectName = useStore((s) => s.project.name);
  const pxPerDay = useStore((s) => s.pxPerDay);
  const setPxPerDay = useStore((s) => s.setPxPerDay);
  const setProjectName = useStore((s) => s.setProjectName);
  const replaceProject = useStore((s) => s.replaceProject);
  const fileRef = useRef<HTMLInputElement>(null);

  const zoomBy = (factor: number) => {
    const next = clampPxPerDay(pxPerDay * factor);
    const el = scrollRef.current;
    if (!el) {
      setPxPerDay(next);
      return;
    }
    const anchorDays = (el.scrollLeft + el.clientWidth / 2 - SIDEBAR_W) / pxPerDay;
    setPxPerDay(next);
    requestAnimationFrame(() => {
      el.scrollLeft = anchorDays * next - (el.clientWidth / 2 - SIDEBAR_W);
    });
  };

  const goToday = () => {
    const el = scrollRef.current;
    if (!el) return;
    const { originISO, pxPerDay: px } = useStore.getState();
    el.scrollLeft = Math.max(
      0,
      dateToX(todayISO(), originISO, px) - (el.clientWidth - SIDEBAR_W) * 0.3,
    );
  };

  const exportJSON = () => {
    const { project } = useStore.getState();
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${project.name || 'cinee'}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJSON = async (file: File) => {
    try {
      const p = JSON.parse(await file.text()) as Project;
      if (!Array.isArray(p.groups) || !Array.isArray(p.tasks)) throw new Error('bad shape');
      replaceProject(p);
    } catch {
      window.alert('导入失败：不是有效的 CineeTimeline 项目文件');
    }
  };

  return (
    <header className="toolbar">
      <div className="brand">
        <span className="logo" />
        <span className="app-name">CineeTimeline</span>
        <input
          className="project-name"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          title="项目名称"
        />
      </div>
      <div className="actions">
        <span className="tier-badge">{TIER_LABEL_ZH[tierForPxPerDay(pxPerDay)]}视图</span>
        <button onClick={() => zoomBy(1 / 1.4)} title="缩小">−</button>
        <button onClick={() => zoomBy(1.4)} title="放大">+</button>
        <button onClick={goToday}>今天</button>
        <button onClick={exportJSON}>导出</button>
        <button onClick={() => fileRef.current?.click()}>导入</button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importJSON(f);
            e.target.value = '';
          }}
        />
      </div>
    </header>
  );
}