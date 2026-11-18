import { useState, useSyncExternalStore } from 'react';
import type { Lang } from '@cinee/core';
import { useSettings } from '../settings';
import type { Theme } from '../settings';
import { useT } from '../i18n';
import { clearLogs, exportLogs, getLogs, subscribeLogs } from '../logger';
import { Modal, Switch } from './Modal';
import { Icon } from './Icon';

const KEYBOARD_KEYS = ['scUndo', 'scRedo', 'scSave', 'scSelectAll', 'scDelete', 'scDeselect', 'scZoom'] as const;

export default function SettingsModal({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<'general' | 'shortcuts' | 'logs'>('general');
  const s = useSettings();
  const t = useT();
  const logs = useSyncExternalStore(subscribeLogs, getLogs);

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
        </div>
      )}
      {tab === 'shortcuts' && (
        <div className="sc-list">
          {KEYBOARD_KEYS.map((k) => (
            <div key={k} className="sc-item">
              {t(k)}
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