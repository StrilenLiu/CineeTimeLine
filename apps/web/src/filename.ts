export function titleCase(s: string): string {
  return s.replace(/[A-Za-z][A-Za-z0-9']*/g, (w) => w[0].toUpperCase() + w.slice(1));
}

/** 导出文件名：`名称 YYYY-MM-DD HHmm.ext`，英文首字母大写、空格分隔、日期时间补 0 */
export function exportFileName(base: string, ext: string): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  const date = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  const time = `${p(d.getHours())}${p(d.getMinutes())}`;
  return `${titleCase(base)} ${date} ${time}.${ext}`;
}