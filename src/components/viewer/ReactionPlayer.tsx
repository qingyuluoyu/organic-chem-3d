import React, { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber';
import { Grid, TrackballControls } from '@react-three/drei';
import type { TrackballControls as TrackballControlsImpl } from 'three-stdlib';
import { AtomDef, Keyframe, ReactionData } from '../../types/reaction';
import type { CameraPose } from '../../types/reactionCamera';
import { FrameSnapshot } from '../../utils/interpolation';
import { AtomMesh } from './AtomMesh';
import { BondMesh } from './BondMesh';
import { OrbitalMesh } from './OrbitalMesh';
import { CurvedArrow3D } from './CurvedArrow3D';
import { MeasurementOverlay } from './MeasurementOverlay';
import { frameReaction, getComparisonBounds, getReactionBounds } from './cameraFraming';

const SCENE_BACKGROUND = '#edf3fa';
const PICK_MOVE_TOLERANCE = 4;
const MIN_CAMERA_DISTANCE = 2.5;

export type CameraRequest =
  | { action: 'fit' | 'reset' | 'horizontal'; count: number }
  | { action: 'restore'; count: number; pose: CameraPose };

interface PickGesture {
  pointerId: number;
  x: number;
  y: number;
  moved: boolean;
  touchTarget?: THREE.Object3D;
}

export interface ReactionPlayerHandle {
  exportTransparentPNG: (filename: string) => Promise<boolean>;
  captureCamera: () => CameraPose | undefined;
}

interface ReactionPlayerProps {
  reaction: ReactionData;
  pathId: string;
  keyframes: Keyframe[];
  atoms?: AtomDef[];
  snapshot: FrameSnapshot;
  showOrbitals: boolean;
  showArrows: boolean;
  showMeasurements: boolean;
  cameraRequest: CameraRequest;
  onSceneStatus?: (status: 'ready' | 'failed') => void;
  renderOnDemand?: boolean;
  onPickAtom?: (atomId: string) => void;
  onPickBond?: (from: string, to: string) => void;
  markedAtomId?: string;
  markedEndpoints?: readonly [string, string];
  markedBond?: readonly [string, string];
  lockCamera?: boolean;
  holdRestoredCamera?: boolean;
}

const CameraController: React.FC<{
  pathId: string;
  request: CameraRequest;
  bounds: THREE.Box3;
  defaultDist: number;
  targetY: number;
  lockCamera: boolean;
  holdRestoredCamera: boolean;
  captureCameraRef: React.MutableRefObject<ReactionPlayerHandle['captureCamera'] | null>;
}> = ({ request, pathId, bounds, defaultDist, targetY, lockCamera, holdRestoredCamera, captureCameraRef }) => {
  const controlsRef = useRef<TrackballControlsImpl>(null);
  const [restoredRequestCount, setRestoredRequestCount] = useState<number | undefined>(
    request.action === 'restore' ? request.count : undefined
  );
  // TrackballControls.reset() leaves gesture momentum intact. Replace the controls once per restore.
  if (request.action === 'restore' && request.count !== restoredRequestCount) {
    setRestoredRequestCount(request.count);
  }
  const last = useRef<{
    pathId: string;
    count: number;
    width: number;
    height: number;
    bounds: THREE.Box3;
    defaultDist: number;
    targetY: number;
    lockCamera: boolean;
  }>();
  const { camera, size: { width, height } } = useThree();

  useLayoutEffect(() => {
    captureCameraRef.current = () => {
      const controls = controlsRef.current;
      if (!controls || !last.current) return undefined;
      return {
        position: camera.position.toArray(),
        target: controls.target.toArray(),
        up: camera.up.toArray(),
      };
    };
    return () => {
      captureCameraRef.current = null;
    };
  }, [camera, captureCameraRef]);

  useLayoutEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !(camera instanceof THREE.PerspectiveCamera) || width <= 0 || height <= 0) return;

    const { count } = request;
    const previous = last.current;
    last.current = { pathId, count, width, height, bounds, defaultDist, targetY, lockCamera };
    const requested = previous && previous.count !== count;
    if (request.action === 'restore') {
      if (!previous || requested) {
        const { position, target, up } = request.pose;
        camera.position.set(...position);
        controls.target.set(...target);
        camera.up.set(...up);
        const distance = camera.position.distanceTo(controls.target);
        controls.minDistance = Math.min(MIN_CAMERA_DISTANCE, distance);
        controls.maxDistance = Math.max(22, distance * 2);
        camera.far = Math.max(100, distance * 3);
        camera.updateProjectionMatrix();
        controls.update();
        return;
      }
      if (holdRestoredCamera) return;
    }

    const resized = previous && (previous.width !== width || previous.height !== height);
    const pathChanged = previous?.pathId !== pathId;
    if (previous && !requested && !resized && previous.lockCamera === lockCamera) {
      if (lockCamera) return;
      if (!pathChanged && previous.bounds === bounds && previous.defaultDist === defaultDist && previous.targetY === targetY) return;
    }

    const resetPath = !previous || (pathChanged && !lockCamera);
    const action = requested && request.action !== 'restore' ? request.action : (resetPath ? 'reset' : 'fit');
    controls.minDistance = MIN_CAMERA_DISTANCE;

    if (action !== 'fit' || bounds.isEmpty()) {
      controls.target.set(0, targetY, 0);
      camera.position.set(0, targetY + (action === 'horizontal' ? 0 : 1.6), defaultDist);
      camera.up.set(action === 'horizontal' ? 1 : 0, action === 'horizontal' ? 0 : 1, 0);
      camera.lookAt(controls.target);
    }
    if (!bounds.isEmpty()) {
      const distance = frameReaction(camera, controls.target, bounds, width, height);
      controls.maxDistance = Math.max(22, distance * 2);
      camera.far = Math.max(100, distance * 3);
      camera.updateProjectionMatrix();
    }
    controls.update();
  }, [request, pathId, bounds, defaultDist, targetY, camera, width, height, lockCamera, holdRestoredCamera]);

  return (
    <TrackballControls
      key={restoredRequestCount}
      ref={controlsRef}
      makeDefault
      rotateSpeed={2.8}
      zoomSpeed={1.2}
      panSpeed={0.8}
      dynamicDampingFactor={0.15}
      minDistance={MIN_CAMERA_DISTANCE}
    />
  );
};

const SceneStatusBridge: React.FC<{
  onSceneStatus: NonNullable<ReactionPlayerProps['onSceneStatus']>;
}> = ({ onSceneStatus }) => {
  const { gl, scene, invalidate } = useThree();
  const report = useRef(onSceneStatus);

  useLayoutEffect(() => {
    report.current = onSceneStatus;
  }, [onSceneStatus]);

  useLayoutEffect(() => {
    const canvas = gl.domElement;
    const context = gl.getContext();
    const previousAfterRender = scene.onAfterRender;
    let scheduledFrame: number | undefined;
    let failed = false;

    function handleContextLoss() {
      if (failed || !canvas.isConnected) return;
      failed = true;
      stopWatchingFrames();
      report.current('failed');
    }

    function handleContextRestore() {
      if (!failed || !canvas.isConnected || context.isContextLost()) return;
      failed = false;
      scene.onAfterRender = afterRender;
      invalidate();
    }

    const afterRender: typeof scene.onAfterRender = (...args) => {
      previousAfterRender.apply(scene, args);
      if (args[0] !== gl || gl.getRenderTarget() !== null || !canvas.width || !canvas.height) return;
      stopWatchingFrames();
      // Give the completed draw a browser frame before replacing the loading state.
      scheduledFrame = requestAnimationFrame(() => {
        scheduledFrame = undefined;
        if (failed || !canvas.isConnected) return;
        if (context.isContextLost()) handleContextLoss();
        else report.current('ready');
      });
    };

    function stopWatchingFrames() {
      if (scene.onAfterRender === afterRender) scene.onAfterRender = previousAfterRender;
      if (scheduledFrame !== undefined) {
        cancelAnimationFrame(scheduledFrame);
        scheduledFrame = undefined;
      }
    }

    canvas.addEventListener('webglcontextlost', handleContextLoss);
    canvas.addEventListener('webglcontextrestored', handleContextRestore);
    scene.onAfterRender = afterRender;
    if (context.isContextLost()) handleContextLoss();

    return () => {
      stopWatchingFrames();
      canvas.removeEventListener('webglcontextlost', handleContextLoss);
      canvas.removeEventListener('webglcontextrestored', handleContextRestore);
    };
  }, [gl, scene, invalidate]);

  return null;
};

/**
 * R3F 内部场景透明背景 PNG 导出桥接器
 * 使用 try ... finally 严格保护并还原 scene.background、fog、clearAlpha 与参考网格状态
 */
const SceneExportBridge: React.FC<{
  exportFnRef: React.MutableRefObject<((filename: string) => Promise<boolean>) | null>;
  gridGroupRef: React.RefObject<THREE.Group>;
}> = ({ exportFnRef, gridGroupRef }) => {
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    exportFnRef.current = (filename: string) =>
      new Promise<boolean>((resolve) => {
        const prevBackground = scene.background;
        const prevFog = scene.fog;
        const prevClearColor = gl.getClearColor(new THREE.Color());
        const prevClearAlpha = gl.getClearAlpha();
        const prevGridVisible = gridGroupRef.current ? gridGroupRef.current.visible : true;

        try {
          // 1. 临时清空背景与雾效、隐藏底部网格辅助线，将画布清除为全透明
          scene.background = null;
          scene.fog = null;
          if (gridGroupRef.current) {
            gridGroupRef.current.visible = false;
          }
          gl.setClearColor(0x000000, 0);
          gl.clear();

          // 2. 同步刷新当前帧
          gl.render(scene, camera);

          // 3. 捕获透明位图并触发下载（toBlob 调用瞬间已同步抓取帧缓冲）
          gl.domElement.toBlob((blob) => {
            if (!blob) {
              resolve(false);
              return;
            }
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.setTimeout(() => URL.revokeObjectURL(url), 1500);
            resolve(true);
          }, 'image/png');
        } catch {
          resolve(false);
        } finally {
          // 4. 立即恢复原有的 scene.background、clearAlpha 与网格状态并重绘，避免画面闪烁
          scene.background = prevBackground;
          scene.fog = prevFog;
          if (gridGroupRef.current) {
            gridGroupRef.current.visible = prevGridVisible;
          }
          gl.setClearColor(prevClearColor, prevClearAlpha);
          gl.render(scene, camera);
        }
      });

    return () => {
      exportFnRef.current = null;
    };
  }, [gl, scene, camera, exportFnRef, gridGroupRef]);

  return null;
};

export const ReactionPlayer = forwardRef<ReactionPlayerHandle, ReactionPlayerProps>(({
  reaction,
  pathId,
  keyframes,
  atoms,
  snapshot,
  showOrbitals,
  showArrows,
  showMeasurements,
  cameraRequest,
  onSceneStatus,
  renderOnDemand = false,
  onPickAtom,
  onPickBond,
  markedAtomId,
  markedEndpoints,
  markedBond,
  lockCamera = false,
  holdRestoredCamera = true,
}, ref) => {
  const activeAtoms = atoms ?? reaction.atoms;
  const defaultDist = reaction.cameraDistance ?? 8.4;
  const targetY = reaction.cameraTargetY ?? 0.25;
  const bounds = useMemo(
    () => lockCamera && reaction.variants?.length
      ? getComparisonBounds(reaction, showOrbitals, showArrows)
      : getReactionBounds(keyframes, activeAtoms, showOrbitals, showArrows),
    [keyframes, activeAtoms, reaction, lockCamera, showOrbitals, showArrows]
  );

  const gridGroupRef = useRef<THREE.Group>(null);
  const exportFnRef = useRef<((filename: string) => Promise<boolean>) | null>(null);
  const captureCameraRef = useRef<ReactionPlayerHandle['captureCamera'] | null>(null);
  const pickGesture = useRef<PickGesture>();
  const canPick = Boolean(onPickAtom || onPickBond);

  function startPickGesture(event: React.PointerEvent<HTMLDivElement>) {
    if (event.isPrimary) {
      pickGesture.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    } else if (pickGesture.current) {
      pickGesture.current.moved = true;
    }
  }

  function trackPickGesture(event: React.PointerEvent<HTMLDivElement>) {
    const gesture = pickGesture.current;
    if (gesture?.pointerId !== event.pointerId) return;
    if (Math.hypot(gesture.x - event.clientX, gesture.y - event.clientY) > PICK_MOVE_TOLERANCE) {
      gesture.moved = true;
    }
  }

  function pickMesh(event: ThreeEvent<MouseEvent>, select: () => void) {
    const gesture = pickGesture.current;
    if (!gesture || gesture.moved) return;

    const native = event.nativeEvent;
    if (native.type === 'click') {
      if (gesture.touchTarget || event.delta > PICK_MOVE_TOLERANCE) return;
    } else {
      // TrackballControls cancels touchstart, so a tap never generates a native click.
      if (!(native instanceof PointerEvent) || native.pointerType !== 'touch' || !native.isPrimary || native.pointerId !== gesture.pointerId) return;
      if (native.type === 'pointerdown') {
        gesture.touchTarget = event.eventObject;
        event.stopPropagation();
        return;
      }
      if (gesture.touchTarget !== event.eventObject) return;
    }

    event.stopPropagation();
    select();
  }

  useImperativeHandle(
    ref,
    () => ({
      exportTransparentPNG: async (filename: string) => {
        if (!exportFnRef.current) return false;
        return exportFnRef.current(filename);
      },
      captureCamera: () => captureCameraRef.current?.(),
    }),
    []
  );

  return (
    <div
      className="w-full h-full relative z-0 isolate touch-none"
      onPointerDownCapture={canPick ? startPickGesture : undefined}
      onPointerMoveCapture={canPick ? trackPickGesture : undefined}
      onPointerUpCapture={canPick ? trackPickGesture : undefined}
    >
      <Canvas
        frameloop={renderOnDemand ? 'demand' : 'always'}
        className="touch-none"
        style={{ touchAction: 'none' }}
        shadows
        camera={{ position: [0, targetY + 1.6, defaultDist], fov: 42, near: 0.1, far: 100 }}
        gl={{ alpha: true, antialias: true }}
      >
        <color attach="background" args={[SCENE_BACKGROUND]} />

        {onSceneStatus && <SceneStatusBridge onSceneStatus={onSceneStatus} />}
        <SceneExportBridge exportFnRef={exportFnRef} gridGroupRef={gridGroupRef} />

        <hemisphereLight args={['#ffffff', '#8196b4', 0.78]} />
        <directionalLight position={[4, 7, 5]} intensity={1.5} castShadow />
        <directionalLight position={[-5, 2, -4]} intensity={0.48} color="#dbe7ff" />

        <CameraController
          request={cameraRequest}
          pathId={pathId}
          bounds={bounds}
          defaultDist={defaultDist}
          targetY={targetY}
          lockCamera={lockCamera}
          holdRestoredCamera={holdRestoredCamera}
          captureCameraRef={captureCameraRef}
        />

        {/* 参考网格在透明截图中隐藏 */}
        <group ref={gridGroupRef}>
          <Grid
            position={[0, -2.55, 0]}
            args={[18, 18]}
            cellSize={0.6}
            cellThickness={0.5}
            cellColor="#c6d5e8"
            sectionSize={3}
            sectionThickness={1}
            sectionColor="#9bb1cd"
            fadeDistance={22}
            fadeStrength={1.7}
          />
        </group>

        {/* 1. 渲染所有原子 */}
        <group>
          {activeAtoms.map((atom) => {
            const pos = snapshot.positions[atom.id];
            if (!pos) return null;
            return (
              <AtomMesh
                key={atom.id}
                atom={atom}
                position={pos}
                showMeasurements={showMeasurements}
                marked={atom.id === markedAtomId || markedEndpoints?.includes(atom.id)}
                onPick={onPickAtom && (event => pickMesh(event, () => onPickAtom(atom.id)))}
              />
            );
          })}
        </group>

        {/* 2. 渲染动态演变化学键 */}
        <group>
          {snapshot.bonds.map((bond) => {
            const p1 = snapshot.positions[bond.from];
            const p2 = snapshot.positions[bond.to];
            if (!p1 || !p2) return null;
            const marked = markedBond && (
              (bond.from === markedBond[0] && bond.to === markedBond[1]) ||
              (bond.from === markedBond[1] && bond.to === markedBond[0])
            );
            return (
              <BondMesh
                key={bond.key}
                bond={bond}
                fromPos={p1}
                toPos={p2}
                marked={marked}
                onPick={onPickBond && (event => pickMesh(event, () => onPickBond(bond.from, bond.to)))}
              />
            );
          })}
        </group>

        {/* 3. 渲染前线分子轨道 / 杂化轨道与波函数相位 */}
        {showOrbitals && (
          <group>
            {snapshot.orbitals.map((orb) => {
              const pos = snapshot.positions[orb.atomId];
              if (!pos) return null;
              return <OrbitalMesh key={orb.atomId} orbital={orb} atomPosition={pos} />;
            })}
          </group>
        )}

        {/* 4. 渲染 3D 贝塞尔电子转移弯箭头（双电子 & 鱼钩半箭头） */}
        {showArrows && (
          <group>
            {snapshot.arrows.map((arrow) => (
              <CurvedArrow3D key={arrow.key} arrow={arrow} />
            ))}
          </group>
        )}

        {/* 5. 渲染实时键长（Å）与键角（°）标注 */}
        {showMeasurements && <MeasurementOverlay measurements={snapshot.measurements} />}
      </Canvas>
    </div>
  );
});

ReactionPlayer.displayName = 'ReactionPlayer';
