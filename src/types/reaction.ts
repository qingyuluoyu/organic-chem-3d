// 锚点：可以是单个原子 ID，也可以是两个原子 ID 组成的数组（代表两原子间的化学键中点）
export type AnchorPoint = string | [string, string];

export interface AtomDef {
  id: string;
  element:
    | 'C'
    | 'H'
    | 'O'
    | 'N'
    | 'F'
    | 'Cl'
    | 'Br'
    | 'I'
    | 'B'
    | 'S'
    | 'P'
    | 'Zn'
    | 'Mg'
    | 'Hg'
    | 'Mn'
    | 'Na'
    | 'Fe'
    | 'Li'
    | 'Cu';
  label?: string;
  color?: string;
  radius?: number;
  isotopeTag?: string;     // 可选：同位素示踪标记（如 '¹⁸O'）
  highlightColor?: string; // 可选：自定义 3D 高亮材质颜色（如 '#f59e0b'）
  showHalo?: boolean;      // 可选：是否在球体外围渲染 3D 半透明发光圆环（支持透明 PNG 导出识别）
}

export interface BasicTeachingInfo {
  title: string;
  ruleSummary: string;
  bondHints: string;
  simplifiedSteps: string[];
}

export interface TeachingNote {
  title: string;
  cue: string;
  kind?: 'transition' | 'intermediate';
}

export type MeasurementType = 'distance' | 'angle' | 'dihedral';

export interface KeyframeRotation {
  axisAtomIds: [string, string]; // 旋转轴由本段内位置固定的两个原子定义
  atomIds: string[]; // 一起绕轴移动的原子
  angleRadians: number; // 以第一个原子指向第二个原子为正轴，按右手定则旋转
  teaching?: TeachingNote; // 仅在起点和终点之间显示的观察说明
}

export interface Keyframe {
  t: number; // 0 到 1 之间的归一化时间点
  stageName: string; // 如 "反应物靠近" | "五配位过渡态 (TS)" | "产物（构型翻转）"
  description: string;
  energy: number; // 对应势能面高度 (0~100)
  teaching?: TeachingNote;
  rotationToNext?: KeyframeRotation;
  positions: Record<string, [number, number, number]>; // 每个原子 id 的 3D 坐标
  bonds: Array<{
    from: string;
    to: string;
    order: 1 | 2 | 3;
    style: 'solid' | 'dashed';
    opacity: number;
  }>;
  arrows?: Array<{
    from: AnchorPoint; // 支持从原子或化学键中点出发
    to: AnchorPoint;   // 支持指向原子或新键中点
    type: 'double' | 'fishhook'; // 双电子弯箭头 / 单电子鱼钩箭头
    activeRange: [number, number]; // 在哪个 t 区间发光流动
    curveHeight?: number;          // 可选：自定义 3D 贝塞尔曲线拱起高度
    arcNormal?: [number, number, number]; // 可选：强制指定弯箭头拱起法线方向（如 [0, 1, 0] 向上拱起）
  }>;
  orbitals?: Array<{
    atomId: string;
    type: 'p' | 'sp3' | 'sp2' | 'pi';
    axis: [number, number, number];
    invertPhase?: boolean; // 控制 +/- 波函数相位颜色是否翻转
    scale?: number;        // 控制轨道在反应过程中的大小渐变
    opacity: number;
  }>;
  measurements?: Array<{
    type: MeasurementType;
    atomIds: string[]; // distance 传 2 个，angle 传 3 个，dihedral 传 4 个
    label?: string;    // 如 "C-Br 键长" | "H-C-H 键角"
    activeRange?: [number, number]; // 可选：仅在指定 t 区间显示该测量标注
    labelOffset?: [number, number, number]; // 可选：微调 3D 标注标签偏移量防重叠
  }>;
}

export interface ReactionVariant {
  id: string;
  conditionLabel: string; // 如 "无过氧化物（亲电加成）" | "有过氧化物（自由基加成）"
  equation?: string;      // 可选：当前条件分支专属方程式
  equationNote?: string;  // 可选：当前条件分支专属中文物质名称转化对照
  atoms?: AtomDef[];      // 可选：双条件路径拥有不同试剂原子时独立配置原子列表
  keyframes: Keyframe[];
}

// 反应机理标准分类枚举（对齐上下册全部章节与侧边栏「机理类型」聚合）
export type MechanismType =
  | '酸碱反应'
  | '构象异构'
  | '自由基反应'
  | '周环/协同反应'
  | '亲电加成'
  | '亲电加成 / 自由基反应'
  | '芳香亲电取代'
  | '立体化学'
  | '亲核取代与消除'
  | '氧化还原反应'
  | '重排反应'
  | '羰基亲核加成'
  | '亲核酰基取代'
  | '碳负离子反应'
  | '键连变化示意';

export interface ReactionData {
  id: string;
  chapter: number;
  textbookSection: string; // 如 "第8章 8.4节"
  title: string;
  equation: string;        // 如 "CH3Br + OH- -> CH3OH + Br-"
  equationNote?: string;   // 如 "溴甲烷 + 氢氧根 ──▶ 甲醇（构型翻转） + 溴负离子"
  mechanismType: MechanismType;
  atoms: AtomDef[];
  trackingCorrespondence?: {
    sharedAtomIds: readonly string[];
    alignmentAtomIds: readonly [string, string, string];
  };
  schematic?: boolean;           // 依据两端结构生成的教学示意
  cameraDistance?: number;        // 可选：针对大分子体系自定义默认相机距离
  cameraTargetY?: number;         // 可选：自定义默认相机注视中心高度 Y
  keyframes?: Keyframe[];         // 单路径反应直接用这个
  variants?: ReactionVariant[];   // 支持条件切换的双路径反应使用这个
  basicTeaching?: BasicTeachingInfo; // 可选：基础精选模式专属通俗规律、断键提示与分步解说
}

// 教材目录节点定义（支持已完成反应与 Coming Soon 标记）
export interface CatalogReactionItem {
  id: string;
  title: string;
  textbookSection: string;
  mechanismType: MechanismType;
  available: boolean;
}

export interface ChapterNode {
  chapter: number;
  title: string;
  subtitle: string;
  items: CatalogReactionItem[];
}
