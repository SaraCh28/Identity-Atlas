"use client";

import { useEffect } from "react";
import { useAtlasStore } from "@/store/useAtlasStore";
import { X, Calendar, ArrowRight, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";

export function TimelinePanel() {
  const {
    snapshots,
    selectedSnapshotIds,
    timelineDiff,
    showTimeline,
    timelineLoading,
    loadSnapshots,
    compareSnapshots,
    setSelectedSnapshotIds,
    setShowTimeline,
    atlasData
  } = useAtlasStore();

  useEffect(() => {
    if (showTimeline && atlasData) {
      loadSnapshots();
    }
  }, [showTimeline, loadSnapshots, atlasData]);

  if (!showTimeline) return null;

  const [id1, id2] = selectedSnapshotIds;

  const handleSelectSnapshot = (id: string) => {
    if (id1 === id) {
      setSelectedSnapshotIds([null, id2]);
    } else if (id2 === id) {
      setSelectedSnapshotIds([id1, null]);
    } else if (!id1) {
      setSelectedSnapshotIds([id, id2]);
      if (id2) compareSnapshots(id, id2);
    } else if (!id2) {
      setSelectedSnapshotIds([id1, id]);
      compareSnapshots(id1, id);
    } else {
      // Both selected, reset and select this as first
      setSelectedSnapshotIds([id, null]);
    }
  };

  const getSnapshotIndexLabel = (id: string) => {
    if (id1 === id) return "A";
    if (id2 === id) return "B";
    return null;
  };

  return (
    <div className="absolute left-1/2 bottom-4 -translate-x-1/2 w-full max-w-4xl px-4 z-20 pointer-events-none">
      <div className="glass-panel border border-gold-500/10 rounded-2xl p-4 flex flex-col gap-4 shadow-2xl pointer-events-auto select-none">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/5 pb-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gold-400 animate-pulse" />
            <div>
              <h3 className="text-xs font-display font-black text-white tracking-widest uppercase">
                Identity Evolution <span className="gold-gradient-text">Timeline</span>
              </h3>
              <p className="text-[9px] text-zinc-500 font-mono mt-0.5 tracking-wider">
                Compare historical checkpoints of your semantic coordinates
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {timelineLoading && (
              <RefreshCw className="w-3.5 h-3.5 text-gold-400 animate-spin" />
            )}
            <button
              onClick={() => {
                setSelectedSnapshotIds([null, null]);
                setShowTimeline(false);
              }}
              className="p-1 rounded-lg border border-white/5 bg-white/5 hover:bg-red-950/20 hover:border-red-900/30 text-zinc-500 hover:text-red-400 transition-all cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Timeline Track */}
        <div className="relative flex items-center justify-start w-full overflow-x-auto no-scrollbar py-6 gap-8 px-4 bg-black/35 rounded-xl border border-white/5">
          {snapshots.length === 0 ? (
            <div className="w-full text-center py-2 text-xs font-mono text-zinc-500">
              No checkpoints recorded yet. Generate your atlas to create the first snapshot!
            </div>
          ) : (
            snapshots.map((snap, idx) => {
              const isSelected = id1 === snap.id || id2 === snap.id;
              const selectionLabel = getSnapshotIndexLabel(snap.id);
              
              return (
                <button
                  key={snap.id}
                  onClick={() => handleSelectSnapshot(snap.id)}
                  className="flex flex-col items-center gap-2 relative group focus:outline-none min-w-[100px] shrink-0 cursor-pointer"
                >
                  {/* Dot */}
                  <div
                    className={`w-6 h-6 rounded-full border transition-all duration-300 flex items-center justify-center font-display font-bold text-[10px] ${
                      isSelected
                        ? "bg-gold-500 text-black border-gold-400 scale-110 shadow-lg shadow-gold-500/20"
                        : "bg-[#0b0b0b] border-white/10 group-hover:border-zinc-500 text-zinc-400"
                    }`}
                  >
                    {selectionLabel || (idx + 1)}
                  </div>

                  {/* Label */}
                  <div className="flex flex-col items-center">
                    <span
                      className={`text-[9px] font-medium transition-all ${
                        isSelected ? "text-gold-400 font-bold" : "text-white/60 group-hover:text-white"
                      }`}
                    >
                      {snap.label}
                    </span>
                    <span className="text-[7px] text-zinc-500 font-mono tracking-wider uppercase mt-0.5">
                      {snap.interest_count} items
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Selection / Compare Helper Text */}
        {!id1 || !id2 ? (
          snapshots.length > 0 && (
            <div className="text-center text-[9px] text-zinc-500 font-mono uppercase tracking-widest py-1">
              {!id1 && !id2
                ? "Select two checkpoints to begin comparison"
                : `Selected checkpoint ${id1 ? "A" : "B"}. Select another checkpoint to compare.`}
            </div>
          )
        ) : (
          /* Comparison Results Panel */
          <div className="bg-white/[0.02] border border-white/5 rounded-xl p-4 space-y-4 animate-fade-in">
            {timelineLoading ? (
              <div className="flex items-center justify-center gap-2 py-4">
                <RefreshCw className="w-4 h-4 text-gold-500 animate-spin" />
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                  Calculating aesthetic drift...
                </span>
              </div>
            ) : (
              timelineDiff && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  
                  {/* Left: Similarity Gauge & Poetic Summary */}
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between border-b border-white/5 pb-1">
                      <span className="text-[9px] font-display font-black text-white tracking-widest uppercase">
                        Aesthetic Congruence
                      </span>
                      <span className="text-xs font-mono font-bold text-gold-400">
                        {timelineDiff.similarity_percentage}%
                      </span>
                    </div>
                    {/* Progress indicator */}
                    <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-gold-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${timelineDiff.similarity_percentage}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed font-light mt-1">
                      {timelineDiff.narrative}
                    </p>
                  </div>

                  {/* Middle: Additions */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 border-b border-white/5 pb-1 text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span className="text-[9px] font-display font-black tracking-widest uppercase">
                        Taste Integration (Added)
                      </span>
                    </div>
                    <div className="max-h-24 overflow-y-auto no-scrollbar flex flex-col gap-1">
                      {timelineDiff.items_added?.length === 0 ? (
                        <span className="text-[9px] font-mono text-zinc-600 uppercase py-1">No additions</span>
                      ) : (
                        timelineDiff.items_added?.map((item: string, idx: number) => (
                          <div key={idx} className="text-[10px] text-zinc-300 font-mono truncate bg-emerald-950/10 border border-emerald-900/20 px-2 py-0.5 rounded">
                            {item}
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Right: Removals */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 border-b border-white/5 pb-1 text-zinc-500">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span className="text-[9px] font-display font-black tracking-widest uppercase text-white">
                        Taste Consolidation (Removed)
                      </span>
                    </div>
                    <div className="max-h-24 overflow-y-auto no-scrollbar flex flex-col gap-1">
                      {timelineDiff.items_removed?.length === 0 ? (
                        <span className="text-[9px] font-mono text-zinc-600 uppercase py-1">No removals</span>
                      ) : (
                        timelineDiff.items_removed?.map((item: string, idx: number) => (
                          <div key={idx} className="text-[10px] text-zinc-500 font-mono truncate bg-white/[0.02] border border-white/5 px-2 py-0.5 rounded">
                            {item}
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                </div>
              )
            )}
          </div>
        )}

      </div>
    </div>
  );
}
