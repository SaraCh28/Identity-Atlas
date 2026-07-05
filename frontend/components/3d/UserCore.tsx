"use client";

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * UserCore — The central star (⭐) representing the user at the origin.
 *
 * Enhanced with:
 * - Animated pulsing emissive intensity on the core sphere
 * - 3 animated solar corona rings at different orbital radii and speeds
 * - Orbiting particle dust cloud
 * - Strong point light for scene illumination
 */
export function UserCore() {
  const coreRef = useRef<THREE.Mesh>(null);
  const dustRef = useRef<THREE.Points>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const coreMat = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    // Core rotation + scale pulse
    if (coreRef.current) {
      coreRef.current.rotation.y = t * 0.18;
      coreRef.current.rotation.x = t * 0.06;
      const pulse = 1.0 + Math.sin(t * 1.8) * 0.05;
      coreRef.current.scale.set(pulse, pulse, pulse);
    }

    // Pulsing emissive intensity
    if (coreMat.current) {
      coreMat.current.emissiveIntensity = 2.2 + Math.sin(t * 2.5) * 0.8;
    }

    // Dust cloud slow counter-rotation
    if (dustRef.current) {
      dustRef.current.rotation.z = -t * 0.04;
      dustRef.current.rotation.x = t * 0.015;
    }

    // Corona ring animations — each at different speed and axis tilt
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = t * 0.22;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z = -t * 0.14;
      ring2Ref.current.rotation.x = Math.sin(t * 0.1) * 0.2;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.z = t * 0.08;
      ring3Ref.current.rotation.y = t * 0.06;
    }
  });

  // Orbital dust particle cloud
  const { positions } = useMemo(() => {
    const particleCount = 80;
    const pos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2 + Math.random() * 0.8;
      const radius = 1.9 + Math.random() * 0.6;
      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 0.35;
      pos[i * 3 + 2] = Math.sin(angle) * radius;
    }
    return { positions: pos };
  }, []);

  return (
    <group>
      {/* Central Star Core */}
      <mesh ref={coreRef}>
        <sphereGeometry args={[1.0, 64, 64]} />
        <meshStandardMaterial
          ref={coreMat}
          color="#ffe15d"
          emissive="#d4af37"
          emissiveIntensity={2.5}
          roughness={0.08}
          metalness={0.92}
        />
      </mesh>

      {/* Core Glow Point Light */}
      <pointLight distance={35} intensity={8} color="#ffd700" decay={1.4} />
      {/* Warm fill light */}
      <pointLight distance={15} intensity={3} color="#ff9a00" decay={2} />

      {/* Solar Corona Ring 1 — inner, fast */}
      <mesh ref={ring1Ref} rotation={[Math.PI / 4, 0, 0]}>
        <ringGeometry args={[1.45, 1.62, 80]} />
        <meshBasicMaterial
          color="#ffd700"
          side={THREE.DoubleSide}
          transparent
          opacity={0.35}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Solar Corona Ring 2 — mid, medium speed, tilted differently */}
      <mesh ref={ring2Ref} rotation={[Math.PI / 6, Math.PI / 5, 0]}>
        <ringGeometry args={[1.78, 1.9, 80]} />
        <meshBasicMaterial
          color="#ffb347"
          side={THREE.DoubleSide}
          transparent
          opacity={0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Solar Corona Ring 3 — outer, slow, near-equatorial */}
      <mesh ref={ring3Ref} rotation={[Math.PI / 2.2, 0, 0]}>
        <ringGeometry args={[2.1, 2.18, 80]} />
        <meshBasicMaterial
          color="#d4af37"
          side={THREE.DoubleSide}
          transparent
          opacity={0.14}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Orbiting dust cloud */}
      <points ref={dustRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[positions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.055}
          color="#ffdf00"
          transparent
          opacity={0.65}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
