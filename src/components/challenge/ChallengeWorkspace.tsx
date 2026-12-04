import { useEffect, useRef, useState, type RefObject } from 'react';
import { ArrowRight, Check, Crosshair, Link2, RotateCcw } from 'lucide-react';
import {
  getReactionChallenge, REACTION_CHALLENGES, scoreChallenge,
  type ChallengeEvidence, type ChallengeId, type ChallengeQuestion,
} from '../../data/reactionChallenges';
import './challenge.css';

export interface ChallengeWorkspaceProps {
  id: ChallengeId;
  attempt: number;
  activeEvidence: ChallengeEvidence | null;
  loading: boolean;
  loadFailed: boolean;
  onChoose: (id: ChallengeId) => void;
  onViewEvidence: (evidence: ChallengeEvidence) => void;
}

export function ChallengeWorkspace({ id, activeEvidence, loading, loadFailed, onChoose, onViewEvidence }: ChallengeWorkspaceProps) {
  const challenge = getReactionChallenge(id)!;
  const [prediction, setPrediction] = useState<string | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [transfer, setTransfer] = useState<string | null>(null);
  const [linkStatus, setLinkStatus] = useState('');
  const evidenceHeading = useRef<HTMLHeadingElement>(null);
  const transferHeading = useRef<HTMLHeadingElement>(null);
  const verdict = scoreChallenge(challenge.prediction, prediction);

  useEffect(() => {
    if (prediction === null) return;
    const frame = requestAnimationFrame(() => {
      evidenceHeading.current?.focus({ preventScroll: true });
      evidenceHeading.current?.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [prediction, loading, loadFailed]);

  useEffect(() => {
    if (transferOpen) transferHeading.current?.focus();
  }, [transferOpen]);

  async function copyLink() {
    const url = new URL(window.location.href);
    url.searchParams.set('challenge', id);
    url.searchParams.delete('reaction');
    try {
      await navigator.clipboard.writeText(url.href);
      setLinkStatus('挑战链接已复制。');
    } catch {
      setLinkStatus('可以复制地址栏中的挑战链接。');
    }
  }

  return (
    <div className="challenge-workspace">
      <div className="challenge-picker" role="group" aria-label="选择挑战">
        {REACTION_CHALLENGES.map(item => (
          <button className="workspace-button" type="button" key={item.id} aria-pressed={item.id === id}
            onClick={() => { if (item.id !== id) onChoose(item.id); }}>{item.title}</button>
        ))}
      </div>
      <Question question={challenge.prediction} selected={prediction} onAnswer={choice => {
        setPrediction(choice);
        onViewEvidence(challenge.evidence[0]);
      }} />

      {verdict && (
        <section className="challenge-card" aria-labelledby="challenge-evidence">
          <h2 id="challenge-evidence" className="challenge-heading" tabIndex={-1} ref={evidenceHeading}>3D 证据</h2>
          <div className="challenge-picker" role="group" aria-label="选择证据画面">
            {challenge.evidence.map(evidence => (
              <button className="workspace-button" type="button" key={evidence.id}
                aria-pressed={activeEvidence?.id === evidence.id} onClick={() => onViewEvidence(evidence)}>
                <Crosshair size={14} />{evidence.label}
              </button>
            ))}
          </div>
          {loading && <p className="challenge-note" role="status">正在加载证据画面…</p>}
          {loadFailed && <p className="challenge-note" role="alert">3D 载入失败，点上方证据按钮重试。</p>}
          {!loading && !loadFailed && activeEvidence && <p className="challenge-note">{activeEvidence.observation}</p>}
          {!transferOpen && <button className="workspace-button challenge-next" type="button" onClick={() => setTransferOpen(true)}>
            开始复测<ArrowRight size={15} />
          </button>}
        </section>
      )}

      {transferOpen && (
        <Question question={challenge.transfer} selected={transfer} onAnswer={setTransfer} headingRef={transferHeading} />
      )}
      <div className="challenge-actions">
        <button className="workspace-button" type="button" onClick={() => void copyLink()}><Link2 size={15} />复制挑战链接</button>
        {prediction && <button className="workspace-button" type="button" onClick={() => onChoose(id)}><RotateCcw size={15} />重新挑战</button>}
        {prediction && <a className="challenge-reference" href={challenge.reference} target="_blank" rel="noreferrer">化学出处</a>}
      </div>
      {linkStatus && <p className="challenge-note" role="status">{linkStatus}</p>}
    </div>
  );
}

function Question({ question, selected, onAnswer, headingRef }: {
  question: ChallengeQuestion;
  selected: string | null;
  onAnswer: (choice: string) => void;
  headingRef?: RefObject<HTMLHeadingElement>;
}) {
  const result = scoreChallenge(question, selected);
  return (
    <section className="challenge-card">
      <p className="challenge-context">{question.context}</p>
      {question.formula && <p className="challenge-formula">{question.formula}</p>}
      <h2 className="challenge-heading" ref={headingRef} tabIndex={headingRef ? -1 : undefined}>{question.prompt}</h2>
      <div className="challenge-options">
        {question.choices.map(choice => (
          <button type="button" key={choice.id} disabled={selected !== null}
            data-feedback={result ? choice.id === question.answer ? 'correct' : choice.id === selected ? 'incorrect' : undefined : undefined}
            onClick={() => onAnswer(choice.id)}>
            {choice.label}{result && choice.id === question.answer && <Check size={16} aria-hidden="true" />}
          </button>
        ))}
      </div>
      {result && <div className="challenge-feedback" data-correct={result.correct} role="status">
        <strong>{result.correct ? '判断正确' : '再看一下构象'}</strong>
        <p>{result.explanation}</p>
      </div>}
    </section>
  );
}
