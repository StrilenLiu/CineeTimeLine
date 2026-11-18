import { useState } from 'react';
import { useStore } from '../store';
import { GROUP_H, TASK_H } from '../rows';
import type { Row } from '../rows';

function InlineEdit({
  value,
  onCommit,
  className,
}: {
  value: string;
  onCommit: (v: string) => void;
  className?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  if (!editing) {
    return (
      <span
        className={className}
        title="双击重命名"
        onDoubleClick={(e) => {
          e.stopPropagation();
          setDraft(value);
          setEditing(true);
        }}
      >
        {value}
      </span>
    );
  }
  return (
    <input
      className={`inline-edit ${className ?? ''}`}
      autoFocus
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        onCommit(draft.trim() || value);
        setEditing(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        if (e.key === 'Escape') setEditing(false);
      }}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    />
  );
}

export default function Sidebar({ rows, height }: { rows: Row[]; height: number }) {
  const selectedId = useStore((s) => s.selectedId);
  const select = useStore((s) => s.select);
  const addTask = useStore((s) => s.addTask);
  const addGroup = useStore((s) => s.addGroup);
  const renameGroup = useStore((s) => s.renameGroup);
  const toggleGroup = useStore((s) => s.toggleGroup);
  const deleteGroup = useStore((s) => s.deleteGroup);
  const updateTask = useStore((s) => s.updateTask);

  const taskCount = (gid: string) =>
    useStore.getState().project.tasks.filter((t) => t.groupId === gid).length;

  return (
    <div className="sidebar" style={{ height }}>
      {rows.map((r) =>
        r.type === 'group' ? (
          <div key={r.group.id} className="side-group" style={{ height: GROUP_H }}>
            <button className="chevron" onClick={() => toggleGroup(r.group.id)}>
              {r.group.collapsed ? '▸' : '▾'}
            </button>
            <InlineEdit
              className="group-name"
              value={r.group.name}
              onCommit={(v) => renameGroup(r.group.id, v)}
            />
            <span className="count">{taskCount(r.group.id)}</span>
            <button
              className="icon-btn"
              title="在此分组新建任务"
              onClick={() => select(addTask(r.group.id).id)}
            >
              +
            </button>
            <button
              className="icon-btn danger"
              title="删除分组"
              onClick={() => {
                const n = taskCount(r.group.id);
                if (n === 0 || window.confirm(`删除分组「${r.group.name}」及其 ${n} 个任务？`)) {
                  deleteGroup(r.group.id);
                }
              }}
            >
              ×
            </button>
          </div>
        ) : (
          <div
            key={r.task.id}
            className={'side-task' + (r.task.id === selectedId ? ' selected' : '')}
            style={{ height: TASK_H }}
            onClick={() => select(r.task.id)}
          >
            <span
              className="dot"
              style={{ background: r.task.color, borderRadius: `${r.task.radius * 50}%` }}
            />
            <InlineEdit
              className="task-name"
              value={r.task.name}
              onCommit={(v) => updateTask(r.task.id, { name: v })}
            />
          </div>
        ),
      )}
      <button className="add-group" onClick={addGroup}>
        + 新建分组
      </button>
    </div>
  );
}