import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { InterpolatedBond } from '../../utils/interpolation';

interface BondMeshProps {
  bond: InterpolatedBond;
  fromPos: [number, number, number];
  toPos: [number, number, number];
  marked?: boolean;
  onPick?: (event: ThreeEvent<MouseEvent>) => void;
}

const UP = new THREE.Vector3(0, 1, 0);
const MARKED_BOND = '#651ba3';
const MARKED_SECONDARY_BOND = '#7e22ce';

export const BondMesh: React.FC<BondMeshProps> = ({ bond, fromPos, toPos, marked, onPick }) => {
  const { midpoint, quaternion, length, perpOffset } = useMemo(() => {
    const start = new THREE.Vector3(...fromPos);
    const end = new THREE.Vector3(...toPos);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

    const quat = new THREE.Quaternion();
    if (len > 1e-5) {
      quat.setFromUnitVectors(UP, dir.clone().normalize());
    }

    // 计算用于双键/三键平行偏移的正交向量
    const normDir = len > 1e-5 ? dir.clone().normalize() : new THREE.Vector3(1, 0, 0);
    let ref = new THREE.Vector3(0, 0, 1);
    if (Math.abs(normDir.dot(ref)) > 0.9) {
      ref = new THREE.Vector3(0, 1, 0);
    }
    const perp = new THREE.Vector3().crossVectors(normDir, ref).normalize().multiplyScalar(0.11);

    return {
      midpoint: mid,
      quaternion: quat,
      length: Math.max(0.01, len),
      perpOffset: perp,
    };
  }, [fromPos, toPos]);

  if (bond.opacity <= 0.02 || length < 0.05) return null;
  const mainColor = marked ? MARKED_BOND : '#94a3b8';
  const secondaryColor = marked ? MARKED_SECONDARY_BOND : '#cbd5e1';
  const pickHandlers = { onClick: onPick, onPointerDown: onPick, onPointerUp: onPick };

  // 虚线键（过渡态半键或断裂/生成中的化学键）：渲染 7 段等距短圆柱
  if (bond.style === 'dashed') {
    const segments = 7;
    const step = length / segments;
    const segLen = step * 0.52;
    const items = Array.from({ length: segments }, (_, i) => {
      const y = -length / 2 + step * (i + 0.5);
      return y;
    });

    return (
      <group position={midpoint} quaternion={quaternion} {...pickHandlers}>
        {items.map((y, idx) => (
          <mesh key={idx} position={[0, y, 0]}>
            <cylinderGeometry args={[0.055, 0.055, segLen, 14]} />
            <meshPhysicalMaterial
              color={marked ? MARKED_BOND : '#38bdf8'}
              emissive={marked ? '#4c1d95' : '#0284c7'}
              emissiveIntensity={0.45}
              transparent
              opacity={bond.opacity * 0.9}
              roughness={0.3}
            />
          </mesh>
        ))}
      </group>
    );
  }

  // 实线单键
  if (bond.order === 1 || bond.secondaryOpacity <= 0.03) {
    return (
      <group position={midpoint} quaternion={quaternion} {...pickHandlers}>
        <mesh>
          <cylinderGeometry args={[0.072, 0.072, length, 16]} />
          <meshStandardMaterial
            color={mainColor}
            roughness={0.35}
            metalness={0.25}
            transparent={bond.opacity < 0.99}
            opacity={bond.opacity}
          />
        </mesh>
      </group>
    );
  }

  // 双键或单双键过渡（主 σ 键 + 渐变副 π 键）
  if (bond.order === 2) {
    const shift = bond.secondaryOpacity * 0.095;
    return (
      <group {...pickHandlers}>
        <group
          position={[
            midpoint.x - perpOffset.x * (shift / 0.11),
            midpoint.y - perpOffset.y * (shift / 0.11),
            midpoint.z - perpOffset.z * (shift / 0.11),
          ]}
          quaternion={quaternion}
        >
          <mesh>
            <cylinderGeometry args={[0.062, 0.062, length, 16]} />
            <meshStandardMaterial
              color={mainColor}
              roughness={0.35}
              metalness={0.25}
              transparent={bond.opacity < 0.99}
              opacity={bond.opacity}
            />
          </mesh>
        </group>
        <group
          position={[
            midpoint.x + perpOffset.x * (shift / 0.11),
            midpoint.y + perpOffset.y * (shift / 0.11),
            midpoint.z + perpOffset.z * (shift / 0.11),
          ]}
          quaternion={quaternion}
        >
          <mesh>
            <cylinderGeometry args={[0.055, 0.055, length, 16]} />
            <meshStandardMaterial
              color={secondaryColor}
              roughness={0.35}
              metalness={0.25}
              transparent
              opacity={bond.secondaryOpacity}
            />
          </mesh>
        </group>
      </group>
    );
  }

  // 三键
  return (
    <group {...pickHandlers}>
      <group position={midpoint} quaternion={quaternion}>
        <mesh>
          <cylinderGeometry args={[0.058, 0.058, length, 16]} />
          <meshStandardMaterial color={mainColor} transparent opacity={bond.opacity} />
        </mesh>
      </group>
      <group position={midpoint.clone().add(perpOffset)} quaternion={quaternion}>
        <mesh>
          <cylinderGeometry args={[0.048, 0.048, length, 16]} />
          <meshStandardMaterial color={secondaryColor} transparent opacity={bond.secondaryOpacity} />
        </mesh>
      </group>
      <group position={midpoint.clone().sub(perpOffset)} quaternion={quaternion}>
        <mesh>
          <cylinderGeometry args={[0.048, 0.048, length, 16]} />
          <meshStandardMaterial color={secondaryColor} transparent opacity={bond.secondaryOpacity} />
        </mesh>
      </group>
    </group>
  );
};
