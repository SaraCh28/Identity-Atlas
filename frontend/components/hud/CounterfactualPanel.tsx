"use client";

import { useAtlasStore } from "@/store/useAtlasStore";
import { Sparkles, RotateCcw, Zap, ArrowRight } from "lucide-react";

export function CounterfactualPanel() {
  const {
    showCounterfactual,
    counterfactualDelta,
    counterfactualLoading,
    resetCounterfactual,
  } = useAtlasStore();

  if (!showCounterfactual) return null;

  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 max-w-xl w-[92%] glass-panel rounded-3xl border border-gold-500/30 p-5 shadow-2xl z-40 backdrop-blur-xl animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        
        {/* Left Icon & Title */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gold-500/15 border border-gold-500/30 flex items-center justify-center text-gold-400 shrink-0">
            <Zap className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] px-2 py-0.5 rounded-md bg-gold-500/20 text-gold-300 font-mono tracking-widest uppercase border border-gold-500/30">
                Counterfactual Simulation
              </span>
              {counterfactualDelta?.embedding_shift && (
                <span className="text-[10px] text-zinc-400 font-mono">
                  Δ Shift: <strong className="text-gold-400">{counterfactualDelta.embedding_shift}</strong> units
                </span>
              )}
            </div>
            <h3 className="text-sm font-bold text-white mt-1 flex items-center gap-2">
              {counterfactualDelta?.action === "remove" ? (
                <>Simulated Removal: <span className="text-red-400">"{counterfactualDelta.removed_item}"</span></>
              ) : counterfactualDelta?.action === "add" ? (
                <>Simulated Addition: <span className="text-emerald-400">"{counterfactualDelta.added_item}"</span></>
              ) : (
                "Ephemeral Taste Morphing"
              )}
            </h3>
          </div>
        </div>

        {/* Reset Button */}
        <button
          onClick={resetCounterfactual}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-gold-500 hover:text-black border border-white/10 text-xs text-zinc-300 transition-all cursor-pointer font-medium shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Atlas</span>
        </button>
      </div>

      {/* Body / Narrative */}
      <div className="mt-3 pt-3 border-t border-white/10">
        {counterfactualLoading ? (
          <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono py-1 animate-pulse">
            <Sparkles className="w-4 h-4 text-gold-400" />
            Computing ephemeral UMAP 3D projection & HDBSCAN cluster morphing...
          </div>
        ) : (
          <p className="text-xs text-zinc-300 leading-relaxed font-sans">
            {counterfactualDelta?.narrative || "Visualizing potential taste trajectory shift in 3D coordinate space."}
          </p>
        )}
      </div>
    </div>
  );
}
