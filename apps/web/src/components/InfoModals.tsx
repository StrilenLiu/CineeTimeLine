import type { Lang } from '@cinee/core';
import { useSettings } from '../settings';
import { useT } from '../i18n';
import { Modal } from './Modal';

const HELP_KEYS = [
  'scMove',
  'scResize',
  'scCreate',
  'scRename',
  'scMarquee',
  'scAddSelect',
  'scRangeSelect',
  'scPan',
  'scZoom',
  'scUndo',
  'scRedo',
  'scSave',
  'scSelectAll',
  'scDelete',
  'scDeselect',
] as const;

export function HelpModal({ onClose }: { onClose: () => void }) {
  const t = useT();
  return (
    <Modal title={t('helpTitle')} onClose={onClose} width={520}>
      <div className="sc-list">
        {HELP_KEYS.map((k) => (
          <div key={k} className="sc-item">
            {t(k)}
          </div>
        ))}
      </div>
    </Modal>
  );
}

const CHANGELOG: Record<Lang, { version: string; date: string; items: string[] }[]> = {
  zh: [
    {
      version: '0.2.0',
      date: '2026-11-19',
      items: [
        '多选：虚线框选、Shift 范围选、Ctrl 加选；多选参数混合编辑（不一致值颜色标记）',
        '撤销 / 重做按钮与 Ctrl+Z / Ctrl+Shift+Z',
        '任务条边框粗细与颜色可调',
        '行高缩放（设置窗滑杆），行分隔线开关',
        '侧栏与时间线分隔条左右拖动',
        '按时间自动排列：单击排序、双击保持，按钮随选择反映状态',
        '任务条上下拖动调整顺序（自动排列组会先提示）',
        '导出 PNG / JPG / PDF：按当前缩放导出全部任务范围',
        '中英文切换、深浅色主题（可跟随系统）',
        '设置窗：快捷键一览、日志查看与导出',
        '全新 SVG 图标与 Logo，左上角版本号',
        '空格 + 拖动平移时间轴，直接拖动改为框选',
      ],
    },
    {
      version: '0.1.0',
      date: '2026-11-18',
      items: ['首个 MVP：可缩放时间轴、任务条拖拽/拉伸、分组、颜色与圆角（方条→胶囊）、本地持久化、JSON 导入导出'],
    },
  ],
  en: [
    {
      version: '0.2.0',
      date: '2026-11-19',
      items: [
        'Multi-select: dashed box selection, Shift range, Ctrl add; mixed-value editing with color marks',
        'Undo / redo buttons and Ctrl+Z / Ctrl+Shift+Z',
        'Task bar border width and color',
        'Row height scaling (settings slider), row separator toggle',
        'Draggable divider between sidebar and timeline',
        'Auto sort by time: click to sort, double-click to keep; button reflects selection',
        'Vertical drag to reorder tasks (auto-sorted groups prompt first)',
        'Export PNG / JPG / PDF of the full task range at current zoom',
        'Chinese / English UI, light / dark / system theme',
        'Settings dialog: shortcut list, log viewer and export',
        'New SVG icons and logo, version badge',
        'Space + drag to pan; plain drag now box-selects',
      ],
    },
    {
      version: '0.1.0',
      date: '2026-11-18',
      items: ['First MVP: zoomable timeline, drag/resize bars, groups, colors and corner radius, local persistence, JSON import/export'],
    },
  ],
};

export function ChangelogModal({ onClose }: { onClose: () => void }) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  return (
    <Modal title={t('changelogTitle')} onClose={onClose} width={560}>
      <div className="changelog">
        {CHANGELOG[lang].map((rel) => (
          <section key={rel.version}>
            <h3>
              v{rel.version} <span className="rel-date">{rel.date}</span>
            </h3>
            <ul>
              {rel.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  );
}