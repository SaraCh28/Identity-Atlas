"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useAtlasStore } from "@/store/useAtlasStore";

/**
 * ConstellationLines — draws glowing edge lines connecting all interest star nodes
 * within the same cluster, making each cluster look like a star constellation (🌌).
 *
 * Each cluster gets a unique hue (matching ClusterPlanets color assignment).
 * Lines fade when a different cluster is selected, highlighting the active constellation.
 */
export function ConstellationLines() {
  const { atlasData, selectedClusterId, replayStep } = useAtlasStore();

  const lineSegments = useMemo(() => {
    if (!atlasData?.clusters || !atlasData?.coordinates) return [];

    const clusters = Object.values(atlasData.clusters);
    const coords = atlasData.coordinates;

    return clusters.map((cluster: any, idx: number) => {
      const { cluster_id, items } = cluster;

      if (!items || items.length < 2) return null;

      // Build all edges for this cluster (connect every pair of nodes)
      const points: THREE.Vector3[] = [];

      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const c1 = coords[items[i]];
          const c2 = coords[items[j]];
          if (!c1 || !c2) continue;

          points.push(new THREE.Vector3(c1.x, c1.y, c1.z));
          points.push(new THREE.Vector3(c2.x, c2.y, c2.z));
        }
      }

      if (points.length === 0) return null;

      const hue = (idx * 137.5) % 360;
      const color = new THREE.Color(`hsl(${hue}, 85%, 65%)`);

      return { cluster_id: String(cluster_id), points, color, idx };
    }).filter(Boolean);
  }, [atlasData]);

  if (!atlasData || replayStep < 5) return null;

  return (
    <group>
      {lineSegments.map((seg: any) => {
        const isActiveCluster = selectedClusterId === seg.cluster_id;
        const hasSelection = selectedClusterId !== null;

        // Fade inactive clusters when something is selected
        const opacity = hasSelection
          ? isActiveCluster ? 0.55 : 0.06
          : 0.18;

        const geometry = new THREE.BufferGeometry().setFromPoints(seg.points);

        return (
          <lineSegments key={seg.cluster_id} geometry={geometry}>
            <lineBasicMaterial
              color={seg.color}
              transparent
              opacity={opacity}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </lineSegments>
        );
      })}
    </group>
  );
}
