import { useEffect, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react';
import { ArrowUpRight, Clipboard, FlaskConical, ImagePlus, Maximize2, ScanText, Sparkles, X } from 'lucide-react';
import type { ReactionData, ReactionVariant } from '../../types/reaction';
import {
  createLocalLesson, findLessonReference, formatGeneratedLesson, generateModelLesson, inspectLessonInput,
  LESSON_EXAMPLE, type GeneratedLesson, type LessonGenerationState, type LessonInput, type LessonScene,
} from '../../utils/lessonGeneration';
import type { LessonApiConfig } from '../../utils/lessonModel';
import { getLessonImageStage, IMAGE_ACCEPT, prepareLessonImage, readLessonImage, type LessonImageWork } from '../../utils/lessonImage';
import { ChemicalEquation } from '../common/ChemicalEquation';
import { LessonApiSettings } from './LessonApiSettings';

interface GeneratorProps extends LessonGenerationState {
  reaction: ReactionData;
  variant?: ReactionVariant;
  visible: boolean;
  activeTime?: number;
  api: LessonApiConfig | null;
  onApiChange: (api: LessonApiConfig | null) => void;
}

const SOURCE_LABEL = { script: '剧本教案', equation: '方程式读写教案', inquiry: '探究教案', model: '模型生成教案' };
const IMAGE_STAGE_LABEL = {
  opening: '正在打开图片',
  waiting: '图片待识别',
  manual: '请人工核对',
  reading: '正在识别图片',
  identified: '已识别文字',
};
const INPUT_REVIEW = {
  'no-equation': '未识别到反应式。可直接生成教案，或另起一行补充反应式。',
  multiple: '检测到多条反应式。可保留本次要讲的一条以进行校验。',
  syntax: '暂无法校验守恒。请核对箭头、物种写法和电荷（如 Fe³⁺）。',
};

export function LessonGenerator({ reaction, variant, visible, activeTime, api, onApiChange, result, onGenerate, onOpenScene, onPresentScene }: GeneratorProps) {
  const [topic, setTopic] = useState(result?.input.topic ?? '');
  const [audience, setAudience] = useState<LessonInput['audience']>(result?.input.audience ?? '高中');
  const [minutes, setMinutes] = useState(result?.input.minutes ?? 10);
  const [working, setWorking] = useState(false);
  const [imageWork, setImageWork] = useState<LessonImageWork>();
  const [image, setImage] = useState('');
  const [imageMessage, setImageMessage] = useState('');
  const [imageError, setImageError] = useState<{ work: LessonImageWork; message: string }>();
  const [error, setError] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [apiFocusRequest, setApiFocusRequest] = useState(0);
  const request = useRef<AbortController>();
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const topicField = useRef<HTMLTextAreaElement>(null);
  const imageField = useRef<HTMLInputElement>(null);
  const recognizeButton = useRef<HTMLButtonElement>(null);
  const showNewResult = useRef(false);
  const busy = working || Boolean(imageWork);
  const preflight = inspectLessonInput(topic);
  const imageStage = getLessonImageStage({
    work: imageWork, hasImage: Boolean(image), canRead: Boolean(api),
    identified: Boolean(imageMessage), failed: imageError?.work === 'reading',
  });

  useEffect(() => () => {
    const controller = request.current;
    request.current = undefined;
    controller?.abort();
  }, []);

  useEffect(() => {
    if (visible && result && showNewResult.current) {
      showNewResult.current = false;
      resultHeading.current?.focus();
    }
  }, [result, visible]);

  async function generate(useModel: boolean) {
    const cleaned = topic.trim();
    if (cleaned.length < 2 || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setWorking(true);
    setError('');
    setCopyStatus('');
    const timeout = window.setTimeout(() => controller.abort(), 26_000);
    const input = { topic: cleaned, audience, minutes };
    try {
      const reference = await findLessonReference(cleaned, reaction, variant);
      if (request.current !== controller) return;
      const next = useModel && api
        ? await generateModelLesson(api, input, reference, controller.signal)
        : createLocalLesson(input, reference);
      if (request.current !== controller) return;
      showNewResult.current = true;
      onGenerate(next);
    } catch (reason) {
      if (request.current !== controller) return;
      setError(controller.signal.aborted ? '生成超时。你可以重试或选择本地生成。'
        : reason instanceof TypeError ? '连接模型失败，请检查接口，或选择本地生成。'
        : reason instanceof Error ? reason.message : '暂时无法生成教案。');
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) {
        request.current = undefined;
        setWorking(false);
      }
    }
  }

  async function loadImage(file: File) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setImageWork('loading');
    setImageError(undefined);
    try {
      const next = await prepareLessonImage(file);
      if (request.current === controller) {
        setImage(next);
        setImageMessage('');
      }
    } catch (reason) {
      if (request.current === controller) {
        setImageError({ work: 'loading', message: reason instanceof Error ? reason.message : '无法打开所选图片。' });
      }
    } finally {
      if (request.current === controller) {
        request.current = undefined;
        setImageWork(undefined);
      }
    }
  }

  async function recognizeImage() {
    if (!api || !image || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setImageWork('reading');
    setImageError(undefined);
    setImageMessage('');
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    try {
      const { transcription, review } = await readLessonImage(api, image, controller.signal);
      if (request.current !== controller) return;
      setTopic(transcription);
      const multiple = transcription.includes('\n') ? '转写有多行，请选出本次要讲的内容。' : '';
      setImageMessage(['已填入输入框，请对照原图核对下标、系数和电荷。', review, multiple].filter(Boolean).join(' '));
      requestAnimationFrame(() => topicField.current?.focus());
    } catch (reason) {
      if (request.current !== controller) return;
      const message = controller.signal.aborted ? '图片识别超时，请重试。'
        : reason instanceof TypeError ? '无法连接识图接口，请核对地址或参考图片手动输入。'
        : reason instanceof Error ? reason.message : '图片识别失败。';
      setImageError({ work: 'reading', message });
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) {
        request.current = undefined;
        setImageWork(undefined);
      }
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void generate(false);
  }

  function fillExample(value: string) {
    setTopic(value);
    setImageMessage('');
    setError('');
  }

  function changeApi(config: LessonApiConfig | null) {
    onApiChange(config);
    if (imageError?.work === 'reading') setImageError(undefined);
    if (config && image) requestAnimationFrame(() => recognizeButton.current?.focus());
  }

  async function copyResult() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(formatGeneratedLesson(result));
      setCopyStatus('已复制教案');
    } catch {
      setCopyStatus('无法访问剪贴板，请选择教案文字复制。');
    }
  }

  return (
    <div className="lesson-stack lesson-generator">
      <form className="lesson-generator-form" onSubmit={submit}>
        <input ref={imageField} type="file" accept={IMAGE_ACCEPT} hidden onChange={event => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void loadImage(file);
        }} />
        <div className="lesson-input-heading">
          <label htmlFor="lesson-topic">反应式或反应描述</label>
          <button className="workspace-button lesson-image-action" type="button" disabled={busy} onClick={() => imageField.current?.click()}>
            <ImagePlus size={15} />{image ? '更换图片' : '添加反应图片'}
          </button>
        </div>
        {image && <div className="lesson-image">
          <img className="lesson-image-preview" src={image} alt="待核对的化学反应原图" />
          <div className="lesson-example-actions">
            {api ? (
              <button ref={recognizeButton} className="workspace-button lesson-image-action" type="button" disabled={busy} onClick={() => void recognizeImage()}>
                <ScanText size={15} />识别到输入框
              </button>
            ) : (
              <button className="workspace-button lesson-image-action" type="button" disabled={busy} onClick={() => setApiFocusRequest(count => count + 1)}>
                <ScanText size={15} />配置识图接口
              </button>
            )}
            <button type="button" className="lesson-text-button" disabled={busy} onClick={() => {
              setImage('');
              setImageMessage('');
              setImageError(undefined);
            }}><X size={14} />移除图片</button>
          </div>
          {api && <p className="lesson-generator-note">点击识别时，图片会发送到所填接口。</p>}
        </div>}
        <p className="lesson-status" data-tone={imageStage === 'identified' ? 'success' : undefined} id="lesson-image-status" role="status">
          {imageStage && <strong>{IMAGE_STAGE_LABEL[imageStage]}</strong>}
          {imageStage === 'manual' && (api ? ' 对照原图手动输入反应式。' : ' 对照原图手动输入，或配置支持图片的 API。')}
          {imageStage === 'identified' && ' ' + imageMessage}
        </p>
        {imageError && <p className="lesson-api-error" role="alert">{imageError.message}</p>}
        <textarea
          id="lesson-topic"
          ref={topicField}
          value={topic}
          rows={4}
          maxLength={800}
          disabled={busy}
          aria-describedby={[
            imageStage && 'lesson-image-status', preflight.status !== 'empty' && 'lesson-input-check',
          ].filter(Boolean).join(' ') || undefined}
          onChange={event => setTopic(event.target.value)}
          placeholder="输入反应式、反应名称，或描述想讲的内容"
        />
        <p className="lesson-status" data-tone={preflight.status === 'balanced' ? 'success' : preflight.status} id="lesson-input-check" role="status">
          {preflight.status === 'balanced' && <strong>原子数与净电荷守恒</strong>}
          {preflight.status === 'mismatch' && <>
            <strong>{preflight.atoms ? '净电荷' : preflight.charge ? '原子数' : '原子数与净电荷'}不守恒</strong>
            {' 请核对系数和电荷。仍可生成文字教案。'}
          </>}
          {preflight.status === 'review' && INPUT_REVIEW[preflight.reason]}
        </p>
        <div className="lesson-example-actions">
          <button type="button" className="lesson-text-button" disabled={busy} onClick={() => fillExample(variant?.equation ?? reaction.equation)}>用当前反应</button>
          <button type="button" className="lesson-text-button" disabled={busy} onClick={() => fillExample('乙烯加氢')}>试试乙烯加氢</button>
          <button type="button" className="lesson-text-button" disabled={busy} onClick={() => fillExample(LESSON_EXAMPLE)}>E2 示例</button>
        </div>
        <div className="lesson-generator-options">
          <label>学段
            <select value={audience} disabled={busy} onChange={event => setAudience(event.target.value === '大学' ? '大学' : '高中')}>
              <option>高中</option><option>大学</option>
            </select>
          </label>
          <label>课时
            <select value={minutes} disabled={busy} onChange={event => setMinutes(Number(event.target.value))}>
              <option value={10}>10 分钟</option><option value={20}>20 分钟</option><option value={45}>45 分钟</option>
            </select>
          </label>
        </div>
        <div className="lesson-generator-actions">
          <button className="workspace-button lesson-generate-button" type="submit" disabled={busy || topic.trim().length < 2}>
            <Sparkles size={15} />{working ? '正在生成…' : '生成教案'}
          </button>
          {api && <button type="button" className="workspace-button" disabled={busy || topic.trim().length < 2} onClick={() => void generate(true)}>用模型生成</button>}
        </div>
        {error && <p className="lesson-api-error" role="alert">{error}</p>}
        <p className="lesson-generator-note">刷新页面会清空图片、教案与生成的 3D 示意。</p>
      </form>

      <LessonApiSettings api={api} onChange={changeApi} focusRequest={apiFocusRequest} disabled={busy}
        action="识图和模型生成各自发送请求。点击「生成教案」可直接在本地生成。" />

      {result && (
        <GeneratedDraft result={result} heading={resultHeading} copyStatus={copyStatus}
          activeTime={result.scene?.reactionId === reaction.id && result.scene?.variantId === variant?.id ? activeTime : undefined}
          onCopy={() => void copyResult()} onEdit={() => topicField.current?.focus()} onOpenScene={onOpenScene} onPresentScene={onPresentScene} />
      )}
    </div>
  );
}

export function GeneratedDraft({ result, heading, copyStatus, activeTime, onCopy, onEdit, onOpenScene, onPresentScene, scenePreview }: {
  result: GeneratedLesson;
  heading: RefObject<HTMLHeadingElement>;
  copyStatus: string;
  activeTime?: number;
  onCopy: () => void;
  onEdit: () => void;
  onOpenScene: (scene: LessonScene, t?: number) => void;
  onPresentScene?: LessonGenerationState['onPresentScene'];
  scenePreview?: ReactNode;
}) {
  const { input, scene } = result;
  const currentActivity = result.activities.findIndex(step => activeTime !== undefined && step.t === activeTime);
  const discussionMinutes = Math.floor(input.minutes / 5);
  const stepsHeading = useRef<HTMLHeadingElement>(null);
  return (
    <article className="lesson-stack" aria-label="生成的教案">
      <section className="lesson-brief">
        <div className="lesson-brief-line"><FlaskConical size={15} /><span>{SOURCE_LABEL[result.source]}</span></div>
        <h2 ref={heading} tabIndex={-1} className="lesson-result-title">{result.title}</h2>
        <p>{input.audience} · {input.minutes} 分钟</p>
        {result.equation && <div className="lesson-generated-equation"><ChemicalEquation equation={result.equation} /></div>}
        <p className="lesson-status" data-tone={scene ? 'success' : 'review'}>
          <strong>{scene?.reaction ? '3D 示意已就绪' : scene ? '3D 剧本已就绪' : '3D 暂不可用'}</strong>
          {' '}{result.sceneMessage ?? (scene?.reaction ? '展示反应前后的结构与键连变化。' : scene ? '可逐步查看剧本画面。' : '可修改反应输入后重新生成。')}
        </p>
        <div className="lesson-example-actions">
          <button className="workspace-button lesson-copy" type="button" onClick={onCopy}><Clipboard size={14} />复制教案</button>
          {scene && <button className="lesson-text-button" type="button" onClick={() => {
            onOpenScene(scene);
            stepsHeading.current?.focus();
          }}>{scene.reaction ? '打开 3D 示意' : '打开 3D 剧本'}<ArrowUpRight size={13} /></button>}
          {scene && onPresentScene && <button className="lesson-text-button" type="button" onClick={event => onPresentScene(result, event.currentTarget)}>
            <Maximize2 size={14} aria-hidden="true" />录演教案
          </button>}
          <button className="lesson-text-button" type="button" onClick={onEdit}>修改输入</button>
        </div>
        {copyStatus && <p role="status">{copyStatus}</p>}
      </section>
      <section className="inspector-section lesson-section">
        <h3>教学目标</h3>
        <ul>{result.goals.map((goal, index) => <li key={index}>{goal}</li>)}</ul>
      </section>
      <section className="inspector-section lesson-section">
        <div className="lesson-section-heading"><h3>课堂导入</h3><small>{discussionMinutes} 分钟</small></div>
        <p>{result.opening}</p>
      </section>
      <section className="inspector-section lesson-section">
        <div className="lesson-section-heading"><h3 ref={stepsHeading} tabIndex={-1} className="lesson-result-title">教学过程</h3><small>{input.minutes - discussionMinutes * 2} 分钟</small></div>
        {scene && <p className="lesson-generator-note">点击步骤可切换 3D 画面。</p>}
        {scenePreview}
        <ol className="lesson-generated-steps">
          {result.activities.map(({ title, description, t }, index) => (
            <li key={index}>
              {scene && t !== undefined ? <button className="lesson-scene-step" type="button"
                aria-label={'定位「' + title + '」'} aria-current={index === currentActivity ? 'step' : undefined} onClick={() => onOpenScene(scene, t)}>
                <span><strong>{index + 1}. {title}</strong><small>{description}</small></span><ArrowUpRight size={15} />
              </button> : <><strong>{index + 1}. {title}</strong><p>{description}</p></>}
            </li>
          ))}
        </ol>
      </section>
      <section className="inspector-section lesson-section">
        <div className="lesson-section-heading"><h3>课堂检查</h3><small>{discussionMinutes} 分钟</small></div>
        <p>{result.checkpoint.question}</p>
        <details className="step-explanation"><summary>查看参考答案</summary><p>{result.checkpoint.answer}</p></details>
      </section>
      {result.notes.length > 0 && (
        <section className="inspector-section lesson-section">
          <h3>备课提示</h3>
          <ul>{result.notes.map((note, index) => <li key={index}>{note}</li>)}</ul>
        </section>
      )}
    </article>
  );
}
