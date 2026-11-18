import { TASK_COLORS, taskDurationDays } from '@cinee/core';
import type { Task } from '@cinee/core';
import { useStore } from '../store';
import { useT } from '../i18n';
import { Icon } from './Icon';

export default function Inspector() {
  const selectedIds = useStore((s) => s.selectedIds);
  const allTasks = useStore((s) => s.project.tasks);
  const groups = useStore((s) => s.project.groups);
  const updateTasks = useStore((s) => s.updateTasks);
  const deleteTasks = useStore((s) => s.deleteTasks);
  const beginBatch = useStore((s) => s.beginBatch);
  const endBatch = useStore((s) => s.endBatch);
  const t = useT();

  const selected = allTasks.filter((task) => selectedIds.includes(task.id));
  if (!selected.length) return null;

  const first = selected[0];
  const ids = selected.map((task) => task.id);
  const multi = selected.length > 1;
  const isMixed = (get: (task: Task) => unknown) => selected.some((task) => get(task) !== get(first));
  const anyMixed =
    isMixed((x) => x.name) ||
    isMixed((x) => x.groupId) ||
    isMixed((x) => x.start) ||
    isMixed((x) => x.end) ||
    isMixed((x) => x.color) ||
    isMixed((x) => x.radius) ||
    isMixed((x) => x.borderWidth) ||
    isMixed((x) => x.borderColor);

  const patch = (p: Partial<Task>) => updateTasks(ids, p);
  const batch = {
    onFocus: () => beginBatch(),
    onBlur: () => endBatch(true),
    onPointerDown: () => beginBatch(),
    onPointerUp: () => endBatch(true),
  };
  const m = (flag: boolean) => (flag ? ' mixed' : '');
  const radiusPct = Math.round(first.radius * 100);
  const sameDuration = !isMixed(taskDurationDays);

  return (
    <aside className="inspector">
      <h3>
        {t('task')}
        {multi && <span className="sel-count">{t('selectedN', selected.length)}</span>}
      </h3>
      {anyMixed && <div className="mixed-hint">{t('mixedHint')}</div>}
      <label className="field">
        <span>{t('name')}</span>
        <input
          className={m(isMixed((x) => x.name))}
          value={first.name}
          {...batch}
          onChange={(e) => patch({ name: e.target.value })}
        />
      </label>
      <label className="field">
        <span>{t('group')}</span>
        <select
          className={m(isMixed((x) => x.groupId))}
          value={first.groupId}
          onChange={(e) => patch({ groupId: e.target.value })}
        >
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      <div className="field-row">
        <label className="field">
          <span>{t('start')}</span>
          <input
            type="date"
            className={m(isMixed((x) => x.start))}
            value={first.start}
            {...batch}
            onChange={(e) => e.target.value && patch({ start: e.target.value })}
          />
        </label>
        <label className="field">
          <span>{t('end')}</span>
          <input
            type="date"
            className={m(isMixed((x) => x.end))}
            value={first.end}
            {...batch}
            onChange={(e) => e.target.value && patch({ end: e.target.value })}
          />
        </label>
      </div>
      <div className="hint">{sameDuration ? t('daysTotal', taskDurationDays(first)) : '—'}</div>
      <div className="field">
        <span>{t('color')}</span>
        <div className="swatches">
          {TASK_COLORS.map((c) => (
            <button
              key={c}
              className={'swatch' + (!isMixed((x) => x.color) && first.color === c ? ' active' : '')}
              style={{ background: c }}
              title={c}
              onClick={() => patch({ color: c })}
            />
          ))}
          <input
            type="color"
            className={m(isMixed((x) => x.color))}
            value={first.color}
            title={t('customColor')}
            {...batch}
            onChange={(e) => patch({ color: e.target.value })}
          />
        </div>
      </div>
      <div className="field">
        <span>{t('radius')}</span>
        <div className="radius-row">
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={radiusPct}
            {...batch}
            onChange={(e) => patch({ radius: Number(e.target.value) / 100 })}
          />
          <span className="radius-num">
            <input
              type="number"
              min={0}
              max={100}
              className={m(isMixed((x) => x.radius))}
              value={radiusPct}
              {...batch}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) patch({ radius: Math.min(100, Math.max(0, v)) / 100 });
              }}
            />
            %
          </span>
        </div>
        <div className="ticks">
          {Array.from({ length: 11 }, (_, i) => (
            <span key={i} />
          ))}
        </div>
        <div className="radius-preview">
          <div style={{ background: first.color, borderRadius: first.radius * 12 }} />
        </div>
        <div className="range-labels">
          <span>{t('square')}</span>
          <span>{t('capsule')}</span>
        </div>
      </div>
      <div className="field">
        <span>{t('border')}</span>
        <div className="border-row">
          <label className="border-width">
            {t('borderWidth')}
            <input
              type="number"
              min={0}
              max={8}
              step={0.5}
              className={m(isMixed((x) => x.borderWidth))}
              value={first.borderWidth}
              {...batch}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) patch({ borderWidth: Math.min(8, Math.max(0, v)) });
              }}
            />
            px
          </label>
          <input
            type="color"
            className={m(isMixed((x) => x.borderColor))}
            value={first.borderColor}
            title={t('border')}
            {...batch}
            onChange={(e) => patch({ borderColor: e.target.value })}
          />
        </div>
      </div>
      <button className="delete" onClick={() => deleteTasks(ids)}>
        <Icon name="trash" size={14} /> {t('deleteTasks')}
      </button>
    </aside>
  );
}