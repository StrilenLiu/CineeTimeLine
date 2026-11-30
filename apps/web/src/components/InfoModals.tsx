import type { Lang } from '@cinee/core';
import { DEFAULT_BINDINGS, useSettings } from '../settings';
import type { BindingAction } from '../settings';
import { useT } from '../i18n';
import { Modal } from './Modal';

const HELP_KEYS = [
  'scMove',
  'scResize',
  'scCreate',
  'scRename',
  'scMarquee',
  'scAddSelect',
  'scRangeSelect',
  'scPan',
  'scZoom',
  'scUndo',
  'scRedo',
  'scSave',
  'scSelectAll',
  'scDelete',
  'scDeselect',
  'scViewTier',
  'scSort',
  'scWheelRow',
  'scRowHeightInput',
] as const;

const HELP_BINDING: Partial<Record<(typeof HELP_KEYS)[number], BindingAction>> = {
  scUndo: 'undo',
  scRedo: 'redo',
  scSave: 'save',
  scSelectAll: 'selectAll',
  scDelete: 'delete',
  scDeselect: 'deselect',
};

const fmtCombo = (c: string) => c.split('+').join(' + ');

export function HelpModal({ onClose }: { onClose: () => void }) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  return (
    <Modal title={t('helpTitle')} onClose={onClose} width={520}>
      <div className="sc-list">
        {HELP_KEYS.map((k) => {
          const action = HELP_BINDING[k];
          let prefix = '';
          if (action) {
            prefix = fmtCombo(DEFAULT_BINDINGS[action]);
            if (k === 'scDeselect') prefix += lang === 'zh' ? ' 或点选空白处' : ' or click empty area';
            prefix += lang === 'zh' ? '：' : ': ';
          }
          return (
            <div key={k} className="sc-item">
              {prefix}
              {t(k)}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

const CHANGELOG: Record<Lang, { version: string; date: string; items: string[] }[]> = {
  zh: [
    {
      version: '0.35.0',
      date: '2026-12-01',
      items: [
        '设置新增时间线显示周几开关（关闭仅日期、表头变矮）',
        '设置新增日期格式：长格式 / 2026-12 / 26-12',
        '主页截图更新；README 增加版本/许可/平台等徽章',
      ],
    },
    {
      version: '0.34.0',
      date: '2026-11-30',
      items: [
        '磨砂透字一致：后方条文字统一模糊透出；高光不丢失',
        '桌面导出原生命名弹窗；关闭恢复直接关闭',
        '植入甘特图/计划表/项目排期等搜索关键词与 GitHub topics',
      ],
    },
    {
      version: '0.33.0',
      date: '2026-11-30',
      items: [
        '修复 mac 导出日志无反应（改原生保存）',
        '修复 mac/Win 导出 PDF/PNG 栅格化失败（data-URL+回退）',
        '修复桌面关闭不提示导出（监听仅注册一次）',
        'Shift+滚轮调行高；二维码缩半',
      ],
    },
    {
      version: '0.32.1',
      date: '2026-11-29',
      items: ['修复桌面版关闭提示后无法关闭（补 window destroy/close ACL 权限）'],
    },
    {
      version: '0.32.0',
      date: '2026-11-29',
      items: [
        '导出文件名规范（名称 日期 时间）；导全内容+导出折叠项开关',
        '导出 DPI 清晰度与范围（全部/仅选中）；项目名居中/对齐设置',
        '视图档位直选；滚轮调行高；工具栏 px 输入+默认按钮',
        '首装默认值统一；帮助补快捷键与操作说明；导入/关闭前提示导出',
      ],
    },
    {
      version: '0.31.1',
      date: '2026-11-29',
      items: ['产品中文名定为「妙轴」，补充到文档与界面品牌处', '作者信息补充邮箱 vfx@Strilen.com'],
    },
    {
      version: '0.31.0',
      date: '2026-11-29',
      items: [
        '浅色玻璃改 multiply 上色，白底也显色；叠加混色生效',
        '玻璃按行序绘制；磨砂色块与线框同组同场变形不分离',
        '移除嵌套滤镜恢复折射；位移边界归零消除错位；拖拽恒置前',
        '主页新增截图、打赏（自愿金额）与 GPL-3.0 开源许可',
      ],
    },
    {
      version: '0.30.0',
      date: '2026-11-28',
      items: [
        '修复折射滤镜默认 linearRGB 运算造成的中心恒定位移：改为 sRGB，中央严格归零',
        '边缘位移增强到 24，左右方向相反且镜像对称，中央保持平直',
        '补齐 Windows NSIS .exe 与 macOS Universal .dmg 构建脚本和 GitHub Release 流水线',
        '更新 README、完整 Changelog、Release 说明与安装 / 运行 / 构建方法',
      ],
    },
    {
      version: '0.29.0',
      date: '2026-11-28',
      items: [
        '折射加中心死区：中央 45% 区域完全不弯曲，弯曲只出现在两侧边缘且镜像对称',
      ],
    },
    {
      version: '0.28.0',
      date: '2026-11-28',
      items: [
        '修复不对称根因：feComposite 的 k4 残留到另一通道产生恒定偏移；加 feColorMatrix 通道隔离',
        '恢复中心零、边缘最大、左右/上下镜像对称的平滑弯曲折射',
      ],
    },
    {
      version: '0.27.0',
      date: '2026-11-28',
      items: [
        '折射改径向对称放大透镜：中心零、边缘向内放大，镜像对称、无露底直线条、无尖角',
      ],
    },
    {
      version: '0.26.0',
      date: '2026-11-28',
      items: [
        '位移场采样加密到 41 段、强度降为 10、平滑 0.5，弯曲更柔和对称',
      ],
    },
    {
      version: '0.25.0',
      date: '2026-11-28',
      items: [
        '位移场改平滑采样函数（signed 三次缓动 + 正弦 bow，21 段），左右对称、圆滑无尖角',
        '覆盖判定改用模型坐标，拖拽时层序稳定不闪烁',
      ],
    },
    {
      version: '0.24.0',
      date: '2026-11-28',
      items: [
        '折射位移场改 signed 镜像：左/右、上/下扭曲方向相反相对',
        '折射场景包含所有其它任务条（含玻璃条），底层玻璃条也折射',
        '被上层玻璃覆盖的玻璃条不再画清晰体（避免未折射的清晰条叠在前）',
      ],
    },
    {
      version: '0.23.0',
      date: '2026-11-28',
      items: [
        '折射位移场：中心几乎零变形、边缘扭曲稍强',
        '抗锯齿优化：位移后微模糊 + geometricPrecision',
        '玻璃轮廓边线改细（1px + 0.6px 内高光），macOS 风格',
      ],
    },
    {
      version: '0.22.0',
      date: '2026-11-28',
      items: [
        '折射改用单一 feDisplacementMap 连续位移场作用于整个背景副本',
        '所有元素相干扭曲，圆角端部不再出现叶状/接缝怪形',
      ],
    },
    {
      version: '0.21.0',
      date: '2026-11-28',
      items: [
        '折射底层胶囊条保留圆角（弯曲胶囊而非方形）',
        '透过玻璃的底层条颜色向玻璃色偏移（蓝透过紫玻璃偏紫）',
        '红色今日线纳入折射：条内显示弯曲的红色竖线（不再消失）',
      ],
    },
    {
      version: '0.20.0',
      date: '2026-11-28',
      items: [
        '折射统一扭曲场：周末色块/组行边缘与网格线共用同一弓形函数，重叠元素折射后仍重叠不分离',
      ],
    },
    {
      version: '0.19.0',
      date: '2026-11-28',
      items: [
        '水色果冻高光改统一圆角胶囊条，四角圆润过渡无折角',
        '折射层序修正：弯曲网格线在其它任务条之后（不再线压条）',
        '其它任务条本身也被透镜弯曲（四边弓形），真实颜色',
      ],
    },
    {
      version: '0.18.0',
      date: '2026-11-28',
      items: [
        '折射根源重做：条内渲染未改色的真实背景副本，再用 color 混合上色（保留背景明暗结构）',
        '折射竖线改单弧弓形（不再 S/波浪）',
        '水色果冻高光加高、左下/右下圆角再加大、底边直线',
      ],
    },
    {
      version: '0.17.0',
      date: '2026-11-22',
      items: [
        '修复折射伪造颜色：弯曲线改用真实背景网格色（深灰），不再画亮白线',
        '水色果冻底边保持直线，左下/右下圆角加大',
      ],
    },
    {
      version: '0.16.0',
      date: '2026-11-22',
      items: [
        '水色果冻高光底部改大半椭圆弧，圆角再翻倍更圆润',
        '液态玻璃真物理折射：条内渲染被透镜放大的完整底层场景（其它任务条/色块/网格都扭曲）',
        '磨砂玻璃整体模糊底层场景（含其它任务条）',
      ],
    },
    {
      version: '0.15.0',
      date: '2026-11-22',
      items: [
        '水色果冻高光底部改更大正圆弧，更圆润',
        '修复折射不随拖动变化：弯曲线按当前视觉位置实时重算（掠过不同行即时改变）',
      ],
    },
    {
      version: '0.14.0',
      date: '2026-11-22',
      items: [
        '水色果冻高光加高、底部宽圆弧明显可见',
        '修复液态玻璃折射不可见：弯曲线改独立正常混合层+高对比描边+加大弯曲',
        '折射集中边缘、中心清透，拖动(含捕捉)实时刷新',
      ],
    },
    {
      version: '0.13.0',
      date: '2026-11-21',
      items: [
        '水色果冻缝隙再减半(1~2px)，高光底边胶囊弧不被切割、切线平顺',
        '液态玻璃折射无论捕捉与否都实时：垂直拖动掠过元素即时看到折射',
        '折射科学化：中心不放大保持清透，扭曲集中在边缘(rim)',
      ],
    },
    {
      version: '0.12.0',
      date: '2026-11-21',
      items: [
        '水色果冻高光底边改胶囊切线平顺衔接，顶/侧缝隙统一更小',
        '液态玻璃去除模糊（模糊仅磨砂保留），折射清晰实时',
        '无捕捉时垂直拖动超阈值=实时自由移动+实时预览插位排列',
      ],
    },
    {
      version: '0.11.0',
      date: '2026-11-21',
      items: [
        '水色果冻高光缝隙加大到 3~4px（与顶缝一致），底圆角随圆角比例更明显',
        '液态玻璃拖动实时折射：自由拖动时折射层跟随条体移动',
        '玻璃类 100% 透明度=纯色：背景纹理改 overlay 叠加浮于纯色之上，既透又纯',
        '边缘折射再加强（幅度+2× 边缘放大）',
      ],
    },
    {
      version: '0.10.0',
      date: '2026-11-21',
      items: [
        '水色果冻高光改为独立圆角路径：下半圆角随条体圆角更明显',
        '液态玻璃折射加强：边缘扭曲按三次方加剧，周末边界也参与弯曲',
        '磨砂玻璃真实背景模糊（feGaussianBlur），不再只是透明',
      ],
    },
    {
      version: '0.9.0',
      date: '2026-11-21',
      items: [
        '水色果冻高光改窄条，下半圆角随条体圆角（方形时方底）',
        '液态玻璃折射自然化：遮掉条内直线，弯曲网格线与外部连续衔接',
        '透明度只作用于彩色主体，不影响高光与文字',
      ],
    },
    {
      version: '0.8.0',
      date: '2026-11-21',
      items: [
        '水色果冻高光与圆角同圆心、平行、上移贴顶',
        '液态玻璃真实折射：背后网格线实时弯曲（透镜畸变）',
        '属性窗新增透明度滑杆，适用所有填充样式',
      ],
    },
    {
      version: '0.7.0',
      date: '2026-11-21',
      items: [
        '水色果冻高光随圆角自适应：形状与缝隙随 radius 变化',
        '设置新增「拖动捕捉」开关：关闭时自由移动、松开才吸附到日期',
        '中文 Aqua→水色果冻',
        '液态玻璃折射加强：中心放大模糊 + 边缘更强放大折射 + 更亮 rim',
      ],
    },
    {
      version: '0.6.0',
      date: '2026-11-21',
      items: [
        '水色(Aqua)重做：高光裁剪进圆角、胶囊留隙、底部改本色渐变+透明',
        '液态玻璃重做：边缘放大折射 + 中心背景模糊 + 亮边',
        '边框预设顺序：白 / 灰 / 黑 / 本色 / 无线框',
        '移除选中任务条左右拉动提示竖线',
        '中文：Aqua→水色、Liquid Glass→液态玻璃',
        '导出不显示当日竖线时，当日日期不再亮红',
      ],
    },
    {
      version: '0.5.0',
      date: '2026-11-21',
      items: [
        '新增 Aqua 填充：经典 macOS 高光胶囊质感',
        '新增 Liquid Glass 填充：半透明 + 背景实时模糊 + 亮边折射',
        '导出 PNG/JPG/PDF 前弹出选项窗，胶囊开关控制是否显示当日竖线',
        '检查器移除混合值提示段与多余占位符',
      ],
    },
    {
      version: '0.4.0',
      date: '2026-11-20',
      items: [
        '滚动条随主题（深色模式深色滚动条）',
        '相似边框色：浅色模式比条色深、深色模式比条色浅；新任务默认 1px 相似边框',
        '品牌名统一为 CineeTimeLine',
        '英文界面全部标题式大小写',
        '设置默认：行高 30px、行分隔线关闭',
        '快捷键可自定义：默认组合 + 点击录入改键 + 恢复默认',
        '构建产物可输出到项目工作区（CINEE_OUT_DIR）',
      ],
    },
    {
      version: '0.3.0',
      date: '2026-11-20',
      items: [
        '边框颜色预设：黑 / 白 / 灰 / 比条色深 / 无色',
        '填充样式：单色 / 渐变（左右、上下、两对角 + 第二色）/ 磨砂玻璃 / 透明折射',
        '自动排序：单击一次性排序、双击才开启持久自动排列',
        '阶段二：Tauri 2 桌面壳脚手架 + 原生文件保存/打开桥接（Win/macOS）',
      ],
    },
    {
      version: '0.2.0',
      date: '2026-11-19',
      items: [
        '多选：虚线框选、Shift 范围选、Ctrl 加选；多选参数混合编辑（不一致值颜色标记）',
        '撤销 / 重做按钮与 Ctrl+Z / Ctrl+Shift+Z',
        '任务条边框粗细与颜色可调',
        '行高缩放（设置窗滑杆），行分隔线开关',
        '侧栏与时间线分隔条左右拖动',
        '按时间自动排列：单击排序、双击保持，按钮随选择反映状态',
        '任务条上下拖动调整顺序（自动排列组会先提示）',
        '导出 PNG / JPG / PDF：按当前缩放导出全部任务范围',
        '中英文切换、深浅色主题（可跟随系统）',
        '设置窗：快捷键一览、日志查看与导出',
        '全新 SVG 图标与 Logo，左上角版本号',
        '空格 + 拖动平移时间轴，直接拖动改为框选',
      ],
    },
    {
      version: '0.1.0',
      date: '2026-11-18',
      items: ['首个 MVP：可缩放时间轴、任务条拖拽/拉伸、分组、颜色与圆角（方条→胶囊）、本地持久化、JSON 导入导出'],
    },
  ],
  en: [
    {
      version: '0.35.0',
      date: '2026-12-01',
      items: [
        'Setting: show weekday on timeline (off = dates only, shorter header)',
        'Setting: date format long / 2026-12 / 26-12',
        'New homepage screenshots; README badges (version/license/platform)',
      ],
    },
    {
      version: '0.34.0',
      date: '2026-11-30',
      items: [
        'Consistent frosted see-through text; highlight preserved',
        'Native save-as dialog for desktop exports; plain close restored',
        'Added Gantt/planning search keywords and GitHub topics',
      ],
    },
    {
      version: '0.33.0',
      date: '2026-11-30',
      items: [
        'Fixed mac log export no-op (native save dialog)',
        'Fixed mac/Win PDF/PNG rasterize failure (data-URL + fallback)',
        'Fixed desktop close not prompting export (listen registered once)',
        'Shift+wheel for row height; donate QR halved',
      ],
    },
    {
      version: '0.32.1',
      date: '2026-11-29',
      items: ['Fixed desktop close prompt not closing (added window destroy/close ACL permissions)'],
    },
    {
      version: '0.32.0',
      date: '2026-11-29',
      items: [
        'Normalized export filenames (Name Date Time); full-content export + collapsed-items switch',
        'Export DPI resolution and scope (all/selected); project name center/align setting',
        'View-tier dropdown; wheel adjusts row height; toolbar px input + Default button',
        'Unified first-run defaults; help adds shortcuts/operations; export prompt before import/close',
      ],
    },
    {
      version: '0.31.1',
      date: '2026-11-29',
      items: ['Chinese product name set to 妙轴 (MiaoZhou), added to docs and UI branding', 'Author contact email vfx@Strilen.com added'],
    },
    {
      version: '0.31.0',
      date: '2026-11-29',
      items: [
        'Light-mode glass uses multiply tint so color shows on white; overlap blending works',
        'Glass drawn in row order; frosted color block and outline deform together',
        'Removed nested filter to restore refraction; boundary-zero displacement; dragged glass stays front',
        'Homepage adds screenshots, voluntary donate (Alipay QR), and GPL-3.0 license',
      ],
    },
    {
      version: '0.30.0',
      date: '2026-11-28',
      items: [
        'Fixed the constant center offset caused by SVG filters defaulting to linearRGB: refraction now runs in sRGB with zero center displacement',
        'Increased edge displacement to 24: opposite directions, mirror symmetry, and a straight center',
        'Added Windows NSIS .exe and macOS Universal .dmg build scripts plus a GitHub Release workflow',
        'Updated README, full changelog, release notes, and install / run / build instructions',
      ],
    },
    {
      version: '0.29.0',
      date: '2026-11-28',
      items: [
        'Refraction center dead-zone: central 45% has zero bending; bending only at the two edges, mirror-symmetric',
      ],
    },
    {
      version: '0.28.0',
      date: '2026-11-28',
      items: [
        'Fixed asymmetry root cause: feComposite k4 leaked into the other channel causing constant offset; added feColorMatrix channel isolation',
        'Restored center-zero, edge-max, mirror-symmetric smooth bending refraction',
      ],
    },
    {
      version: '0.27.0',
      date: '2026-11-28',
      items: [
        'Refraction switched to radial symmetric magnifying lens: zero at center, inward magnify at edges; mirror-symmetric, no revealed straight lines, no kinks',
      ],
    },
    {
      version: '0.26.0',
      date: '2026-11-28',
      items: [
        'Displacement sampling densified to 41 stops, strength 10, smoothing 0.5: softer symmetric bend',
      ],
    },
    {
      version: '0.25.0',
      date: '2026-11-28',
      items: [
        'Displacement field uses smooth sampled functions (signed cubic ease + sine bow, 21 stops): symmetric, smooth, no kinks',
        'Overlap test uses model coords so layering stays stable while dragging',
      ],
    },
    {
      version: '0.24.0',
      date: '2026-11-28',
      items: [
        'Signed mirrored displacement field: left/right and top/bottom warp in opposite directions',
        'Refraction scene includes all other bars (incl. glass bars), so underlying glass bars refract too',
        'Glass bars covered by another glass bar no longer draw a crisp body on top',
      ],
    },
    {
      version: '0.23.0',
      date: '2026-11-28',
      items: [
        'Refraction field: near-zero warp at center, slightly stronger at edges',
        'Anti-aliasing: post-displacement micro-blur + geometricPrecision',
        'Thinner glass rim (1px + 0.6px inner highlight), macOS style',
      ],
    },
    {
      version: '0.22.0',
      date: '2026-11-28',
      items: [
        'Refraction now uses a single feDisplacementMap continuous field over the whole background copy',
        'All elements warp coherently; no leaf/seam artifacts at rounded caps',
      ],
    },
    {
      version: '0.21.0',
      date: '2026-11-28',
      items: [
        'Refracted underlying capsule bars keep rounded corners (bent capsule, not square)',
        'Underlying bar color shifts toward glass color through the glass (blue through purple looks purple)',
        'Red today line included in refraction: bent red vertical line inside bar (no longer missing)',
      ],
    },
    {
      version: '0.20.0',
      date: '2026-11-28',
      items: [
        'Unified warp field: weekend/group block edges share the same bow function as grid lines, so overlapping elements stay overlapping after refraction',
      ],
    },
    {
      version: '0.19.0',
      date: '2026-11-28',
      items: [
        'Aqua highlight uses uniform-radius capsule strip, smooth corners without kinks',
        'Refraction layering fixed: bent grid lines render behind other task bars',
        'Other task bars themselves are lens-bent (bowed edges), real colors',
      ],
    },
    {
      version: '0.18.0',
      date: '2026-11-28',
      items: [
        'Refraction root rework: un-tinted real background copy inside bar, then color-blend tint (preserves background luminance)',
        'Refracted vertical lines are single bow arcs (no S/wave)',
        'Aqua highlight taller, larger bottom-left/right corners, straight bottom edge',
      ],
    },
    {
      version: '0.17.0',
      date: '2026-11-22',
      items: [
        'Fixed invented refraction color: lensed lines use the real background grid color, not white',
        'Aqua bottom edge stays straight with larger bottom-left/right corner radii',
      ],
    },
    {
      version: '0.16.0',
      date: '2026-11-22',
      items: [
        'Aqua highlight bottom uses large half-ellipse arc, radius doubled, rounder',
        'Liquid Glass true physical refraction: lens-magnified full underlying scene (other bars / blocks / grid all warp)',
        'Frosted glass blurs the whole underlying scene including other bars',
      ],
    },
    {
      version: '0.15.0',
      date: '2026-11-22',
      items: [
        'Aqua highlight bottom uses larger true circular arc, rounder',
        'Fixed refraction not changing while dragging: lensed lines recomputed at current visual position',
      ],
    },
    {
      version: '0.14.0',
      date: '2026-11-22',
      items: [
        'Aqua highlight taller with clearly visible broad bottom arc',
        'Fixed invisible Liquid Glass refraction: lensed lines moved to normal-blend layer, high-contrast stroke, stronger warp',
        'Refraction concentrated at rim, clear center, live refresh while dragging (with or without snap)',
      ],
    },
    {
      version: '0.13.0',
      date: '2026-11-21',
      items: [
        'Aqua gap halved again (1-2px); highlight bottom capsule arc uncut, tangent-smooth',
        'Liquid Glass refraction live with or without snap: vertical drag over elements shows it instantly',
        'Scientific refraction: center unmagnified/clear, warp concentrated at the rim',
      ],
    },
    {
      version: '0.12.0',
      date: '2026-11-21',
      items: [
        'Aqua highlight bottom uses tangent-continuous capsule curve; uniform smaller top/side gap',
        'Liquid Glass blur removed (blur only in Frosted); crisp real-time refraction',
        'With snap off, vertical drag past threshold = free move + live insertion-order preview',
      ],
    },
    {
      version: '0.11.0',
      date: '2026-11-21',
      items: [
        'Aqua highlight gap widened to 3-4px (matches top gap); bottom rounding scales with radius',
        'Liquid Glass real-time refraction while free-dragging (lens follows the bar)',
        'Glass styles at 100% opacity = pure color: background texture overlaid via overlay blend',
        'Stronger edge refraction (larger warp + 2x edge magnification)',
      ],
    },
    {
      version: '0.10.0',
      date: '2026-11-21',
      items: [
        'Aqua highlight as dedicated rounded path: bottom rounding follows bar radius more visibly',
        'Liquid Glass refraction strengthened: cubic edge warp, weekend boundaries also bend',
        'Frosted glass now has real background blur (feGaussianBlur), not just transparency',
      ],
    },
    {
      version: '0.9.0',
      date: '2026-11-21',
      items: [
        'Aqua highlight narrowed; bottom corners round with bar radius (square when radius 0)',
        'Liquid Glass refraction naturalized: straight lines masked inside bar, curved grid connects continuously',
        'Opacity affects only the colored body, not highlight or text',
      ],
    },
    {
      version: '0.8.0',
      date: '2026-11-21',
      items: [
        'Aqua highlight concentric & parallel to corner radius, moved up near the top',
        'Liquid Glass real refraction: background grid lines bend in real time (lens distortion)',
        'New opacity slider in inspector, applies to all fill styles',
      ],
    },
    {
      version: '0.7.0',
      date: '2026-11-21',
      items: [
        'Aqua highlight adapts to corner radius: shape and gap follow the radius slider',
        'New Drag Snap setting: off = free movement, snaps to date on release',
        'Chinese Aqua→水色果冻',
        'Liquid Glass refraction strengthened: magnified blurred center + stronger edge lensing + brighter rim',
      ],
    },
    {
      version: '0.6.0',
      date: '2026-11-21',
      items: [
        'Aqua rework: highlight clipped to rounded corners, capsule gap, bottom uses own gradient + transparency',
        'Liquid Glass rework: magnified edge refraction + blurred center background + specular rim',
        'Border preset order: White / Gray / Black / Similar / None',
        'Removed selected-bar drag grip lines',
        'Chinese: Aqua→水色, Liquid Glass→液态玻璃',
        'Export with today line off also un-highlights the today date',
      ],
    },
    {
      version: '0.5.0',
      date: '2026-11-21',
      items: [
        'New Aqua fill: classic macOS glossy capsule',
        'New Liquid Glass fill: translucency + real-time background blur + specular edge refraction',
        'Export PNG/JPG/PDF now opens an options dialog with a capsule switch for the today line',
        'Inspector: removed mixed-value hint and redundant placeholder',
      ],
    },
    {
      version: '0.4.0',
      date: '2026-11-20',
      items: [
        'Theme-aware scrollbars (dark scrollbars in dark mode)',
        'Similar border color: darker than fill in light mode, lighter in dark mode; new tasks default to 1px similar border',
        'Brand name unified to CineeTimeLine',
        'English UI in title case throughout',
        'Settings defaults: row height 30px, row separators off',
        'Customizable shortcuts: defaults + click-to-rebind + reset',
        'Build artifacts can output to the project workspace (CINEE_OUT_DIR)',
      ],
    },
    {
      version: '0.3.0',
      date: '2026-11-20',
      items: [
        'Border color presets: black / white / gray / darker-than-fill / none',
        'Fill styles: solid / gradient (LR, TB, two diagonals + second color) / frosted glass / refraction',
        'Auto sort: single click sorts once, double click enables persistent auto-sort',
        'Phase 2: Tauri 2 desktop shell scaffold + native file save/open bridge (Win/macOS)',
      ],
    },
    {
      version: '0.2.0',
      date: '2026-11-19',
      items: [
        'Multi-select: dashed box selection, Shift range, Ctrl add; mixed-value editing with color marks',
        'Undo / redo buttons and Ctrl+Z / Ctrl+Shift+Z',
        'Task bar border width and color',
        'Row height scaling (settings slider), row separator toggle',
        'Draggable divider between sidebar and timeline',
        'Auto sort by time: click to sort, double-click to keep; button reflects selection',
        'Vertical drag to reorder tasks (auto-sorted groups prompt first)',
        'Export PNG / JPG / PDF of the full task range at current zoom',
        'Chinese / English UI, light / dark / system theme',
        'Settings dialog: shortcut list, log viewer and export',
        'New SVG icons and logo, version badge',
        'Space + drag to pan; plain drag now box-selects',
      ],
    },
    {
      version: '0.1.0',
      date: '2026-11-18',
      items: ['First MVP: zoomable timeline, drag/resize bars, groups, colors and corner radius, local persistence, JSON import/export'],
    },
  ],
};

export function ChangelogModal({ onClose }: { onClose: () => void }) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  return (
    <Modal title={t('changelogTitle')} onClose={onClose} width={560}>
      <div className="changelog">
        {CHANGELOG[lang].map((rel) => (
          <section key={rel.version}>
            <h3>
              v{rel.version} <span className="rel-date">{rel.date}</span>
            </h3>
            <ul>
              {rel.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  );
}