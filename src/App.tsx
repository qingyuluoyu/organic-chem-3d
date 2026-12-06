import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRightLeft, Atom, BookOpenCheck, Check, ChevronDown, ChevronRight, Crosshair, FileQuestion, Focus, ImageDown,
  FlaskConical, Layers3, Maximize2, Minimize2, PanelRightOpen, Presentation, RotateCcw,
} from 'lucide-react';
import { BottomControls } from './components/layout/BottomControls';
import { RecordingNotes } from './components/layout/RecordingNotes';
import { RightPanel } from './components/layout/RightPanel';
import { Sidebar, SidebarViewMode } from './components/layout/Sidebar';
import { SceneLoadBoundary, SceneLoading } from './components/viewer/SceneLoadBoundary';
import type { CameraRequest, ReactionPlayerHandle } from './components/viewer/ReactionPlayer';
import { BASIC_CURATED_IDS } from './data/catalog';
import { DEFAULT_REACTION, loadReaction, REACTION_IDS } from './data/reactions';
import { ELEMENT_VISUALS } from './utils/elements';
import { interpolateReactionFrame } from './utils/interpolation';
import { getRecordingNotes } from './utils/recordingNotes';
import { getCurrentStepIndex, getTeachingSteps } from './utils/teachingSteps';
import type { LessonApiConfig } from './utils/lessonModel';
import type { GeneratedLesson, LessonScene } from './utils/lessonGeneration';
import moleculeMark from './assets/molecule-mark.svg';
import { getReactionChallenge, type ChallengeEvidence, type ChallengeId } from './data/reactionChallenges';
import type { InquiryId } from './data/reactionInquiries';
import type { TaskEvidence } from './utils/reactionTask';
import type { ReactionData } from './types/reaction';
import {
  getSchematicEndpoints, getTrackingViewEvidence, projectTrackingMark, readTrackingFrame, readTrackingView, sameTrackingView,
  type CapturedTaskSeed, type TrackingPoint, type TrackingTarget, type TrackingView,
} from './utils/reactionTracking';
import {
  MAX_TRACKING_FILE_BYTES, parseTrackingFile, serializeTrackingFile, validateTrackingFile, type SavedTrackingTask,
} from './utils/trackingFile';
import { concealClassroomAtomHints, prepareClassroomComparison, type CompleteTrackingPair, type TrackingPair, type TrackingSide } from './utils/classroomComparison';
import { prepareTrackingDiagrams } from './utils/trackingDiagram';
import { TrackingDiagram } from './components/tracking/StructureTrackingDiagram';
import type { TaskViewOptions } from './components/inquiry/ReactionTaskWorkspace';
import type { WorkbenchDocument, WorkbenchSection } from './utils/workbenchDocument';

const LAYERS = [
  { key: 'orbitals', label: '轨道' },
  { key: 'arrows', label: '电子箭头' },
  { key: 'measurements', label: '测量' },
] as const;

const ReactionPlayer = lazy(() =>
  import('./components/viewer/ReactionPlayer').then(module => ({ default: module.ReactionPlayer }))
);
const InquiryWorkspace = lazy(() => import('./components/inquiry/InquiryWorkspace'));
const ReactionTaskWorkspace = lazy(() => import('./components/inquiry/ReactionTaskWorkspace'));
const TrackingWorkspace = lazy(() => import('./components/tracking/TrackingWorkspace'));
const ChemistryWorkbench = lazy(() => import('./components/workbench/ChemistryWorkbench'));

function readWorkbenchSection(): WorkbenchSection | undefined {
  const page = new URLSearchParams(window.location.search).get('workbench');
  return page === 'equation' || page === 'amounts' || page === 'structure' || page === 'lesson' ? page : undefined;
}

function readInquiry(): InquiryId | null {
  const id = new URLSearchParams(window.location.search).get('inquiry');
  return id === 'alkyne' || id === 'neutralization' ? id : null;
}

function readInquiryRecording() {
  return Boolean(readInquiry()) && new URLSearchParams(window.location.search).get('recording') === '1';
}

function requestPageFullscreen() {
  document.documentElement.requestFullscreen?.().catch(() => {});
}

export const App = () => {
  const [workbenchSection, setWorkbenchSection] = useState(readWorkbenchSection);
  const [workbenchDocument, setWorkbenchDocument] = useState<WorkbenchDocument>();
  const [reaction, setReaction] = useState(DEFAULT_REACTION);
  const [reactionRequest, setReactionRequest] = useState<{ id: string; status: 'loading' | 'error' } | null>(null);
  const selectionVersion = useRef(0);
  const trackingImportVersion = useRef(0);
  const [variantId, setVariantId] = useState('');
  const [sidebarMode, setSidebarMode] = useState<SidebarViewMode>('chapter');
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);
  const [layers, setLayers] = useState({ orbitals: false, arrows: true, measurements: false });
  const [cameraRequest, setCameraRequest] = useState<CameraRequest>({ action: 'reset', count: 0 });
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [inquiry, setInquiry] = useState(readInquiry);
  const [inquiryRecording, setInquiryRecording] = useState(readInquiryRecording);
  const [fullscreen, setFullscreen] = useState(() => Boolean(document.fullscreenElement));
  const [challenge, setChallenge] = useState<{ id: ChallengeId; attempt: number } | null>(() => {
    const direct = getReactionChallenge(new URLSearchParams(window.location.search).get('challenge'));
    return direct ? { id: direct.id, attempt: 0 } : null;
  });
  const [challengeEvidence, setChallengeEvidence] = useState<ChallengeEvidence | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(Boolean(challenge));
  const [showLesson, setShowLesson] = useState(false);
  const [lessonPreviewOpen, setLessonPreviewOpen] = useState(false);
  const [taskSession, setTaskSession] = useState<{ frame: number; origin: TrackingView; seed?: CapturedTaskSeed } | null>(null);
  const [taskDisplay, setTaskDisplay] = useState<TaskViewOptions>();
  const [pickedAtomId, setPickedAtomId] = useState<string>();
  const [sceneStatus, setSceneStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [preferClassroom2D, setPreferClassroom2D] = useState(false);
  const handleSceneError = useCallback(() => setSceneStatus('failed'), []);
  const [tracking, setTracking] = useState<{
    reaction: ReactionData; selection?: TrackingView['selection']; saved: TrackingPair; activeSide?: TrackingSide; task?: SavedTrackingTask; taskNeedsReview?: boolean;
  } | null>(null);
  const [trackingProjection, setTrackingProjection] = useState<{ views: CompleteTrackingPair; side: TrackingSide; origin: TrackingView } | null>(null);
  const trackingTrigger = useRef<HTMLButtonElement>(null);
  const [lessonApi, setLessonApi] = useState<LessonApiConfig | null>(null);
  const [generatedLesson, setGeneratedLesson] = useState<GeneratedLesson | null>(null);
  const [presenting, setPresenting] = useState(false);
  const [presentationLesson, setPresentationLesson] = useState<GeneratedLesson | null>(null);
  const [toast, setToast] = useState('');
  const player = useRef<ReactionPlayerHandle>(null);
  const drawerTrigger = useRef<HTMLButtonElement>(null);
  const lessonTrigger = useRef<HTMLButtonElement>(null);
  const challengeTrigger = useRef<HTMLButtonElement>(null);
  const inquiryTrigger = useRef<HTMLButtonElement>(null);
  const wasInInquiry = useRef(Boolean(inquiry));
  const classroomTrigger = useRef<HTMLElement>(null);
  const presentationExit = useRef<HTMLButtonElement>(null);
  const presentationOrigin = useRef<HTMLButtonElement | null>(null);
  const challengeFocusPending = useRef<'open' | 'close' | null>(null);
  const previousInspector = useRef(false);
  const toastTimeout = useRef<number>(0);

  const variant = reaction.variants?.find(item => item.id === variantId) ?? reaction.variants?.[0];
  const atoms = variant?.atoms ?? reaction.atoms;
  const activeChallenge = challenge && getReactionChallenge(challenge.id);
  const evidenceReady = challengeEvidence && !reactionRequest && reaction.id === challengeEvidence.reactionId
    && (!challengeEvidence.variantId || variant?.id === challengeEvidence.variantId);
  const hideScene = Boolean(challenge && !evidenceReady);
  const showEvidenceAngle = Boolean(evidenceReady && challengeEvidence?.measurements);
  const showEvidenceArrows = Boolean(evidenceReady && challengeEvidence?.id === 'elimination');
  const showMeasurements = layers.measurements || showEvidenceAngle;
  const showArrows = layers.arrows || showEvidenceArrows;
  const displayAtoms = useMemo(() => {
    if (!evidenceReady || !challengeEvidence) return atoms;
    return atoms.map(atom => challengeEvidence.highlightAtoms.includes(atom.id)
      ? { ...atom, highlightColor: '#4b84ec' }
      : atom);
  }, [atoms, challengeEvidence, evidenceReady]);
  const keyframes = variant?.keyframes ?? reaction.keyframes;
  const frames = useMemo(() => keyframes ?? [], [keyframes]);
  const snapshot = useMemo(() => interpolateReactionFrame(frames, progress), [frames, progress]);
  const displaySnapshot = showEvidenceAngle
    ? { ...snapshot, measurements: snapshot.measurements.filter(measurement => measurement.type === 'dihedral') }
    : snapshot;
  const steps = useMemo(() => getTeachingSteps(frames), [frames]);
  const stepIndex = getCurrentStepIndex(steps, progress, snapshot.motionTeaching ? snapshot.activeKeyframeIndex : undefined);
  const step = steps[stepIndex];
  const observation = step && snapshot.motionTeaching ? { ...step, ...snapshot.motionTeaching } : step;
  const nextStep = steps[stepIndex + 1];
  const activeTracking = tracking?.reaction === reaction && !challenge && !reactionRequest ? tracking : null;
  const trackingEnabled = Boolean(activeTracking);
  const trackingOpen = trackingEnabled && !taskSession && !presenting;
  const projectionView = trackingProjection?.views[trackingProjection.side];
  const projectedEvidence = useMemo(() => projectionView && getTrackingViewEvidence(reaction, projectionView), [projectionView, reaction]);
  const trackingEndpoints = trackingOpen && Boolean(reaction.schematic);
  const trackingPathId = variant?.id ?? '';
  const trackingPoint = useMemo<TrackingPoint>(() => ({ pathId: trackingPathId, frameIndex: step?.frameIndex ?? 0 }),
    [trackingPathId, step?.frameIndex]);
  const trackingFrame = useMemo(() => trackingEnabled ? readTrackingFrame(reaction, trackingPoint) : undefined,
    [trackingEnabled, reaction, trackingPoint]);
  const liveTrackingView: TrackingView = { pathId: trackingPathId, t: progress, selection: activeTracking?.selection, layers };
  const activeSide = activeTracking?.activeSide;
  const displayedSide = activeSide && sameTrackingView(activeTracking?.saved[activeSide], liveTrackingView) ? activeSide : undefined;
  const displayedCapture = taskDisplay?.view ?? projectionView ?? (displayedSide ? activeTracking?.saved[displayedSide] : undefined);
  const capturedSnapshot = useMemo(() => displayedCapture && readTrackingView(reaction, displayedCapture)?.snapshot,
    [displayedCapture, reaction]);
  const trackingSnapshot = capturedSnapshot ?? (trackingFrame && progress === trackingFrame.snapshot.t
    ? trackingFrame.snapshot : snapshot);
  const hiddenTeachingMark = taskDisplay?.revealMark === false;
  const displayedSelection = taskDisplay
    ? taskDisplay.revealMark ? taskDisplay.view.selection : undefined
    : taskSession ? undefined : projectionView ? projectionView.selection : activeTracking?.selection;
  const trackingMark = projectTrackingMark(reaction, displayedSelection, trackingPathId, trackingSnapshot);
  const identifyingAtom = Boolean(taskDisplay?.pickAtom && hiddenTeachingMark);
  const renderedAtoms = useMemo(() => hiddenTeachingMark ? concealClassroomAtomHints(displayAtoms, identifyingAtom)
    : displayAtoms, [displayAtoms, hiddenTeachingMark, identifyingAtom]);
  const visibleSnapshot = activeTracking ? trackingSnapshot : displaySnapshot;
  const classroomViewControls = Boolean(trackingOpen || presenting || taskSession || sceneStatus === 'failed');
  const showClassroom2D = classroomViewControls && (preferClassroom2D || sceneStatus !== 'ready');
  const taskCapture = taskSession?.seed;
  const comparisonViews = useMemo(() => trackingProjection?.views ?? (taskCapture ? { A: taskCapture.a, B: taskCapture.b } : activeTracking?.saved),
    [trackingProjection?.views, taskCapture, activeTracking?.saved]);
  const classroomSide = trackingProjection?.side ?? (taskDisplay && taskCapture
    ? sameTrackingView(taskCapture.a, taskDisplay.view) ? 'A' : 'B' : displayedSide);
  const canPick2D = Boolean(taskDisplay?.pickAtom || trackingOpen && !reaction.schematic);
  const classroomFigure = useMemo(() => {
    if (!showClassroom2D) return;
    if (comparisonViews && classroomSide) {
      const { figures } = prepareClassroomComparison(reaction, comparisonViews, {
        concealMarks: hiddenTeachingMark, identify: taskDisplay?.identify,
        pickAllAtoms: canPick2D && !taskSession, neutralTitles: Boolean(taskSession),
      });
      if (figures[classroomSide]) return figures[classroomSide];
    }
    return prepareTrackingDiagrams([{
      title: '当前结构', atoms: renderedAtoms, snapshot: visibleSnapshot,
      markedAtomId: trackingMark.atomId, markedBond: trackingMark.bond ?? trackingMark.missingBond,
      showAllAtoms: canPick2D || taskDisplay?.identify,
    }])[0];
  }, [showClassroom2D, comparisonViews, classroomSide, reaction, hiddenTeachingMark, taskDisplay?.identify,
    taskSession, renderedAtoms, visibleSnapshot, trackingMark.atomId, trackingMark.bond, trackingMark.missingBond, canPick2D]);
  const presentationScene = presentationLesson?.scene;
  const presentationWaiting = presenting && Boolean(reactionRequest || (presentationScene && reaction.id !== presentationScene.reactionId));
  const recordingNotes = presenting && !presentationWaiting ? getRecordingNotes(reaction, variant, observation, presentationLesson) : undefined;
  const presentElements = [...new Set(atoms.filter(atom => snapshot.positions[atom.id]).map(atom => atom.element))];
  const isotope = atoms.find(atom => atom.isotopeTag && snapshot.positions[atom.id])?.isotopeTag;

  useEffect(() => {
    if (inquiry || hideScene || presentationWaiting) setSceneStatus('loading');
  }, [inquiry, hideScene, presentationWaiting]);

  useEffect(() => {
    if (!classroomViewControls) setPreferClassroom2D(false);
  }, [classroomViewControls]);

  const seek = useCallback((t: number) => {
    setPlaying(false);
    setProgress(Math.max(0, Math.min(1, t)));
  }, []);

  const selectReaction = useCallback(async (id: string, path = '', t = 0) => {
    const version = ++selectionVersion.current;
    if (id === reaction.id) {
      setReactionRequest(null);
      setVariantId(path);
      seek(t);
      return;
    }

    setReactionRequest({ id, status: 'loading' });
    try {
      const selected = await loadReaction(id);
      if (version !== selectionVersion.current) return;
      setReaction(selected);
      setCameraRequest(previous => ({ action: 'reset', count: previous.count + 1 }));
      setVariantId(path);
      seek(t);
      setReactionRequest(null);
    } catch {
      if (version === selectionVersion.current) setReactionRequest({ id, status: 'error' });
    }
  }, [reaction.id, seek]);

  function openLessonScene(scene: LessonScene, t = 0) {
    setLessonPreviewOpen(true);
    if (!scene.reaction) {
      void selectReaction(scene.reactionId, scene.variantId, t);
      return;
    }
    ++selectionVersion.current;
    setReactionRequest(null);
    if (reaction !== scene.reaction) setCameraRequest(previous => ({ action: 'reset', count: previous.count + 1 }));
    setReaction(scene.reaction);
    setVariantId('');
    seek(t);
  }

  useEffect(() => {
    const url = new URL(window.location.href);
    const retryId = url.searchParams.get('reaction');
    if (!retryId || !REACTION_IDS.includes(retryId)) return;
    url.searchParams.delete('reaction');
    window.history.replaceState(null, '', url);
    void selectReaction(retryId);
  }, [selectReaction]);

  useEffect(() => {
    function syncRoute() {
      const nextWorkbench = readWorkbenchSection();
      setWorkbenchSection(nextWorkbench);
      if (nextWorkbench) setPlaying(false);
      const id = readInquiry();
      const recording = readInquiryRecording();
      const nextChallenge = getReactionChallenge(new URLSearchParams(window.location.search).get('challenge'));
      if (id || nextChallenge?.id !== challenge?.id) ++trackingImportVersion.current;
      if (taskSession && (id || nextChallenge?.id !== challenge?.id)) {
        applyTrackingView(taskSession.origin);
        setTaskSession(null);
        setTaskDisplay(undefined);
        setPickedAtomId(undefined);
      }
      if (id) setPlaying(false);
      setInquiry(id);
      setInquiryRecording(recording);
      if (inquiryRecording && !recording && document.fullscreenElement) document.exitFullscreen().catch(() => {});

      if (nextChallenge?.id === challenge?.id) return;
      ++selectionVersion.current;
      setReactionRequest(null);
      setChallengeEvidence(null);
      setChallenge(nextChallenge ? { id: nextChallenge.id, attempt: 0 } : null);
      setShowLesson(false);
      setInspectorOpen(Boolean(nextChallenge));
      setPlaying(false);
    }
    window.addEventListener('popstate', syncRoute);
    return () => window.removeEventListener('popstate', syncRoute);
  }, [challenge?.id, inquiryRecording, seek, taskSession]);

  useEffect(() => {
    if (!inquiry && wasInInquiry.current) (inquiryTrigger.current ?? challengeTrigger.current)?.focus();
    wasInInquiry.current = Boolean(inquiry);
  }, [inquiry]);

  useEffect(() => {
    if (inquiry || !challengeFocusPending.current) return;
    if (challengeFocusPending.current === 'open' && challenge) challengeTrigger.current?.focus();
    else if (challengeFocusPending.current === 'close' && !challenge) classroomTrigger.current?.focus();
    challengeFocusPending.current = null;
  }, [challenge, inquiry]);

  function openInquiry(id: InquiryId) {
    ++trackingImportVersion.current;
    setPlaying(false);
    const url = new URL(window.location.href);
    url.searchParams.set('inquiry', id);
    if (inquiry) window.history.replaceState(window.history.state, '', url);
    else {
      url.searchParams.delete('recording');
      window.history.pushState({ chemistryInquiry: true }, '', url);
    }
    setInquiry(id);
  }

  function closeInquiry() {
    if (inquiryRecording && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (window.history.state?.chemistryInquiry) {
      window.history.back();
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete('inquiry');
    url.searchParams.delete('recording');
    window.history.replaceState(window.history.state, '', url);
    setInquiry(null);
    setInquiryRecording(false);
  }

  function updateInquiryRecording(recording: boolean) {
    const url = new URL(window.location.href);
    if (recording) url.searchParams.set('recording', '1');
    else url.searchParams.delete('recording');
    window.history.replaceState(window.history.state, '', url);
    setInquiryRecording(recording);
  }

  function toggleInquiryRecording() {
    updateInquiryRecording(!inquiryRecording);
    if (inquiryRecording) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } else {
      requestPageFullscreen();
    }
  }

  function changeReaction(id: string) {
    setTaskSession(null);
    setTaskDisplay(undefined);
    setPickedAtomId(undefined);
    setTracking(null);
    closeDirectory();
    clearChallenge();
    void selectReaction(id);
  }

  function changeDirectoryMode(mode: SidebarViewMode) {
    setSidebarMode(mode);
    if (mode === 'basic') {
      clearChallenge();
      setLayers(previous => ({ ...previous, orbitals: false }));
      const firstBasic = BASIC_CURATED_IDS[0];
      if (!reaction.basicTeaching && firstBasic) {
        void selectReaction(firstBasic);
      }
    }
  }

  function closeDirectory() {
    if (directoryOpen) drawerTrigger.current?.focus();
    setDirectoryOpen(false);
  }

  function closeInspector() {
    if (challenge) challengeFocusPending.current = 'close';
    else if (inspectorOpen) (showLesson ? lessonTrigger : classroomTrigger).current?.focus();
    clearChallenge();
    setShowLesson(false);
    setInspectorOpen(false);
  }

  function openTask() {
    beginTask();
  }

  function currentTrackingView(): TrackingView {
    return { ...liveTrackingView, camera: player.current?.captureCamera() };
  }

  function applyTrackingView(view: TrackingView) {
    setVariantId(view.pathId);
    seek(view.t);
    setLayers(view.layers);
    const pose = view.camera;
    setCameraRequest(previous => pose
      ? { action: 'restore', count: previous.count + 1, pose }
      : { action: 'fit', count: previous.count + 1 });
  }

  function beginTask(seed?: CapturedTaskSeed) {
    if (reactionRequest || !step || steps.length < 2) return;
    ++trackingImportVersion.current;
    clearChallenge();
    closeDirectory();
    setPlaying(false);
    setTaskDisplay(undefined);
    setPickedAtomId(undefined);
    setTaskSession({ frame: step.frameIndex, origin: currentTrackingView(), seed });
  }

  function openTracking() {
    if (reactionRequest || frames.length === 0) return;
    closeDirectory();
    setPlaying(false);
    const endpoints = getSchematicEndpoints(reaction);
    const saved: TrackingPair = {};
    if (endpoints) {
      for (const [side, endpoint] of [['A', endpoints[0]], ['B', endpoints[1]]] as const) {
        const frame = readTrackingFrame(reaction, endpoint);
        if (frame) saved[side] = { pathId: endpoint.pathId, t: frame.snapshot.t, layers };
      }
    }
    const activeSide = saved.A && saved.B ? progress === saved.B.t ? 'B' : 'A' : undefined;
    if (activeSide && saved[activeSide]) applyTrackingView(saved[activeSide]);
    setTracking({ reaction, saved, activeSide });
  }

  function closeTracking() {
    ++trackingImportVersion.current;
    setTracking(null);
    requestAnimationFrame(() => trackingTrigger.current?.focus({ preventScroll: true }));
  }

  function chooseTrackingTarget(target: TrackingTarget | undefined) {
    setPlaying(false);
    setTracking(previous => previous && ({
      ...previous, activeSide: undefined, selection: target && { pathId: trackingPathId, target },
    }));
  }

  function captureTrackingPoint(side: TrackingSide) {
    const view = currentTrackingView();
    if (!readTrackingView(reaction, view)) return;
    setPlaying(false);
    if (activeTracking?.task) showToast('已替换画面，请重新核对题目。');
    setTracking(previous => previous && ({ ...previous, saved: { ...previous.saved, [side]: view }, activeSide: side, taskNeedsReview: Boolean(previous.task) }));
  }

  function viewTrackingPoint(side: TrackingSide) {
    const view = activeTracking?.saved[side];
    if (!view) return;
    applyTrackingView(view);
    setTracking(previous => previous && ({ ...previous, selection: view.selection, activeSide: side }));
  }

  function syncTrackingSelection() {
    const selection = activeTracking?.selection;
    if (!selection) return;
    if (activeTracking?.task) showToast('已更新标记，请重新核对题目。');
    setTracking(previous => {
      if (!previous) return previous;
      const saved = { ...previous.saved };
      for (const side of ['A', 'B'] as const) {
        const view = saved[side];
        const frame = view && readTrackingView(reaction, view);
        if (view && frame && Object.keys(projectTrackingMark(reaction, selection, view.pathId, frame.snapshot)).length) {
          saved[side] = { ...view, selection };
        }
      }
      return { ...previous, saved, taskNeedsReview: Boolean(previous.task) };
    });
  }

  function saveTrackingTask(task: SavedTrackingTask) {
    setTracking(previous => previous && ({ ...previous, task, taskNeedsReview: false }));
  }

  function downloadTrackingFile(views: CompleteTrackingPair, task?: SavedTrackingTask) {
    const file = { reactionId: reaction.id, views, task };
    if (!validateTrackingFile(reaction, file)) {
      showToast('对照或题目需重新核对后再下载。');
      return;
    }
    let contents: string;
    try {
      contents = serializeTrackingFile(file);
    } catch {
      showToast('这组画面无法导出，请重新保存 A/B。');
      return;
    }
    const blob = new Blob([contents], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '分子反应课堂-对照.json';
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importTrackingFile(file: File) {
    const version = ++trackingImportVersion.current;
    const reactionVersion = selectionVersion.current;
    const importIsCurrent = () => version === trackingImportVersion.current && reactionVersion === selectionVersion.current;
    if (file.size > MAX_TRACKING_FILE_BYTES) {
      showToast('对照文件过大。');
      return;
    }
    try {
      const contents = parseTrackingFile(await file.text());
      if (!importIsCurrent()) return;
      if (!contents || !REACTION_IDS.includes(contents.reactionId)) {
        showToast('无法读取这个对照文件。');
        return;
      }
      const selected = await loadReaction(contents.reactionId);
      if (!importIsCurrent()) return;
      if (!validateTrackingFile(selected, contents)) {
        showToast('对照文件的画面与当前反应版本不符。');
        return;
      }
      ++selectionVersion.current;
      closeDirectory();
      closeInspector();
      setReactionRequest(null);
      setReaction(selected);
      const a = contents.views.A;
      setTracking({ reaction: selected, saved: contents.views, selection: a.selection, activeSide: 'A', task: contents.task });
      applyTrackingView(a);
      showToast('已打开 A/B 对照。');
    } catch {
      if (importIsCurrent()) showToast('无法载入对照文件中的反应。');
    }
  }

  function closeTask() {
    if (!taskSession) return;
    applyTrackingView(taskSession.origin);
    setTaskSession(null);
    setTaskDisplay(undefined);
    setPickedAtomId(undefined);
    requestAnimationFrame(() => (taskSession.seed ? trackingTrigger : classroomTrigger).current?.focus({ preventScroll: true }));
  }

  function viewTaskEvidence(evidence: TaskEvidence, options?: TaskViewOptions) {
    setTaskDisplay(options);
    setPickedAtomId(undefined);
    if (options) applyTrackingView(options.view);
    else {
      setVariantId(evidence.pathId);
      seek(evidence.t);
    }
  }

  function startChallenge(id: ChallengeId) {
    ++selectionVersion.current;
    setReactionRequest(null);
    setPlaying(false);
    setShowLesson(false);
    setInspectorOpen(true);
    setChallengeEvidence(null);
    setChallenge(previous => ({ id, attempt: (previous?.attempt ?? 0) + 1 }));
    updateChallengeLink(id);
  }

  function clearChallenge() {
    if (!challenge) return;
    ++selectionVersion.current;
    setReactionRequest(null);
    setChallenge(null);
    setChallengeEvidence(null);
    updateChallengeLink(null);
  }

  function viewChallengeEvidence(evidence: ChallengeEvidence) {
    setChallengeEvidence(evidence);
    setCameraRequest(previous => ({ action: 'reset', count: previous.count + 1 }));
    void selectReaction(evidence.reactionId, evidence.variantId, evidence.t);
  }

  function togglePlay() {
    if (!playing && progress >= 1) setProgress(0);
    setPlaying(!playing);
  }

  useEffect(() => {
    if (!playing) return;
    let previousTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = (now - previousTime) / 1000;
      previousTime = now;
      setProgress(previous => Math.min(1, previous + elapsed * 0.135 * speed));
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed]);

  useEffect(() => {
    if (progress >= 1) setPlaying(false);
  }, [progress]);

  function restoreWorkspace() {
    const focusTarget = presentationLesson ? lessonTrigger : classroomTrigger;
    const origin = presentationOrigin.current;
    setPresenting(false);
    setPresentationLesson(null);
    if (trackingProjection) applyTrackingView(trackingProjection.origin);
    setTrackingProjection(null);
    setInspectorOpen(previousInspector.current);
    requestAnimationFrame(() => (origin?.isConnected ? origin : focusTarget.current)?.focus({ preventScroll: true }));
  }

  function enterPresentation(lesson?: GeneratedLesson, origin?: HTMLButtonElement) {
    ++trackingImportVersion.current;
    presentationOrigin.current = origin ?? null;
    previousInspector.current = inspectorOpen;
    setInspectorOpen(false);
    setDirectoryOpen(false);
    setPlaying(false);
    setPresentationLesson(lesson ?? null);
    setPresenting(true);
    requestPageFullscreen();
  }

  function presentTrackingViews(views: CompleteTrackingPair, origin: HTMLButtonElement) {
    setTrackingProjection({ views, side: 'A', origin: currentTrackingView() });
    applyTrackingView(views.A);
    enterPresentation(undefined, origin);
  }

  function switchProjectedView(side: TrackingSide) {
    if (!trackingProjection) return;
    applyTrackingView(trackingProjection.views[side]);
    setTrackingProjection({ ...trackingProjection, side });
  }

  function presentLesson(lesson: GeneratedLesson, origin: HTMLButtonElement) {
    if (!lesson.scene) return;
    enterPresentation(lesson, origin);
    openLessonScene(lesson.scene);
  }

  function leavePresentation() {
    restoreWorkspace();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  useEffect(() => {
    if (presenting) presentationExit.current?.focus({ preventScroll: true });
  }, [presenting]);

  useEffect(() => {
    function onFullscreenChange() {
      const active = Boolean(document.fullscreenElement);
      setFullscreen(active);
      if (presenting && !active) restoreWorkspace();
      if (inquiry && inquiryRecording && !active) updateInquiryRecording(false);
    }
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, [presenting, presentationLesson, trackingProjection, inquiry, inquiryRecording]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (inquiry) {
        if (event.key === 'Escape' && !(event.target instanceof HTMLSelectElement)) {
          if (inquiryRecording) toggleInquiryRecording();
          else closeInquiry();
        }
        return;
      }
      if (event.key === 'Escape') {
        if (presenting) {
          if (!(event.target instanceof HTMLSelectElement)) leavePresentation();
        } else if (taskSession) {
          if (!(event.target instanceof HTMLSelectElement)) closeTask();
        } else if (directoryOpen) closeDirectory();
        else if (trackingOpen) {
          if (!(event.target instanceof HTMLSelectElement)) closeTracking();
        } else if (inspectorOpen) closeInspector();
      } else if (!hideScene && !taskSession && !trackingEndpoints && !trackingProjection && event.code === 'Space' && event.target === document.body) {
        event.preventDefault();
        togglePlay();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => () => window.clearTimeout(toastTimeout.current), []);

  function showToast(message: string) {
    setToast(message);
    window.clearTimeout(toastTimeout.current);
    toastTimeout.current = window.setTimeout(() => setToast(''), 3400);
  }

  async function exportPNG() {
    const menu = classroomTrigger.current?.closest('details');
    if (menu) menu.open = false;
    classroomTrigger.current?.focus();
    const safeTitle = reaction.title.replace(/[\\/:*?"<>|\s]+/g, '_');
    const canvas = player.current;
    const ok = await canvas?.exportTransparentPNG(safeTitle + '-' + Math.round(progress * 100) + '%.png');
    showToast(!canvas ? '3D 画布尚未就绪' : ok ? '已导出透明 PNG，可用于课件' : '图片导出失败，请重试。');
  }

  function navigateWorkbench(section?: WorkbenchSection) {
    const url = new URL(window.location.href);
    if (section) url.searchParams.set('workbench', section);
    else url.searchParams.delete('workbench');
    if (url.href !== window.location.href) window.history.pushState(window.history.state, '', url);
    ++trackingImportVersion.current;
    setPlaying(false);
    setSceneStatus('loading');
    setWorkbenchSection(section);
  }

  if (workbenchSection) return (
    <SceneLoadBoundary fallback={<main className="scene-load-state" role="alert">
      <p>工作台载入失败。</p>
      <button type="button" className="workspace-button" onClick={() => navigateWorkbench()}>返回分子反应课堂</button>
    </main>}>
      <Suspense fallback={<main className="scene-load-state"><SceneLoading /></main>}>
        <ChemistryWorkbench section={workbenchSection} savedDocument={workbenchDocument}
          contextEquation={variant?.equation ?? reaction.equation} contextCanOpenStructure={REACTION_IDS.includes(reaction.id)}
          contextReaction={reaction} contextVariant={variant} api={lessonApi} onApiChange={setLessonApi}
          onDocumentChange={setWorkbenchDocument}
          onNavigate={navigateWorkbench} onClose={() => navigateWorkbench()} />
      </Suspense>
    </SceneLoadBoundary>
  );

  if (inquiry) return (
    <SceneLoadBoundary fallback={<main className="scene-load-state inquiry-entry-state" role="alert">
      <p>反应探究载入失败。</p>
      <button type="button" className="workspace-button" onClick={() => window.location.reload()}>重载页面</button>
      <button type="button" className="workspace-button" onClick={closeInquiry}>返回课堂</button>
    </main>}>
      <Suspense fallback={<main className="scene-load-state inquiry-entry-state" role="status">正在打开反应探究…</main>}>
        <InquiryWorkspace id={inquiry} recording={inquiryRecording} onChoose={openInquiry} onClose={closeInquiry}
          onToggleRecording={toggleInquiryRecording} onFullscreen={!fullscreen && document.fullscreenEnabled ? requestPageFullscreen : undefined} />
      </Suspense>
    </SceneLoadBoundary>
  );

  return (
    <div className="lab-shell" data-presentation={presenting} data-recording-notes={Boolean(recordingNotes)} data-inspector={inspectorOpen}
      data-task={Boolean(taskSession)} data-tracking={trackingOpen} data-lesson-editing={showLesson && inspectorOpen && !presenting && !taskSession && !trackingOpen} data-lesson-preview={lessonPreviewOpen}
      data-lesson={(showLesson || Boolean(challenge)) && !presenting && !trackingOpen} data-challenge-pending={hideScene}>
      {!presenting && (
        <Sidebar
          selectedReactionId={reaction.id}
          activeChapter={reaction.chapter}
          activeMechanism={reaction.mechanismType}
          onSelectReaction={changeReaction}
          viewMode={sidebarMode}
          onChangeViewMode={changeDirectoryMode}
          isOpen={directoryOpen}
          onClose={closeDirectory}
        />
      )}
      {directoryOpen && <div className="directory-shade" aria-hidden="true" onClick={closeDirectory} />}

      <header className="lab-header">
        {!presenting && !taskSession && (
          <button
            ref={drawerTrigger}
            type="button"
            className="workspace-button mobile-entry directory-launch"
            aria-label="打开反应目录"
            aria-expanded={directoryOpen}
            aria-controls="reaction-directory"
            onClick={() => setDirectoryOpen(true)}
          ><img src={moleculeMark} alt="" width={24} height={24} /><span className="mobile-top-label">目录</span></button>
        )}
        <div className="reaction-heading">
          <p>{presenting ? trackingProjection ? '分子反应课堂 · A/B 投屏' : '分子反应课堂 · 录演' : <><span className="chapter-context">{challenge ? '分子反应课堂' : reaction.textbookSection}</span><span className="mobile-brand-title">分子反应课堂</span><span aria-hidden="true"> · </span>{challenge ? '反应预测' : reaction.mechanismType}</>}</p>
          <h1>{(presentationWaiting ? presentationLesson?.title : activeChallenge?.title) ?? reaction.title}</h1>
          {reactionRequest?.status === 'loading' && (
            <p className="reaction-status" role="status">正在载入所选反应…</p>
          )}
          {!challenge && reactionRequest?.status === 'error' && (
            <p className="reaction-status" role="alert">
              反应剧本载入失败。
              <button type="button" onClick={() => {
                if (presenting && presentationScene) {
                  openLessonScene(presentationScene);
                  return;
                }
                const url = new URL(window.location.href);
                url.searchParams.set('reaction', reactionRequest.id);
                window.location.replace(url);
              }}>重新加载剧本</button>
            </p>
          )}
        </div>
        {presenting ? (
          <div className="header-actions recording-actions">
            {trackingProjection && <div className="projection-switch" aria-label="选择投屏画面">
              {(['A', 'B'] as const).map(side => <button key={side} type="button" className="workspace-button"
                aria-pressed={trackingProjection.side === side} aria-label={'投屏 ' + side + ' 画面'}
                onClick={() => switchProjectedView(side)}>{side}</button>)}
            </div>}
            {!fullscreen && document.fullscreenEnabled && <button className="workspace-button" type="button" aria-label="全屏录演" onClick={() => {
              presentationExit.current?.focus({ preventScroll: true });
              requestPageFullscreen();
            }}><Maximize2 size={16} aria-hidden="true" /><span className="wide-label">全屏</span></button>}
            <button ref={presentationExit} className="workspace-button" type="button" onClick={leavePresentation} aria-label="退出录演">
              <Minimize2 size={16} aria-hidden="true" /><span className="wide-label">退出录演</span>
            </button>
          </div>
        ) : !taskSession && (
          <div className="header-actions">
            {!challenge && <button className="workspace-button workbench-launch" type="button"
              aria-label="化学工作台" onClick={() => navigateWorkbench('equation')}>
              <FlaskConical size={16} aria-hidden="true" />工作台
            </button>}
            {challenge ? <button ref={challengeTrigger} type="button" className="workspace-button challenge-launch"
              aria-label="反应预测挑战" aria-pressed={Boolean(challenge)} aria-controls="reaction-inspector"
              onClick={closeInspector}>
              <Crosshair size={16} /><span>挑战</span>
            </button> : <button ref={inquiryTrigger} type="button" className="workspace-button inquiry-launch"
              aria-label="反应探究" onClick={() => openInquiry('alkyne')}>
              <ArrowRightLeft size={16} aria-hidden="true" /><span>探究</span>
            </button>}
            <button
              ref={lessonTrigger}
              type="button"
              className="workspace-button lesson-launch"
              aria-label="课堂教案"
              aria-pressed={showLesson}
              aria-controls="reaction-inspector"
              onClick={() => {
                if (trackingOpen) {
                  ++trackingImportVersion.current;
                  setTracking(null);
                }
                if (showLesson && !trackingOpen) closeInspector();
                else {
                  clearChallenge();
                  setLessonPreviewOpen(false);
                  setShowLesson(true);
                  setInspectorOpen(true);
                }
              }}
            ><BookOpenCheck size={17} /><span className="lesson-launch-label">教案</span></button>
            {!challenge && <details className="tool-menu classroom-menu">
              <summary className="workspace-button" ref={classroomTrigger} aria-label="课堂工具">
                <Presentation size={16} /><span className="wide-label">课堂工具</span><span className="mobile-top-label">工具</span><ChevronDown size={13} className="wide-label" />
              </summary>
              <div className="tool-content">
                <button className="tool-option mobile-entry" type="button" onClick={() => navigateWorkbench('equation')}>
                  <FlaskConical size={17} aria-hidden="true" />化学工作台
                </button>
                <button className="tool-option" type="button" disabled={Boolean(reactionRequest) || steps.length < 2} onClick={openTask}>
                  <FileQuestion size={17} aria-hidden="true" />用当前反应出题
                </button>
                <button className="tool-option mobile-entry" type="button" onClick={() => {
                  const menu = classroomTrigger.current?.closest('details');
                  if (menu) menu.open = false;
                  classroomTrigger.current?.focus();
                  if (inspectorOpen && !showLesson) closeInspector();
                  else {
                    setShowLesson(false);
                    setInspectorOpen(true);
                  }
                }}><PanelRightOpen size={17} aria-hidden="true" />{inspectorOpen && !showLesson ? '关闭机理' : '查看机理'}</button>
                <button className="tool-option" type="button" onClick={() => {
                  const menu = classroomTrigger.current?.closest('details');
                  if (menu) menu.open = false;
                  challengeFocusPending.current = 'open';
                  startChallenge('alkyne');
                }}><Crosshair size={17} />反应预测挑战</button>
                <button className="tool-option" type="button" disabled={Boolean(reactionRequest)} onClick={() => enterPresentation()}>
                  <Maximize2 size={17} aria-hidden="true" />录演当前反应
                </button>
                <button className="tool-option" type="button" onClick={exportPNG}><ImageDown size={17} />导出透明 PNG</button>
              </div>
            </details>}
          </div>
        )}
      </header>

      <main className="lab-stage" id="reaction-stage" aria-label={showClassroom2D ? '二维结构视图' : '三维分子模型'}
        data-classroom-controls={classroomViewControls} data-classroom-2d={showClassroom2D}>
        {presentationWaiting ? <div className="scene-load-state" role="status">
          {reactionRequest?.status === 'error' ? '剧本载入失败，可在标题处重试。' : '正在载入教案场景…'}
        </div> : hideScene ? <div className="challenge-stage-prompt">
          <Crosshair size={28} aria-hidden="true" />
          <p>{challengeEvidence ? '3D 证据' : '作答后查看 3D 证据'}</p>
        </div> : <>
        <div className="stage-toolbar">
          <div className="stage-unit">
            <span className="stage-icon"><Atom size={16} /></span><span>{showClassroom2D ? '二维结构' : reaction.schematic ? '3D 键连示意' : '分子视图'}</span>
          </div>
          <div className="stage-tools">
            {!presenting && !challenge && !taskSession && frames.length > 1 && <button
              ref={trackingTrigger} type="button" className="workspace-button stage-button tracking-trigger"
              aria-label={reaction.schematic ? '两端结构对照' : '选中并追踪'} aria-pressed={trackingOpen}
              disabled={Boolean(reactionRequest)} onClick={trackingOpen ? closeTracking : openTracking}
            ><Crosshair size={16} aria-hidden="true" /><span className="tracking-trigger-label">{reaction.schematic ? '两端对照' : '选中并追踪'}</span>
              <span className="tracking-trigger-short">{reaction.schematic ? '对照' : '追踪'}</span>
            </button>}
            {!showClassroom2D && <>
            <button
              type="button"
              className="workspace-button stage-button stage-fit-button"
              title="适应画布"
              aria-label="适应画布"
              onClick={() => setCameraRequest(previous => ({ action: 'fit', count: previous.count + 1 }))}
            ><Focus size={16} /><span className="stage-button-label">适应画布</span></button>
            <details className="tool-menu">
              <summary className="workspace-button stage-button"><Layers3 size={16} />图层<ChevronDown size={12} /></summary>
              <div className="tool-content layer-menu">
                {!reaction.schematic && LAYERS.map(({ key, label }) => {
                  const pressed = key === 'measurements' ? showMeasurements : key === 'arrows' ? showArrows : layers[key];
                  const fixed = key === 'measurements' && showEvidenceAngle || key === 'arrows' && showEvidenceArrows;
                  return <button
                    type="button"
                    key={key}
                    className="tool-option layer-option"
                    aria-pressed={pressed}
                    disabled={fixed}
                    onClick={() => setLayers(previous => ({ ...previous, [key]: !previous[key] }))}
                  >{label}<span className="layer-check">{pressed && <Check size={15} />}</span></button>;
                })}
                {!reaction.schematic && <div className="tool-divider" />}
                <button className="tool-option" type="button" onClick={() => setCameraRequest(previous => ({ action: 'reset', count: previous.count + 1 }))}><RotateCcw size={16} />重置视角</button>
                <button className="tool-option" type="button" onClick={() => setCameraRequest(previous => ({ action: 'horizontal', count: previous.count + 1 }))}><ArrowRightLeft size={16} />横置视角</button>
              </div>
            </details>
            </>}
          </div>
        </div>
        {!challenge && !taskSession && !trackingProjection && reaction.variants && (
          <label className="variant-select">
            <Crosshair size={14} />
            <select aria-label="反应条件" value={variant?.id ?? ''} onChange={event => {
              setVariantId(event.target.value);
              if (cameraRequest.action === 'restore' && !reaction.trackingCorrespondence) {
                setCameraRequest(previous => ({ action: 'reset', count: previous.count + 1 }));
              }
              seek(0);
            }}>
              {reaction.variants.map(item => <option key={item.id} value={item.id}>{item.conditionLabel}</option>)}
            </select>
          </label>
        )}
        <div className="stage-webgl" aria-hidden={showClassroom2D || undefined} data-covered={showClassroom2D}>
        <SceneLoadBoundary onError={handleSceneError} fallback={showClassroom2D ? <></> : undefined}>
          <Suspense fallback={<SceneLoading />}>
            <ReactionPlayer
              ref={player}
              reaction={reaction}
              pathId={variant?.id ?? reaction.id}
              keyframes={frames}
              atoms={renderedAtoms}
              snapshot={visibleSnapshot}
              onSceneStatus={setSceneStatus}
              renderOnDemand={showClassroom2D && sceneStatus !== 'loading'}
              markedAtomId={taskDisplay?.pickAtom ? pickedAtomId : trackingMark.atomId}
              markedEndpoints={trackingMark.missingBond}
              markedBond={trackingMark.bond}
              onPickAtom={taskDisplay?.pickAtom ? setPickedAtomId
                : trackingOpen && !reaction.schematic ? atomId => chooseTrackingTarget({ kind: 'atom', atomId }) : undefined}
              onPickBond={trackingOpen && !reaction.schematic ? (from, to) => chooseTrackingTarget({ kind: 'bond', from, to }) : undefined}
              lockCamera={Boolean(activeTracking && reaction.trackingCorrespondence)}
              holdRestoredCamera={Boolean(displayedCapture)}
              showOrbitals={layers.orbitals && !identifyingAtom}
              showArrows={showArrows && !identifyingAtom}
              showMeasurements={showMeasurements && !hiddenTeachingMark}
              cameraRequest={cameraRequest}
            />
          </Suspense>
        </SceneLoadBoundary>
        </div>
        {showClassroom2D && classroomFigure && <div className="classroom-2d-view"
          data-has-conditions={Boolean(!challenge && !taskSession && !trackingProjection && reaction.variants?.length)}
          role="region" aria-label="课堂二维结构"
          onPointerDownCapture={canPick2D ? () => setPreferClassroom2D(true) : undefined}
          onFocusCapture={canPick2D ? () => setPreferClassroom2D(true) : undefined}>
          <TrackingDiagram figure={classroomFigure} selectedAtomId={taskDisplay?.pickAtom ? pickedAtomId : undefined}
            onPickAtom={canPick2D ? atomId => {
              setPreferClassroom2D(true);
              if (taskDisplay?.pickAtom) setPickedAtomId(atomId);
              else chooseTrackingTarget({ kind: 'atom', atomId });
            } : undefined} />
        </div>}
        {classroomViewControls && <div className="classroom-view-controls">
          {showClassroom2D && sceneStatus !== 'ready' && <p className="classroom-view-status" role="status">
            {sceneStatus === 'failed' ? '3D 不可用，可继续用二维结构。' : '3D 加载中，先显示二维结构。'}
          </p>}
          <div className="classroom-view-switch" role="group" aria-label="结构显示方式">
            <button type="button" className="workspace-button" aria-label="显示二维结构" aria-pressed={showClassroom2D}
              onClick={() => setPreferClassroom2D(true)}>二维</button>
            <button type="button" className="workspace-button" aria-label="显示三维模型" aria-pressed={!showClassroom2D}
              disabled={sceneStatus !== 'ready'} onClick={() => setPreferClassroom2D(false)}>3D</button>
          </div>
        </div>}
        {!showClassroom2D && <div className="stage-legend" aria-label="分子图例">
          {presentElements.map(element => (
            <span key={element} title={ELEMENT_VISUALS[element].nameZh}>
              <i style={{ background: ELEMENT_VISUALS[element].color }} />{element}
            </span>
          ))}
          {isotope && !hiddenTeachingMark && <span className="legend-isotope">{isotope} 示踪</span>}
          {layers.orbitals && !identifyingAtom && snapshot.orbitals.length > 0 && <><span className="legend-plus">ψ(+)</span><span className="legend-minus">ψ(−)</span></>}
          {showArrows && !identifyingAtom && [...new Set(snapshot.arrows.map(arrow => arrow.type))].map(type => (
            <span key={type} className={type === 'fishhook' ? 'legend-isotope' : 'legend-plus'}>{type === 'fishhook' ? '鱼钩 1e⁻' : '弯箭头 2e⁻'}</span>
          ))}
        </div>}
        {!presenting && !challenge && !taskSession && !trackingEndpoints && observation && <div className="stage-guide">
          {nextStep && <button type="button" className="workspace-button stage-next-step" onClick={() => seek(nextStep.frame.t)}>
            下一步 · {nextStep.title}<ChevronRight size={15} aria-hidden="true" />
          </button>}
          {!trackingOpen && <p className="stage-cue"><Crosshair size={15} aria-hidden="true" />{observation.cue}</p>}
        </div>}
        {!classroomViewControls && (!nextStep || presenting || taskSession || challenge || trackingEndpoints) && <p className="stage-hint"><Focus size={13} />拖动旋转 · 滚动或双指缩放</p>}
        </>}
      </main>

      {recordingNotes && <RecordingNotes notes={recordingNotes} step={observation} stepIndex={stepIndex}
        totalSteps={steps.length} isPlaying={playing} schematic={reaction.schematic}
        savedView={trackingProjection && projectedEvidence ? { side: trackingProjection.side, title: projectedEvidence.title, cue: projectedEvidence.cue } : undefined}
        measurements={trackingSnapshot.measurements} />}

      {trackingOpen && activeTracking && <SceneLoadBoundary fallback={<aside className="lab-inspector" data-open="true" aria-label="结构追踪">
        <p role="alert">结构追踪载入失败。</p><button className="workspace-button" type="button" onClick={closeTracking}>返回反应</button>
      </aside>}>
        <Suspense fallback={<aside className="lab-inspector" data-open="true" role="status">正在打开结构追踪…</aside>}>
          <TrackingWorkspace reaction={reaction} atoms={atoms} snapshot={trackingSnapshot} current={liveTrackingView}
            activeSide={displayedSide} saved={activeTracking.saved} task={activeTracking.taskNeedsReview ? undefined : activeTracking.task}
            taskNeedsReview={activeTracking.taskNeedsReview} onPick={chooseTrackingTarget}
            onCapture={captureTrackingPoint} onView={viewTrackingPoint} onSyncSelection={syncTrackingSelection}
            onProject={presentTrackingViews} onImport={importTrackingFile} onExport={downloadTrackingFile}
            onTask={beginTask} onClose={closeTracking} />
        </Suspense>
      </SceneLoadBoundary>}

      {taskSession && <SceneLoadBoundary fallback={<aside className="lab-inspector reaction-task" data-open="true" aria-label="当前反应出题">
        <p role="alert">出题界面载入失败。</p><button className="workspace-button" type="button" onClick={closeTask}>返回反应</button>
      </aside>}>
        <Suspense fallback={<aside className="lab-inspector reaction-task" data-open="true" role="status">正在打开出题界面…</aside>}>
          <ReactionTaskWorkspace reaction={reaction} currentPath={taskSession.origin.pathId} currentFrame={taskSession.frame}
            seed={taskSession.seed} pickedAtomId={pickedAtomId} savedTask={taskSession.seed ? activeTracking?.task : undefined}
            onSaveTask={taskSession.seed ? saveTrackingTask : undefined} onEvidence={viewTaskEvidence} onClose={closeTask} />
        </Suspense>
      </SceneLoadBoundary>}

      <RightPanel
          reaction={reaction}
          keyframes={frames}
          snapshot={snapshot}
          steps={steps}
          stepIndex={stepIndex}
          observation={observation}
          variant={variant}
          onSeek={t => {
            if (showLesson) setLessonPreviewOpen(true);
            seek(t);
          }}
          isOpen={inspectorOpen}
          hidden={presenting || Boolean(taskSession) || trackingOpen}
          onClose={closeInspector}
          onToggleLessonPreview={() => setLessonPreviewOpen(value => !value)}
          lessonPreviewOpen={lessonPreviewOpen}
          onCreateTask={!reactionRequest && steps.length > 1 ? openTask : undefined}
          isBasicMode={sidebarMode === 'basic'}
          showLesson={showLesson}
          challenge={challenge ? {
            ...challenge,
            activeEvidence: challengeEvidence,
            loading: reactionRequest?.status === 'loading',
            loadFailed: reactionRequest?.status === 'error',
            onChoose: startChallenge,
            onViewEvidence: viewChallengeEvidence,
          } : undefined}
          lessonApi={lessonApi}
          onLessonApiChange={setLessonApi}
          generator={{
            result: generatedLesson,
            onGenerate: setGeneratedLesson,
            onOpenScene: openLessonScene,
            onPresentScene: presentLesson,
          }}
      />

      {!hideScene && !presentationWaiting && !taskSession && !trackingEndpoints && !trackingProjection && <BottomControls
        isPlaying={playing}
        speed={speed}
        progress={progress}
        steps={steps}
        stepIndex={stepIndex}
        currentLabel={observation?.title}
        onTogglePlay={togglePlay}
        onChangeSpeed={setSpeed}
        onSeek={seek}
      />}

      <div className="workspace-toast" role="status">{toast}</div>
    </div>
  );
};

function updateChallengeLink(id: ChallengeId | null) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set('challenge', id);
  else url.searchParams.delete('challenge');
  window.history.replaceState(window.history.state, '', url);
}

export default App;
