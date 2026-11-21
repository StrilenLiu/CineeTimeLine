import { BORDER_PRESETS, resolveBorderColor, TASK_COLORS, taskDurationDays } from '@cinee/core';
import type { FillType, GradDir, Task } from '@cinee/core';
import { useStore } from '../store';
import { resolveTheme, useSettings } from '../settings';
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
  const theme = resolveTheme(useSettings((s) => s.theme));
  const t = useT();

  const selected = allTasks.filter((task) => selectedIds.includes(task.id));
  if (!selected.length) return null;

  const first = selected[0];
  const ids = selected.map((task) => task.id);
  const multi = selected.length > 1;
  const isMixed = (get: (task: Task) => unknown) => selected.some((task) => get(task) !== get(first));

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
      {sameDuration && <div className="hint">{t('daysTotal', taskDurationDays(first))}</div>}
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
            value={resolveBorderColor(first, theme)}
            title={t('border')}
            {...batch}
            onChange={(e) => patch({ borderColor: e.target.value })}
          />
        </div>
        <div className="swatches border-presets">
          {BORDER_PRESETS.map((c) => (
            <button
              key={c}
              className={'swatch' + (first.borderColor === c && first.borderWidth > 0 ? ' active' : '')}
              style={{ background: c }}
              title={c}
              onClick={() => patch({ borderColor: c, borderWidth: Math.max(1, first.borderWidth) })}
            />
          ))}
          <button
            className={'swatch preset-dark' + (first.borderColor === 'auto' && first.borderWidth > 0 ? ' active' : '')}
            style={{ background: resolveBorderColor(first, theme) }}
            title={t('borderDarker')}
            onClick={() => patch({ borderColor: 'auto', borderWidth: Math.max(1, first.borderWidth) })}
          />
          <button
            className={'swatch preset-none' + (first.borderWidth === 0 ? ' active' : '')}
            title={t('borderNone')}
            onClick={() => patch({ borderWidth: 0 })}
          />
        </div>
      </div>
      <div className="field">
        <span>{t('fill')}</span>
        <select
          className={m(isMixed((x) => x.fill.type))}
          value={first.fill.type}
          onChange={(e) => patch({ fill: { ...first.fill, type: e.target.value as FillType } })}
        >
          <option value="solid">{t('fillSolid')}</option>
          <option value="gradient">{t('fillGradient')}</option>
          <option value="frosted">{t('fillFrosted')}</option>
          <option value="refract">{t('fillRefract')}</option>
          <option value="aqua">{t('fillAqua')}</option>
          <option value="liquid">{t('fillLiquid')}</option>
        </select>
        {first.fill.type === 'gradient' && (
          <>
            <div className="border-row">
              <label className="border-width">
                {t('gradDir')}
                <select
                  className={m(isMixed((x) => x.fill.dir))}
                  value={first.fill.dir}
                  onChange={(e) => patch({ fill: { ...first.fill, dir: e.target.value as GradDir } })}
                >
                  <option value="lr">{t('dirLR')}</option>
                  <option value="tb">{t('dirTB')}</option>
                  <option value="d1">{t('dirD1')}</option>
                  <option value="d2">{t('dirD2')}</option>
                </select>
              </label>
              <input
                type="color"
                className={m(isMixed((x) => x.fill.color2))}
                value={first.fill.color2}
                title={t('gradColor2')}
                {...batch}
                onChange={(e) => patch({ fill: { ...first.fill, color2: e.target.value } })}
              />
            </div>
          </>
        )}
      </div>
      <div className="field">
        <span>{t('opacity')}</span>
        <div className="radius-row">
          <input
            type="range"
            min={5}
            max={100}
            value={Math.round(first.opacity * 100)}
            {...batch}
            onChange={(e) => patch({ opacity: Number(e.target.value) / 100 })}
          />
          <span className="radius-num">
            <input
              type="number"
              min={5}
              max={100}
              className={m(isMixed((x) => x.opacity))}
              value={Math.round(first.opacity * 100)}
              {...batch}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) patch({ opacity: Math.min(100, Math.max(5, v)) / 100 });
              }}
            />
            %
          </span>
        </div>
      </div>
      <button className="delete" onClick={() => deleteTasks(ids)}>
        <Icon name="trash" size={14} /> {t('deleteTasks')}
      </button>
    </aside>
  );
}