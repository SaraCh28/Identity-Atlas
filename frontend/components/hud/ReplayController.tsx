"use client";

import { useEffect } from "react";
import { useAtlasStore } from "@/store/useAtlasStore";
import { Play, Pause, RotateCcw, FastForward, Activity } from "lucide-react";

const STEPS = [
  { val: 0, label: "Void", desc: "Empty space" },
  { val: 1, label: "Music", desc: "Music stars materialize" },
  { val: 2, label: "Anime", desc: "Anime stars align" },
  { val: 3, label: "Cinema", desc: "Cinema stars ignite" },
  { val: 4, label: "Centroids", desc: "Cluster planets form" },
  { val: 5, label: "Bridges", desc: "Constellation lines draw" },
  { val: 6, label: "Stable", desc: "Stable universe active" },
];

export function ReplayController() {
  const {
    atlasData,
    replayStep,
    replayPlaying,
    replaySpeed,
    setReplayStep,
    pauseReplay,
    startReplay,
    resetReplay,
    setReplaySpeed,
  } = useAtlasStore();

  useEffect(() => {
    if (!replayPlaying) return;

    const intervalTime = 1600 / replaySpeed;
    const timer = setInterval(() => {
      if (replayStep < 6) {
        setReplayStep(replayStep + 1);
      } else {
        pauseReplay();
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, [replayPlaying, replayStep, replaySpeed, setReplayStep, pauseReplay]);

  if (!atlasData) return null;

  const currentStepInfo = STEPS[replayStep] || STEPS[6];

  return (
    <div className="w-full max-w-2xl mx-auto glass-panel p-4 rounded-2xl border border-gold-500/10 pointer-events-auto flex flex-col gap-3 shadow-2xl select-none mb-2">
      <div className="flex items-center justify-between gap-4">
        {/* Playback Controls */}
        <div className="flex items-center gap-2">
          {replayPlaying ? (
            <button
              onClick={pauseReplay}
              className="w-9 h-9 rounded-xl bg-gold-500 text-black hover:bg-gold-400 flex items-center justify-center transition-all cursor-pointer shadow-lg"
              title="Pause Replay"
            >
              <Pause className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => {
                if (replayStep === 6) {
                  setReplayStep(0);
                }
                startReplay();
              }}
              className="w-9 h-9 rounded-xl bg-gold-500/10 border border-gold-500/20 text-gold-400 hover:bg-gold-500 hover:text-black flex items-center justify-center transition-all cursor-pointer"
              title="Play Replay"
            >
              <Play className="w-4 h-4 translate-x-0.5" />
            </button>
          )}

          <button
            onClick={resetReplay}
            className="w-9 h-9 rounded-xl bg-white/5 border border-white/5 text-zinc-400 hover:bg-white/10 hover:text-white flex items-center justify-center transition-all cursor-pointer"
            title="Reset to Start"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Speed Selector */}
          <div className="flex items-center bg-black/40 border border-white/5 rounded-xl p-0.5">
            {[0.5, 1, 2].map((spd) => (
              <button
                key={spd}
                onClick={() => setReplaySpeed(spd)}
                className={`px-2.5 py-1 text-[10px] font-mono rounded-lg transition-all cursor-pointer ${
                  replaySpeed === spd
                    ? "bg-gold-500/20 text-gold-400 border border-gold-500/10 font-bold"
                    : "text-zinc-500 hover:text-zinc-300 border border-transparent"
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>

        {/* Current State Text */}
        <div className="flex flex-col items-end text-right min-w-0">
          <div className="flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-gold-400 animate-pulse" />
            <span className="text-xs font-display font-bold tracking-wide text-white truncate">
              {currentStepInfo.label}
            </span>
          </div>
          <span className="text-[9px] text-zinc-500 font-mono tracking-wide truncate mt-0.5">
            {currentStepInfo.desc}
          </span>
        </div>
      </div>

      {/* Progress timeline axis */}
      <div className="relative flex items-center justify-between w-full mt-1.5 px-2">
        {/* Axis background line */}
        <div className="absolute left-4 right-4 h-[2px] bg-white/5 z-0" />
        {/* Active progress line */}
        <div
          className="absolute left-4 h-[2px] bg-gold-500 z-0 transition-all duration-300"
          style={{
            width: `calc(${(replayStep / 6) * 100}% - ${(replayStep / 6) * 8}px)`,
          }}
        />

        {STEPS.map((step) => {
          const isPassed = replayStep >= step.val;
          const isCurrent = replayStep === step.val;

          return (
            <button
              key={step.val}
              onClick={() => {
                pauseReplay();
                setReplayStep(step.val);
              }}
              className="relative z-10 flex flex-col items-center group focus:outline-none cursor-pointer"
            >
              {/* Step Dot */}
              <div
                className={`w-3.5 h-3.5 rounded-full border transition-all duration-300 flex items-center justify-center ${
                  isCurrent
                    ? "bg-black border-gold-500 scale-125 shadow-lg shadow-gold-500/20"
                    : isPassed
                    ? "bg-gold-500 border-gold-500 scale-100"
                    : "bg-[#0b0b0b] border-white/10 group-hover:border-zinc-500 scale-90"
                }`}
              >
                {isCurrent && <div className="w-1.5 h-1.5 rounded-full bg-gold-400" />}
              </div>

              {/* Step Label */}
              <span
                className={`text-[8px] tracking-wider uppercase mt-1.5 transition-all ${
                  isCurrent
                    ? "text-gold-400 font-bold"
                    : isPassed
                    ? "text-white/60"
                    : "text-zinc-600 group-hover:text-zinc-400"
                }`}
              >
                {step.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
