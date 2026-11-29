import { exportFileName } from './filename';

export interface LogEntry {
  time: string;
  level: 'info' | 'warn' | 'error';
  msg: string;
}

const LIMIT = 500;
let snapshot: LogEntry[] = [];
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function log(msg: string, level: LogEntry['level'] = 'info'): void {
  snapshot = [...snapshot, { time: new Date().toLocaleTimeString(), level, msg }].slice(-LIMIT);
  emit();
}

export function getLogs(): LogEntry[] {
  return snapshot;
}

export function subscribeLogs(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function clearLogs(): void {
  snapshot = [];
  emit();
}

export function exportLogs(): void {
  const text = snapshot.map((e) => `[${e.time}] ${e.level.toUpperCase()} ${e.msg}`).join('\n');
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = exportFileName('Cinee Log', 'log');
  a.click();
  URL.revokeObjectURL(a.href);
}