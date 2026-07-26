"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import { UserCore } from "./UserCore";
import { ClusterPlanets } from "./ClusterPlanets";
import { InterestSatellites } from "./InterestSatellites";
import { LightTrails } from "./LightTrails";
import { ConstellationLines } from "./ConstellationLines";
import { SemanticGraphOverlay } from "./SemanticGraphOverlay";
import { CameraController } from "./CameraController";

export default function AtlasCanvas() {
  return (
    <div className="absolute inset-0 w-full h-full bg-[#030303] z-0">
      <Canvas
        camera={{ position: [0, 8, 22], fov: 60 }}
        gl={{ antialias: true, alpha: false }}
      >
        {/* Deep space background */}
        <color attach="background" args={["#030303"]} />
        
        {/* Ambient & directional lights */}
        <ambientLight intensity={0.35} />
        <directionalLight position={[10, 10, 5]} intensity={1.2} color="#ffffff" />
        <directionalLight position={[-10, -10, -5]} intensity={0.4} color="#ffd700" />
        
        {/* Deep star field */}
        <Stars
          radius={90}
          depth={50}
          count={5000}
          factor={5}
          saturation={0.4}
          fade
          speed={1.2}
        />

        {/* 🌌 Constellation lines connecting nodes in the same cluster */}
        <ConstellationLines />

        {/* 🌐 Cross-medium semantic graph overlay */}
        <SemanticGraphOverlay />

        {/* ✨ Interest star nodes */}
        <InterestSatellites />

        {/* 🪐 Cluster planet centroids */}
        <ClusterPlanets />

        {/* ⭐ User core star */}
        <UserCore />

        {/* Decorative light trails */}
        <LightTrails />
        
        {/* Fly-to camera controller */}
        <CameraController />
        
        {/* Orbit controls for manual pan/zoom */}
        <OrbitControls
          enableDamping
          dampingFactor={0.05}
          maxDistance={38}
          minDistance={2}
          makeDefault
        />
      </Canvas>
    </div>
  );
}
