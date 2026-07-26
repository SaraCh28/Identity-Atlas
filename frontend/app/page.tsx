"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { useAtlasStore } from "@/store/useAtlasStore";
import { LandingView } from "@/components/auth/LandingView";
import { ConnectView } from "@/components/auth/ConnectView";
import { TopBar } from "@/components/hud/TopBar";
import { LeftPanel } from "@/components/hud/LeftPanel";
import { RightPanel } from "@/components/hud/RightPanel";
import { PipelineOverlay } from "@/components/hud/PipelineOverlay";
import { LearnPanel } from "@/components/hud/LearnPanel";
import { ReplayController } from "@/components/hud/ReplayController";
import { DNAPanel } from "@/components/hud/DNAPanel";
import { TimelinePanel } from "@/components/hud/TimelinePanel";
import { ChatPanel } from "@/components/hud/ChatPanel";
import { CounterfactualPanel } from "@/components/hud/CounterfactualPanel";

// Lazy-load R3F Canvas to prevent Next.js SSR WebGL compilation exceptions
const AtlasCanvas = dynamic(() => import("@/components/3d/AtlasCanvas"), {
  ssr: false,
});

export default function Home() {
  const { token, atlasData, loadLatestAtlas } = useAtlasStore();

  // Try to load any previously computed Atlas on mount
  useEffect(() => {
    if (token) {
      loadLatestAtlas();
    }
  }, [token, loadLatestAtlas]);

  // Step 1: Authentication Guard
  if (!token) {
    return <LandingView />;
  }

  // Step 2: Ingest Guard (No computed atlas yet)
  if (!atlasData) {
    return (
      <>
        <ConnectView />
        <PipelineOverlay />
      </>
    );
  }

  // Step 3: Interactive 3D WebGL Constellation Scene & HUD Overlays
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black text-white font-sans select-none">
      
      {/* 3D WebGL Background Scene */}
      <AtlasCanvas />

      {/* Futuristic Floating HUD Interface */}
      <div className="absolute inset-0 z-10 flex flex-col p-4 md:p-6 pointer-events-none justify-between h-full w-full">
        {/* Top Header Controls */}
        <div className="w-full pointer-events-auto">
          <TopBar />
        </div>

        {/* Side Panels */}
        <div className="flex-1 flex justify-between items-center py-4 w-full h-[calc(100%-14rem)] overflow-hidden">
          {/* Left Panel: Profile and Clusters */}
          <div className="pointer-events-auto h-full flex items-center">
            <LeftPanel />
          </div>

          {/* Right Panel: Detail Inspection & Qdrant recommendations */}
          <div className="pointer-events-auto h-full flex items-center">
            <RightPanel />
          </div>
        </div>

        {/* Replay Controls at the bottom */}
        <div className="w-full flex justify-center mt-auto">
          <ReplayController />
        </div>
      </div>

      {/* Fullscreen ML Pipeline Loader */}
      <PipelineOverlay />

      {/* Learn Panel — ML concepts educational overlay */}
      <LearnPanel />

      {/* DNA Panel */}
      <DNAPanel />

      {/* Timeline Panel */}
      <TimelinePanel />

      {/* Chat Panel */}
      <ChatPanel />

      {/* Counterfactual Simulation Panel */}
      <CounterfactualPanel />
    </div>
  );
}

