export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

/** 桌面端原生保存文本文件；返回 true 表示已处理（含取消），false 表示非桌面环境 */
export async function saveTextFile(defaultName: string, text: string): Promise<boolean> {
  if (!isTauri()) return false;
  const { save } = await import('@tauri-apps/plugin-dialog');
  const { writeTextFile } = await import('@tauri-apps/plugin-fs');
  const path = await save({ defaultPath: defaultName, filters: [{ name: 'JSON', extensions: ['json'] }] });
  if (path) await writeTextFile(path, text);
  return true;
}

/** 桌面端原生"另存为"二进制文件（带命名弹窗）；返回 true 表示已处理（含取消），false 表示非桌面 */
export async function saveBinaryFile(defaultName: string, blob: Blob, ext: string): Promise<boolean> {
  if (!isTauri()) return false;
  const { save } = await import('@tauri-apps/plugin-dialog');
  const { writeFile } = await import('@tauri-apps/plugin-fs');
  const path = await save({ defaultPath: defaultName, filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
  if (path) await writeFile(path, new Uint8Array(await blob.arrayBuffer()));
  return true;
}

/** 桌面端原生打开文本文件；非桌面或取消返回 null */
export async function openTextFile(): Promise<string | null> {
  if (!isTauri()) return null;
  const { open } = await import('@tauri-apps/plugin-dialog');
  const { readTextFile } = await import('@tauri-apps/plugin-fs');
  const path = await open({ multiple: false, filters: [{ name: 'JSON', extensions: ['json'] }] });
  if (!path || Array.isArray(path)) return null;
  return readTextFile(path);
}