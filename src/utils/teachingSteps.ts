import { Keyframe, TeachingNote } from '../types/reaction';

export interface TeachingStep {
  frame: Keyframe;
  frameIndex: number;
  title: string;
  cue: string;
  kind?: TeachingNote['kind'];
}

function getNamedStageKind(stageName: string): TeachingNote['kind'] {
  const name = stageName.split(/[：:（(]/, 1)[0];
  if (/过渡态|\bTS[\d₀-₉]*\b|‡/i.test(name)) return 'transition';
  if (/中间体|中间态/.test(name)) return 'intermediate';
  return undefined;
}

export function getTeachingSteps(keyframes: Keyframe[]): TeachingStep[] {
  const hasAuthoredSteps = keyframes.some(frame => frame.teaching);

  return keyframes.flatMap((frame, frameIndex) => {
    const isEndpoint = frameIndex === 0 || frameIndex === keyframes.length - 1;
    const note = frame.teaching;
    if (!isEndpoint && !note && (hasAuthoredSteps || frame.stageName === keyframes[frameIndex - 1].stageName)) {
      return [];
    }
    return [{
      frame,
      frameIndex,
      title: note?.title ?? frame.stageName,
      cue: note?.cue ?? frame.description,
      kind: note?.kind ?? (isEndpoint ? undefined : getNamedStageKind(frame.stageName)),
    }];
  });
}

export function getCurrentStepIndex(steps: TeachingStep[], progress: number, activeFrameIndex?: number): number {
  if (activeFrameIndex !== undefined) {
    const activeStepIndex = steps.findIndex(step => step.frameIndex === activeFrameIndex);
    if (activeStepIndex !== -1) return activeStepIndex;
  }
  return steps.reduce((closest, step, index) =>
    Math.abs(step.frame.t - progress) < Math.abs(steps[closest].frame.t - progress) ? index : closest, 0);
}
