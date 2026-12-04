import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronDown, Settings2 } from 'lucide-react';
import { DEFAULT_LESSON_ENDPOINT, DEFAULT_LESSON_MODEL, resolveLessonEndpoint, type LessonApiConfig } from '../../utils/lessonModel';

export function LessonApiSettings({ api, onChange, action = '询问模型时，问题和当前反应步骤会发往所填接口。', focusRequest = 0, disabled = false }: {
  api: LessonApiConfig | null;
  onChange: (config: LessonApiConfig | null) => void;
  action?: string;
  focusRequest?: number;
  disabled?: boolean;
}) {
  const [address, setAddress] = useState(api?.endpoint ?? DEFAULT_LESSON_ENDPOINT);
  const [model, setModel] = useState(api?.model ?? DEFAULT_LESSON_MODEL);
  const [key, setKey] = useState('');
  const [feedback, setFeedback] = useState('');
  const details = useRef<HTMLDetailsElement>(null);
  const keyField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusRequest && details.current) {
      details.current.open = true;
      keyField.current?.focus();
    }
  }, [focusRequest]);

  useEffect(() => {
    if (api) {
      setAddress(api.endpoint);
      setModel(api.model);
      setKey('');
      setFeedback('');
    }
  }, [api]);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    setFeedback('');
    try {
      const endpoint = resolveLessonEndpoint(address);
      const apiKey = key.trim() || (endpoint === api?.endpoint ? api.apiKey : '');
      if (!model.trim() || !apiKey) throw new Error('请输入模型名称和 API 密钥。');
      onChange({ endpoint, model: model.trim(), apiKey });
      setKey('');
      if (details.current) details.current.open = false;
    } catch (reason) {
      setFeedback(reason instanceof Error ? reason.message : '无法保存 API 设置。');
    }
  }

  return (
    <details className="lesson-api-settings" ref={details}>
      <summary><Settings2 size={15} />自定义 API<span>{api ? '已启用' : 'DeepSeek 预设'}</span><ChevronDown size={14} /></summary>
      <form onSubmit={save} className="lesson-settings-form">
        <p>{action}</p>
        <fieldset className="lesson-settings-fields" disabled={disabled}>
          <label>API 地址<input type="url" value={address} maxLength={500} required onChange={event => setAddress(event.target.value)} /></label>
          <label>模型<input value={model} maxLength={140} required onChange={event => setModel(event.target.value)} /></label>
          <label>API 密钥<input ref={keyField} type="password" value={key} maxLength={500} autoComplete="off" spellCheck={false}
            placeholder={api ? '留空沿用同一接口的密钥' : '输入你自己的 API 密钥'} onChange={event => setKey(event.target.value)} /></label>
          <div className="lesson-settings-actions">
            <button className="workspace-button" type="submit">启用</button>
            {api && <button className="lesson-text-button" type="button" onClick={() => {
              setKey('');
              setFeedback('');
              onChange(null);
            }}>断开</button>}
            <button className="lesson-text-button" type="button" onClick={() => {
              setAddress(DEFAULT_LESSON_ENDPOINT);
              setModel(DEFAULT_LESSON_MODEL);
              setKey('');
            }}>恢复 DeepSeek 预设</button>
          </div>
        </fieldset>
        {feedback && <p className="lesson-api-error" role="alert">{feedback}</p>}
        <p>密钥仅在本次页面会话中使用。</p>
      </form>
    </details>
  );
}
