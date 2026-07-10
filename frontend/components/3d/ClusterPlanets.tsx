"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useAtlasStore } from "@/store/useAtlasStore";
import { Html } from "@react-three/drei";

export function ClusterPlanets() {
  const { atlasData, selectedClusterId, setSelectedClusterId, setSelectedNodeId, replayStep } = useAtlasStore();
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();
    if (groupRef.current) {
      // Slow rotation of the entire cluster systems
      groupRef.current.children.forEach((child, idx) => {
        // Individual rotation for rings
        const ring = child.getObjectByName("ring");
        if (ring) {
          ring.rotation.z = time * 0.1 * (idx % 2 === 0 ? 1 : -1);
        }
        
        // Minor floating animation
        const floatOffset = Math.sin(time + idx) * 0.05;
        child.position.y += floatOffset * 0.005;
      });
    }
  });

  if (!atlasData || !atlasData.clusters || replayStep < 4) return null;

  const clusters = Object.values(atlasData.clusters);

  return (
    <group ref={groupRef}>
      {clusters.map((cluster, idx) => {
        const { cluster_id, name, centroid } = cluster;
        const isSelected = selectedClusterId === String(cluster_id);
        const isHovered = hoveredId === String(cluster_id);
        
        // Generate distinct HSL color for each cluster
        const hue = (idx * 137.5) % 360;
        const colorStr = `hsl(${hue}, 85%, 65%)`;
        const color = new THREE.Color(colorStr);

        return (
          <group
            key={cluster_id}
            position={[centroid.x, centroid.y, centroid.z]}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedNodeId(null);
              setSelectedClusterId(String(cluster_id));
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
              setHoveredId(String(cluster_id));
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
              setHoveredId(null);
            }}
          >
            {/* Centroid Planet Sphere */}
            <mesh>
              <sphereGeometry args={[0.5, 32, 32]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={isSelected ? 2.5 : isHovered ? 1.5 : 0.6}
                roughness={0.2}
                metalness={0.8}
              />
            </mesh>

            {/* Orbiting Ring */}
            <mesh name="ring" rotation={[Math.PI / 3, 0, 0]}>
              <ringGeometry args={[0.7, 0.9, 64]} />
              <meshBasicMaterial
                color={color}
                side={THREE.DoubleSide}
                transparent
                opacity={isSelected ? 0.8 : isHovered ? 0.6 : 0.25}
                blending={THREE.AdditiveBlending}
              />
            </mesh>

            {/* Glow Light */}
            {(isSelected || isHovered) && (
              <pointLight distance={10} intensity={3} color={colorStr} decay={2} />
            )}

            {/* Cluster Label Floating in 3D */}
            <Html
              distanceFactor={8}
              center
              position={[0, 0.8, 0]}
              style={{
                pointerEvents: "none",
                transition: "opacity 0.2s",
                opacity: isHovered || isSelected ? 1 : 0.6,
              }}
            >
              <div className="px-2 py-0.5 rounded border border-white/10 glass-panel whitespace-nowrap text-[10px] font-display font-medium text-white tracking-wider uppercase flex items-center gap-1.5">
                <span
                  className="w-1.5 h-1.5 rounded-full animate-pulse"
                  style={{ backgroundColor: colorStr }}
                />
                {name}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}
