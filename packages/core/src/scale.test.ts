import { describe, expect, it } from 'vitest';
import {
  buildHeader,
  clampPxPerDay,
  dateToX,
  tierForPxPerDay,
  xToISO,
} from './scale';
import { addDaysISO, diffDays } from './time';

describe('time', () => {
  it('diffDays 按日历日计算', () => {
    expect(diffDays('2026-11-18', '2026-11-10')).toBe(8);
    expect(diffDays('2026-03-02', '2026-02-28')).toBe(2);
  });

  it('addDaysISO 跨月跨年', () => {
    expect(addDaysISO('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDaysISO('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysISO('2026-11-18', -20)).toBe('2026-10-29');
  });
});

describe('scale', () => {
  it('dateToX / xToISO 往返一致', () => {
    const origin = '2026-11-01';
    for (const px of [0.5, 3, 10, 40, 120]) {
      const x = dateToX('2026-11-18', origin, px);
      expect(x).toBe(17 * px);
      expect(xToISO(x, origin, px)).toBe('2026-11-18');
    }
  });

  it('xToISO 吸附到最近整天', () => {
    expect(xToISO(17.4 * 40, '2026-11-01', 40)).toBe('2026-11-18');
    expect(xToISO(17.6 * 40, '2026-11-01', 40)).toBe('2026-11-19');
  });

  it('缩放档位随密度切换', () => {
    expect(tierForPxPerDay(120)).toBe('day');
    expect(tierForPxPerDay(32)).toBe('day');
    expect(tierForPxPerDay(20)).toBe('week');
    expect(tierForPxPerDay(6)).toBe('month');
    expect(tierForPxPerDay(2)).toBe('quarter');
    expect(tierForPxPerDay(0.5)).toBe('year');
  });

  it('clampPxPerDay 限制边界', () => {
    expect(clampPxPerDay(0.01)).toBe(0.5);
    expect(clampPxPerDay(9999)).toBe(120);
  });
});

describe('buildHeader', () => {
  it('day 档位： minor 为日、major 为月，含周末底纹', () => {
    const h = buildHeader('2026-11-01', 30, 40);
    expect(h.tier).toBe('day');
    expect(h.minor).toHaveLength(30);
    expect(h.minor[0].label).toBe('1');
    expect(h.minor[0].sub).toBe('周日');
    expect(h.major[0].label).toBe('2026年11月');
    expect(h.weekends.length).toBeGreaterThan(0);
    // 2026-11-01 是周日：首个周末只有 1 天，其余为完整两天
    expect(h.weekends[0].width).toBe(40);
    expect(h.weekends[1].width).toBe(80);
  });

  it('week 档位： minor 从周一开始', () => {
    const h = buildHeader('2026-11-01', 28, 16);
    expect(h.tier).toBe('week');
    // 2026-11-01 是周日，首个完整周从 11-02（周一）开始，首段为裁剪段
    expect(h.minor[1].start).toBe('2026-11-02');
    expect(h.minor[1].width).toBe(7 * 16);
  });

  it('year 档位： minor 为年、major 为年代，无周末底纹', () => {
    const h = buildHeader('2024-06-01', 2000, 0.8);
    expect(h.tier).toBe('year');
    expect(h.minor[0].label).toBe('2024年');
    expect(h.major[0].label).toBe('2020s');
    expect(h.weekends).toHaveLength(0);
  });

  it('英文刻度标签', () => {
    const h = buildHeader('2026-11-01', 30, 40, 'en');
    expect(h.minor[0].sub).toBe('Sun');
    expect(h.major[0].label).toBe('Nov 2026');
    const m = buildHeader('2026-11-01', 60, 6, 'en');
    expect(m.minor[0].label).toBe('Nov');
  });

  it('段不越界：x >= 0 且 x+width <= 总宽', () => {
    const totalDays = 60;
    const px = 40;
    const h = buildHeader('2026-11-15', totalDays, px);
    for (const s of [...h.major, ...h.minor]) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x + s.width).toBeLessThanOrEqual(totalDays * px + 1e-6);
    }
  });
});