import React, { useMemo } from 'react';

interface ChemicalEquationProps {
  equation: string;
  note?: string;
}

type EquationToken =
  | { kind: 'side'; raw: string }
  | {
      kind: 'arrow';
      arrowType: 'forward' | 'reversible';
      topCondition?: string;
      bottomCondition?: string;
    };

const SUBSCRIPT_MAP: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
};

const SUPERSCRIPT_MAP: Record<string, string> = {
  '⁺': '+',
  '⁻': '−',
  '‡': '‡',
};

/**
 * 将 Unicode 上下标字符统一标准化后渲染为清晰的 HTML <sub> / <sup> 标签，消除等宽字体粘连挤压
 */
function renderFormattedFormula(text: string): React.ReactNode[] {
  // 1. 先将 Unicode 下标数字还原为普通数字以便统一正则处理，但保留化学计量系数（位于开头的数字）不变
  let normalized = '';
  for (const ch of text) {
    normalized += SUBSCRIPT_MAP[ch] ?? ch;
  }

  // 特殊处理光化学符号 hv / hν
  if (normalized.trim() === 'hv' || normalized.trim() === 'hν') {
    return [
      <span key="hv" className="italic font-serif tracking-normal">
        h
      </span>,
      <span key="nu">ν</span>,
    ];
  }

  // 按三类片段切分：① 元素/右括号后的下标数字；② 电荷/过渡态上标符号 (⁺, ⁻, ‡)；③ 普通字符
  const nodes: React.ReactNode[] = [];
  const regex = /([A-Za-z)\]])(\d+)|([⁺⁻‡])/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(normalized.slice(lastIndex, match.index));
    }
    if (match[1] && match[2]) {
      nodes.push(match[1]);
      nodes.push(
        <sub
          key={`sub-${keyIdx++}`}
          className="text-[0.74em] font-medium leading-none select-text"
        >
          {match[2]}
        </sub>
      );
    } else if (match[3]) {
      nodes.push(
        <sup
          key={`sup-${keyIdx++}`}
          className="text-[0.74em] font-semibold text-sky-300 leading-none ml-[0.5px] select-text"
        >
          {SUPERSCRIPT_MAP[match[3]] ?? match[3]}
        </sup>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < normalized.length) {
    nodes.push(normalized.slice(lastIndex));
  }

  return nodes;
}

/**
 * 在括号嵌套深度为 0 的顶层切分 ` + ` 与 ` / `，防止将分子式内部或括号内的斜杠切断
 */
function splitTopLevelSpecies(
  raw: string
): Array<{ kind: 'molecule'; text: string } | { kind: 'sep'; symbol: '+' | '/' }> {
  const result: Array<
    { kind: 'molecule'; text: string } | { kind: 'sep'; symbol: '+' | '/' }
  > = [];
  let depth = 0;
  let buf = '';

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === '(' || ch === '[' || ch === '（') depth++;
    else if (ch === ')' || ch === ']' || ch === '）') depth = Math.max(0, depth - 1);

    if (depth === 0 && raw.slice(i, i + 3) === ' + ') {
      if (buf.trim()) result.push({ kind: 'molecule', text: buf.trim() });
      result.push({ kind: 'sep', symbol: '+' });
      buf = '';
      i += 2;
      continue;
    }

    if (depth === 0 && raw.slice(i, i + 3) === ' / ') {
      if (buf.trim()) result.push({ kind: 'molecule', text: buf.trim() });
      result.push({ kind: 'sep', symbol: '/' });
      buf = '';
      i += 2;
      continue;
    }

    buf += ch;
  }

  if (buf.trim()) {
    result.push({ kind: 'molecule', text: buf.trim() });
  }

  return result;
}

/**
 * 解析整条方程式中的箭头（支持 `--(条件)-->`、`--(1) 条件1 / 2) 条件2)-->`、`→`、`->`、`⇌`、`⇄`）
 */
function parseEquationTokens(equation: string): EquationToken[] {
  const tokens: EquationToken[] = [];
  const arrowRegex = /--\((.+?)\)-->|->|→|⇌|⇄/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = arrowRegex.exec(equation)) !== null) {
    const before = equation.slice(lastIdx, match.index).trim();
    if (before) {
      tokens.push({ kind: 'side', raw: before });
    }

    const full = match[0];
    if (match[1] !== undefined) {
      const condRaw = match[1].trim();
      // 若条件中含有 ` / `（例如 `1) BH₃ / 2) H₂O₂, OH⁻`），拆分为箭头上方与箭头下方
      const slashParts = condRaw.split(/\s*\/\s*/);
      if (slashParts.length >= 2) {
        tokens.push({
          kind: 'arrow',
          arrowType: 'forward',
          topCondition: slashParts[0],
          bottomCondition: slashParts.slice(1).join(' / '),
        });
      } else {
        tokens.push({
          kind: 'arrow',
          arrowType: 'forward',
          topCondition: condRaw,
        });
      }
    } else if (full === '⇌' || full === '⇄') {
      tokens.push({ kind: 'arrow', arrowType: 'reversible' });
    } else {
      tokens.push({ kind: 'arrow', arrowType: 'forward' });
    }

    lastIdx = arrowRegex.lastIndex;
  }

  const tail = equation.slice(lastIdx).trim();
  if (tail) {
    tokens.push({ kind: 'side', raw: tail });
  }

  return tokens;
}

/**
 * 渲染单个分子单元：保持分子整体不跨行切断，并将末尾空格后的括号注释渲染为柔和徽标
 */
const MoleculeUnit: React.FC<{ text: string }> = ({ text }) => {
  // 匹配分子末尾由空格隔开的括号注释，例如 `CH₃CHBr-CH=CH₂ (1,2-)`，不触碰紧贴原子的结构基团括号如 `(CH₃)₂C(OH)`
  const badgeMatch = text.match(/^(.*?)\s+\(([^()]+)\)$/);
  const formulaText = badgeMatch ? badgeMatch[1].trim() : text;
  const badgeText = badgeMatch ? badgeMatch[2].trim() : null;

  return (
    <span className="inline-flex items-center whitespace-nowrap">
      <span className="font-sans text-[14.5px] font-medium tracking-wide text-slate-100">
        {renderFormattedFormula(formulaText)}
      </span>
      {badgeText && (
        <span className="ml-1.5 px-1.5 py-0.5 rounded-md bg-sky-500/10 border border-sky-400/25 text-[11px] font-normal text-sky-300/90 leading-tight">
          {renderFormattedFormula(badgeText)}
        </span>
      )}
    </span>
  );
};

/**
 * 标准教材级矢量反应箭头（支持上/下反应条件及可逆双半箭头）
 */
const ReactionArrowSvg: React.FC<{
  arrowType: 'forward' | 'reversible';
  topCondition?: string;
  bottomCondition?: string;
}> = ({ arrowType, topCondition, bottomCondition }) => {
  if (arrowType === 'reversible') {
    return (
      <span
        className="inline-flex items-center justify-center mx-1.5 align-middle shrink-0"
        aria-label="可逆反应"
      >
        <svg
          width="30"
          height="16"
          viewBox="0 0 30 16"
          fill="none"
          className="text-sky-400"
        >
          {/* 上半箭头（向右鱼钩） */}
          <line
            x1="2"
            y1="5.5"
            x2="27"
            y2="5.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M22.5 2L27.5 5.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* 下半箭头（向左鱼钩） */}
          <line
            x1="3"
            y1="10.5"
            x2="28"
            y2="10.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M7.5 14L2.5 10.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </span>
    );
  }

  const hasConditions = Boolean(topCondition || bottomCondition);

  if (!hasConditions) {
    return (
      <span
        className="inline-flex items-center justify-center mx-1.5 align-middle shrink-0"
        aria-label="生成"
      >
        <svg
          width="28"
          height="14"
          viewBox="0 0 28 14"
          fill="none"
          className="text-sky-400"
        >
          <line
            x1="2"
            y1="7"
            x2="24"
            y2="7"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M20 3L25.5 7L20 11"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }

  return (
    <span className="inline-flex flex-col items-center justify-center mx-2 my-0.5 align-middle shrink-0 min-w-[52px]">
      {topCondition && (
        <span className="px-1.5 text-xs text-sky-300 font-medium leading-tight whitespace-nowrap mb-0.5">
          {renderFormattedFormula(topCondition)}
        </span>
      )}
      <svg
        className="w-full h-3 text-sky-400 min-w-[48px]"
        viewBox="0 0 100 12"
        preserveAspectRatio="none"
      >
        <line
          x1="2"
          y1="6"
          x2="94"
          y2="6"
          stroke="currentColor"
          strokeWidth="1.8"
          vectorEffect="non-scaling-stroke"
        />
        <polygon points="100,6 91,2 93,6 91,10" fill="currentColor" />
      </svg>
      {bottomCondition && (
        <span className="px-1.5 text-[11px] text-amber-300/90 font-medium leading-tight whitespace-nowrap mt-0.5">
          {renderFormattedFormula(bottomCondition)}
        </span>
      )}
    </span>
  );
};

export const ChemicalEquation: React.FC<ChemicalEquationProps> = ({
  equation,
  note,
}) => {
  const tokens = useMemo(() => parseEquationTokens(equation), [equation]);

  return (
    <div className="space-y-2 select-text">
      {/* 标准矢量化学方程式主体 */}
      <div className="flex flex-wrap items-center gap-y-1.5 leading-relaxed">
        {tokens.map((tok, tIdx) => {
          if (tok.kind === 'arrow') {
            return (
              <ReactionArrowSvg
                key={`arr-${tIdx}`}
                arrowType={tok.arrowType}
                topCondition={tok.topCondition}
                bottomCondition={tok.bottomCondition}
              />
            );
          }

          const pieces = splitTopLevelSpecies(tok.raw);
          return (
            <React.Fragment key={`side-${tIdx}`}>
              {pieces.map((p, pIdx) =>
                p.kind === 'sep' ? (
                  <span
                    key={`sep-${tIdx}-${pIdx}`}
                    className={`mx-1.5 font-sans text-sm select-none ${
                      p.symbol === '+'
                        ? 'text-slate-400 font-medium'
                        : 'text-slate-500 font-normal'
                    }`}
                  >
                    {p.symbol}
                  </span>
                ) : (
                  <MoleculeUnit key={`mol-${tIdx}-${pIdx}`} text={p.text} />
                )
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* 中文物质名称转化对照说明 */}
      {note && (
        <div className="pt-2 border-t border-slate-800/80 text-xs text-slate-400 leading-relaxed break-words whitespace-normal">
          {note}
        </div>
      )}
    </div>
  );
};
