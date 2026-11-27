import React from 'react';
import { Html } from '@react-three/drei';
import { AtomDef } from '../../types/reaction';
import { ELEMENT_VISUALS } from '../../utils/elements';

interface AtomMeshProps {
  atom: AtomDef;
  position: [number, number, number];
}

export const AtomMesh: React.FC<AtomMeshProps> = ({ atom, position }) => {
  const visual = ELEMENT_VISUALS[atom.element];
  const radius = atom.radius ?? visual.radius;
  const color = atom.color ?? visual.color;

  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshPhysicalMaterial
          color={color}
          emissive={visual.emissive}
          emissiveIntensity={0.35}
          roughness={0.25}
          metalness={0.15}
          clearcoat={0.65}
          clearcoatRoughness={0.2}
        />
      </mesh>
      {atom.label && (
        <Html
          position={[0, radius + 0.22, 0]}
          center
          distanceFactor={8}
          zIndexRange={[8, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="px-1.5 py-0.5 short-landscape:leading-tight rounded bg-slate-900/80 border border-slate-700/70 text-[10px] font-mono text-slate-200 whitespace-nowrap shadow-sm">
            {atom.label}
          </div>
        </Html>
      )}
    </group>
  );
};
