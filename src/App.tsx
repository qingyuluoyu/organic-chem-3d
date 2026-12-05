import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRightLeft, Atom, BookOpenCheck, Check, ChevronDown, ChevronRight, Crosshair, FileQuestion, Focus, ImageDown,
  Layers3, Maximize2, Minimize2, PanelRightOpen, Presentation, RotateCcw,
} from 'lucide-react';
import { BottomControls } from './components/layout/BottomControls';
import { RecordingNotes } from './components/layout/RecordingNotes';
import { RightPanel } from './components/layout/RightPanel';
import { Sidebar, SidebarViewMode } from './components/layout/Sidebar';
import { SceneLoadBoundary, SceneLoading } from './components/viewer/SceneLoadBoundary';
import type { ReactionPlayerHandle } from './components/viewer/ReactionPlayer';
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
  getSchematicEndpoints, projectTrackingMark, readTrackingFrame,
  type TrackingPoint, type TrackingSelection, type TrackingTarget, type TrackingTaskSeed,
} from './utils/reactionTracking';
import type { TrackingPair, TrackingSide } from './components/tracking/TrackingWorkspace';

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
  const [reaction, setReaction] = useState(DEFAULT_REACTION);
  const [reactionRequest, setReactionRequest] = useState<{ id: string; status: 'loading' | 'error' } | null>(null);
  const selectionVersion = useRef(0);
  const [variantId, setVariantId] = useState('');
  const [sidebarMode, setSidebarMode] = useState<SidebarViewMode>('chapter');
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);
  const [layers, setLayers] = useState({ orbitals: false, arrows: true, measurements: false });
  const [cameraRequest, setCameraRequest] = useState({ action: 'reset' as 'fit' | 'reset' | 'horizontal', count: 0 });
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
  const [taskSession, setTaskSession] = useState<{ path: string; frame: number; progress: number; seed?: TrackingTaskSeed } | null>(null);
  const [tracking, setTracking] = useState<{ reaction: ReactionData; selection?: TrackingSelection; saved: TrackingPair } | null>(null);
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
  const activeTracking = tracking?.reaction === reaction && !challenge && !presenting && !reactionRequest ? tracking : null;
  const trackingEnabled = Boolean(activeTracking);
  const trackingOpen = trackingEnabled && !taskSession;
  const trackingEndpoints = trackingOpen && Boolean(reaction.schematic);
  const trackingPathId = variant?.id ?? '';
  const trackingPoint = useMemo<TrackingPoint>(() => ({ pathId: trackingPathId, frameIndex: step?.frameIndex ?? 0 }),
    [trackingPathId, step?.frameIndex]);
  const trackingFrame = useMemo(() => trackingEnabled ? readTrackingFrame(reaction, trackingPoint) : undefined,
    [trackingEnabled, reaction, trackingPoint]);
  const trackingSnapshot = trackingFrame && Math.abs(progress - trackingFrame.snapshot.t) < 1e-9
    ? trackingFrame.snapshot : snapshot;
  const trackingMark = projectTrackingMark(reaction, activeTracking?.selection, trackingPathId, trackingSnapshot);
  const presentationScene = presentationLesson?.scene;
  const presentationWaiting = presenting && Boolean(reactionRequest || (presentationScene && reaction.id !== presentationScene.reactionId));
  const recordingNotes = presenting && !presentationWaiting ? getRecordingNotes(reaction, variant, observation, presentationLesson) : undefined;
  const presentElements = [...new Set(atoms.filter(atom => snapshot.positions[atom.id]).map(atom => atom.element))];
  const isotope = atoms.find(atom => atom.isotopeTag && snapshot.positions[atom.id])?.isotopeTag;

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
      const id = readInquiry();
      const recording = readInquiryRecording();
      const nextChallenge = getReactionChallenge(new URLSearchParams(window.location.search).get('challenge'));
      if (taskSession && (id || nextChallenge?.id !== challenge?.id)) {
        setVariantId(taskSession.path);
        seek(taskSession.progress);
        setTaskSession(null);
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

  function beginTask(seed?: TrackingTaskSeed) {
    if (reactionRequest || !step || steps.length < 2) return;
    clearChallenge();
    closeDirectory();
    setPlaying(false);
    setTaskSession({ path: trackingPathId, frame: step.frameIndex, progress, seed });
  }

  function openTracking() {
    if (reactionRequest || frames.length === 0) return;
    closeDirectory();
    setPlaying(false);
    const endpoints = getSchematicEndpoints(reaction);
    if (endpoints) {
      const endpoint = progress === 1 ? endpoints[1] : endpoints[0];
      const frame = readTrackingFrame(reaction, endpoint);
      if (frame) seek(frame.snapshot.t);
    }
    setTracking({ reaction, saved: endpoints ? { A: endpoints[0], B: endpoints[1] } : {} });
  }

  function closeTracking() {
    setTracking(null);
    requestAnimationFrame(() => trackingTrigger.current?.focus({ preventScroll: true }));
  }

  function chooseTrackingTarget(target: TrackingTarget | undefined) {
    setPlaying(false);
    setTracking(previous => previous && ({ ...previous, selection: target && { pathId: trackingPathId, target } }));
  }

  function captureTrackingPoint(side: TrackingSide) {
    if (!trackingFrame) return;
    seek(trackingFrame.snapshot.t);
    setTracking(previous => previous && ({ ...previous, saved: { ...previous.saved, [side]: trackingPoint } }));
  }

  function viewTrackingPoint(point: TrackingPoint) {
    const frame = readTrackingFrame(reaction, point);
    if (!frame) return;
    setVariantId(point.pathId);
    seek(frame.snapshot.t);
  }

  function closeTask() {
    if (!taskSession) return;
    setVariantId(taskSession.path);
    seek(taskSession.progress);
    setTaskSession(null);
    requestAnimationFrame(() => (taskSession.seed ? trackingTrigger : classroomTrigger).current?.focus({ preventScroll: true }));
  }

  function viewTaskEvidence(evidence: TaskEvidence) {
    setVariantId(evidence.pathId);
    seek(evidence.t);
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
    setInspectorOpen(previousInspector.current);
    requestAnimationFrame(() => (origin?.isConnected ? origin : focusTarget.current)?.focus({ preventScroll: true }));
  }

  function enterPresentation(lesson?: GeneratedLesson, origin?: HTMLButtonElement) {
    presentationOrigin.current = origin ?? null;
    previousInspector.current = inspectorOpen;
    setInspectorOpen(false);
    setDirectoryOpen(false);
    setPlaying(false);
    setPresentationLesson(lesson ?? null);
    setPresenting(true);
    requestPageFullscreen();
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
  }, [presenting, presentationLesson, inquiry, inquiryRecording]);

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
      } else if (!hideScene && !taskSession && !trackingEndpoints && event.code === 'Space' && event.target === document.body) {
        event.preventDefault();
        togglePlay();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => () => window.clearTimeout(toastTimeout.current), []);

  async function exportPNG() {
    const menu = classroomTrigger.current?.closest('details');
    if (menu) menu.open = false;
    classroomTrigger.current?.focus();
    const safeTitle = reaction.title.replace(/[\\/:*?"<>|\s]+/g, '_');
    const canvas = player.current;
    const ok = await canvas?.exportTransparentPNG(safeTitle + '-' + Math.round(progress * 100) + '%.png');
    setToast(!canvas ? '3D 画布尚未就绪' : ok ? '已导出透明 PNG，可用于课件' : '图片导出失败，请重试。');
    window.clearTimeout(toastTimeout.current);
    toastTimeout.current = window.setTimeout(() => setToast(''), 3400);
  }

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
          <p>{presenting ? '分子反应课堂 · 录演' : <><span className="chapter-context">{challenge ? '分子反应课堂' : reaction.textbookSection}</span><span className="mobile-brand-title">分子反应课堂</span><span aria-hidden="true"> · </span>{challenge ? '反应预测' : reaction.mechanismType}</>}</p>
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
                if (trackingOpen) setTracking(null);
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

      <main className="lab-stage" id="reaction-stage" aria-label="三维分子模型">
        {presentationWaiting ? <div className="scene-load-state" role="status">
          {reactionRequest?.status === 'error' ? '剧本载入失败，可在标题处重试。' : '正在载入教案场景…'}
        </div> : hideScene ? <div className="challenge-stage-prompt">
          <Crosshair size={28} aria-hidden="true" />
          <p>{challengeEvidence ? '3D 证据' : '作答后查看 3D 证据'}</p>
        </div> : <>
        <div className="stage-toolbar">
          <div className="stage-unit">
            <span className="stage-icon"><Atom size={16} /></span><span>{reaction.schematic ? '3D 键连示意' : '分子视图'}</span>
          </div>
          <div className="stage-tools">
            {!presenting && !challenge && !taskSession && frames.length > 1 && <button
              ref={trackingTrigger} type="button" className="workspace-button stage-button tracking-trigger"
              aria-label={reaction.schematic ? '两端结构对照' : '选中并追踪'} aria-pressed={trackingOpen}
              disabled={Boolean(reactionRequest)} onClick={trackingOpen ? closeTracking : openTracking}
            ><Crosshair size={16} aria-hidden="true" /><span className="tracking-trigger-label">{reaction.schematic ? '两端对照' : '选中并追踪'}</span>
              <span className="tracking-trigger-short">{reaction.schematic ? '对照' : '追踪'}</span>
            </button>}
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
          </div>
        </div>
        {!challenge && !taskSession && reaction.variants && (
          <label className="variant-select">
            <Crosshair size={14} />
            <select aria-label="反应条件" value={variant?.id ?? ''} onChange={event => {
              setVariantId(event.target.value);
              seek(0);
            }}>
              {reaction.variants.map(item => <option key={item.id} value={item.id}>{item.conditionLabel}</option>)}
            </select>
          </label>
        )}
        <SceneLoadBoundary>
          <Suspense fallback={<SceneLoading />}>
            <ReactionPlayer
              ref={player}
              reaction={reaction}
              pathId={variant?.id ?? reaction.id}
              keyframes={frames}
              atoms={displayAtoms}
              snapshot={activeTracking ? trackingSnapshot : displaySnapshot}
              markedAtomId={trackingMark.atomId}
              markedEndpoints={trackingMark.missingBond}
              markedBond={trackingMark.bond}
              onPickAtom={trackingOpen && !reaction.schematic ? atomId => chooseTrackingTarget({ kind: 'atom', atomId }) : undefined}
              onPickBond={trackingOpen && !reaction.schematic ? (from, to) => chooseTrackingTarget({ kind: 'bond', from, to }) : undefined}
              lockCamera={Boolean(activeTracking && reaction.trackingCorrespondence)}
              showOrbitals={layers.orbitals}
              showArrows={showArrows}
              showMeasurements={showMeasurements}
              cameraRequest={cameraRequest}
            />
          </Suspense>
        </SceneLoadBoundary>
        <div className="stage-legend" aria-label="分子图例">
          {presentElements.map(element => (
            <span key={element} title={ELEMENT_VISUALS[element].nameZh}>
              <i style={{ background: ELEMENT_VISUALS[element].color }} />{element}
            </span>
          ))}
          {isotope && <span className="legend-isotope">{isotope} 示踪</span>}
          {layers.orbitals && snapshot.orbitals.length > 0 && <><span className="legend-plus">ψ(+)</span><span className="legend-minus">ψ(−)</span></>}
          {showArrows && [...new Set(snapshot.arrows.map(arrow => arrow.type))].map(type => (
            <span key={type} className={type === 'fishhook' ? 'legend-isotope' : 'legend-plus'}>{type === 'fishhook' ? '鱼钩 1e⁻' : '弯箭头 2e⁻'}</span>
          ))}
        </div>
        {!presenting && !challenge && !taskSession && !trackingEndpoints && observation && <div className="stage-guide">
          {nextStep && <button type="button" className="workspace-button stage-next-step" onClick={() => seek(nextStep.frame.t)}>
            下一步 · {nextStep.title}<ChevronRight size={15} aria-hidden="true" />
          </button>}
          {!trackingOpen && <p className="stage-cue"><Crosshair size={15} aria-hidden="true" />{observation.cue}</p>}
        </div>}
        {(!nextStep || presenting || taskSession || challenge || trackingEndpoints) && <p className="stage-hint"><Focus size={13} />拖动旋转 · 滚动或双指缩放</p>}
        </>}
      </main>

      {recordingNotes && <RecordingNotes notes={recordingNotes} step={observation} stepIndex={stepIndex}
        totalSteps={steps.length} isPlaying={playing} schematic={reaction.schematic} measurements={snapshot.measurements} />}

      {trackingOpen && activeTracking && <SceneLoadBoundary fallback={<aside className="lab-inspector" data-open="true" aria-label="结构追踪">
        <p role="alert">结构追踪载入失败。</p><button className="workspace-button" type="button" onClick={closeTracking}>返回反应</button>
      </aside>}>
        <Suspense fallback={<aside className="lab-inspector" data-open="true" role="status">正在打开结构追踪…</aside>}>
          <TrackingWorkspace reaction={reaction} atoms={atoms} snapshot={trackingSnapshot} current={trackingPoint}
            selection={activeTracking.selection} saved={activeTracking.saved} onPick={chooseTrackingTarget}
            onCapture={captureTrackingPoint} onView={viewTrackingPoint} onTask={beginTask} onClose={closeTracking} />
        </Suspense>
      </SceneLoadBoundary>}

      {taskSession && <SceneLoadBoundary fallback={<aside className="lab-inspector reaction-task" data-open="true" aria-label="当前反应出题">
        <p role="alert">出题界面载入失败。</p><button className="workspace-button" type="button" onClick={closeTask}>返回反应</button>
      </aside>}>
        <Suspense fallback={<aside className="lab-inspector reaction-task" data-open="true" role="status">正在打开出题界面…</aside>}>
          <ReactionTaskWorkspace reaction={reaction} currentPath={taskSession.path} currentFrame={taskSession.frame} seed={taskSession.seed} onEvidence={viewTaskEvidence} onClose={closeTask} />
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

      {!hideScene && !presentationWaiting && !taskSession && !trackingEndpoints && <BottomControls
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
