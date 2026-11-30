# CineeTimeLine（妙轴）v0.35.0

发布日期：2026-11-30
作者：StrilenLiu · <vfx@Strilen.com>
许可：GPL-3.0（免费开源，见根目录 LICENSE）

## 本版重点

- 设置新增「时间线显示周几」开关（默认开）；关闭后日档位仅日期、表头变矮。
- 设置新增「日期格式」：长格式 / ISO（2026-12）/ 简写（26-12）。
- 主页截图更新；README 增加版本/许可/平台/导出/语言徽章。
- 磨砂透字一致性：后方实心/液态条文字统一模糊透出；玻璃高光/边框被遮挡不丢失。
- 桌面 PDF/PNG/JPG 原生"另存为"命名弹窗；补 fs:allow-write-file；关闭恢复直接关闭。
- SEO：README / package keywords / index.html meta 植入甘特图、计划表、项目计划、项目排期、日程表、甘特图导出、美观、简洁等关键词；GitHub topics 同步。
- 修复 mac 桌面导出日志无反应：WKWebView 不支持 blob 锚点下载，改走原生保存对话框。
- 修复 mac/Windows 桌面导出 PDF/PNG「SVG rasterize failed」：栅格化 data-URL 优先、blob 回退。
- 修复桌面关闭不提示导出：关闭监听仅注册一次，避免随渲染反复卸载漏触发。
- 行高滚轮改为 Shift+滚轮；普通滚轮恢复页面滚动。
- README 支付宝二维码显示尺寸缩半（600→300）。
- 导出文件名规范化：`名称 YYYY-MM-DD HHmm.ext`（英文首字母大写、空格分隔、补 0），覆盖 PNG/JPG/PDF/JSON/Log。
- 导出确保全内容：忽略分组折叠；新增「导出折叠项」开关（关=按折叠隐藏）。
- 导出新增清晰度 DPI（默认 600，可 36–600 自定义）与范围（全部/仅选中）。
- 项目名默认居中，设置窗可改左/中/右；标题上移；导出位置与界面对齐。
- 首装默认值统一：行高 32、行分隔线关、拖动捕捉关、当日竖线关、DPI 600、范围全部。
- 视图档位下拉直选（日/周/月/季/年）；Shift+滚轮调行高；工具栏 px 输入框+「默认」(32px) 按钮。
- 使用说明补默认快捷键前缀，及档位/排序/滚轮/行高说明。
- 导入项目与桌面版关闭前提示导出当前项目。
- 主页截图沿用 v0.32.0 界面（本轮未附新截图）。

## 下载资产

| 文件 | 用途 |
| --- | --- |
| `CineeTimeLine-v0.35.0-windows-x64-setup.exe` | Windows x64 安装包 |
| `CineeTimeLine-v0.35.0-macos-universal.dmg` | macOS Apple Silicon / Intel 通用安装镜像 |
| `CineeTimeLine-v0.35.0-source.zip` | 源码包，ZIP |
| `CineeTimeLine-v0.35.0-source.tar.gz` | 源码包，tar.gz |
| `SHA256SUMS.txt` | 上述资产校验和 |

GitHub 也会自动提供该 tag 的 `Source code (zip)` / `Source code (tar.gz)`。

## 安装

### Windows

1. 下载 `.exe` 安装包并双击运行 NSIS 向导。
2. 如出现 SmartScreen 提示，请确认文件来自本仓库 Release 后选择继续。

### macOS

1. 下载 `.dmg`，打开后将 CineeTimeLine 拖入 Applications。
2. 首次打开如被 Gatekeeper 拦截，可右键选择"打开"或在系统设置中允许。

> 当前版本未做代码签名 / 公证。

## 从源码运行

```bash
corepack enable
corepack prepare pnpm@12.6.0 --activate
pnpm install
pnpm dev
```

桌面开发：`pnpm dev:desktop`

构建安装包：

```bash
# Windows
pnpm build:desktop:windows
# macOS
pnpm build:desktop:macos
```

## 支持作者

自愿打赏：支付宝扫描 README 中的二维码，**支持作者 Buy me a Coffee！自愿选取金额！** 打赏不影响任何功能，软件始终免费开源。

## 验证

- `pnpm test`：23 项核心测试通过。
- `pnpm typecheck`、`pnpm build:web`：通过。
- Release 资产 SHA256 校验通过。

## 已知限制

- 桌面安装包未签名 / 未公证。
- 云端账号、多人协作与 GitHub 项目数据同步尚未实现；当前支持本地持久化与 JSON 导入导出。
- macOS `.dmg` 与 Windows `.exe` 由 GitHub Actions 对应 runner 构建。