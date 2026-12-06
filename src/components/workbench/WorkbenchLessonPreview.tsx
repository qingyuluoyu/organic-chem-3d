import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { loadReaction } from '../../data/reactions';
import type { ReactionData } from '../../types/reaction';
import { prepareClassroomComparison } from '../../utils/classroomComparison';
import { formatGeneratedLesson, type GeneratedLesson, type LessonScene } from '../../utils/lessonGeneration';
import { getSchematicEndpoints, getTrackingPath, readTrackingView } from '../../utils/reactionTracking';
import { GeneratedDraft } from '../lesson/LessonGenerator';
import { TrackingDiagram } from '../tracking/StructureTrackingDiagram';
import { SceneLoading, SceneLoadBoundary } from '../viewer/SceneLoadBoundary';

const Player = lazy(() => import('../viewer/ReactionPlayer').then(module => ({ default: module.ReactionPlayer })));
const LAYERS = { orbitals: false, arrows: false, measurements: false };
const CAMERA = { action: 'fit', count: 0 } as const;

function LessonFrame({ reaction, pathId, time }: { reaction: ReactionData; pathId: string; time: number }) {
  const [sceneStatus, setSceneStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const view = { t: time, pathId, layers: LAYERS };
  const snapshot = readTrackingView(reaction, view)?.snapshot;
  const path = getTrackingPath(reaction, pathId);
  if (!snapshot || !path) return <p role="status">当前教案没有对应的结构画面。</p>;

  const endpointFrames = reaction.schematic ? getSchematicEndpoints(reaction)?.map(({ frameIndex }) => path.keyframes[frameIndex]) : undefined;
  if (sceneStatus === 'failed') {
    const figure = prepareClassroomComparison(reaction, { A: view }, { neutralTitles: true }).figures.A;
    return <div className="wb-lesson-frame-fallback">
      <p role="status">当前浏览器无法显示 3D，已切换到同一步骤的 2D 结构。</p>
      {figure && <TrackingDiagram figure={figure} />}
    </div>;
  }

  return <div className="wb-lesson-frame">
    <SceneLoadBoundary onError={() => setSceneStatus('failed')} fallback={<SceneLoading />}>
      <Suspense fallback={<SceneLoading />}>
        <Player reaction={reaction} pathId={pathId} snapshot={snapshot} atoms={path.atoms}
          keyframes={endpointFrames ?? path.keyframes} cameraRequest={CAMERA} onSceneStatus={setSceneStatus}
          showOrbitals={false} showArrows={false} showMeasurements={false} renderOnDemand />
        {sceneStatus === 'loading' && <SceneLoading />}
      </Suspense>
    </SceneLoadBoundary>
  </div>;
}

function LinkedScene({ scene, time, title }: { scene: LessonScene; time: number; title: string }) {
  const [loaded, setLoaded] = useState<{ reaction?: ReactionData }>();
  useEffect(() => {
    if (scene.reaction) return;
    let current = true;
    void loadReaction(scene.reactionId).then(
      reaction => { if (current) setLoaded({ reaction }); },
      () => { if (current) setLoaded({}); },
    );
    return () => { current = false; };
  }, [scene]);
  const reaction = scene.reaction ?? loaded?.reaction;
  return <section className="wb-linked-scene" aria-label="教案结构画面">
    <h4 aria-live="polite">{title}</h4>
    {reaction ? <LessonFrame reaction={reaction} pathId={scene.variantId ?? ''} time={time} />
      : <p role="status">{loaded ? '暂时无法加载教材结构，可重新生成教案后再试。' : '正在加载教材结构…'}</p>}
  </section>;
}

export default function WorkbenchLessonPreview({ lesson, onEdit, onEditStructure }: {
  lesson: GeneratedLesson;
  onEdit: () => void;
  onEditStructure: () => void;
}) {
  const [time, setTime] = useState<number>();
  const [copyStatus, setCopyStatus] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const { scene } = lesson;
  const active = lesson.activities.find(step => step.t !== undefined && step.t === time);

  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { preview.current?.scrollIntoView({ block: 'nearest' }); }, [time]);

  function openScene(_: LessonScene, nextTime?: number) {
    setTime(nextTime ?? lesson.activities.find(step => step.t !== undefined)?.t);
  }

  async function copyLesson() {
    try {
      await navigator.clipboard.writeText(formatGeneratedLesson(lesson));
      setCopyStatus('已复制教案');
    } catch {
      setCopyStatus('无法访问剪贴板，请选择教案文字复制。');
    }
  }

  return <div className="wb-card wb-generated-lesson">
    <GeneratedDraft result={lesson} heading={heading} activeTime={time} copyStatus={copyStatus}
      onEdit={onEdit} onCopy={() => void copyLesson()} onOpenScene={openScene}
      scenePreview={scene && time !== undefined
        ? <div ref={preview}><LinkedScene scene={scene} time={time} title={active?.title ?? '当前画面'} /></div>
        : undefined} />
    {!scene && <div><button className="wb-button" type="button" onClick={onEditStructure}>到结构对照补充结构</button></div>}
  </div>;
}
