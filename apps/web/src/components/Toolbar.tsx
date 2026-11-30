import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { DEFAULT_FILL, TIER_LABEL, TIER_PRESET_PX, clampPxPerDay, dateToX, tierForPxPerDay, todayISO } from '@cinee/core';
import type { Tier } from '@cinee/core';
import type { Project } from '@cinee/core';
import { useStore } from '../store';
import { resolveTheme, useSettings } from '../settings';
import { useT } from '../i18n';
import { exportChart, exportJSON } from '../export';
import { exportFileName } from '../filename';
import { isTauri, openTextFile, saveTextFile } from '../desktop';
import { log } from '../logger';
import { Icon } from './Icon';
import { Modal, Switch } from './Modal';

export type ModalKind = 'settings' | 'help' | 'changelog';

interface Props {
  scrollRef: RefObject<HTMLDivElement | null>;
  onOpen: (m: ModalKind) => void;
}

export default function Toolbar({ scrollRef, onOpen }: Props) {
  const pxPerDay = useStore((s) => s.pxPerDay);
  const canUndo = useStore((s) => s.past.length > 0);
  const canRedo = useStore((s) => s.future.length > 0);
  const groups = useStore((s) => s.project.groups);
  const tasks = useStore((s) => s.project.tasks);
  const selectedIds = useStore((s) => s.selectedIds);
  const setPxPerDay = useStore((s) => s.setPxPerDay);
  const replaceProject = useStore((s) => s.replaceProject);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const setAutoSort = useStore((s) => s.setAutoSort);
  const sortGroupsOnce = useStore((s) => s.sortGroupsOnce);
  const lang = useSettings((s) => s.lang);
  const rowHeight = useSettings((s) => s.rowHeight);
  const setSettings = useSettings((s) => s.set);
  const t = useT();

  const [exportOpen, setExportOpen] = useState(false);
  const [exportFmt, setExportFmt] = useState<'png' | 'jpg' | 'pdf' | null>(null);
  const [showToday, setShowToday] = useState(false);
  const [exportDpi, setExportDpi] = useState(600);
  const [exportScope, setExportScope] = useState<'all' | 'selected'>('all');
  const [exportCollapsed, setExportCollapsed] = useState(true);
  const exportRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const sortTimer = useRef<number | undefined>(undefined);

  const onSortClick = () => {
    if (sortTimer.current !== undefined) {
      // 双击：切换持久自动排序
      window.clearTimeout(sortTimer.current);
      sortTimer.current = undefined;
      setAutoSort(sortGids, !sortPressed);
    } else {
      // 单击：一次性排序，不改自动排序标志
      sortTimer.current = window.setTimeout(() => {
        sortTimer.current = undefined;
        sortGroupsOnce(sortGids);
      }, 250);
    }
  };

  useEffect(() => {
    if (!exportOpen) return;
    const close = (e: PointerEvent) => {
      if (!exportRef.current?.contains(e.target as Node)) setExportOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [exportOpen]);

  const sortGids = selectedIds.length
    ? [
        ...new Set(
          selectedIds
            .map((id) => tasks.find((task) => task.id === id)?.groupId)
            .filter((g): g is string => !!g),
        ),
      ]
    : groups.map((g) => g.id);
  const sortPressed = sortGids.length > 0 && sortGids.every((gid) => groups.find((g) => g.id === gid)?.autoSort);

  const zoomBy = (factor: number) => {
    const next = clampPxPerDay(pxPerDay * factor);
    const el = scrollRef.current;
    const sw = useSettings.getState().sidebarWidth;
    if (!el) {
      setPxPerDay(next);
      return;
    }
    const anchorDays = (el.scrollLeft + el.clientWidth / 2 - sw) / pxPerDay;
    setPxPerDay(next);
    requestAnimationFrame(() => {
      el.scrollLeft = anchorDays * next - (el.clientWidth / 2 - sw);
    });
  };

  const goToday = () => {
    const el = scrollRef.current;
    if (!el) return;
    const { originISO, pxPerDay: px } = useStore.getState();
    const sw = useSettings.getState().sidebarWidth;
    el.scrollLeft = Math.max(0, dateToX(todayISO(), originISO, px) - (el.clientWidth - sw) * 0.3);
  };

  const doExport = async (format: 'png' | 'jpg' | 'pdf' | 'json') => {
    setExportOpen(false);
    const { project } = useStore.getState();
    const s = useSettings.getState();
    if (format !== 'json' && exportScope === 'selected' && selectedIds.length === 0) {
      window.alert(t('noSelectionExport'));
      return;
    }
    try {
      if (format === 'json') {
        const handled = await saveTextFile(exportFileName(project.name || 'Cinee Project', 'json'), JSON.stringify(project, null, 2));
        if (!handled) exportJSON(project);
      } else {
        await exportChart(project, format, {
          pxPerDay,
          rowHeight: s.rowHeight,
          sidebarWidth: s.sidebarWidth,
          lang: s.lang,
          theme: resolveTheme(s.theme),
          showRowLines: s.showRowLines,
          showToday,
          nameAlign: s.projectNameAlign,
          dpi: exportDpi,
          scope: exportScope,
          selectedIds,
          includeCollapsed: exportCollapsed,
          showWeekday: s.showWeekday,
          dateFormat: s.dateFormat,
        });
      }
    } catch (err) {
      log(`导出失败：${String(err)}`, 'error');
      window.alert(t('exportFailed'));
    }
  };

  const applyImportText = (text: string) => {
    try {
      const p = JSON.parse(text) as Project;
      if (!Array.isArray(p.groups) || !Array.isArray(p.tasks)) throw new Error('bad shape');
      p.groups = p.groups.map((g) => ({ ...g, autoSort: g.autoSort ?? false }));
      p.tasks = p.tasks.map((task) => ({
        ...task,
        borderWidth: task.borderWidth ?? 0,
        borderColor: task.borderColor ?? 'auto',
        fill: task.fill ?? { ...DEFAULT_FILL },
        opacity: task.opacity ?? 1,
      }));
      if (window.confirm(t('confirmExportBeforeImport'))) {
        exportJSON(useStore.getState().project);
      } else {
        return;
      }
      replaceProject(p);
    } catch {
      window.alert(t('importFailed'));
    }
  };

  const importJSON = async (file: File) => applyImportText(await file.text());

  const onImportClick = () => {
    if (isTauri()) {
      void openTextFile().then((text) => {
        if (text) applyImportText(text);
      });
    } else {
      fileRef.current?.click();
    }
  };

  const onClear = () => {
    if (window.confirm(t('confirmClearSave'))) {
      exportJSON(useStore.getState().project);
      useStore.getState().resetProject();
    }
  };

  return (
    <>
    <header className="toolbar">
      <div className="brand">
        <span className="app-name">
          Cinee<span className="tl">TimeLine</span>
          {lang === 'zh' ? ' 妙轴' : ''}
        </span>
      </div>
      <div className="actions">
        <button className="tbtn" disabled={!canUndo} title={t('undo')} onClick={undo}>
          <Icon name="undo" />
        </button>
        <button className="tbtn" disabled={!canRedo} title={t('redo')} onClick={redo}>
          <Icon name="redo" />
        </button>
        <span className="sep" />
        <button
          className={'tbtn toggle' + (sortPressed ? ' pressed' : '')}
          title={t('autoSortHint')}
          onClick={onSortClick}
        >
          <Icon name="sort" />
        </button>
        <span className="sep" />
        <button className="tbtn" title={t('zoomOut')} onClick={() => zoomBy(1 / 1.4)}>
          <Icon name="minus" />
        </button>
        <select
          className="tier-select"
          title={t('viewTierHint')}
          value={tierForPxPerDay(pxPerDay)}
          onChange={(e) => setPxPerDay(TIER_PRESET_PX[e.target.value as Tier])}
        >
          {(Object.keys(TIER_PRESET_PX) as Tier[]).map((k) => (
            <option key={k} value={k}>
              {TIER_LABEL[lang][k]}
              {t('viewSuffix')}
            </option>
          ))}
        </select>
        <button className="tbtn" title={t('zoomIn')} onClick={() => zoomBy(1.4)}>
          <Icon name="plus" />
        </button>
        <button className="tbtn" onClick={goToday}>
          <Icon name="calendar" /> {t('today')}
        </button>
        <input
          className="rowheight-input"
          type="number"
          min={24}
          max={64}
          value={rowHeight}
          title={t('rowHeightInputHint')}
          onChange={(e) => setSettings({ rowHeight: Math.max(24, Math.min(64, Number(e.target.value) || 32)) })}
        />
        <span className="rowheight-unit">px</span>
        <button className="tbtn" title={t('rowHeightDefaultHint')} onClick={() => setSettings({ rowHeight: 32 })}>
          {t('default')}
        </button>
        <span className="sep" />
        <div className="export-wrap" ref={exportRef}>
          <button className="tbtn" onClick={() => setExportOpen((v) => !v)}>
            <Icon name="download" /> {t('export')} ▾
          </button>
          {exportOpen && (
            <div className="menu">
              <button onClick={() => { setExportOpen(false); setExportFmt('png'); }}>{t('exportPNG')}</button>
              <button onClick={() => { setExportOpen(false); setExportFmt('jpg'); }}>{t('exportJPG')}</button>
              <button onClick={() => { setExportOpen(false); setExportFmt('pdf'); }}>{t('exportPDF')}</button>
              <button onClick={() => void doExport('json')}>{t('exportJSON')}</button>
            </div>
          )}
        </div>
        <button className="tbtn" title={t('import')} onClick={onImportClick}>
          <Icon name="upload" />
        </button>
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
        <span className="sep" />
        <button className="tbtn" title={t('clear')} onClick={onClear}>
          <Icon name="trash" /> {t('clear')}
        </button>
        <button className="tbtn" title={t('help')} onClick={() => onOpen('help')}>
          <Icon name="help" />
        </button>
        <button className="tbtn" title={t('changelog')} onClick={() => onOpen('changelog')}>
          <Icon name="history" />
        </button>
        <button className="tbtn" title={t('settings')} onClick={() => onOpen('settings')}>
          <Icon name="gear" />
        </button>
      </div>
    </header>
    {exportFmt && (
      <Modal title={t('exportOptions')} onClose={() => setExportFmt(null)} width={380}>
        <div className="srow">
          <span>{t('showTodayLine')}</span>
          <Switch on={showToday} onChange={setShowToday} />
        </div>
        <label className="srow">
          <span>{t('exportDpi')}</span>
          <input
            className="dpi-input"
            type="number"
            min={36}
            max={600}
            step={1}
            value={exportDpi}
            onChange={(e) => setExportDpi(Math.max(36, Math.min(600, Number(e.target.value) || 72)))}
            title={t('dpiHint')}
          />
        </label>
        <label className="srow">
          <span>{t('exportScope')}</span>
          <select value={exportScope} onChange={(e) => setExportScope(e.target.value as 'all' | 'selected')}>
            <option value="all">{t('scopeAll')}</option>
            <option value="selected">{t('scopeSelected')}</option>
          </select>
        </label>
        <div className="srow">
          <span>{t('exportCollapsed')}</span>
          <Switch on={exportCollapsed} onChange={setExportCollapsed} />
        </div>
        <div className="modal-actions">
          <button className="tbtn" onClick={() => setExportFmt(null)}>{t('cancel')}</button>
          <button
            className="tbtn primary"
            onClick={() => {
              const f = exportFmt;
              setExportFmt(null);
              void doExport(f);
            }}
          >
            <Icon name="download" size={14} /> {t('confirmExport')}
          </button>
        </div>
      </Modal>
    )}
    </>
  );
}