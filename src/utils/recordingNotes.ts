import type { ReactionData, ReactionVariant } from '../types/reaction';
import type { GeneratedLesson } from './lessonGeneration';
import type { TeachingStep } from './teachingSteps';

export function getRecordingNotes(reaction: ReactionData, variant: ReactionVariant | undefined, step: TeachingStep | undefined, lesson?: GeneratedLesson | null) {
  const scene = lesson?.scene;
  const sceneMatches = scene?.reactionId === reaction.id
    && (!scene.reaction || scene.reaction === reaction)
    && (scene.variantId ?? reaction.variants?.[0]?.id) === variant?.id;
  const activity = sceneMatches && step ? lesson?.activities.find(item => item.t === step.frame.t) : undefined;

  return {
    equation: variant?.equation ?? reaction.equation,
    condition: variant?.conditionLabel,
    cue: step?.cue,
    activity,
    review: sceneMatches ? lesson?.sceneMessage : undefined,
  };
}
