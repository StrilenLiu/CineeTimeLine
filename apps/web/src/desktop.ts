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

/** 桌面端窗口关闭请求：先执行 handler（如提示导出），再真正关闭；非桌面返回空卸载函数 */
export async function listenCloseRequest(handler: () => void | Promise<void>): Promise<() => void> {
  if (!isTauri()) return () => {};
  const { getCurrentWindow } = await import('@tauri-apps/api/window');
  const win = getCurrentWindow();
  const un = await win.onCloseRequested(async (event) => {
    event.preventDefault();
    await handler();
    await win.destroy();
  });
  return un;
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