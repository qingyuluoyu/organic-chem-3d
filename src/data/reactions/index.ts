import { ReactionData } from '../../types/reaction';
import { ch1AcidBase } from './ch1_acidBase';
import { ethaneRotationReaction } from './ethaneRotation';
import { ch2AlkaneHalogenation } from './ch2_alkaneHalogenation';
import { ch3CyclohexaneFlip } from './ch3_cyclohexaneFlip';
import { ch3SimmonsSmith } from './ch3_simmonsSmith';
import { alkeneHBrReaction } from './alkeneHBr';
import { ch4AlkeneBromination } from './ch4_alkeneBromination';
import { ch4CarbocationRearrangement } from './ch4_carbocationRearrangement';
import { ch4HydroborationOxidation } from './ch4_hydroborationOxidation';
import { ch4AlkeneOxidation } from './ch4_alkeneOxidation';
import { ch5AlkyneReduction } from './ch5_alkyneReduction';
import { ch5DieneAddition } from './ch5_dieneAddition';
import { dielsAlderReaction } from './dielsAlder';
import { ch6BirchReduction } from './ch6_birchReduction';
import { ch6BenzeneBromination } from './ch6_benzeneBromination';
import { ch7Chirality } from './ch7_chirality';
import { sn2Reaction } from './sn2';
import { ch9EthanolOxidation } from './ch9_ethanolOxidation';
import { ch9PinacolRearrangement } from './ch9_pinacolRearrangement';
import { ch10EpoxideRingOpening } from './ch10_epoxideRingOpening';
import { ch10ClaisenRearrangement } from './ch10_claisenRearrangement';
import { ch11CarbonylAddition } from './ch11_carbonylAddition';
import { ch11ConjugateAddition } from './ch11_conjugateAddition';
import { ch11AldolCondensation } from './ch11_aldolCondensation';
import { ch12Esterification18O } from './ch12_esterification18O';
import { ch14BetaKetoDecarboxylation } from './ch14_betaKetoDecarboxylation';
import { ch15AcylSubstitution } from './ch15_acylSubstitution';
import { ch15EsterPyrolysis } from './ch15_esterPyrolysis';
import { ch16ClaisenCondensation } from './ch16_claisenCondensation';
import { ch16MichaelAddition } from './ch16_michaelAddition';

export const REACTION_MAP: Record<string, ReactionData> = {
  [ch1AcidBase.id]: ch1AcidBase,
  [ethaneRotationReaction.id]: ethaneRotationReaction,
  [ch2AlkaneHalogenation.id]: ch2AlkaneHalogenation,
  [ch3CyclohexaneFlip.id]: ch3CyclohexaneFlip,
  [ch3SimmonsSmith.id]: ch3SimmonsSmith,
  [alkeneHBrReaction.id]: alkeneHBrReaction,
  [ch4AlkeneBromination.id]: ch4AlkeneBromination,
  [ch4CarbocationRearrangement.id]: ch4CarbocationRearrangement,
  [ch4HydroborationOxidation.id]: ch4HydroborationOxidation,
  [ch4AlkeneOxidation.id]: ch4AlkeneOxidation,
  [ch5AlkyneReduction.id]: ch5AlkyneReduction,
  [ch5DieneAddition.id]: ch5DieneAddition,
  [dielsAlderReaction.id]: dielsAlderReaction,
  [ch6BirchReduction.id]: ch6BirchReduction,
  [ch6BenzeneBromination.id]: ch6BenzeneBromination,
  [ch7Chirality.id]: ch7Chirality,
  [sn2Reaction.id]: sn2Reaction,
  [ch9EthanolOxidation.id]: ch9EthanolOxidation,
  [ch9PinacolRearrangement.id]: ch9PinacolRearrangement,
  [ch10EpoxideRingOpening.id]: ch10EpoxideRingOpening,
  [ch10ClaisenRearrangement.id]: ch10ClaisenRearrangement,
  [ch11CarbonylAddition.id]: ch11CarbonylAddition,
  [ch11ConjugateAddition.id]: ch11ConjugateAddition,
  [ch11AldolCondensation.id]: ch11AldolCondensation,
  [ch12Esterification18O.id]: ch12Esterification18O,
  [ch14BetaKetoDecarboxylation.id]: ch14BetaKetoDecarboxylation,
  [ch15AcylSubstitution.id]: ch15AcylSubstitution,
  [ch15EsterPyrolysis.id]: ch15EsterPyrolysis,
  [ch16ClaisenCondensation.id]: ch16ClaisenCondensation,
  [ch16MichaelAddition.id]: ch16MichaelAddition,
};

export const DEFAULT_REACTION_ID = sn2Reaction.id;
