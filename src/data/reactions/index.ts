import type { ReactionData } from '../../types/reaction';
import { sn2Reaction } from './sn2';

// The initial reaction stays with the interface. Other scripts are fetched only when selected.
export const DEFAULT_REACTION = sn2Reaction;

const loaders = new Map<string, () => Promise<ReactionData>>([
  ['ch1-acid-base', () => import('./ch1_acidBase').then(module => module.ch1AcidBase)],
  ['ch2-ethane-conformation', () => import('./ethaneRotation').then(module => module.ethaneRotationReaction)],
  ['ch2-radical-halogenation', () => import('./ch2_alkaneHalogenation').then(module => module.ch2AlkaneHalogenation)],
  ['ch3-cyclohexane-flip', () => import('./ch3_cyclohexaneFlip').then(module => module.ch3CyclohexaneFlip)],
  ['ch3-simmons-smith', () => import('./ch3_simmonsSmith').then(module => module.ch3SimmonsSmith)],
  ['ch4-peroxide-effect', () => import('./alkeneHBr').then(module => module.alkeneHBrReaction)],
  ['ch4-alkene-halogenation', () => import('./ch4_alkeneBromination').then(module => module.ch4AlkeneBromination)],
  ['ch4-alkene-hx-rearrangement', () => import('./ch4_carbocationRearrangement').then(module => module.ch4CarbocationRearrangement)],
  ['ch4-hydroboration', () => import('./ch4_hydroborationOxidation').then(module => module.ch4HydroborationOxidation)],
  ['ch4-alkene-oxidation', () => import('./ch4_alkeneOxidation').then(module => module.ch4AlkeneOxidation)],
  ['ch5-alkyne-reduction', () => import('./ch5_alkyneReduction').then(module => module.ch5AlkyneReduction)],
  ['ch5-conjugate-addition', () => import('./ch5_dieneAddition').then(module => module.ch5DieneAddition)],
  ['ch5-diels-alder', () => import('./dielsAlder').then(module => module.dielsAlderReaction)],
  ['ch6-birch-reduction', () => import('./ch6_birchReduction').then(module => module.ch6BirchReduction)],
  ['ch6-eas-benzene', () => import('./ch6_benzeneBromination').then(module => module.ch6BenzeneBromination)],
  ['ch7-chiral-rs-sandbox', () => import('./ch7_chirality').then(module => module.ch7Chirality)],
  ['ch8-e2', () => import('./ch8_e2').then(module => module.e2Reaction)],
  ['ch9-ethanol-oxidation', () => import('./ch9_ethanolOxidation').then(module => module.ch9EthanolOxidation)],
  ['ch9-pinacol-rearrangement', () => import('./ch9_pinacolRearrangement').then(module => module.ch9PinacolRearrangement)],
  ['ch10-epoxide-ring-opening', () => import('./ch10_epoxideRingOpening').then(module => module.ch10EpoxideRingOpening)],
  ['ch10-claisen-rearrangement', () => import('./ch10_claisenRearrangement').then(module => module.ch10ClaisenRearrangement)],
  ['ch11-carbonyl-addition', () => import('./ch11_carbonylAddition').then(module => module.ch11CarbonylAddition)],
  ['ch11-conjugate-carbonyl', () => import('./ch11_conjugateAddition').then(module => module.ch11ConjugateAddition)],
  ['ch11-aldol-condensation', () => import('./ch11_aldolCondensation').then(module => module.ch11AldolCondensation)],
  ['ext-esterification-18o', () => import('./ch12_esterification18O').then(module => module.ch12Esterification18O)],
  ['ch14-beta-keto-decarboxylation', () => import('./ch14_betaKetoDecarboxylation').then(module => module.ch14BetaKetoDecarboxylation)],
  ['ch15-acyl-substitution', () => import('./ch15_acylSubstitution').then(module => module.ch15AcylSubstitution)],
  ['ch15-ester-pyrolysis', () => import('./ch15_esterPyrolysis').then(module => module.ch15EsterPyrolysis)],
  ['ch16-claisen-condensation', () => import('./ch16_claisenCondensation').then(module => module.ch16ClaisenCondensation)],
  ['ch16-michael-addition', () => import('./ch16_michaelAddition').then(module => module.ch16MichaelAddition)],
]);

export const REACTION_IDS = [DEFAULT_REACTION.id, ...loaders.keys()];

const pendingReactions = new Map<string, Promise<ReactionData>>([
  [DEFAULT_REACTION.id, Promise.resolve(DEFAULT_REACTION)],
]);

export function loadReaction(id: string): Promise<ReactionData> {
  const cached = pendingReactions.get(id);
  if (cached) return cached;

  const loader = loaders.get(id);
  if (!loader) return Promise.reject(new Error('Unknown reaction: ' + id));

  const pending = loader().then(reaction => {
    if (reaction.id !== id) throw new Error('Unexpected reaction ID: ' + reaction.id);
    return reaction;
  }).catch(error => {
    pendingReactions.delete(id);
    throw error;
  });

  pendingReactions.set(id, pending);
  return pending;
}
