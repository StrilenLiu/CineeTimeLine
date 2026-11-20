import { darken, lighten, resolveBorderColor } from '@cinee/core';
import type { Task } from '@cinee/core';

/** Liquid Glass 背景实时模糊滤镜（全局共用） */
export const LIQUID_BLUR_DEF =
  '<filter id="lg-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function textOn(hex: string): string {
  const c = hex.replace('#', '');
  if (c.length !== 6) return '#3d3d3d';
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#3d3d3d' : '#ffffff';
}

const GRAD_COORD: Record<string, [number, number, number, number]> = {
  lr: [0, 0, 1, 0],
  tb: [0, 0, 0, 1],
  d1: [0, 0, 1, 1],
  d2: [0, 1, 1, 0],
};

/** 每个任务的渐变/滤镜 def（id 以任务 id 区分） */
export function barDefs(t: Task): string {
  const f = t.fill;
  if (f.type === 'gradient') {
    const [x1, y1, x2, y2] = GRAD_COORD[f.dir] ?? GRAD_COORD.lr;
    return `<linearGradient id="g-${t.id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${t.color}"/><stop offset="1" stop-color="${f.color2}"/></linearGradient>`;
  }
  if (f.type === 'frosted') {
    return (
      `<linearGradient id="f-${t.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.5"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.08"/><stop offset="1" stop-color="#fff" stop-opacity="0.22"/></linearGradient>` +
      `<filter id="n-${t.id}" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.3 0"/></filter>`
    );
  }
  if (f.type === 'refract') {
    return `<linearGradient id="s-${t.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.7"/><stop offset="0.35" stop-color="#fff" stop-opacity="0.05"/><stop offset="0.65" stop-color="#fff" stop-opacity="0.15"/><stop offset="1" stop-color="#fff" stop-opacity="0.5"/></linearGradient>`;
  }
  if (f.type === 'aqua') {
    return (
      `<linearGradient id="aq-${t.id}" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0" stop-color="${lighten(t.color, 0.55)}"/>` +
      `<stop offset="0.48" stop-color="${lighten(t.color, 0.12)}"/>` +
      `<stop offset="0.52" stop-color="${t.color}"/>` +
      `<stop offset="1" stop-color="${lighten(t.color, 0.45)}"/>` +
      `</linearGradient>` +
      `<linearGradient id="aqs-${t.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.95"/><stop offset="1" stop-color="#fff" stop-opacity="0.12"/></linearGradient>`
    );
  }
  if (f.type === 'liquid') {
    return (
      `<linearGradient id="lgr-${t.id}" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0" stop-color="#fff" stop-opacity="0.9"/>` +
      `<stop offset="0.5" stop-color="${lighten(t.color, 0.5)}" stop-opacity="0.35"/>` +
      `<stop offset="1" stop-color="#fff" stop-opacity="0.8"/>` +
      `</linearGradient>` +
      `<linearGradient id="lgs-${t.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.35"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.04"/><stop offset="1" stop-color="#fff" stop-opacity="0.18"/></linearGradient>`
    );
  }
  return '';
}

export interface BarGeom {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 任务条视觉主体（rect+质感叠层+文字），UI 与导出共用 */
export function barBody(
  t: Task,
  g: BarGeom,
  label: string,
  inside: boolean,
  outsideColor: string,
  theme: 'light' | 'dark' = 'light',
): string {
  const rx = (t.radius * g.h) / 2;
  const border =
    t.borderWidth > 0 ? ` stroke="${resolveBorderColor(t, theme)}" stroke-width="${t.borderWidth}"` : '';
  const base = `x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="${rx}"`;
  const parts: string[] = [];
  const f = t.fill;

  if (f.type === 'gradient') {
    parts.push(`<rect ${base} fill="url(#g-${t.id})"${border}/>`);
  } else if (f.type === 'frosted') {
    parts.push(`<rect ${base} fill="${t.color}" fill-opacity="0.5"${border}/>`);
    parts.push(`<rect ${base} fill="url(#f-${t.id})"/>`);
    parts.push(`<rect ${base} fill="#fff" filter="url(#n-${t.id})" opacity="0.15"/>`);
  } else if (f.type === 'refract') {
    parts.push(`<rect ${base} fill="${t.color}" fill-opacity="0.25"${border}/>`);
    parts.push(`<rect ${base} fill="url(#s-${t.id})"/>`);
  } else if (f.type === 'aqua') {
    const rim = t.borderWidth > 0 ? border : ` stroke="${darken(t.color, 0.18)}" stroke-width="0.75"`;
    parts.push(`<rect ${base} fill="url(#aq-${t.id})"${rim}/>`);
    const shineH = g.h * 0.46;
    parts.push(
      `<rect x="${g.x + 1.5}" y="${g.y + 1.5}" width="${Math.max(0, g.w - 3)}" height="${shineH}" rx="${Math.min(rx, shineH / 2)}" fill="url(#aqs-${t.id})"/>`,
    );
    parts.push(
      `<rect x="${g.x + 1.5}" y="${g.y + g.h * 0.72}" width="${Math.max(0, g.w - 3)}" height="${g.h * 0.24}" rx="${Math.min(rx, g.h * 0.12)}" fill="#fff" opacity="0.15"/>`,
    );
  } else if (f.type === 'liquid') {
    parts.push(`<rect ${base} fill="${t.color}" fill-opacity="0.5"${border}/>`);
    parts.push(`<rect ${base} fill="url(#lgs-${t.id})"/>`);
    parts.push(`<rect ${base} fill="none" stroke="url(#lgr-${t.id})" stroke-width="1.5"/>`);
    parts.push(
      `<rect x="${g.x + 1.5}" y="${g.y + 1.5}" width="${Math.max(0, g.w - 3)}" height="${Math.max(0, g.h - 3)}" rx="${Math.max(0, rx - 1.5)}" fill="none" stroke="#fff" stroke-opacity="0.22" stroke-width="1"/>`,
    );
  } else {
    parts.push(`<rect ${base} fill="${t.color}"${border}/>`);
  }

  const tx = inside ? g.x + 10 : g.x + g.w + 8;
  const fill = inside ? textOn(t.color) : outsideColor;
  parts.push(
    `<text x="${tx}" y="${g.y + g.h / 2}" dominant-baseline="central" font-size="12" fill="${fill}">${esc(label)}</text>`,
  );
  return parts.join('');
}