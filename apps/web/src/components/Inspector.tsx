import { TASK_COLORS, taskDurationDays } from '@cinee/core';
import { useStore } from '../store';

export default function Inspector() {
  const task = useStore((s) => s.project.tasks.find((t) => t.id === s.selectedId));
  const groups = useStore((s) => s.project.groups);
  const updateTask = useStore((s) => s.updateTask);
  const deleteTask = useStore((s) => s.deleteTask);

  if (!task) return null;

  return (
    <aside className="inspector">
      <h3>任务</h3>
      <label className="field">
        <span>名称</span>
        <input value={task.name} onChange={(e) => updateTask(task.id, { name: e.target.value })} />
      </label>
      <label className="field">
        <span>分组</span>
        <select value={task.groupId} onChange={(e) => updateTask(task.id, { groupId: e.target.value })}>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      <div className="field-row">
        <label className="field">
          <span>开始</span>
          <input
            type="date"
            value={task.start}
            onChange={(e) => e.target.value && updateTask(task.id, { start: e.target.value })}
          />
        </label>
        <label className="field">
          <span>结束</span>
          <input
            type="date"
            value={task.end}
            onChange={(e) => e.target.value && updateTask(task.id, { end: e.target.value })}
          />
        </label>
      </div>
      <div className="hint">共 {taskDurationDays(task)} 天</div>
      <div className="field">
        <span>颜色</span>
        <div className="swatches">
          {TASK_COLORS.map((c) => (
            <button
              key={c}
              className={'swatch' + (task.color === c ? ' active' : '')}
              style={{ background: c }}
              title={c}
              onClick={() => updateTask(task.id, { color: c })}
            />
          ))}
          <input
            type="color"
            value={task.color}
            title="自定义颜色"
            onChange={(e) => updateTask(task.id, { color: e.target.value })}
          />
        </div>
      </div>
      <div className="field">
        <span>圆角</span>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(task.radius * 100)}
          onChange={(e) => updateTask(task.id, { radius: Number(e.target.value) / 100 })}
        />
        <div className="radius-preview">
          <div style={{ background: task.color, borderRadius: task.radius * 12 }} />
        </div>
        <div className="range-labels">
          <span>方条</span>
          <span>胶囊</span>
        </div>
      </div>
      <button className="delete" onClick={() => deleteTask(task.id)}>
        删除任务
      </button>
    </aside>
  );
}