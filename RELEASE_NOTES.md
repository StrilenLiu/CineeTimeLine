# CineeTimeLine v0.30.0

发布日期：2026-11-28  
核心修复提交：`dcbcd7a` — `fix: v0.30.0 修正线性RGB导致的折射中心偏移`

## 本版重点

- 修复液态玻璃折射的中心恒定位移：SVG 滤镜改为 sRGB 运算，中央严格归零。
- 边缘折射增强到 24，左右方向相反且镜像对称，中央保持平直。
- 补齐桌面发布能力：Windows x64 NSIS `.exe`、macOS Universal `.dmg`。
- 新增 tag 触发的 GitHub Actions 发布流水线，自动上传安装包、源码包与 SHA256 校验和。
- 更新 README、完整 CHANGELOG、应用内更新日志与安装 / 运行 / 构建说明。

## 下载资产

| 文件 | 用途 |
| --- | --- |
| `CineeTimeLine-v0.30.0-windows-x64-setup.exe` | Windows x64 安装包 |
| `CineeTimeLine-v0.30.0-macos-universal.dmg` | macOS Apple Silicon / Intel 通用安装镜像 |
| `CineeTimeLine-v0.30.0-source.zip` | 源码包，ZIP |
| `CineeTimeLine-v0.30.0-source.tar.gz` | 源码包，tar.gz |
| `SHA256SUMS.txt` | 上述资产校验和 |

GitHub 也会自动提供该 tag 的 `Source code (zip)` / `Source code (tar.gz)`。

## 安装

### Windows

1. 下载 `.exe` 安装包。
2. 双击运行 NSIS 安装向导。
3. 如出现 SmartScreen 提示，请确认文件来自本仓库 Release 后选择继续。

### macOS

1. 下载 `.dmg`。
2. 打开后将 CineeTimeLine 拖入 Applications。
3. 首次打开如被 Gatekeeper 拦截，可右键应用选择“打开”，或在系统设置中允许。

> 当前版本未做代码签名 / 公证。

## 从源码运行

```bash
corepack enable
corepack prepare pnpm@12.6.0 --activate
pnpm install
pnpm dev
```

桌面开发：

```bash
pnpm dev:desktop
```

构建安装包：

```bash
# Windows
pnpm build:desktop:windows

# macOS
pnpm build:desktop:macos
```

## 验证

- `pnpm test`：23 项核心测试通过。
- `pnpm typecheck`：通过。
- `pnpm build:web`：通过。
- 浏览器像素测量：折射中央偏移 0，左右边缘约 +6 / −5px，方向相反且基本对称。

## 已知限制

- 桌面安装包未签名 / 未公证。
- 云端账号、多人协作与 GitHub 项目数据同步尚未实现；当前支持本地持久化与 JSON 导入导出。
- macOS `.dmg` 由 macOS GitHub Actions runner 构建；Windows `.exe` 可由本机或 Windows runner 构建。