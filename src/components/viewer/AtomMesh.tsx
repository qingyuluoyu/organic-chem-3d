import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { AtomDef } from '../../types/reaction';
import { ELEMENT_VISUALS } from '../../utils/elements';

interface AtomMeshProps {
  atom: AtomDef;
  position: [number, number, number];
}

const HALO_AMBER = '#f59e0b';
const HALO_GLOW = '#fde68a';

export const AtomMesh: React.FC<AtomMeshProps> = ({ atom, position }) => {
  const visual = ELEMENT_VISUALS[atom.element];
  const radius = atom.radius ?? visual.radius;
  const isHighlighted = Boolean(atom.highlightColor || atom.showHalo);
  const color = atom.highlightColor ?? (atom.showHalo ? HALO_AMBER : atom.color ?? visual.color);
  const emissive = isHighlighted ? '#b45309' : visual.emissive;

  const haloGroupRef = useRef<THREE.Group>(null);
  const outerShellRef = useRef<THREE.Mesh>(null);

  // 让 3D 实体同位素发光圆环始终正对摄像机并带有柔和呼吸感，兼顾任意旋转角度与 PPT 透明 PNG 截图
  useFrame(({ camera, clock }) => {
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

  const hasTextBadge = Boolean(atom.isotopeTag || atom.label);

  return (
    <group position={position}>
      {/* 原子核心球体 */}
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshPhysicalMaterial
          color={color}
          emissive={emissive}
          emissiveIntensity={isHighlighted ? 0.62 : 0.35}
          roughness={isHighlighted ? 0.18 : 0.25}
          metalness={isHighlighted ? 0.22 : 0.15}
          clearcoat={0.72}
          clearcoatRoughness={0.18}
        />
      </mesh>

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

      {/* 悬浮原子/同位素标签：严格收拢于 zIndexRange={[8, 0]} 内，严防穿透移动端抽屉 */}
      {hasTextBadge && (
        <Html
          position={[0, radius + (isHighlighted ? 0.34 : 0.22), 0]}
          center
          distanceFactor={8}
          zIndexRange={[8, 0]}
          style={{ pointerEvents: 'none' }}
        >
          {atom.isotopeTag ? (
            <div className="px-1.5 py-0.5 short-landscape:leading-tight rounded-md bg-amber-950/90 border border-amber-400/75 text-[10px] font-mono font-bold text-amber-200 whitespace-nowrap shadow-[0_0_10px_rgba(245,158,11,0.4)]">
              <span>{atom.isotopeTag}</span>
              {atom.label && (
                <span className="ml-1 font-normal text-amber-300/90">{atom.label}</span>
              )}
            </div>
          ) : (
            <div className="px-1.5 py-0.5 short-landscape:leading-tight rounded bg-slate-900/80 border border-slate-700/70 text-[10px] font-mono text-slate-200 whitespace-nowrap shadow-sm">
              {atom.label}
            </div>
          )}
        </Html>
      )}
    </group>
  );
};
