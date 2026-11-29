# CineeTimeLine（妙轴）v0.31.1

发布日期：2026-11-29
作者：StrilenLiu · <vfx@Strilen.com>
许可：GPL-3.0（免费开源，见根目录 LICENSE）

## 本版重点

- 产品中文名正式定为「妙轴」，补充到 README / CHANGELOG / Release 说明与界面品牌处。
- 作者信息补充联系邮箱 vfx@Strilen.com。
- 浅色模式玻璃改用 multiply 上色，白底最大不透明度也能显出任务色；深色保持 color。
- 折射/磨砂背景副本纳入其它玻璃颜色层，叠加混色生效（红/黄透蓝不再无变化）。
- 玻璃条按行显示顺序绘制，消除未扭曲清晰体盖在折射层上。
- 磨砂玻璃改用透镜位移+模糊，色块与轮廓线框同组同场变形，不再分离。
- 移除折射源内嵌套磨砂滤镜，恢复液态玻璃折射（底层磨砂时不再失效）。
- 位移场边界归零鼓包：中心死区与条边界连续，弯曲只在边缘内侧，消除台阶错位；保留加大的折射幅度。
- 拖拽中的玻璃条恒置最前，遮挡按视觉坐标判定，上下拖方向表现一致。
- CI 直传 GitHub Release，规避 Actions artifact 存储配额。
- 主页/README 新增程序截图（深/浅）、支持作者打赏（支付宝二维码、自愿金额）、GPL-3.0 许可与 LICENSE 文件。

## 下载资产

| 文件 | 用途 |
| --- | --- |
| `CineeTimeLine-v0.31.1-windows-x64-setup.exe` | Windows x64 安装包 |
| `CineeTimeLine-v0.31.1-macos-universal.dmg` | macOS Apple Silicon / Intel 通用安装镜像 |
| `CineeTimeLine-v0.31.1-source.zip` | 源码包，ZIP |
| `CineeTimeLine-v0.31.1-source.tar.gz` | 源码包，tar.gz |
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