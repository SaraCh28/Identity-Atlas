"use client";

import { useEffect, useRef } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useAtlasStore } from "@/store/useAtlasStore";

/**
 * CameraController — smooth fly-to camera animation.
 *
 * When a node or cluster is selected, the camera lerps to a
 * position that frames the subject, creating a cinematic "fly-to" feel.
 * Speed adapts based on how far the camera needs to travel.
 */
export function CameraController() {
  const { atlasData, selectedNodeId, selectedClusterId } = useAtlasStore();
  const { camera, controls } = useThree();
  
  // Targets for lerp animation
  const targetLookAt = useRef(new THREE.Vector3(0, 0, 0));
  const targetCamPos = useRef(new THREE.Vector3(0, 8, 22));

  // Track whether a transition is active and its distance
  const isTransitioning = useRef(false);
  const transitionSpeed = useRef(0.06);

  useEffect(() => {
    if (!atlasData) {
      targetLookAt.current.set(0, 0, 0);
      targetCamPos.current.set(0, 8, 22);
      return;
    }

    if (selectedNodeId && atlasData.coordinates[selectedNodeId]) {
      const coord = atlasData.coordinates[selectedNodeId];

      // Calculate distance from current camera for adaptive speed
      const dist = camera.position.distanceTo(
        new THREE.Vector3(coord.x, coord.y, coord.z)
      );
      transitionSpeed.current = dist > 10 ? 0.04 : 0.07;

      targetLookAt.current.set(coord.x, coord.y, coord.z);
      // Offset camera to look at the node from a slightly elevated angle
      targetCamPos.current.set(
        coord.x + 1.8,
        coord.y + 1.2,
        coord.z + 4.5
      );
      isTransitioning.current = true;

    } else if (selectedClusterId && atlasData.clusters[selectedClusterId]) {
      const cluster = atlasData.clusters[selectedClusterId];
      const c = cluster.centroid;

      const dist = camera.position.distanceTo(new THREE.Vector3(c.x, c.y, c.z));
      transitionSpeed.current = dist > 10 ? 0.04 : 0.065;

      targetLookAt.current.set(c.x, c.y, c.z);
      // Pull back enough to see the whole cluster neighbourhood
      targetCamPos.current.set(
        c.x + 3.5,
        c.y + 2.5,
        c.z + 7.5
      );
      isTransitioning.current = true;

    } else {
      // Return to global overview
      transitionSpeed.current = 0.05;
      targetLookAt.current.set(0, 0, 0);
      targetCamPos.current.set(0, 8, 22);
      isTransitioning.current = true;
    }
  }, [selectedNodeId, selectedClusterId, atlasData]);

  useFrame(() => {
    if (!isTransitioning.current) return;

    const speed = transitionSpeed.current;

    if (controls) {
      const orbitControls = controls as any;

      orbitControls.target.lerp(targetLookAt.current, speed);
      camera.position.lerp(targetCamPos.current, speed);
      orbitControls.update();

      // Stop lerping once close enough (prevents jitter)
      const posClose = camera.position.distanceTo(targetCamPos.current) < 0.01;
      const targetClose = orbitControls.target.distanceTo(targetLookAt.current) < 0.01;
      if (posClose && targetClose) {
        isTransitioning.current = false;
      }
    } else {
      camera.position.lerp(targetCamPos.current, speed);
      camera.lookAt(targetLookAt.current);
    }
  });

  return null;
}
