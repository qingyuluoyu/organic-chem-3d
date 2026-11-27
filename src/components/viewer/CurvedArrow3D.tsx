import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { InterpolatedArrow } from '../../utils/interpolation';

interface CurvedArrow3DProps {
  arrow: InterpolatedArrow;
}

const UP = new THREE.Vector3(0, 1, 0);

/**
 * 带电子流动脉冲光效的 3D 贝塞尔弯箭头
 * 支持：
 * - double: 双电子弯箭头（对称实心圆锥箭头，天青色）
 * - fishhook: 单电子鱼钩半箭头（单侧偏置倒刺半箭头，琥珀金色，用于自由基均裂/加成）
 */
export const CurvedArrow3D: React.FC<CurvedArrow3DProps> = ({ arrow }) => {
  const pulse1Ref = useRef<THREE.Mesh>(null);
  const pulse2Ref = useRef<THREE.Mesh>(null);

  const isFishhook = arrow.type === 'fishhook';
  const baseColor = isFishhook ? '#fbbf24' : '#38bdf8';
  const glowColor = isFishhook ? '#fef08a' : '#e0f2fe';

  const { curve, tubeGeo, headPos, headQuat, barbNormal } = useMemo(() => {
    const rawStart = new THREE.Vector3(...arrow.fromPos);
    const rawEnd = new THREE.Vector3(...arrow.toPos);
    const chord = new THREE.Vector3().subVectors(rawEnd, rawStart);
    const dist = Math.max(0.2, chord.length());

    // 起点与终点略微内缩，避免埋入原子球心内部
    const shrink = Math.min(0.26, dist * 0.16);
    const start = rawStart.clone().addScaledVector(chord.clone().normalize(), shrink);
    const end = rawEnd.clone().addScaledVector(chord.clone().normalize(), -shrink);

    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

    // 自动选取远离分子中心 (0,0,0) 的外拱方向；若剧本显式指定 arcNormal 则优先使用
    let outward = arrow.arcNormal
      ? new THREE.Vector3(...arrow.arcNormal)
      : mid.clone();
    if (outward.lengthSq() < 0.08) {
      outward.set(0, 1, 0.5);
    }
    // 剔除平行于弦向的分量，保留纯法向拱起向量
    const chordUnit = chord.clone().normalize();
    outward.addScaledVector(chordUnit, -outward.dot(chordUnit));
    if (outward.lengthSq() < 0.04) {
      outward.crossVectors(chordUnit, new THREE.Vector3(0, 0, 1));
      if (outward.lengthSq() < 0.04) {
        outward.set(0, 1, 0);
      }
    }
    outward.normalize();

    const arcHeight =
      arrow.curveHeight ?? Math.max(0.42, Math.min(1.35, dist * 0.55));
    const control = mid.clone().addScaledVector(outward, arcHeight);

    const bezier = new THREE.QuadraticBezierCurve3(start, control, end);
    // 曲线管体截取到 t=0.92，留出箭头尖端空间
    const subPoints = bezier.getPoints(36).slice(0, 34);
    const subCurve = new THREE.CatmullRomCurve3(subPoints);
    const tube = new THREE.TubeGeometry(subCurve, 32, 0.032, 12, false);

    const tipPos = bezier.getPoint(0.95);
    const tangent = bezier.getTangent(0.95).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(UP, tangent);

    return {
      curve: bezier,
      tubeGeo: tube,
      headPos: tipPos,
      headQuat: quat,
      barbNormal: outward,
    };
  }, [arrow.fromPos, arrow.toPos, arrow.curveHeight, arrow.arcNormal]);

  // 驱动流动电子光球沿 3D 贝塞尔曲线滑行
  useFrame(({ clock }) => {
    const speed = 0.85;
    const t1 = (clock.getElapsedTime() * speed) % 1;
    const t2 = (clock.getElapsedTime() * speed + 0.5) % 1;

    if (pulse1Ref.current) {
      const p1 = curve.getPoint(t1 * 0.92);
      pulse1Ref.current.position.copy(p1);
    }
    if (pulse2Ref.current) {
      const p2 = curve.getPoint(t2 * 0.92);
      pulse2Ref.current.position.copy(p2);
    }
  });

  if (arrow.intensity <= 0.02) return null;

  return (
    <group>
      {/* 贝塞尔曲线发光导管 */}
      <mesh geometry={tubeGeo} renderOrder={4}>
        <meshStandardMaterial
          color={baseColor}
          emissive={baseColor}
          emissiveIntensity={0.85 * arrow.intensity}
          transparent
          opacity={0.78 * arrow.intensity}
          roughness={0.2}
        />
      </mesh>

      {/* 流动电子光珠 1 */}
      <mesh ref={pulse1Ref} renderOrder={5}>
        <sphereGeometry args={[0.068, 16, 16]} />
        <meshBasicMaterial color={glowColor} transparent opacity={0.95 * arrow.intensity} />
      </mesh>

      {/* 流动电子光珠 2（双电子箭头显示两颗明亮电子脉冲，鱼钩箭头次脉冲减弱） */}
      <mesh ref={pulse2Ref} renderOrder={5}>
        <sphereGeometry args={[isFishhook ? 0.042 : 0.062, 16, 16]} />
        <meshBasicMaterial
          color={glowColor}
          transparent
          opacity={(isFishhook ? 0.45 : 0.9) * arrow.intensity}
        />
      </mesh>

      {/* 箭头尖端：区分双电子完整圆锥 vs 单电子鱼钩半翼 */}
      {!isFishhook ? (
        <mesh position={headPos} quaternion={headQuat} renderOrder={5}>
          <coneGeometry args={[0.115, 0.28, 18]} />
          <meshStandardMaterial
            color={baseColor}
            emissive={baseColor}
            emissiveIntensity={0.9 * arrow.intensity}
            transparent
            opacity={0.95 * arrow.intensity}
          />
        </mesh>
      ) : (
        <group position={headPos} quaternion={headQuat}>
          {/* 鱼钩主尖锋 */}
          <mesh position={[0, 0.04, 0]} renderOrder={5}>
            <cylinderGeometry args={[0.008, 0.036, 0.22, 10]} />
            <meshStandardMaterial
              color={baseColor}
              emissive={baseColor}
              emissiveIntensity={0.95 * arrow.intensity}
              transparent
              opacity={0.95 * arrow.intensity}
            />
          </mesh>
          {/* 单侧鱼钩倒刺（仅在一侧伸出斜翼，代表 1e⁻ 单电子转移） */}
          <mesh
            position={[
              barbNormal.x * 0.065 + 0.045,
              -0.02,
              barbNormal.z * 0.03,
            ]}
            rotation={[0, 0, -0.58]}
            renderOrder={5}
          >
            <boxGeometry args={[0.035, 0.22, 0.045]} />
            <meshStandardMaterial
              color={baseColor}
              emissive={baseColor}
              emissiveIntensity={0.95 * arrow.intensity}
              transparent
              opacity={0.95 * arrow.intensity}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};
