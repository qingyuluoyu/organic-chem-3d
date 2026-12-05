import type { ReactionData } from '../types/reaction';
import { getTeachingSteps } from './teachingSteps';

export type TaskKind = 'observation' | 'comparison';
export type TaskChoice = 'A' | 'B';

interface TaskTarget {
  pathId: string;
  frameIndex: number;
}

export interface ReactionTaskDraft {
  kind: TaskKind;
  question: string;
  correct: TaskChoice;
  a: TaskTarget;
  b: TaskTarget;
  transferQuestion: string;
  transferAnswer: string;
}

export interface TaskEvidence {
  pathId: string;
  condition?: string;
  t: number;
  title: string;
  cue: string;
}

export function getTaskPaths(reaction: ReactionData) {
  return reaction.variants?.length ? reaction.variants.map(variant => ({
    id: variant.id, name: variant.conditionLabel, steps: getTeachingSteps(variant.keyframes),
  })) : [{ id: '', name: reaction.title, steps: getTeachingSteps(reaction.keyframes ?? []) }];
}

export function resolveReactionTask(reaction: ReactionData, draft: ReactionTaskDraft) {
  const question = draft.question.trim();
  const transferQuestion = draft.transferQuestion.trim();
  const transferAnswer = draft.transferAnswer.trim();
  if (!question || question.length > 160 || transferQuestion.length > 160 || transferAnswer.length > 320 || Boolean(transferQuestion) !== Boolean(transferAnswer)) return null;
  const samePath = draft.a.pathId === draft.b.pathId;
  if (draft.kind === 'comparison' ? samePath : !samePath || draft.a.frameIndex === draft.b.frameIndex) return null;

  const paths = getTaskPaths(reaction);
  function resolve(target: TaskTarget): TaskEvidence | undefined {
    const path = paths.find(item => item.id === target.pathId);
    const step = path?.steps.find(item => item.frameIndex === target.frameIndex);
    if (!step || !path) return;
    return { pathId: path.id, condition: path.id ? path.name : undefined, t: step.frame.t, title: step.title, cue: step.cue };
  }

  const a = resolve(draft.a);
  const b = resolve(draft.b);
  return a && b ? {
    question, kind: draft.kind, correct: draft.correct, choices: { A: a, B: b },
    transfer: transferQuestion ? { question: transferQuestion, answer: transferAnswer } : undefined,
  } : null;
}
