import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Html, Line } from '@react-three/drei';
import { ComputedMeasurement } from '../../utils/interpolation';

interface MeasurementOverlayProps {
  measurements: ComputedMeasurement[];
}

export const MeasurementOverlay: React.FC<MeasurementOverlayProps> = ({ measurements }) => {
  return (
    <group>
      {measurements.map(item => {
        if (item.type === 'distance') return <DistanceItem key={item.key} item={item} />;
        if (item.type === 'dihedral') return <DihedralItem key={item.key} item={item} />;
        return <AngleItem key={item.key} item={item} />;
      })}
    </group>
  );
};

function DihedralItem({ item }: { item: ComputedMeasurement }) {
  const [, b, c] = item.points;
  const [dx, dy, dz] = item.labelOffset ?? [0, 0.52, 0];
  return (
    <group>
      <Line points={item.points} color="#7853ac" lineWidth={1.6} dashed dashSize={0.12} gapSize={0.08} />
      <Html position={[(b[0] + c[0]) / 2 + dx, (b[1] + c[1]) / 2 + dy, (b[2] + c[2]) / 2 + dz]}
        center zIndexRange={[8, 0]} style={{ pointerEvents: 'none' }}>
        <div className="measurement-badge" data-angle="true">{item.label} <strong>{item.valueText}</strong></div>
      </Html>
    </group>
  );
}

const DistanceItem: React.FC<{ item: ComputedMeasurement }> = ({ item }) => {
  const [p1, p2] = item.points;
  const off = item.labelOffset ?? [0, 0.28, 0];
  const labelPos: [number, number, number] = [
    (p1[0] + p2[0]) * 0.5 + off[0],
    (p1[1] + p2[1]) * 0.5 + off[1],
    (p1[2] + p2[2]) * 0.5 + off[2],
  ];

  return (
    <group>
      <Line
        points={[p1, p2]}
        color="#218779"
        lineWidth={1.5}
        dashed
        dashSize={0.12}
        gapSize={0.08}
        transparent
        opacity={0.75}
      />
      <Html
        position={labelPos}
        center
        zIndexRange={[8, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div className="measurement-badge">
          <span className="mr-1">{item.label}:</span>
          <span className="font-semibold">{item.valueText}</span>
        </div>
      </Html>
    </group>
  );
};

const AngleItem: React.FC<{ item: ComputedMeasurement }> = ({ item }) => {
  const { arcPoints, labelPos } = useMemo(() => {
    const [pA, pV, pC] = item.points;
    const vA = new THREE.Vector3(...pA).sub(new THREE.Vector3(...pV));
    const vC = new THREE.Vector3(...pC).sub(new THREE.Vector3(...pV));
    const vertex = new THREE.Vector3(...pV);

    if (vA.lengthSq() < 1e-5 || vC.lengthSq() < 1e-5) {
      return {
        arcPoints: [pV, pA] as [number, number, number][],
        labelPos: pV,
      };
    }

    const uA = vA.clone().normalize();
    const uC = vC.clone().normalize();
    const radius = 0.55;
    const steps = 18;
    const pts: [number, number, number][] = [];

    for (let i = 0; i <= steps; i++) {
      const s = i / steps;
      const interp = new THREE.Vector3().lerpVectors(uA, uC, s);
      if (interp.lengthSq() < 1e-4) {
        interp.set(0, 1, 0);
      }
      interp.normalize().multiplyScalar(radius).add(vertex);
      pts.push([interp.x, interp.y, interp.z]);
    }

    const midArc = pts[Math.floor(steps / 2)];
    const off = item.labelOffset ?? [0, 0.16, 0];
    return {
      arcPoints: pts,
      labelPos: [
        midArc[0] + off[0],
        midArc[1] + off[1],
        midArc[2] + off[2],
      ] as [number, number, number],
    };
  }, [item.points, item.labelOffset]);

  return (
    <group>
      <Line
        points={arcPoints}
        color="#ac6620"
        lineWidth={1.8}
        transparent
        opacity={0.85}
      />
      <Html
        position={labelPos}
        center
        zIndexRange={[8, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div className="measurement-badge" data-angle="true">
          <span className="mr-1">{item.label}:</span>
          <span className="font-semibold">{item.valueText}</span>
        </div>
      </Html>
    </group>
  );
};
