import React, { useEffect, useRef } from 'react';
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

export const ReactionPlayer: React.FC<ReactionPlayerProps> = ({
  reaction,
  atoms,
  snapshot,
  showOrbitals,
  showArrows,
  showMeasurements,
  resetCameraCount,
  horizontalCameraCount,
}) => {
  const activeAtoms = atoms ?? reaction.atoms;
  const defaultDist = reaction.cameraDistance ?? 8.4;
  const targetY = reaction.cameraTargetY ?? 0.25;

  return (
    <div className="w-full h-full relative z-0 isolate touch-none">
      <Canvas
        className="touch-none"
        style={{ touchAction: 'none' }}
        shadows
        camera={{ position: [0, targetY + 1.6, defaultDist], fov: 42, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: false }}
      >
        <color attach="background" args={['#060a13']} />
        <fog attach="fog" args={['#060a13', 16, 34]} />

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

        {/* 底部全息坐标网格底座 */}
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
};
