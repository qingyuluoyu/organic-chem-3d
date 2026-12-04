import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { Grid, TrackballControls } from '@react-three/drei';
import type { TrackballControls as TrackballControlsImpl } from 'three-stdlib';
import { AtomDef, Keyframe, ReactionData } from '../../types/reaction';
import { FrameSnapshot } from '../../utils/interpolation';
import { AtomMesh } from './AtomMesh';
import { BondMesh } from './BondMesh';
import { OrbitalMesh } from './OrbitalMesh';
import { CurvedArrow3D } from './CurvedArrow3D';
import { MeasurementOverlay } from './MeasurementOverlay';
import { frameReaction, getReactionBounds } from './cameraFraming';

const SCENE_BACKGROUND = '#edf3fa';

interface CameraRequest {
  action: 'fit' | 'reset' | 'horizontal';
  count: number;
}

export interface ReactionPlayerHandle {
  exportTransparentPNG: (filename: string) => Promise<boolean>;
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
}

const CameraController: React.FC<{
  pathId: string;
  request: CameraRequest;
  bounds: THREE.Box3;
  defaultDist: number;
  targetY: number;
}> = ({ request, pathId, bounds, defaultDist, targetY }) => {
  const controlsRef = useRef<TrackballControlsImpl>(null);
  const last = useRef<{ pathId: string; count: number }>();
  const { camera, size } = useThree();

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !(camera instanceof THREE.PerspectiveCamera) || size.width <= 0 || size.height <= 0) return;

    const action = last.current?.pathId !== pathId ? 'reset'
      : last.current.count !== request.count ? request.action : 'fit';
    last.current = { pathId, count: request.count };

    if (action !== 'fit' || bounds.isEmpty()) {
      controls.target.set(0, targetY, 0);
      camera.position.set(0, targetY + (action === 'horizontal' ? 0 : 1.6), defaultDist);
      camera.up.set(action === 'horizontal' ? 1 : 0, action === 'horizontal' ? 0 : 1, 0);
      camera.lookAt(controls.target);
    }
    if (!bounds.isEmpty()) {
      const distance = frameReaction(camera, controls.target, bounds, size.width, size.height);
      controls.maxDistance = Math.max(22, distance * 2);
      camera.far = Math.max(100, distance * 3);
      camera.updateProjectionMatrix();
    }
    controls.update();
  }, [request, pathId, bounds, defaultDist, targetY, camera, size.width, size.height]);

  return (
    <TrackballControls
      ref={controlsRef}
      makeDefault
      rotateSpeed={2.8}
      zoomSpeed={1.2}
      panSpeed={0.8}
      dynamicDampingFactor={0.15}
      minDistance={2.5}
    />
  );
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
}, ref) => {
  const activeAtoms = atoms ?? reaction.atoms;
  const defaultDist = reaction.cameraDistance ?? 8.4;
  const targetY = reaction.cameraTargetY ?? 0.25;
  const bounds = useMemo(
    () => getReactionBounds(keyframes, activeAtoms, showOrbitals, showArrows),
    [keyframes, activeAtoms, showOrbitals, showArrows]
  );

  const gridGroupRef = useRef<THREE.Group>(null);
  const exportFnRef = useRef<((filename: string) => Promise<boolean>) | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      exportTransparentPNG: async (filename: string) => {
        if (!exportFnRef.current) return false;
        return exportFnRef.current(filename);
      },
    }),
    []
  );

  return (
    <div className="w-full h-full relative z-0 isolate touch-none">
      <Canvas
        className="touch-none"
        style={{ touchAction: 'none' }}
        shadows
        camera={{ position: [0, targetY + 1.6, defaultDist], fov: 42, near: 0.1, far: 100 }}
        gl={{ alpha: true, antialias: true }}
      >
        <color attach="background" args={[SCENE_BACKGROUND]} />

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
            return <AtomMesh key={atom.id} atom={atom} position={pos} showMeasurements={showMeasurements} />;
          })}
        </group>

        {/* 2. 渲染动态演变化学键 */}
        <group>
          {snapshot.bonds.map((bond) => {
            const p1 = snapshot.positions[bond.from];
            const p2 = snapshot.positions[bond.to];
            if (!p1 || !p2) return null;
            return <BondMesh key={bond.key} bond={bond} fromPos={p1} toPos={p2} />;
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
