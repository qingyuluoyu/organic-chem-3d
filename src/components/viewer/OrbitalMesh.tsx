import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { InterpolatedOrbital } from '../../utils/interpolation';

interface OrbitalMeshProps {
  orbital: InterpolatedOrbital;
  atomPosition: [number, number, number];
}

const UP = new THREE.Vector3(0, 1, 0);

// 波函数正负相位标准配色：正相位天青蓝 (+)，负相位玫瑰红 (-)
const POSITIVE_PHASE_COLOR = '#38bdf8';
const NEGATIVE_PHASE_COLOR = '#fb7185';

export const OrbitalMesh: React.FC<OrbitalMeshProps> = ({ orbital, atomPosition }) => {
  const quaternion = useMemo(() => {
    const dir = new THREE.Vector3(...orbital.axis);
    if (dir.lengthSq() < 1e-6) dir.set(0, 1, 0);
    dir.normalize();
    return new THREE.Quaternion().setFromUnitVectors(UP, dir);
  }, [orbital.axis]);

  if (orbital.opacity <= 0.02 || orbital.scale <= 0.05) return null;

  const posColor = orbital.invertPhase ? NEGATIVE_PHASE_COLOR : POSITIVE_PHASE_COLOR;
  const negColor = orbital.invertPhase ? POSITIVE_PHASE_COLOR : NEGATIVE_PHASE_COLOR;
  const posSign = orbital.invertPhase ? '−' : '+';
  const negSign = orbital.invertPhase ? '+' : '−';

  const isHybrid = orbital.type === 'sp3' || orbital.type === 'sp2';
  const s = orbital.scale;

  // p / pi 轨道为对称双叶哑铃形；sp3 / sp2 为一大一小非对称杂化叶瓣
  const topOffset = isHybrid ? 0.62 * s : 0.58 * s;
  const topScale: [number, number, number] = isHybrid
    ? [0.36 * s, 0.56 * s, 0.36 * s]
    : [0.32 * s, 0.54 * s, 0.32 * s];

  const bottomOffset = isHybrid ? -0.28 * s : -0.58 * s;
  const bottomScale: [number, number, number] = isHybrid
    ? [0.18 * s, 0.24 * s, 0.18 * s]
    : [0.32 * s, 0.54 * s, 0.32 * s];

  return (
    <group position={atomPosition} quaternion={quaternion}>
      {/* 主瓣（轴正向） */}
      <mesh position={[0, topOffset, 0]} scale={topScale} renderOrder={2}>
        <sphereGeometry args={[1, 28, 28]} />
        <meshPhysicalMaterial
          color={posColor}
          emissive={posColor}
          emissiveIntensity={0.28}
          transparent
          opacity={orbital.opacity * 0.52}
          roughness={0.15}
          clearcoat={0.8}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 副瓣（轴负向） */}
      <mesh position={[0, bottomOffset, 0]} scale={bottomScale} renderOrder={2}>
        <sphereGeometry args={[1, 24, 24]} />
        <meshPhysicalMaterial
          color={negColor}
          emissive={negColor}
          emissiveIntensity={0.28}
          transparent
          opacity={orbital.opacity * (isHybrid ? 0.38 : 0.52)}
          roughness={0.15}
          clearcoat={0.8}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 波函数 +/- 相位微标识 */}
      {orbital.opacity > 0.35 && (
        <>
          <Html
            position={[0, topOffset + topScale[1] * 0.65, 0]}
            center
            distanceFactor={9}
            zIndexRange={[8, 0]}
            style={{ pointerEvents: 'none' }}
          >
            <span
              className={`text-[11px] font-bold font-mono select-none drop-shadow ${
                posSign === '+' ? 'text-sky-300' : 'text-rose-300'
              }`}
            >
              {posSign}
            </span>
          </Html>
          {!isHybrid && (
            <Html
              position={[0, bottomOffset - bottomScale[1] * 0.65, 0]}
              center
              distanceFactor={9}
              zIndexRange={[8, 0]}
              style={{ pointerEvents: 'none' }}
            >
              <span
                className={`text-[11px] font-bold font-mono select-none drop-shadow ${
                  negSign === '+' ? 'text-sky-300' : 'text-rose-300'
                }`}
              >
                {negSign}
              </span>
            </Html>
          )}
        </>
      )}
    </group>
  );
};
