import { useRef, useState } from 'react';
import type { PointerEvent as RPointerEvent } from 'react';
import { useStore } from '../store';
import { useSettings } from '../settings';
import { useT } from '../i18n';
import { GROUP_H } from '../rows';
import type { Row } from '../rows';
import { Icon } from './Icon';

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
  const beginBatch = useStore((s) => s.beginBatch);
  const endBatch = useStore((s) => s.endBatch);
  const t = useT();

  if (!editing) {
    return (
      <span
        className={className}
        title={t('renameHint')}
        onDoubleClick={(e) => {
          e.stopPropagation();
          setDraft(value);
          setEditing(true);
          beginBatch();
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
        endBatch(true);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        if (e.key === 'Escape') {
          setEditing(false);
          endBatch(false);
        }
      }}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    />
  );
}

export default function Sidebar({ rows, height }: { rows: Row[]; height: number }) {
  const selectedIds = useStore((s) => s.selectedIds);
  const select = useStore((s) => s.select);
  const addTask = useStore((s) => s.addTask);
  const addGroup = useStore((s) => s.addGroup);
  const renameGroup = useStore((s) => s.renameGroup);
  const toggleGroup = useStore((s) => s.toggleGroup);
  const deleteGroup = useStore((s) => s.deleteGroup);
  const updateTasks = useStore((s) => s.updateTasks);
  const sidebarWidth = useSettings((s) => s.sidebarWidth);
  const setSettings = useSettings((s) => s.set);
  const t = useT();

  const selectedSet = new Set(selectedIds);
  const dividerDrag = useRef<{ x0: number; w0: number } | null>(null);
  const taskCount = (gid: string) =>
    useStore.getState().project.tasks.filter((task) => task.groupId === gid).length;

  function dividerDown(e: RPointerEvent<HTMLDivElement>) {
    e.preventDefault();
    dividerDrag.current = { x0: e.clientX, w0: sidebarWidth };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function dividerMove(e: RPointerEvent<HTMLDivElement>) {
    const d = dividerDrag.current;
    if (!d) return;
    setSettings({ sidebarWidth: Math.min(480, Math.max(160, d.w0 + e.clientX - d.x0)) });
  }
  function dividerUp() {
    dividerDrag.current = null;
  }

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
            {r.group.autoSort && <span className="auto-badge" title={t('autoSort')}>A↓</span>}
            <span className="count">{taskCount(r.group.id)}</span>
            <button
              className="icon-btn"
              title={t('addTaskHere')}
              onClick={() => addTask(r.group.id)}
            >
              <Icon name="plus" size={13} />
            </button>
            <button
              className="icon-btn danger"
              title={t('deleteGroup')}
              onClick={() => {
                const n = taskCount(r.group.id);
                if (n === 0 || window.confirm(t('confirmDeleteGroup', r.group.name, n))) {
                  deleteGroup(r.group.id);
                }
              }}
            >
              <Icon name="trash" size={13} />
            </button>
          </div>
        ) : (
          <div
            key={r.task.id}
            className={'side-task' + (selectedSet.has(r.task.id) ? ' selected' : '')}
            style={{ height: r.h }}
            onClick={(e) => {
              if (e.ctrlKey || e.metaKey) select(r.task.id, 'toggle');
              else if (e.shiftKey) select(r.task.id, 'range');
              else select(r.task.id, 'replace');
            }}
          >
            <span
              className="dot"
              style={{ background: r.task.color, borderRadius: `${r.task.radius * 50}%` }}
            />
            <InlineEdit
              className="task-name"
              value={r.task.name}
              onCommit={(v) => updateTasks([r.task.id], { name: v })}
            />
          </div>
        ),
      )}
      <button className="add-group" onClick={addGroup}>
        <Icon name="plus" size={13} /> {t('newGroup')}
      </button>
      <div
        className="divider"
        onPointerDown={dividerDown}
        onPointerMove={dividerMove}
        onPointerUp={dividerUp}
        title="⇔"
      />
    </div>
  );
}