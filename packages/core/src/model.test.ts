import { describe, expect, it } from 'vitest';
import { clampRadius, createTask, darken, lighten, normalizeTask, resolveBorderColor, sortTasks, taskDurationDays } from './model';
import type { Task } from './model';

describe('model', () => {
  it('createTask 默认 3 天、胶囊圆角', () => {
    const t = createTask('g1', '2026-11-18');
    expect(t.start).toBe('2026-11-18');
    expect(t.end).toBe('2026-11-20');
    expect(t.radius).toBe(1);
    expect(taskDurationDays(t)).toBe(3);
  });

  it('end 含当天：单天任务时长为 1', () => {
    const t = createTask('g1', '2026-11-18', 1);
    expect(taskDurationDays(t)).toBe(1);
  });

  it('normalizeTask 交换颠倒的起止并夹取 radius', () => {
    const t = createTask('g1', '2026-11-18');
    const n = normalizeTask({ ...t, start: '2026-11-20', end: '2026-11-18', radius: 2 });
    expect(n.start).toBe('2026-11-18');
    expect(n.end).toBe('2026-11-20');
    expect(n.radius).toBe(1);
  });

  it('clampRadius 范围 0~1', () => {
    expect(clampRadius(-0.5)).toBe(0);
    expect(clampRadius(0.3)).toBe(0.3);
    expect(clampRadius(9)).toBe(1);
  });

  it('createTask 默认 1px 相似边框(auto)', () => {
    const t = createTask('g1', '2026-11-18');
    expect(t.borderWidth).toBe(1);
    expect(t.borderColor).toBe('auto');
    expect(t.fill.type).toBe('solid');
    expect(normalizeTask({ ...t, borderWidth: 99 }).borderWidth).toBe(8);
  });

  it('darken 按比例加深', () => {
    expect(darken('#a8d5a2', 0.25)).toBe('#7ea07a');
    expect(darken('#ffffff', 0.5)).toBe('#808080');
    expect(darken('#000000')).toBe('#000000');
  });

  it('lighten 向白色靠拢', () => {
    expect(lighten('#000000', 0.5)).toBe('#808080');
    expect(lighten('#ffffff')).toBe('#ffffff');
  });

  it('resolveBorderColor auto 浅深深浅', () => {
    const t = { ...createTask('g', '2026-11-18'), color: '#a8d5a2', borderColor: 'auto' };
    expect(resolveBorderColor(t, 'light')).toBe(darken('#a8d5a2', 0.25));
    expect(resolveBorderColor(t, 'dark')).toBe(lighten('#a8d5a2', 0.3));
    expect(resolveBorderColor({ ...t, borderColor: '#123456' }, 'dark')).toBe('#123456');
  });
});

describe('sortTasks 自动排列', () => {
  const mk = (name: string, start: string, end: string): Task => ({
    ...createTask('g', start),
    name,
    start,
    end,
  });

  it('按开始时间升序', () => {
    const sorted = sortTasks([mk('b', '2026-11-10', '2026-11-12'), mk('a', '2026-11-08', '2026-11-09')]);
    expect(sorted.map((t) => t.name)).toEqual(['a', 'b']);
  });

  it('开始相同按结束时间早的在前', () => {
    const sorted = sortTasks([mk('long', '2026-11-08', '2026-11-20'), mk('short', '2026-11-08', '2026-11-09')]);
    expect(sorted.map((t) => t.name)).toEqual(['short', 'long']);
  });

  it('起止都相同按名称排', () => {
    const sorted = sortTasks([mk('镜头2', '2026-11-08', '2026-11-09'), mk('镜头1', '2026-11-08', '2026-11-09')]);
    expect(sorted.map((t) => t.name)).toEqual(['镜头1', '镜头2']);
  });

  it('不修改原数组', () => {
    const arr = [mk('b', '2026-11-10', '2026-11-12'), mk('a', '2026-11-08', '2026-11-09')];
    sortTasks(arr);
    expect(arr[0].name).toBe('b');
  });
});