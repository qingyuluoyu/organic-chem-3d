import { ChapterNode } from '../types/reaction';

/**
 * 王积涛《有机化学（第三版）》上下册完整交互目录树（第 1～11 章 + 下册第 14～16 章）
 * 已开放条目均绑定独立的 3D 动态剧本。
 */
export const TEXTBOOK_CHAPTERS: ChapterNode[] = [
  {
    chapter: 1,
    title: '第一章 绪论',
    subtitle: '共价键杂化重排与 Lewis 酸碱电子转移',
    items: [
      {
        id: 'ch1-acid-base',
        title: 'Lewis 酸碱电子转移与配位成键 (BF₃ + NH₃)',
        textbookSection: '第1章 1.4节',
        mechanismType: '酸碱反应',
        available: true,
      },
    ],
  },
  {
    chapter: 2,
    title: '第二章 烷烃',
    subtitle: '构象旋转、自由基卤代与 Hammond 假说',
    items: [
      {
        id: 'ch2-ethane-conformation',
        title: '乙烷构象旋转（交叉式与重叠式）',
        textbookSection: '第2章 2.4节',
        mechanismType: '构象异构',
        available: true,
      },
      {
        id: 'ch2-radical-halogenation',
        title: '丙烷的自由基卤代与选择性',
        textbookSection: '第2章 2.6节',
        mechanismType: '自由基反应',
        available: true,
      },
    ],
  },
  {
    chapter: 3,
    title: '第三章 脂环烃',
    subtitle: '环己烷椅式翻转、Simmons-Smith 环丙烷化',
    items: [
      {
        id: 'ch3-cyclohexane-flip',
        title: '环己烷的椅式构象翻转（a键/e键互换）',
        textbookSection: '第3章 3.5节',
        mechanismType: '构象异构',
        available: true,
      },
      {
        id: 'ch3-simmons-smith',
        title: 'Simmons-Smith 反应合成环丙烷',
        textbookSection: '第3章 3.9节',
        mechanismType: '周环/协同反应',
        available: true,
      },
    ],
  },
  {
    chapter: 4,
    title: '第四章 烯烃',
    subtitle: '反式加溴、碳正离子重排、过氧化物效应、硼氢化、双条件氧化',
    items: [
      {
        id: 'ch4-alkene-halogenation',
        title: '烯烃加溴（环己烯溴鎓离子反式加成）',
        textbookSection: '第4章 4.4节',
        mechanismType: '亲电加成',
        available: true,
      },
      {
        id: 'ch4-alkene-hx-rearrangement',
        title: '烯烃加 HX 与碳正离子 1,2-甲基重排',
        textbookSection: '第4章 4.4节',
        mechanismType: '亲电加成',
        available: true,
      },
      {
        id: 'ch4-peroxide-effect',
        title: '丙烯加 HBr 与过氧化物效应（双路径对照）',
        textbookSection: '第4章 4.4.3 / 4.5节',
        mechanismType: '亲电加成 / 自由基反应',
        available: true,
      },
      {
        id: 'ch4-hydroboration',
        title: '硼氢化-氧化（顺式反马氏水合）',
        textbookSection: '第4章 4.4节',
        mechanismType: '周环/协同反应',
        available: true,
      },
      {
        id: 'ch4-alkene-oxidation',
        title: '烯烃的氧化（KMnO₄ 邻二醇 / 过氧酸环氧化）',
        textbookSection: '第4章 4.4 / 4.6节',
        mechanismType: '周环/协同反应',
        available: true,
      },
    ],
  },
  {
    chapter: 5,
    title: '第五章 炔烃和二烯烃',
    subtitle: '炔烃顺/反选择性还原、1,2/1,4-加成、Diels-Alder 反应',
    items: [
      {
        id: 'ch5-alkyne-reduction',
        title: '炔烃的立体选择性还原（顺式 / 反式烯烃）',
        textbookSection: '第5章 5.3节',
        mechanismType: '自由基反应',
        available: true,
      },
      {
        id: 'ch5-conjugate-addition',
        title: '1,3-丁二烯的 1,2- 与 1,4-共轭加成',
        textbookSection: '第5章 5.8节',
        mechanismType: '亲电加成',
        available: true,
      },
      {
        id: 'ch5-diels-alder',
        title: 'Diels-Alder [4+2] 环加成反应',
        textbookSection: '第5章 5.8节',
        mechanismType: '周环/协同反应',
        available: true,
      },
    ],
  },
  {
    chapter: 6,
    title: '第六章 芳烃',
    subtitle: 'Birch 液氨钠还原、苯的亲电取代 σ-络合物机理',
    items: [
      {
        id: 'ch6-birch-reduction',
        title: '苯的 Birch 液氨钠还原反应',
        textbookSection: '第6章 6.5节',
        mechanismType: '自由基反应',
        available: true,
      },
      {
        id: 'ch6-eas-benzene',
        title: '苯的亲电取代（溴代与 σ-络合物机理）',
        textbookSection: '第6章 6.6节',
        mechanismType: '芳香亲电取代',
        available: true,
      },
    ],
  },
  {
    chapter: 7,
    title: '第七章 立体化学',
    subtitle: '手性碳镜像对映体与 CIP (R/S) 构型沙盒',
    items: [
      {
        id: 'ch7-chiral-rs-sandbox',
        title: '手性碳对映异构体与 CIP (R/S) 构型沙盒',
        textbookSection: '第7章 7.3节',
        mechanismType: '立体化学',
        available: true,
      },
    ],
  },
  {
    chapter: 8,
    title: '第八章 卤代烃',
    subtitle: 'SN2 背面进攻与 E2 反式共平面消去',
    items: [
      {
        id: 'ch8-sn2',
        title: 'SN2 双分子亲核取代',
        textbookSection: '第8章 8.4.1节',
        mechanismType: '亲核取代与消除',
        available: true,
      },
      {
        id: 'ch8-e2',
        title: 'E2 双分子消去（溴乙烷 → 乙烯）',
        textbookSection: '第8章 · 消去反应专题',
        mechanismType: '亲核取代与消除',
        available: true,
      },
    ],
  },
  {
    chapter: 9,
    title: '第九章 醇和酚',
    subtitle: '乙醇铜催化脱氢氧化、邻二醇酸催化脱水与频哪醇重排',
    items: [
      {
        id: 'ch9-ethanol-oxidation',
        title: '乙醇催化氧化生成乙醛（脱去羟基 H 与 α-H）',
        textbookSection: '第9章 9.4节',
        mechanismType: '氧化还原反应',
        available: true,
      },
      {
        id: 'ch9-pinacol-rearrangement',
        title: '频哪醇（Pinacol）1,2-迁移重排',
        textbookSection: '第9章 9.4节',
        mechanismType: '重排反应',
        available: true,
      },
    ],
  },
  {
    chapter: 10,
    title: '第十章 醚和环氧化合物',
    subtitle: '环氧酸/碱区域选择性开环、Claisen [3,3]-σ 重排',
    items: [
      {
        id: 'ch10-epoxide-ring-opening',
        title: '环氧化合物酸催化与碱催化区域选择性开环',
        textbookSection: '第10章 10.6节',
        mechanismType: '亲核取代与消除',
        available: true,
      },
      {
        id: 'ch10-claisen-rearrangement',
        title: '芳基烯丙基醚 Claisen [3,3]-σ 迁移重排',
        textbookSection: '第10章 10.4节',
        mechanismType: '周环/协同反应',
        available: true,
      },
    ],
  },
  {
    chapter: 11,
    title: '第十一章 醛和酮',
    subtitle: '107° 羰基亲核加成、1,2/1,4-共轭加成、羟醛缩合',
    items: [
      {
        id: 'ch11-carbonyl-addition',
        title: '羰基亲核加成（Bürgi–Dunitz 107° 进攻轨迹）',
        textbookSection: '第11章 11.4节',
        mechanismType: '羰基亲核加成',
        available: true,
      },
      {
        id: 'ch11-aldol-condensation',
        title: '羟醛缩合反应（Aldol 加成与共轭脱水）',
        textbookSection: '第11章 11.8节',
        mechanismType: '羰基亲核加成',
        available: true,
      },
      {
        id: 'ch11-conjugate-carbonyl',
        title: 'α,β-不饱和醛酮的 1,2- 与 1,4-共轭加成',
        textbookSection: '第11章 11.11节',
        mechanismType: '羰基亲核加成',
        available: true,
      },
    ],
  },
  {
    chapter: 14,
    title: '第十四章 羧酸',
    subtitle: '¹⁸O 同位素示踪酯化机理、β-酮酸六元环状过渡态受热脱羧',
    items: [
      {
        id: 'ext-esterification-18o',
        title: '乙酸与乙醇酯化反应（¹⁸O 同位素示踪）',
        textbookSection: '第14章 14.3节',
        mechanismType: '亲核酰基取代',
        available: true,
      },
      {
        id: 'ch14-beta-keto-decarboxylation',
        title: 'β-酮酸加热脱羧反应（六元环状过渡态与互变异构）',
        textbookSection: '第14章 14.3节',
        mechanismType: '周环/协同反应',
        available: true,
      },
    ],
  },
  {
    chapter: 15,
    title: '第十五章 羧酸衍生物',
    subtitle: '亲核酰基取代加成-消除双峰势能面、酯顺式六元环热裂解',
    items: [
      {
        id: 'ch15-acyl-substitution',
        title: '羧酸衍生物亲核酰基取代（乙酰氯 + CH₃O⁻）',
        textbookSection: '第15章 15.4节',
        mechanismType: '亲核酰基取代',
        available: true,
      },
      {
        id: 'ch15-ester-pyrolysis',
        title: '酯的热消去反应（乙酸乙酯顺式六元环裂解）',
        textbookSection: '第15章 15.7节',
        mechanismType: '周环/协同反应',
        available: true,
      },
    ],
  },
  {
    chapter: 16,
    title: '第十六章 羧酸衍生物碳负离子反应',
    subtitle: 'Claisen 酯缩合平衡驱动力、Michael 1,4-共轭亲核加成',
    items: [
      {
        id: 'ch16-claisen-condensation',
        title: 'Claisen 酯缩合反应（乙酸甲酯缩合与去质子驱动）',
        textbookSection: '第16章 16.2节',
        mechanismType: '碳负离子反应',
        available: true,
      },
      {
        id: 'ch16-michael-addition',
        title: 'Michael 共轭加成（丙二酸二甲酯 + 丁烯酮）',
        textbookSection: '第16章 16.4节',
        mechanismType: '碳负离子反应',
        available: true,
      },
    ],
  },
];

/**
 * 「基础精选」教学筛选模式推荐排序列表
 * 首项默认展示 ¹⁸O 同位素示踪酯化反应，涵盖酯化、催化氧化、自由基取代、亲电加成与芳环取代
 */
export const BASIC_CURATED_IDS: string[] = [
  'ext-esterification-18o',
  'ch9-ethanol-oxidation',
  'ch2-radical-halogenation',
  'ch4-alkene-halogenation',
  'ch4-peroxide-effect',
  'ch6-eas-benzene',
];
