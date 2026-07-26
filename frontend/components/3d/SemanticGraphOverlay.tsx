"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useAtlasStore } from "@/store/useAtlasStore";

/**
 * SemanticGraphOverlay — renders glowing gold 3D relationship lines between nodes
 * across different media categories (e.g. Synthwave Music <-> Cyberpunk Movie).
 */
export function SemanticGraphOverlay() {
  const { graphEdges, showGraphLines } = useAtlasStore();

  const linePoints = useMemo(() => {
    if (!graphEdges || graphEdges.length === 0) return [];

    const points: THREE.Vector3[] = [];
    for (const edge of graphEdges) {
      if (edge.source_coords && edge.target_coords) {
        points.push(new THREE.Vector3(...edge.source_coords));
        points.push(new THREE.Vector3(...edge.target_coords));
      }
    }
    return points;
  }, [graphEdges]);

  if (!showGraphLines || linePoints.length === 0) return null;

  const geometry = new THREE.BufferGeometry().setFromPoints(linePoints);

  return (
    <group>
      <lineSegments geometry={geometry}>
        <lineBasicMaterial
          color="#FFD700"
          transparent
          opacity={0.45}
          blending={THREE.AdditiveBlending}
          linewidth={2}
          depthWrite={false}
        />
      </lineSegments>
    </group>
  );
}
