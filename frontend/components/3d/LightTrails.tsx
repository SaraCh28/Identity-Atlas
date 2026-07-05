"use client";

import * as THREE from "three";
import { useAtlasStore } from "@/store/useAtlasStore";

export function LightTrails() {
  const { atlasData, selectedClusterId, selectedNodeId } = useAtlasStore();

  if (!atlasData || !atlasData.clusters || !atlasData.coordinates) return null;

  const clusters = Object.values(atlasData.clusters);
  const coordinates = atlasData.coordinates;

  const LineComponent = "line" as any;

  return (
    <group>
      {clusters.map((cluster, cIdx) => {
        const { cluster_id, centroid, items } = cluster;
        
        // Generate matching cluster color for lines
        const hue = (cIdx * 137.5) % 360;
        const colorStr = `hsl(${hue}, 70%, 60%)`;
        const color = new THREE.Color(colorStr);
        
        const isClusterSelected = selectedClusterId === String(cluster_id);

        // Line 1: User Core (0,0,0) -> Cluster Centroid
        const coreToCentroidPoints = [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(centroid.x, centroid.y, centroid.z),
        ];
        const coreLineGeom = new THREE.BufferGeometry().setFromPoints(coreToCentroidPoints);

        return (
          <group key={cluster_id}>
            {/* Core to Cluster Centroid Trail */}
            <LineComponent geometry={coreLineGeom}>
              <lineBasicMaterial
                color={color}
                transparent
                opacity={isClusterSelected ? 0.8 : 0.2}
                linewidth={isClusterSelected ? 2 : 1}
              />
            </LineComponent>

            {/* Cluster Centroid -> Satellites Trails */}
            {items.map((itemId) => {
              const itemCoord = coordinates[itemId];
              if (!itemCoord) return null;
              
              const isNodeSelected = selectedNodeId === itemId;

              const centroidToSatellitePoints = [
                new THREE.Vector3(centroid.x, centroid.y, centroid.z),
                new THREE.Vector3(itemCoord.x, itemCoord.y, itemCoord.z),
              ];
              const satLineGeom = new THREE.BufferGeometry().setFromPoints(centroidToSatellitePoints);

              return (
                <LineComponent key={itemId} geometry={satLineGeom}>
                  <lineBasicMaterial
                    color={color}
                    transparent
                    opacity={isNodeSelected ? 0.9 : isClusterSelected ? 0.6 : 0.15}
                    linewidth={isNodeSelected ? 2 : 1}
                  />
                </LineComponent>
              );
            })}
          </group>
        );
      })}
    </group>
  );
}
