import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { AtomDef } from '../../types/reaction';
import { ELEMENT_VISUALS } from '../../utils/elements';

interface AtomMeshProps {
  atom: AtomDef;
  position: [number, number, number];
  showMeasurements: boolean;
  marked?: boolean;
  onPick?: (event: ThreeEvent<MouseEvent>) => void;
}

const HALO_AMBER = '#f59e0b';
const HALO_GLOW = '#fde68a';

export const AtomMesh: React.FC<AtomMeshProps> = ({ atom, position, showMeasurements, marked, onPick }) => {
  const visual = ELEMENT_VISUALS[atom.element];
  const radius = atom.radius ?? visual.radius;
  const isHighlighted = Boolean(atom.highlightColor || atom.showHalo);
  const color = atom.highlightColor ?? (atom.showHalo ? HALO_AMBER : atom.color ?? visual.color);
  const emissive = isHighlighted ? '#b45309' : visual.emissive;

  const haloGroupRef = useRef<THREE.Group>(null);
  const outerShellRef = useRef<THREE.Mesh>(null);
  const selectionRingRef = useRef<THREE.Group>(null);

  // 让 3D 实体同位素发光圆环始终正对摄像机并带有柔和呼吸感，兼顾任意旋转角度与 PPT 透明 PNG 截图
  useFrame(({ camera, clock }) => {
    selectionRingRef.current?.quaternion.copy(camera.quaternion);
    if (!atom.showHalo && !atom.highlightColor) return;
    if (haloGroupRef.current) {
      haloGroupRef.current.quaternion.copy(camera.quaternion);
      const pulse = 1 + Math.sin(clock.getElapsedTime() * 2.6) * 0.05;
      haloGroupRef.current.scale.setScalar(pulse);
    }
    if (outerShellRef.current) {
      const shellPulse = 1 + Math.sin(clock.getElapsedTime() * 2.6) * 0.04;
      outerShellRef.current.scale.setScalar(shellPulse);
    }
  });

  const plainHydrogenLabel = atom.element === 'H' && /^H(?:[ₐ]|_[bc])?$/.test(atom.label ?? '');
  const hasTextBadge = Boolean(atom.isotopeTag || (atom.label && (!plainHydrogenLabel || showMeasurements)));
  const selectionRadius = isHighlighted ? radius * 1.72 + 0.10 : radius * 1.30;

  return (
    <group position={position}>
      {/* 原子核心球体 */}
      <mesh castShadow receiveShadow onClick={onPick} onPointerDown={onPick} onPointerUp={onPick}>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshPhysicalMaterial
          color={color}
          emissive={emissive}
          emissiveIntensity={isHighlighted ? 0.46 : 0.12}
          roughness={isHighlighted ? 0.24 : 0.37}
          metalness={isHighlighted ? 0.16 : 0.08}
          clearcoat={0.52}
          clearcoatRoughness={0.18}
        />
      </mesh>
      {atom.element === 'H' && !isHighlighted && (
        <mesh>
          <sphereGeometry args={[radius * 1.036, 32, 32]} />
          <meshBasicMaterial color="#8194af" side={THREE.BackSide} />
        </mesh>
      )}

      {/* 纯 3D 实体同位素示踪发光光晕与圆环（导出透明背景 PNG 时完整保留，无需文字也能一眼识别） */}
      {(atom.showHalo || atom.highlightColor) && (
        <>
          {/* 半透明琥珀色球面光晕壳 */}
          <mesh ref={outerShellRef} renderOrder={3}>
            <sphereGeometry args={[radius * 1.34, 24, 24]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.22}
              depthWrite={false}
            />
          </mesh>

          {/* 始终面向相机的 3D 发光圆环 (Torus) */}
          <group ref={haloGroupRef}>
            <mesh renderOrder={4}>
              <torusGeometry args={[radius * 1.62, 0.034, 16, 48]} />
              <meshStandardMaterial
                color={HALO_GLOW}
                emissive={color}
                emissiveIntensity={1.15}
                transparent
                opacity={0.92}
                roughness={0.15}
                depthWrite={false}
              />
            </mesh>
          </group>
        </>
      )}

      {marked && (
        <group ref={selectionRingRef}>
          <mesh renderOrder={6}>
            <ringGeometry args={[selectionRadius - 0.026, selectionRadius + 0.045, 64]} />
            <meshBasicMaterial color="#4c1d95" toneMapped={false} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0, 0.002]} renderOrder={7}>
            <ringGeometry args={[selectionRadius - 0.003, selectionRadius + 0.023, 64]} />
            <meshBasicMaterial color="#f5d0fe" toneMapped={false} depthWrite={false} />
          </mesh>
        </group>
      )}

      {/* 悬浮原子/同位素标签：严格收拢于 zIndexRange={[8, 0]} 内，严防穿透移动端抽屉 */}
      {hasTextBadge && (
        <Html
          position={[0, radius + (isHighlighted ? 0.34 : 0.22), 0]}
          center
          zIndexRange={[8, 0]}
          style={{ pointerEvents: 'none' }}
        >
          {atom.isotopeTag ? (
            <div className="atom-badge" data-isotope="true">
              <span>{atom.isotopeTag}</span>
              {atom.label && (
                <span className="ml-1 font-normal">{atom.label}</span>
              )}
            </div>
          ) : (
            <div className="atom-badge">
              {atom.label}
            </div>
          )}
        </Html>
      )}
    </group>
  );
};
