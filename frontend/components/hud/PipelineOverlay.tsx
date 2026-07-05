"use client";

import { useAtlasStore } from "@/store/useAtlasStore";
import { Loader2, CheckCircle, Circle } from "lucide-react";

export function PipelineOverlay() {
  const { isGenerating, generationStep, generationStatus } = useAtlasStore();

  if (!isGenerating) return null;

  const steps = [
    { num: 1, label: "Ingesting taste profile sources..." },
    { num: 2, label: "Generating sentence embeddings (384-dimensions)..." },
    { num: 3, label: "Running UMAP spatial project (384D -> 3D)..." },
    { num: 4, label: "Clustering tastes & synthesizing AI Insights..." },
    { num: 5, label: "Initializing 3D Cosmos..." },
  ];

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full glass-panel rounded-2xl p-8 border-gold-500/20 text-center relative overflow-hidden">
        
        {/* Background glow */}
        <div className="absolute -top-24 -left-24 w-48 h-48 rounded-full bg-gold-600/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

        <div className="mb-6 flex justify-center">
          <Loader2 className="w-12 h-12 text-gold-400 animate-spin" />
        </div>

        <h3 className="text-xl font-display font-bold gold-gradient-text tracking-wide mb-2 uppercase">
          Mapping Identity Space
        </h3>
        <p className="text-sm text-zinc-400 mb-8 h-6 overflow-hidden">
          {generationStatus}
        </p>

        {/* Progress Steps list */}
        <div className="text-left space-y-4 max-w-xs mx-auto">
          {steps.map((step) => {
            const isCompleted = generationStep > step.num;
            const isActive = generationStep === step.num;

            return (
              <div
                key={step.num}
                className={`flex items-center gap-3 transition-opacity duration-300 ${
                  isActive ? "opacity-100" : isCompleted ? "opacity-80" : "opacity-30"
                }`}
              >
                {isCompleted ? (
                  <CheckCircle className="w-5 h-5 text-gold-400 shrink-0" />
                ) : isActive ? (
                  <Loader2 className="w-5 h-5 text-gold-300 animate-spin shrink-0" />
                ) : (
                  <Circle className="w-5 h-5 text-zinc-600 shrink-0" />
                )}
                <span
                  className={`text-xs md:text-sm font-medium tracking-wide ${
                    isActive ? "text-gold-300 font-semibold" : "text-zinc-300"
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-8 pt-6 border-t border-white/5 text-[10px] text-zinc-600 uppercase tracking-widest font-mono">
          Identity Atlas v1.0 • ML Pipeline
        </div>
      </div>
    </div>
  );
}
