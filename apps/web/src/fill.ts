import { resolveBorderColor } from '@cinee/core';
import type { Task } from '@cinee/core';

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