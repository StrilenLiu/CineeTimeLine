import { describe, expect, it } from 'vitest';
import { clampRadius, createTask, normalizeTask, taskDurationDays } from './model';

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
});