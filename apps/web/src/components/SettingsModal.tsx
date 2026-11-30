import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Lang } from '@cinee/core';
import { DEFAULT_BINDINGS, comboFromEvent, useSettings } from '../settings';
import type { BindingAction, Theme } from '../settings';
import { useT } from '../i18n';
import { clearLogs, exportLogs, getLogs, subscribeLogs } from '../logger';
import { Modal, Switch } from './Modal';
import { Icon } from './Icon';

const SC_LABEL: Record<BindingAction, 'scUndo' | 'scRedo' | 'scSave' | 'scSelectAll' | 'scDelete' | 'scDeselect'> = {
  undo: 'scUndo',
  redo: 'scRedo',
  save: 'scSave',
  selectAll: 'scSelectAll',
  delete: 'scDelete',
  deselect: 'scDeselect',
};

export default function SettingsModal({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<'general' | 'shortcuts' | 'logs'>('general');
  const s = useSettings();
  const t = useT();
  const logs = useSyncExternalStore(subscribeLogs, getLogs);

  useEffect(() => {
    if (!s.listening) return;
    const action = s.listening;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;
      const combo = comboFromEvent(e);
      useSettings.getState().set({ bindings: { ...useSettings.getState().bindings, [action]: combo } });
      useSettings.getState().setListening(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [s.listening]);

  return (
    <Modal title={t('settingsTitle')} onClose={onClose} width={560}>
      <div className="tabs">
        {(['general', 'shortcuts', 'logs'] as const).map((k) => (
          <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>
            {t(k)}
          </button>
        ))}
      </div>
      {tab === 'general' && (
        <div className="settings-grid">
          <label className="srow">
            <span>{t('language')}</span>
            <select value={s.lang} onChange={(e) => s.set({ lang: e.target.value as Lang })}>
              <option value="zh">中文</option>
              <option value="en">English</option>
            </select>
          </label>
          <label className="srow">
            <span>{t('theme')}</span>
            <select value={s.theme} onChange={(e) => s.set({ theme: e.target.value as Theme })}>
              <option value="light">{t('themeLight')}</option>
              <option value="dark">{t('themeDark')}</option>
              <option value="system">{t('themeSystem')}</option>
            </select>
          </label>
          <div className="srow">
            <span>{t('rowHeight')}</span>
            <div className="srow-ctl">
              <input
                type="range"
                min={24}
                max={64}
                value={s.rowHeight}
                onChange={(e) => s.set({ rowHeight: Number(e.target.value) })}
              />
              <span className="num">{s.rowHeight}px</span>
            </div>
          </div>
          <div className="srow">
            <span>{t('rowLines')}</span>
            <Switch on={s.showRowLines} onChange={(v) => s.set({ showRowLines: v })} />
          </div>
          <div className="srow">
            <span>{t('dragSnap')}</span>
            <Switch on={s.dragSnap} onChange={(v) => s.set({ dragSnap: v })} />
          </div>
          <label className="srow">
            <span>{t('projectNameAlign')}</span>
            <select
              value={s.projectNameAlign}
              onChange={(e) => s.set({ projectNameAlign: e.target.value as 'left' | 'center' | 'right' })}
            >
              <option value="left">{t('alignLeft')}</option>
              <option value="center">{t('alignCenter')}</option>
              <option value="right">{t('alignRight')}</option>
            </select>
          </label>
          <div className="srow">
            <span>{t('showWeekday')}</span>
            <Switch on={s.showWeekday} onChange={(v) => s.set({ showWeekday: v })} />
          </div>
          <label className="srow">
            <span>{t('dateFormat')}</span>
            <select
              value={s.dateFormat}
              onChange={(e) => s.set({ dateFormat: e.target.value as 'long' | 'iso' | 'short' })}
            >
              <option value="long">{t('dateFmtLong')}</option>
              <option value="iso">{t('dateFmtIso')}</option>
              <option value="short">{t('dateFmtShort')}</option>
            </select>
          </label>
        </div>
      )}
      {tab === 'shortcuts' && (
        <div className="bindings">
          <div className="logs-actions">
            <button className="tbtn" onClick={() => s.set({ bindings: { ...DEFAULT_BINDINGS } })}>
              <Icon name="undo" size={14} /> {t('resetDefaults')}
            </button>
          </div>
          {(Object.keys(DEFAULT_BINDINGS) as BindingAction[]).map((a) => (
            <div key={a} className="bind-row">
              <span className="bind-label">{t(SC_LABEL[a])}</span>
              <button
                className={'bind-key' + (s.listening === a ? ' listening' : '')}
                onClick={() => s.setListening(s.listening === a ? null : a)}
              >
                {s.listening === a ? t('pressKeys') : s.bindings[a]}
              </button>
              <button
                className="tbtn"
                title={t('resetDefaults')}
                onClick={() => s.set({ bindings: { ...s.bindings, [a]: DEFAULT_BINDINGS[a] } })}
              >
                <Icon name="undo" size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
      {tab === 'logs' && (
        <div className="logs">
          <div className="logs-actions">
            <button className="tbtn" onClick={exportLogs}>
              <Icon name="download" size={14} /> {t('exportLogs')}
            </button>
            <button className="tbtn" onClick={clearLogs}>
              <Icon name="trash" size={14} /> {t('clearLogs')}
            </button>
          </div>
          <div className="log-list">
            {logs.length === 0 ? (
              <div className="empty">{t('noLogs')}</div>
            ) : (
              [...logs].reverse().map((e, i) => (
                <div key={i} className={'log-line ' + e.level}>
                  <span className="log-time">{e.time}</span>
                  <span>{e.msg}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}