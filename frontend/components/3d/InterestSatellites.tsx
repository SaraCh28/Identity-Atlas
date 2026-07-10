"use client";

import { useRef, useState, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useAtlasStore } from "@/store/useAtlasStore";
import { Html } from "@react-three/drei";

/**
 * InterestSatellites — renders each interest item as a twinkling star (✨) in 3D space.
 *
 * Enhanced with:
 * - Per-star twinkling animation (unique phase offset per node)
 * - Per-type distinct glow colours: 🎵 Gold, 📺 Lavender, 🎬 Emerald
 * - Search match highlight ring
 * - Richer tooltip with cluster membership context
 */
export function InterestSatellites() {
  const { atlasData, selectedNodeId, setSelectedNodeId, setSelectedClusterId, searchQuery, replayStep } = useAtlasStore();
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Store refs per interest for individual twinkling
  const meshRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const matRefs = useRef<Record<string, THREE.MeshStandardMaterial | null>>({});

  // Filter interests based on current replay step
  const visibleInterests = useMemo(() => {
    if (!atlasData?.interests) return [];
    return atlasData.interests.filter((interest) => {
      if (replayStep === 0) return false;
      if (replayStep === 1) return interest.type === "music";
      if (replayStep === 2) return interest.type === "music" || interest.type === "anime";
      return true; // Step 3+ contains music, anime, and movie
    });
  }, [atlasData?.interests, replayStep]);

  // Pre-compute random phase offsets for twinkling (stable per render)
  const phaseOffsets = useMemo(() => {
    const offsets: Record<string, number> = {};
    visibleInterests.forEach((interest, idx) => {
      offsets[interest.id] = idx * 0.7853 + Math.random() * Math.PI;
    });
    return offsets;
  }, [visibleInterests]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!visibleInterests.length) return;

    visibleInterests.forEach((interest) => {
      const mat = matRefs.current[interest.id];
      if (!mat) return;

      const phase = phaseOffsets[interest.id] || 0;
      const isSelected = selectedNodeId === interest.id;
      const isHovered = hoveredId === interest.id;

      // Twinkle: sinusoidal emissive intensity variation
      const baseIntensity = isSelected ? 3.0 : isHovered ? 2.2 : 0.7;
      const twinkle = isSelected ? 0 : Math.sin(t * 2.1 + phase) * 0.35;
      mat.emissiveIntensity = baseIntensity + twinkle;
    });
  });

  if (!atlasData || !atlasData.coordinates) return null;

  const interests = visibleInterests;
  const coordinates = atlasData.coordinates;
  const clusters = atlasData.clusters || {};

  // Build a reverse map: interestId -> cluster name
  const interestClusterName = useMemo(() => {
    const map: Record<string, string> = {};
    Object.values(clusters).forEach((c: any) => {
      (c.items || []).forEach((itemId: string) => {
        map[itemId] = c.name || `Cluster ${c.cluster_id}`;
      });
    });
    return map;
  }, [clusters]);

  const getTypeColor = (type: string) => {
    switch (type) {
      case "music":  return "#d4af37"; // Gold
      case "anime":  return "#a78bfa"; // Lavender
      case "movie":  return "#34d399"; // Emerald
      default:       return "#ffffff";
    }
  };

  const getTypeEmoji = (type: string) => {
    switch (type) {
      case "music":  return "♪";
      case "anime":  return "◈";
      case "movie":  return "▶";
      default:       return "✦";
    }
  };

  return (
    <group>
      {interests.map((interest) => {
        const coord = coordinates[interest.id];
        if (!coord) return null;

        const isSelected = selectedNodeId === interest.id;
        const isHovered = hoveredId === interest.id;

        const isSearchMatch = searchQuery
          ? interest.name.toLowerCase().includes(searchQuery.toLowerCase())
          : false;

        const color = getTypeColor(interest.type);

        let scale = 0.14;
        if (isSelected) scale = 0.30;
        else if (isHovered || isSearchMatch) scale = 0.22;

        const clusterLabel = interestClusterName[interest.id];

        return (
          <mesh
            key={interest.id}
            position={[coord.x, coord.y, coord.z]}
            ref={(el) => { meshRefs.current[interest.id] = el; }}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedClusterId(null);
              setSelectedNodeId(interest.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
              setHoveredId(interest.id);
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
              setHoveredId(null);
            }}
            scale={[scale, scale, scale]}
          >
            <sphereGeometry args={[1, 20, 20]} />
            <meshStandardMaterial
              ref={(el) => { matRefs.current[interest.id] = el; }}
              color={color}
              emissive={color}
              emissiveIntensity={0.7}
              roughness={0.35}
              metalness={0.65}
            />

            {/* Selection / search highlight ring */}
            {(isSelected || isSearchMatch) && (
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <ringGeometry args={[1.55, 1.75, 36]} />
                <meshBasicMaterial
                  color={color}
                  side={THREE.DoubleSide}
                  transparent
                  opacity={0.85}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            )}

            {/* Point light only on selected/hovered */}
            {(isSelected || isHovered) && (
              <pointLight distance={5} intensity={2} color={color} decay={2} />
            )}

            {/* Tooltip */}
            {(isHovered || isSelected || isSearchMatch) && (
              <Html
                distanceFactor={7}
                center
                position={[0, 1.6, 0]}
                style={{ pointerEvents: "none", zIndex: 50 }}
              >
                <div
                  style={{ borderColor: `${color}30` }}
                  className="px-2.5 py-1.5 rounded-lg glass-panel border text-white flex items-center gap-2 whitespace-nowrap shadow-xl"
                >
                  <span
                    className="text-[10px] shrink-0"
                    style={{ color }}
                  >
                    {getTypeEmoji(interest.type)}
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="font-display font-semibold tracking-wide text-[11px] truncate max-w-[140px]">
                      {interest.name}
                    </span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[8px] text-white/40 uppercase tracking-widest">
                        {interest.type}
                      </span>
                      {clusterLabel && (
                        <>
                          <span className="text-white/20 text-[8px]">·</span>
                          <span className="text-[8px] text-white/40 uppercase tracking-widest truncate max-w-[80px]">
                            {clusterLabel}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </Html>
            )}
          </mesh>
        );
      })}
    </group>
  );
}
