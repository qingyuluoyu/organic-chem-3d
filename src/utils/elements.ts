import { AtomDef } from '../types/reaction';

export interface ElementVisual {
  color: string;
  emissive: string;
  radius: number;
  nameZh: string;
}

export const ELEMENT_VISUALS: Record<AtomDef['element'], ElementVisual> = {
  C: {
    color: '#475569',
    emissive: '#0f172a',
    radius: 0.38,
    nameZh: '碳',
  },
  H: {
    color: '#f1f5f9',
    emissive: '#334155',
    radius: 0.24,
    nameZh: '氢',
  },
  O: {
    color: '#ef4444',
    emissive: '#450a0a',
    radius: 0.35,
    nameZh: '氧',
  },
  N: {
    color: '#3b82f6',
    emissive: '#172554',
    radius: 0.36,
    nameZh: '氮',
  },
  F: {
    color: '#84cc16',
    emissive: '#1a2e05',
    radius: 0.32,
    nameZh: '氟',
  },
  Cl: {
    color: '#22c55e',
    emissive: '#052e16',
    radius: 0.43,
    nameZh: '氯',
  },
  Br: {
    color: '#d97706',
    emissive: '#451a03',
    radius: 0.47,
    nameZh: '溴',
  },
  I: {
    color: '#a855f7',
    emissive: '#3b0764',
    radius: 0.52,
    nameZh: '碘',
  },
  B: {
    color: '#f472b6',
    emissive: '#500724',
    radius: 0.37,
    nameZh: '硼',
  },
  S: {
    color: '#eab308',
    emissive: '#422006',
    radius: 0.43,
    nameZh: '硫',
  },
  P: {
    color: '#f97316',
    emissive: '#431407',
    radius: 0.42,
    nameZh: '磷',
  },
  Zn: {
    color: '#7c8ea6',
    emissive: '#1e293b',
    radius: 0.46,
    nameZh: '锌',
  },
  Mg: {
    color: '#4ade80',
    emissive: '#064e3b',
    radius: 0.44,
    nameZh: '镁',
  },
  Hg: {
    color: '#94a3b8',
    emissive: '#1e293b',
    radius: 0.50,
    nameZh: '汞',
  },
  Mn: {
    color: '#9c36b5',
    emissive: '#3b0764',
    radius: 0.46,
    nameZh: '锰',
  },
  Na: {
    color: '#ab5cf2',
    emissive: '#3b0764',
    radius: 0.48,
    nameZh: '钠',
  },
  Fe: {
    color: '#e06633',
    emissive: '#431407',
    radius: 0.45,
    nameZh: '铁',
  },
  Li: {
    color: '#cc80ff',
    emissive: '#3b0764',
    radius: 0.44,
    nameZh: '锂',
  },
  Cu: {
    color: '#c88033',
    emissive: '#431407',
    radius: 0.45,
    nameZh: '铜',
  },
};
