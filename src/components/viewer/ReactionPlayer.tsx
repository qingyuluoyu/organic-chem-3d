import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { Grid, TrackballControls } from '@react-three/drei';
import type { TrackballControls as TrackballControlsImpl } from 'three-stdlib';
import { AtomDef, ReactionData } from '../../types/reaction';
import { FrameSnapshot } from '../../utils/interpolation';
import { AtomMesh } from './AtomMesh';
import { BondMesh } from './BondMesh';
import { OrbitalMesh } from './OrbitalMesh';
import { CurvedArrow3D } from './CurvedArrow3D';
import { MeasurementOverlay } from './MeasurementOverlay';

export interface ReactionPlayerHandle {
  exportTransparentPNG: (filename: string) => Promise<boolean>;
}

interface ReactionPlayerProps {
  reaction: ReactionData;
  atoms?: AtomDef[];
  snapshot: FrameSnapshot;
  showOrbitals: boolean;
  showArrows: boolean;
  showMeasurements: boolean;
  resetCameraCount: number;
  horizontalCameraCount: number;
}

const CameraController: React.FC<{
  resetCount: number;
  horizontalCount: number;
  reactionId: string;
  defaultDist: number;
  targetY: number;
}> = ({ resetCount, horizontalCount, reactionId, defaultDist, targetY }) => {
  const controlsRef = useRef<TrackballControlsImpl>(null);
  const { camera } = useThree();

  // 重置为默认正立正面视角 (Y 轴朝上)
  useEffect(() => {
    camera.position.set(0, targetY + 1.6, defaultDist);
    camera.up.set(0, 1, 0);
    camera.lookAt(0, targetY, 0);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, targetY, 0);
      controlsRef.current.update();
    }
  }, [resetCount, reactionId, defaultDist, targetY, camera]);

  // 一键切换为横置视角 (camera.up 设为 (1, 0, 0)，将垂直 Y 轴反应旋转 90° 为沿水平 X 轴自左向右推进)
  useEffect(() => {
    if (horizontalCount === 0) return;
    camera.position.set(0, targetY, defaultDist + 0.3);
    camera.up.set(1, 0, 0);
    camera.lookAt(0, targetY, 0);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, targetY, 0);
      controlsRef.current.update();
    }
  }, [horizontalCount, defaultDist, targetY, camera]);

  return (
    <TrackballControls
      ref={controlsRef}
      makeDefault
      rotateSpeed={2.8}
      zoomSpeed={1.2}
      panSpeed={0.8}
      dynamicDampingFactor={0.15}
      minDistance={2.5}
      maxDistance={18}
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
  atoms,
  snapshot,
  showOrbitals,
  showArrows,
  showMeasurements,
  resetCameraCount,
  horizontalCameraCount,
}, ref) => {
  const activeAtoms = atoms ?? reaction.atoms;
  const defaultDist = reaction.cameraDistance ?? 8.4;
  const targetY = reaction.cameraTargetY ?? 0.25;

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
        <color attach="background" args={['#060a13']} />
        <fog attach="fog" args={['#060a13', 16, 34]} />

        <SceneExportBridge exportFnRef={exportFnRef} gridGroupRef={gridGroupRef} />

        {/* 实验室专业多光源配置 */}
        <ambientLight intensity={0.68} />
        <directionalLight position={[6, 8, 6]} intensity={1.35} castShadow />
        <directionalLight position={[-6, -4, -5]} intensity={0.45} color="#38bdf8" />
        <pointLight position={[0, 5, -4]} intensity={0.5} color="#818cf8" />

        <CameraController
          resetCount={resetCameraCount}
          horizontalCount={horizontalCameraCount}
          reactionId={reaction.id}
          defaultDist={defaultDist}
          targetY={targetY}
        />

        {/* 底部全息坐标网格底座（截图时自动隐藏） */}
        <group ref={gridGroupRef}>
          <Grid
            position={[0, -2.55, 0]}
            args={[18, 18]}
            cellSize={0.6}
            cellThickness={0.5}
            cellColor="#152238"
            sectionSize={3}
            sectionThickness={1}
            sectionColor="#1e3a5f"
            fadeDistance={16}
            fadeStrength={1.2}
          />
        </group>

        {/* 1. 渲染所有原子 */}
        <group>
          {activeAtoms.map((atom) => {
            const pos = snapshot.positions[atom.id];
            if (!pos) return null;
            return <AtomMesh key={atom.id} atom={atom} position={pos} />;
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
