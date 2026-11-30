# CineeTimeLine（妙轴）

[![version](https://img.shields.io/badge/version-v0.35.0-2f9e8f)](https://github.com/StrilenLiu/CineeTimeLine/releases)
[![license](https://img.shields.io/badge/license-GPL--3.0-blue)](LICENSE)
[![platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS-lightgrey)](#下载成品)
[![export](https://img.shields.io/badge/export-PNG%20%7C%20JPG%20%7C%20PDF-green)](#下载成品)
[![lang](https://img.shields.io/badge/lang-%E4%B8%AD%E6%96%87%20%7C%20English-orange)](#本地运行)

轻量级甘特 / 时间线规划工具，中文名「**妙轴**」。当前版本：**v0.35.0**。

作者：StrilenLiu · <vfx@Strilen.com>

> 关键词 / Keywords：甘特图 · 甘特图导出 · 计划表 · 项目计划 · 项目排期 · 日程表 · 美观 · 简洁 · Gantt · Gantt Chart · Timeline · Project Planning · Scheduler · Planner

- 可缩放日历时间轴，日 / 周 / 月 / 季 / 年自适应刻度
- 任务条拖拽移动、左右拉伸改期、上下拖动排序
- 分组、多选、框选、撤销 / 重做、自动排列
- 颜色、圆角、边框、透明度与多种填充质感：单色、渐变、磨砂玻璃、透明折射、水色果冻、液态玻璃
- 中英文界面、深浅色主题、可自定义快捷键
- PNG / JPG / PDF 导出，JSON 项目导入 / 导出
- Web 版与 Tauri 2 桌面版共用同一套核心代码

## 截图预览

深色模式：

![深色模式](docs/images/screenshot-dark.png)

浅色模式：

![浅色模式](docs/images/screenshot-light.png)

## 下载成品

前往 GitHub Releases：

<https://github.com/StrilenLiu/CineeTimeLine/releases/tag/v0.35.0>

| 平台 | 文件 | 说明 |
| --- | --- | --- |
| Windows x64 | `CineeTimeLine-v0.35.0-windows-x64-setup.exe` | NSIS 安装包 |
| macOS Universal | `CineeTimeLine-v0.35.0-macos-universal.dmg` | Apple Silicon / Intel 通用磁盘镜像 |
| 源码 | `CineeTimeLine-v0.35.0-source.zip` / `.tar.gz` | 不含 `node_modules` 与构建产物的源码包 |

> 当前桌面安装包未做代码签名 / 公证。Windows 可能提示 SmartScreen，macOS 可能提示无法验证开发者；请确认来源后选择继续运行，或在 macOS 中右键打开。

## 环境要求

### Web 版

- Node.js 24 或更新版本
- pnpm 12.6.0

```bash
corepack enable
corepack prepare pnpm@12.6.0 --activate
pnpm install
```

如果没有 corepack，也可以：

```bash
npm install -g pnpm@12.6.0
pnpm install
```

### 桌面版

除 Web 版要求外，还需要：

- Rust stable：<https://rustup.rs>
- Windows：Visual Studio 2022 Build Tools / Community，安装“使用 C++ 的桌面开发”工作负载
- macOS：Xcode Command Line Tools

```bash
xcode-select --install
```

## 本地运行

### Web 开发服务器

```bash
pnpm dev
```

默认访问：

<http://127.0.0.1:5173/>

### 桌面开发模式

```bash
pnpm dev:desktop
```

### Web 生产构建与预览

```bash
pnpm build:web
pnpm preview
```

> `pnpm build` 会构建整个 workspace，包含桌面端；如果本机没有 Rust，请改用 `pnpm build:web`。

## 构建桌面安装包

### Windows `.exe`

在 Windows 上执行：

```bash
pnpm build:desktop:windows
```

输出目录：

```text
apps/desktop/src-tauri/target/release/bundle/nsis/
```

### macOS `.dmg`

在 macOS 上执行：

```bash
pnpm build:desktop:macos
```

输出目录：

```text
apps/desktop/src-tauri/target/universal-apple-darwin/release/bundle/dmg/
```

该命令构建 Universal 版本，同时支持 Apple Silicon 与 Intel Mac。

## 测试与检查

```bash
pnpm test
pnpm typecheck
pnpm build:web
```

## GitHub 同步与发布

仓库：

<https://github.com/StrilenLiu/CineeTimeLine>

日常同步：

```bash
git pull --ff-only
git push
```

发布新版本时：

1. 更新版本号、`CHANGELOG.md`、`RELEASE_NOTES.md` 与应用内更新日志。
2. 提交并推送 `main`。
3. 创建并推送 `v*` tag，例如：

```bash
git tag -a v0.35.0 -m "CineeTimeLine v0.35.0"
git push origin v0.35.0
```

`.github/workflows/release.yml` 会在 Windows 与 macOS runner 上构建安装包，并自动创建 / 更新 GitHub Release，上传：

- Windows x64 NSIS `.exe`
- macOS Universal `.dmg`
- 源码 `.zip` / `.tar.gz`
- `SHA256SUMS.txt`

## 项目结构

```text
packages/core      纯 TypeScript 时间轴 / 数据模型引擎
apps/web           React + Vite + Zustand + SVG Web 应用
apps/desktop       Tauri 2 桌面壳与原生文件桥接
```

## 数据与隐私

项目数据保存在浏览器 / WebView 本地存储中，可通过 JSON 导入导出迁移。当前版本不包含云端账号与多人协作服务。

## 支持作者

如果 CineeTimeLine 对你有帮助，欢迎自愿打赏支持作者持续维护与更新。

**支持作者 Buy me a Coffee！自愿选取金额！**

打开支付宝扫描下方二维码，即可转账 / 加为好友，金额完全自愿、不设门槛：

<img src="docs/images/donate-alipay.png" alt="支付宝打赏二维码" width="300" />

打赏纯属自愿，不影响任何功能的使用；本软件（妙轴）始终免费开源。

作者联系邮箱：<vfx@Strilen.com>

## 许可

本项目基于 **GPL-3.0** 免费开源：你可以自由使用、复制、修改与分发，但衍生作品须同样以 GPL-3.0 开源并保留署名与许可声明。

完整许可文本见根目录 [LICENSE](LICENSE)。

Copyright (C) 2026 StrilenLiu · <vfx@Strilen.com> · CineeTimeLine（妙轴）