import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, ClipboardList, Download, FlaskConical, ImagePlus, Layers3, Maximize, ScanText, Sparkles, Upload, X } from 'lucide-react';
import {
  createWorkbenchDocument, MAX_WORKBENCH_EQUATION_LENGTH, MAX_WORKBENCH_FILE_BYTES, MAX_WORKBENCH_NOTE_LENGTH,
  parseWorkbenchDocument, serializeWorkbenchDocument, type WorkbenchDocument, type WorkbenchSection, type WorkbenchSide,
} from '../../utils/workbenchDocument';
import { calculateWorkbenchAmounts, formatWorkbenchSpecies, inspectWorkbenchEquation, suggestWorkbenchBalance, type WorkbenchEquation } from '../../utils/workbenchStoichiometry';
import { DEFAULT_REACTION } from '../../data/reactions';
import type { ReactionData, ReactionVariant } from '../../types/reaction';
import type { GeneratedLesson } from '../../utils/lessonGeneration';
import { IMAGE_ACCEPT, prepareLessonImage, readLessonImage, type LessonImageWork } from '../../utils/lessonImage';
import type { LessonApiConfig } from '../../utils/lessonModel';
import { LessonApiSettings } from '../lesson/LessonApiSettings';
import '../lesson/lesson.css';
import { prepareClassroomComparison } from '../../utils/classroomComparison';
import { TrackingDiagram } from '../tracking/StructureTrackingDiagram';
import './chemistry-workbench.css';

const Structure = lazy(() => import('./WorkbenchStructure'));
const LessonPreview = lazy(() => import('./WorkbenchLessonPreview'));
const DEFAULT_EQUATION = 'C₂H₄ + H₂ → C₂H₆';
const SESSION_KEY = 'chemistry-workbench-session-v1';
const IONIC_EQUATION = 'H⁺ + OH⁻ → H₂O';
const SIDES = ['A', 'B'] as const;
const SECTIONS = [
  { id: 'equation', label: '反应式', icon: ClipboardList },
  { id: 'amounts', label: '用量实验', icon: FlaskConical },
  { id: 'structure', label: '结构对照', icon: Layers3 },
  { id: 'lesson', label: '课件', icon: BookOpen },
] as const;

interface Props {
  section: WorkbenchSection;
  savedDocument?: WorkbenchDocument;
  contextEquation: string;
  contextCanOpenStructure: boolean;
  contextReaction?: ReactionData;
  contextVariant?: ReactionVariant;
  api: LessonApiConfig | null;
  onApiChange: (config: LessonApiConfig | null) => void;
  onDocumentChange: (record: WorkbenchDocument) => void;
  onNavigate: (page: WorkbenchSection) => void;
  onClose: () => void;
}

function initialDocument() {
  return { ...createWorkbenchDocument(DEFAULT_EQUATION), quantities: [3, 2] };
}

function restoreSession() {
  try {
    return parseWorkbenchDocument(sessionStorage.getItem(SESSION_KEY) ?? '') ?? initialDocument();
  } catch {
    return initialDocument();
  }
}

function comparableEquation(equation: string) {
  return equation.replace(/[₀-₉]/g, digit => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(digit)))
    .replace(/->|⟶|⇒/g, '→').replace(/\s+/g, '');
}

function ParticleTray({ amount, variant }: { amount: number; variant: number }) {
  return <div className="wb-particles" data-particle={variant % 4} aria-hidden="true">
    {Array.from({ length: Math.min(amount, 12) }, (_, i) => <i key={i} />)}
    {amount > 12 && <small>+{amount - 12}</small>}
    {amount === 0 && <small>0</small>}
  </div>;
}

function AmountResults({ equation, quantities, showAnswers = true }: {
  equation: WorkbenchEquation;
  quantities: number[];
  showAnswers?: boolean;
}) {
  const result = calculateWorkbenchAmounts(equation, quantities);
  return (
    <div className="wb-results">
      <div>
        <h3>反应前</h3>
        {equation.reactants.map((species, index) => <div className="wb-result-row" key={index}>
          <span>{formatWorkbenchSpecies(species)}</span>
          <ParticleTray amount={quantities[index]} variant={index} />
          <strong>{quantities[index]} 个</strong>
        </div>)}
      </div>
      {showAnswers && result && <div>
        <h3>理论结果</h3>
        {equation.products.map((species, index) => <div className="wb-result-row" key={'p' + index}>
          <span>{formatWorkbenchSpecies(species)}</span>
          <ParticleTray amount={result.productAmounts[index]} variant={index + 2} />
          <strong>生成 {result.productAmounts[index]} 个</strong>
        </div>)}
        {equation.reactants.map((species, index) => <div className="wb-result-row" key={'r' + index}>
          <span>{formatWorkbenchSpecies(species)}</span>
          <ParticleTray amount={result.leftovers[index]} variant={index} />
          <strong>剩余 {result.leftovers[index]} 个</strong>
        </div>)}
        <p className="wb-limit">限量反应物 {result.limiting.map(index => formatWorkbenchSpecies(equation.reactants[index])).join('、')}</p>
      </div>}
    </div>
  );
}

function LessonDiagrams({ record, showAnswers }: { record: WorkbenchDocument; showAnswers: boolean }) {
  const [diagrams, setDiagrams] = useState<ReturnType<typeof prepareClassroomComparison>['figures']>();
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!record.structureViews.A && !record.structureViews.B) {
      setDiagrams(undefined);
      return;
    }
    let current = true;
    setPending(true);
    setDiagrams(undefined);
    void import('./WorkbenchStructure').then(async module => {
      const resolution = await module.resolveWorkbenchStructure(record.equation, record.hints);
      if (!current) return;
      if ('reaction' in resolution) setDiagrams(prepareClassroomComparison(resolution.reaction, record.structureViews, {
        concealMarks: !showAnswers,
        neutralTitles: !showAnswers,
      }).figures);
      setPending(false);
    }).catch(() => { if (current) setPending(false); });
    return () => { current = false; };
  }, [record.equation, record.hints, record.structureViews, showAnswers]);

  if (!record.structureViews.A && !record.structureViews.B) return null;
  return <section className="wb-handout-section" aria-label="课件结构对照">
    <h3>结构对照</h3>
    {pending ? <p role="status">正在读取保存的结构…</p> : diagrams?.A || diagrams?.B ?
      <div className="wb-pair">{SIDES.map(side => diagrams[side] && <section key={side} aria-label={side + ' 组结构'}>
        {!showAnswers && <h3>{side} 组</h3>}
        <TrackingDiagram figure={diagrams[side]} />
      </section>)}</div>
      : <p>当前反应的结构暂时无法重建。</p>}
  </section>;
}

function downloadDocument(record: WorkbenchDocument) {
  const content = serializeWorkbenchDocument(record);
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = '化学工作台课件.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ChemistryWorkbench({
  section, savedDocument, contextEquation, contextCanOpenStructure, contextReaction = DEFAULT_REACTION,
  contextVariant, api, onApiChange, onDocumentChange, onNavigate, onClose,
}: Props) {
  const [starter] = useState(restoreSession);
  const record = savedDocument ?? starter;
  const [draft, setDraft] = useState(record.equation);
  const [status, setStatus] = useState('');
  const [photo, setPhoto] = useState('');
  const [imageWork, setImageWork] = useState<LessonImageWork>();
  const [imageMessage, setImageMessage] = useState('');
  const [imageError, setImageError] = useState('');
  const [apiFocus, setApiFocus] = useState(0);
  const [generatedLesson, setGeneratedLesson] = useState<GeneratedLesson>();
  const [generating, setGenerating] = useState(false);
  const [answerVisible, setAnswerVisible] = useState(true);
  const fileInput = useRef<HTMLInputElement>(null);
  const handout = useRef<HTMLElement>(null);
  const [fullscreenHandout, setFullscreenHandout] = useState(false);
  const fileRequest = useRef(0);
  const photoRequest = useRef(0);
  const recognition = useRef<AbortController>();
  const generation = useRef(0);
  const equationField = useRef<HTMLTextAreaElement>(null);

  const submitted = useMemo(() => inspectWorkbenchEquation(record.equation), [record.equation]);
  const inspected = useMemo(() => inspectWorkbenchEquation(draft), [draft]);
  const equation = submitted.atomsBalanced && submitted.chargeBalanced ? submitted.equation : undefined;
  const oneLine = !/[\r\n]/.test(draft.trim());
  const validDraft = oneLine && inspected.equation && inspected.atomsBalanced && inspected.chargeBalanced;
  const suggested = useMemo(() => inspected.equation && !validDraft ? suggestWorkbenchBalance(inspected.equation, draft) : undefined, [draft, inspected, validDraft]);
  const sameEquation = comparableEquation(draft) === comparableEquation(record.equation);
  const canUseClassroomStructure = oneLine && contextCanOpenStructure && comparableEquation(draft) === comparableEquation(contextEquation);
  const inputBusy = Boolean(imageWork) || generating;
  const activeSection = SECTIONS.find(item => item.id === section);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, serializeWorkbenchDocument(record));
    } catch {
      // The live session is still usable if browser storage is unavailable.
    }
  }, [record]);

  function applyEquation(structureOnly = false) {
    if (inputBusy || (!validDraft && !(structureOnly && canUseClassroomStructure))) return;
    const nextEquation = structureOnly ? contextEquation.trim() : sameEquation ? record.equation : draft.trim();
    commitEquation(nextEquation);
    setStatus(structureOnly ? '已带入教材反应结构。' : '反应式已应用到工作台。');
    if (structureOnly) onNavigate('structure');
  }

  function commitEquation(nextEquation: string) {
    ++fileRequest.current;
    if (nextEquation !== record.equation) {
      onDocumentChange(nextEquation === DEFAULT_EQUATION ? initialDocument() : createWorkbenchDocument(nextEquation));
      setGeneratedLesson(undefined);
    }
    setDraft(nextEquation);
  }

  async function generateLesson() {
    if (inputBusy || (!validDraft && !canUseClassroomStructure)) return;
    const version = ++generation.current;
    const nextEquation = sameEquation ? record.equation : draft.trim();
    ++fileRequest.current;
    setGenerating(true);
    setStatus('');
    try {
      const { findLessonReference, createLocalLesson } = await import('../../utils/lessonGeneration');
      const reference = await findLessonReference(nextEquation, contextReaction, contextVariant, { preserveEquationConditions: true });
      const hints = sameEquation ? record.hints : undefined;
      const result = createLocalLesson({ topic: nextEquation, audience: '高中', minutes: 10 }, reference, { structures: hints, endpointsOnly: true });
      if (version !== generation.current) return;
      commitEquation(nextEquation);
      setGeneratedLesson(result);
      setAnswerVisible(true);
      onNavigate('lesson');
      setStatus('教案已生成。');
    } catch {
      if (version === generation.current) setStatus('暂时无法生成教案，请重试。');
    } finally {
      if (version === generation.current) setGenerating(false);
    }
  }

  async function openFile(file: File) {
    const request = ++fileRequest.current;
    if (file.size > MAX_WORKBENCH_FILE_BYTES) {
      setStatus('课件文件过大。');
      return;
    }
    ++generation.current;
    setGenerating(false);
    try {
      const opened = parseWorkbenchDocument(await file.text());
      if (request !== fileRequest.current) return;
      if (!opened) {
        setStatus('无法读取课件，请选择化学工作台导出的 JSON。');
        return;
      }
      onDocumentChange(opened);
      setDraft(opened.equation);
      clearPhoto();
      setGeneratedLesson(undefined);
      setAnswerVisible(true);
      onNavigate('lesson');
      setStatus('课件已打开。');
    } catch {
      if (request === fileRequest.current) setStatus('无法读取这个文件。');
    }
  }

  function clearPhoto() {
    ++photoRequest.current;
    const controller = recognition.current;
    recognition.current = undefined;
    controller?.abort();
    setPhoto('');
    setImageWork(undefined);
    setImageMessage('');
    setImageError('');
  }

  async function openPhoto(file: File) {
    clearPhoto();
    const request = photoRequest.current;
    setImageWork('loading');
    try {
      const prepared = await prepareLessonImage(file);
      if (request === photoRequest.current) setPhoto(prepared);
    } catch (error) {
      if (request === photoRequest.current) setImageError(error instanceof Error ? error.message : '图片读取失败。');
    } finally {
      if (request === photoRequest.current) setImageWork(undefined);
    }
  }

  async function recognizePhoto() {
    if (!api || !photo || inputBusy || recognition.current) return;
    const controller = new AbortController();
    recognition.current = controller;
    setImageWork('reading');
    setImageMessage('');
    setImageError('');
    const timeout = window.setTimeout(() => controller.abort(), 30_000);
    try {
      const { transcription, review } = await readLessonImage(api, photo, controller.signal);
      if (recognition.current !== controller) return;
      setDraft(transcription);
      setImageMessage(['已填入输入框。请对照原图核对下标、系数和电荷。',
        transcription.includes('\n') && '请保留本次要讲的一条方程式。', review].filter(Boolean).join(' '));
      requestAnimationFrame(() => equationField.current?.focus());
    } catch (error) {
      if (recognition.current !== controller) return;
      setImageError(controller.signal.aborted ? '图片识别超时，请重试。'
        : error instanceof TypeError ? '无法连接识图接口，请核对地址，或对照图片手动录入。'
        : error instanceof Error ? error.message : '图片识别失败。');
    } finally {
      window.clearTimeout(timeout);
      if (recognition.current === controller) {
        recognition.current = undefined;
        setImageWork(undefined);
      }
    }
  }

  useEffect(() => () => {
    ++fileRequest.current;
    ++photoRequest.current;
    ++generation.current;
    const controller = recognition.current;
    recognition.current = undefined;
    controller?.abort();
  }, []);

  function updateQuantity(index: number, raw: string) {
    const quantity = Number(raw);
    if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > 999) return;
    const quantities = [...record.quantities];
    quantities[index] = quantity;
    onDocumentChange({ ...record, quantities });
  }

  function captureAmount(side: WorkbenchSide) {
    if (!equation || !calculateWorkbenchAmounts(equation, record.quantities)) return;
    onDocumentChange({ ...record, amountViews: { ...record.amountViews, [side]: [...record.quantities] } });
    setStatus('已保存 ' + side + ' 组用量。');
  }

  async function showPresentation() {
    try {
      if (!handout.current?.requestFullscreen) throw new Error();
      await handout.current.requestFullscreen();
    } catch {
      setStatus('此浏览器暂时无法切换课件全屏。');
    }
  }

  useEffect(() => {
    function syncFullscreen() { setFullscreenHandout(document.fullscreenElement === handout.current); }
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  return (
    <div className="chem-workbench">
      <header className="wb-header">
        <div className="wb-header-inner">
          <div className="wb-brand"><FlaskConical size={20} aria-hidden="true" /><strong>化学工作台</strong></div>
          <div className="wb-header-actions">
            <input hidden aria-label="课件文件" ref={fileInput} type="file" accept=".json,application/json" onChange={event => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              if (file) void openFile(file);
            }} />
            <button className="wb-button" type="button" onClick={() => fileInput.current?.click()}><Upload size={16} />打开课件</button>
            <button className="wb-button" type="button" onClick={onClose}><ArrowLeft size={16} />反应课堂</button>
          </div>
        </div>
      </header>

      <main className="wb-body">
        <section className="wb-reaction" aria-label="当前反应">
          <p>当前反应</p>
          <div className="wb-equation">{record.equation}</div>
          <span className="wb-state" data-ok={Boolean(equation)}>{equation ? '原子数与净电荷守恒' : '等待核对反应式'}</span>
        </section>
        <nav className="wb-tabs" aria-label="化学工作台页面">
          {SECTIONS.map(({ id, label, icon: Icon }) => <button key={id} type="button"
            aria-current={section === id ? 'page' : undefined} onClick={() => {
              setStatus('');
              onNavigate(id);
            }}><Icon size={17} aria-hidden="true" />{label}</button>)}
        </nav>
        {status && <p className="wb-status" role="status">{status}</p>}
        <section className="wb-panel" aria-label={activeSection?.label}>
          {section === 'equation' && <>
            <h1>核对反应式</h1>
            <div className="wb-equation-layout">
              <div className="wb-card">
                <label className="wb-field">反应式<textarea ref={equationField} value={draft} maxLength={MAX_WORKBENCH_EQUATION_LENGTH}
                  disabled={inputBusy} aria-describedby={imageMessage ? 'wb-image-feedback' : undefined}
                  onChange={event => { setDraft(event.target.value); setStatus(''); }} rows={3} placeholder="例如 C₂H₄ + H₂ → C₂H₆" /></label>
                <div className="wb-samples">
                  <button type="button" disabled={inputBusy} onClick={() => setDraft(DEFAULT_EQUATION)}>乙烯加氢</button>
                  <button type="button" disabled={inputBusy} onClick={() => setDraft(IONIC_EQUATION)}>酸碱中和</button>
                  <button type="button" disabled={inputBusy} onClick={() => setDraft(contextEquation.slice(0, MAX_WORKBENCH_EQUATION_LENGTH))}>带入当前课堂反应</button>
                </div>
                <div className="wb-actions">
                  <button className="wb-button wb-primary" type="button" disabled={!validDraft || inputBusy} onClick={() => applyEquation()}>应用反应式</button>
                  {!validDraft && canUseClassroomStructure && <button className="wb-button" type="button" disabled={inputBusy}
                    onClick={() => applyEquation(true)}>使用课堂结构</button>}
                  <label className="wb-button wb-photo-input"><ImagePlus size={16} />{photo ? '更换反应图片' : '上传反应图片'}
                    <input type="file" accept={IMAGE_ACCEPT} aria-label="上传反应式参考图" disabled={generating} onChange={event => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = '';
                      if (file) void openPhoto(file);
                    }} />
                  </label>
                  <button className={imageMessage ? 'wb-button wb-primary' : 'wb-button'} type="button" disabled={inputBusy || (!validDraft && !canUseClassroomStructure)}
                    onClick={() => void generateLesson()}><Sparkles size={16} />{generating ? '正在生成教案…' : '生成教案'}</button>
                  {draft.trim() === record.equation && equation && <button className="wb-button" type="button"
                    onClick={() => onNavigate('amounts')}>进入用量实验<ArrowRight size={15} /></button>}
                </div>
                {!sameEquation && (record.amountViews.A || record.amountViews.B || record.structureViews.A || record.structureViews.B) &&
                  <p className="wb-note">应用新反应式会开始一份新记录。当前课件可在课件页下载。</p>}
                {!oneLine && <p className="wb-note">每次生成一条反应的教案，请先保留其中一条方程式。</p>}
                {photo && <div className="wb-photo">
                  <img className="wb-reference-photo" src={photo} alt="待核对的化学反应原图" />
                  <div className="wb-actions">
                    {api
                      ? <button className="wb-button wb-primary" type="button" disabled={inputBusy} onClick={() => void recognizePhoto()}>
                        <ScanText size={16} />识别到输入框</button>
                      : <button className="wb-button" type="button" onClick={() => setApiFocus(count => count + 1)}>
                        <ScanText size={16} />配置识图接口</button>}
                    <button className="wb-button" type="button" onClick={clearPhoto}><X size={16} />移除图片</button>
                  </div>
                  <p className="wb-note">{api ? '点击识别会把图片发送到已配置的接口。' : '配置支持图片的 API，也可以对照原图手动录入。'}</p>
                </div>}
                {(imageWork || imageMessage) && <p className="wb-note" role="status" id="wb-image-feedback">
                  {imageWork === 'loading' ? '正在打开图片…' : imageWork === 'reading' ? '正在识别图片…' : imageMessage}
                </p>}
                {imageError && <p className="lesson-api-error" role="alert">{imageError}</p>}
                <LessonApiSettings api={api} onChange={config => { onApiChange(config); setImageError(''); }}
                  disabled={inputBusy} focusRequest={apiFocus}
                  action="配置兼容 Chat Completions 的视觉模型。图片只在点击识别时发送，教案在本地生成。" />
              </div>
              <section className="wb-card" aria-label="守恒核对">
                <h2>守恒核对</h2>
                {oneLine && inspected.equation ? <>
                  <table className="wb-table">
                    <thead><tr><th>项目</th><th>反应物</th><th>产物</th></tr></thead>
                    <tbody>
                      {inspected.rows.map(row => <tr key={row.element} data-mismatch={row.reactants !== row.products}>
                        <th scope="row">{row.element}</th><td>{String(row.reactants)}</td><td>{String(row.products)}</td>
                      </tr>)}
                      <tr data-mismatch={inspected.reactantCharge !== inspected.productCharge}><th scope="row">净电荷</th>
                        <td>{String(inspected.reactantCharge)}</td><td>{String(inspected.productCharge)}</td></tr>
                    </tbody>
                  </table>
                  <p className="wb-check" data-ok={Boolean(validDraft)}>{validDraft ? '原子数与净电荷守恒' : '请检查两侧系数与电荷'}</p>
                  {suggested && <button className="wb-button" type="button" disabled={inputBusy} onClick={() => setDraft(suggested)}>采用配平建议</button>}
                </> : <p className="wb-note">请给出反应物和产物，用箭头连接两侧。</p>}
              </section>
            </div>
          </>}

          {section === 'amounts' && <>
            <h1>用量实验</h1>
            {!equation ? <p className="wb-note">先回到反应式页面核对方程式。</p> : <>
              <p className="wb-note">按已配平的方程式，以完整粒子组计算理论用量。</p>
              <div className="wb-amount-grid">
                <div className="wb-card">
                  <h2>初始粒子数</h2>
                  {equation.reactants.map((species, index) => <label className="wb-field wb-quantity" key={index}>
                    <span>{formatWorkbenchSpecies(species)}<small>个</small></span>
                    <input type="number" aria-label={'初始用量 ' + formatWorkbenchSpecies(species)} inputMode="numeric"
                      min={0} max={999} step={1} value={record.quantities[index] ?? 0}
                      onChange={event => updateQuantity(index, event.target.value)} />
                  </label>)}
                  <div className="wb-actions">
                    {SIDES.map(side => <button key={side} type="button" className={side === 'A' ? 'wb-button wb-primary' : 'wb-button'}
                      onClick={() => captureAmount(side)}>保存 {side} 组用量</button>)}
                  </div>
                </div>
                <div className="wb-card"><AmountResults equation={equation} quantities={record.quantities} /></div>
              </div>
              {SIDES.some(side => record.amountViews[side]) && <section className="wb-page-pair">
                <h2>用量对照</h2>
                <div className="wb-pair">
                  {SIDES.map(side => <section className="wb-card" key={side} aria-label={side + ' 组用量'}>
                    <h3>{side} 组</h3>
                    {record.amountViews[side] ?
                      <AmountResults equation={equation} quantities={record.amountViews[side]} /> : <p className="wb-note">还未保存</p>}
                  </section>)}
                </div>
                <button className="wb-button" type="button" onClick={() => onNavigate('lesson')}>在课件中查看对照<ArrowRight size={15} /></button>
              </section>}
            </>}
          </>}

          {section === 'structure' && <>
            <h1>结构对照</h1>
            {!record.equation.trim() ? <p className="wb-note">请先录入反应式。</p> :
              <Suspense fallback={<p role="status">正在打开结构视图…</p>}>
                <Structure equation={record.equation} hints={record.hints} views={record.structureViews}
                  onHintsChange={hints => onDocumentChange({ ...record, hints, structureViews: {} })}
                  onCapture={(side, view) => {
                    onDocumentChange({ ...record, structureViews: { ...record.structureViews, [side]: view } });
                    setStatus('已保存 ' + side + ' 组结构画面。');
                  }} />
              </Suspense>}
          </>}

          {section === 'lesson' && <>
            <div className="wb-page-heading">
              <h1>课件</h1>
              <div className="wb-actions">
                <button className="wb-button" type="button" onClick={() => setAnswerVisible(!answerVisible)}>
                  {answerVisible ? '学生预览' : '显示参考结果'}
                </button>
                <button className="wb-button" type="button" onClick={() => void showPresentation()}><Maximize size={15} />投屏课件</button>
                <button className="wb-button wb-primary" type="button" onClick={() => {
                  try {
                    downloadDocument(record);
                    setStatus('课件已下载。');
                  } catch {
                    setStatus('当前记录无法导出，请核对反应式与已保存内容。');
                  }
                }}><Download size={16} />下载课件</button>
              </div>
            </div>
            {answerVisible && generatedLesson && <Suspense fallback={<p role="status">正在打开教案…</p>}>
              <LessonPreview key={generatedLesson.input.topic} lesson={generatedLesson} onEditStructure={() => onNavigate('structure')} onEdit={() => {
                onNavigate('equation');
                requestAnimationFrame(() => equationField.current?.focus());
              }} />
            </Suspense>}
            {answerVisible && <div className="wb-card wb-lesson-fields">
              {([
                ['conditions', '条件与假设'], ['observation', '观察与讲解'], ['source', '资料来源'], ['question', '练习题'],
              ] as const).map(([key, label]) => <label className="wb-field" key={key}>{label}
                <textarea value={record.notes[key]} maxLength={MAX_WORKBENCH_NOTE_LENGTH} rows={2}
                  onChange={event => onDocumentChange({ ...record, notes: { ...record.notes, [key]: event.target.value } })} />
              </label>)}
              {record.amountViews.A && record.amountViews.B && !record.notes.question &&
                <button type="button" className="wb-button" onClick={() => onDocumentChange({ ...record,
                  notes: { ...record.notes, question: '比较 A、B 两组。各组的限量反应物是什么？分别生成和剩余多少粒子？' },
                })}>生成用量对照题</button>}
            </div>}

            <article className="wb-card wb-handout" ref={handout} aria-label="课件内容">
              {fullscreenHandout && <button className="wb-button wb-exit-fullscreen" type="button"
                onClick={() => void document.exitFullscreen()}>退出投屏</button>}
              <h2>反应课件</h2>
              <p className="wb-equation">{record.equation}</p>
              {record.notes.conditions && <p><strong>条件与假设</strong> {record.notes.conditions}</p>}
              {record.notes.question && <p className="wb-question"><strong>练习</strong> {record.notes.question}</p>}
              {equation && SIDES.some(side => record.amountViews[side]) && <section className="wb-handout-section" aria-label="课件用量对照">
                <h3>用量对照</h3>
                <div className="wb-pair">{SIDES.map(side => record.amountViews[side] && <section key={side} className="wb-card" aria-label={side + ' 组用量'}>
                  <h3>{side} 组</h3>
                  <AmountResults equation={equation} quantities={record.amountViews[side]} showAnswers={answerVisible} />
                </section>)}</div>
              </section>}
              <LessonDiagrams key={String(answerVisible)} record={record} showAnswers={answerVisible} />
              {answerVisible && record.notes.observation && <p><strong>观察与讲解</strong> {record.notes.observation}</p>}
              {record.notes.source && <p><strong>来源</strong> {record.notes.source}</p>}
              {!record.notes.question && !SIDES.some(side => record.amountViews[side] || record.structureViews[side]) &&
                <p className="wb-note">可以从用量实验或结构对照保存画面，也可以在上方填写练习题。</p>}
            </article>
          </>}
        </section>
      </main>
    </div>
  );
}
