"use client";

import { useEffect, useState } from "react";
import { useAtlasStore } from "@/store/useAtlasStore";
import { 
  Sparkles, 
  MapPin, 
  Layers, 
  Compass, 
  Radio, 
  Film, 
  Tv, 
  Activity,
  Terminal,
  Telescope,
  Zap,
} from "lucide-react";

export function RightPanel() {
  const { 
    atlasData, 
    selectedNodeId, 
    selectedClusterId, 
    recommendations, 
    recommendationsLoading,
    discoveryNarrative,
    clusterContext,
    fetchDiscovery,
    simulateRemoval,
    simulateAddition,
    counterfactualLoading,
  } = useAtlasStore();

  const [showConsole, setShowConsole] = useState(false);
  const [simName, setSimName] = useState("");
  const [simType, setSimType] = useState("movie");

  // Re-fetch discovery when node selection changes
  useEffect(() => {
    if (selectedNodeId && atlasData) {
      const node = atlasData.interests?.find(i => i.id === selectedNodeId);
      if (node) {
        fetchDiscovery(node.name, node.type);
      }
    }
  }, [selectedNodeId, atlasData, fetchDiscovery]);

  if (!atlasData) return null;

  const selectedNode = selectedNodeId 
    ? atlasData.interests?.find(i => i.id === selectedNodeId) 
    : null;
  const nodeCoords = selectedNodeId 
    ? atlasData.coordinates?.[selectedNodeId] 
    : null;
  const selectedCluster = selectedClusterId 
    ? atlasData.clusters?.[selectedClusterId] 
    : null;

  const getTypeIcon = (type: string) => {
    switch (type?.toLowerCase()) {
      case "music":  return <Radio className="w-3.5 h-3.5 text-[#d4af37]" />;
      case "anime":  return <Tv className="w-3.5 h-3.5 text-[#8b5cf6]" />;
      case "movie":  return <Film className="w-3.5 h-3.5 text-[#10b981]" />;
      default:       return <Compass className="w-3.5 h-3.5 text-zinc-400" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type?.toLowerCase()) {
      case "music": return "text-[#d4af37]";
      case "anime": return "text-[#8b5cf6]";
      case "movie": return "text-[#10b981]";
      default:      return "text-zinc-400";
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type?.toLowerCase()) {
      case "music": return "bg-[#d4af37]/15 text-[#d4af37]";
      case "anime": return "bg-[#8b5cf6]/15 text-[#8b5cf6]";
      case "movie": return "bg-[#10b981]/15 text-[#10b981]";
      default:      return "bg-white/5 text-zinc-400";
    }
  };

  // Parse bold markdown **text** in narrative
  const renderNarrative = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="text-white font-semibold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className="w-85 h-[calc(100vh-7rem)] glass-panel rounded-2xl p-5 border-gold-500/10 flex flex-col z-10 select-none overflow-hidden font-sans">
      
      <div className="flex-1 overflow-y-auto no-scrollbar pr-0.5 space-y-5">
        
        {/* ── NODE FOCUS MODE ── */}
        {selectedNode && (
          <div className="space-y-5">
            {/* Header Card */}
            <div className="p-4 bg-white/5 border border-white/5 rounded-xl space-y-2 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 bg-white/5 rounded-full blur-xl pointer-events-none" />
              <div className="flex items-center gap-2">
                <span className="text-[8px] font-mono tracking-widest uppercase font-semibold text-zinc-500">
                  Node Focus
                </span>
                <span className={`text-[8px] px-1.5 py-0.5 rounded font-mono font-bold uppercase tracking-widest flex items-center gap-1 ${getTypeBadge(selectedNode.type)}`}>
                  {getTypeIcon(selectedNode.type)}
                  {selectedNode.type}
                </span>
              </div>
              <h3 className="text-base font-display font-black text-white tracking-wide uppercase">
                {selectedNode.name}
              </h3>
              {/* Cluster membership badge & Simulation Removal Action */}
              <div className="flex items-center justify-between mt-1">
                {clusterContext ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[8px] font-mono text-zinc-600 uppercase tracking-widest">Cluster:</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-gold-950/20 border border-gold-500/15 text-gold-400 font-mono tracking-wider">
                      {clusterContext.name}
                    </span>
                  </div>
                ) : <div />}

                <button
                  onClick={() => simulateRemoval(selectedNode.id)}
                  disabled={counterfactualLoading}
                  className="px-2 py-1 rounded-lg bg-red-950/30 border border-red-900/40 hover:bg-red-900/50 text-red-300 text-[9px] font-mono uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1"
                  title="Simulate what happens if this interest is removed from your constellation"
                >
                  <Zap className="w-3 h-3 text-red-400 animate-pulse" />
                  <span>Simulate Removal</span>
                </button>
              </div>
            </div>

            {/* UMAP Coordinates */}
            <div className="space-y-2">
              <h5 className="text-[10px] text-zinc-400 font-display font-bold tracking-widest uppercase flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                UMAP Space Coordinates
              </h5>
              <div className="grid grid-cols-3 gap-2 bg-black/40 border border-white/5 p-3 rounded-xl font-mono text-[10px]">
                <div className="text-center p-1 border-r border-white/5">
                  <span className="text-zinc-600 block text-[8px] tracking-widest uppercase mb-0.5">Dim X</span>
                  <span className="text-gold-400 font-semibold">{nodeCoords?.x?.toFixed(4) || "0.0000"}</span>
                </div>
                <div className="text-center p-1 border-r border-white/5">
                  <span className="text-zinc-600 block text-[8px] tracking-widest uppercase mb-0.5">Dim Y</span>
                  <span className="text-gold-400 font-semibold">{nodeCoords?.y?.toFixed(4) || "0.0000"}</span>
                </div>
                <div className="text-center p-1">
                  <span className="text-zinc-600 block text-[8px] tracking-widest uppercase mb-0.5">Dim Z</span>
                  <span className="text-gold-400 font-semibold">{nodeCoords?.z?.toFixed(4) || "0.0000"}</span>
                </div>
              </div>
            </div>

            {/* ── DISCOVERY ENGINE ── */}
            <div className="space-y-3">
              <h5 className="text-[10px] text-zinc-400 font-display font-bold tracking-widest uppercase flex items-center gap-1.5">
                <Telescope className="w-3.5 h-3.5 text-gold-400" />
                Discovery Engine
              </h5>

              {recommendationsLoading ? (
                <div className="text-center py-6 text-zinc-600 text-xs flex flex-col items-center gap-3">
                  <div className="relative w-8 h-8">
                    <div className="absolute inset-0 rounded-full border border-t-gold-500 border-white/5 animate-spin" />
                    <div className="absolute inset-1.5 rounded-full border border-t-gold-400/50 border-white/5 animate-spin" style={{ animationDirection: "reverse", animationDuration: "0.8s" }} />
                  </div>
                  <span className="font-mono text-[9px] uppercase tracking-widest">Querying vector index...</span>
                </div>
              ) : (
                <>
                  {/* Narrative phrase */}
                  {discoveryNarrative && (
                    <div className="p-3 bg-gradient-to-br from-gold-950/15 to-black border border-gold-500/15 rounded-xl relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-12 h-12 bg-gold-500/5 rounded-full blur-lg pointer-events-none" />
                      <div className="flex items-start gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-gold-400 shrink-0 mt-0.5 animate-pulse" />
                        <p className="text-[11px] text-zinc-300 leading-relaxed font-light italic">
                          {renderNarrative(discoveryNarrative)}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Cluster theme pills */}
                  {clusterContext?.themes && clusterContext.themes.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {clusterContext.themes.slice(0, 4).map((theme: string, i: number) => (
                        <span
                          key={i}
                          className="text-[8px] font-mono tracking-wider uppercase px-1.5 py-0.5 rounded bg-white/5 border border-white/5 text-zinc-400"
                        >
                          {theme}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Recommendation cards */}
                  {recommendations.length === 0 ? (
                    <div className="text-center py-4 text-zinc-700 text-[10px] uppercase tracking-wider font-mono">
                      No orbital matches discovered.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {recommendations.map((rec: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-3 bg-white/5 border border-white/5 rounded-xl hover:border-gold-500/20 transition-all flex items-center justify-between group"
                        >
                          <div className="flex items-center gap-2 overflow-hidden flex-1 mr-2">
                            <span className="shrink-0">{getTypeIcon(rec.type)}</span>
                            <div className="min-w-0">
                              <span className="text-xs font-semibold text-zinc-200 truncate block font-display group-hover:text-white transition-colors">
                                {rec.name}
                              </span>
                              <span className={`text-[8px] uppercase tracking-widest font-mono ${getTypeColor(rec.type)}`}>
                                {rec.type}
                              </span>
                            </div>
                          </div>
                          
                          {/* Similarity score meter */}
                          <div className="shrink-0 flex items-center gap-2">
                            <span className="text-[9px] font-mono text-zinc-500">
                              {Math.round(rec.score * 100)}%
                            </span>
                            <div className="w-10 h-1.5 bg-black/60 rounded-full overflow-hidden border border-white/5">
                              <div 
                                className="h-full bg-gradient-to-r from-gold-600 to-gold-400 transition-all duration-500"
                                style={{ width: `${rec.score * 100}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* ── CLUSTER FOCUS MODE ── */}
        {selectedCluster && (
          <div className="space-y-5">
            {/* Header Card */}
            <div className="p-4 bg-white/5 border border-white/5 rounded-xl space-y-2 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-20 h-20 bg-gold-500/5 rounded-full blur-xl pointer-events-none animate-pulse-slow" />
              <span className="text-[8px] font-mono tracking-widest uppercase font-semibold text-zinc-500">
                Thematic Cluster Focus
              </span>
              <h3 className="text-base font-display font-black text-white tracking-wide uppercase">
                {selectedCluster.name}
              </h3>
            </div>

            {/* Description */}
            <div className="p-3.5 bg-gold-950/10 border border-gold-500/10 rounded-xl space-y-1.5">
              <span className="text-[8px] text-gold-400 font-mono tracking-widest uppercase block">
                Thematic Essence
              </span>
              <p className="text-xs text-zinc-300 leading-relaxed italic font-light">
                "{selectedCluster.description}"
              </p>
            </div>

            {/* Theme Pill Tags */}
            {selectedCluster.themes && selectedCluster.themes.length > 0 && (
              <div className="space-y-2">
                <span className="text-[8px] text-zinc-500 font-mono tracking-widest uppercase block">
                  Thematic Pillars
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedCluster.themes.map((theme: string, idx: number) => (
                    <span
                      key={idx}
                      className="text-[9px] font-mono font-medium tracking-wide uppercase bg-white/5 text-zinc-300 px-2 py-0.5 rounded-md border border-white/5 hover:border-gold-500/20 transition-all cursor-default"
                    >
                      {theme}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Vector Explainability */}
            {selectedCluster.explainability && (
              <div className="space-y-1.5">
                <span className="text-[8px] text-zinc-500 font-mono tracking-widest uppercase block">
                  Embedding Proximity Logic
                </span>
                <div className="p-3 bg-black/40 border border-white/5 rounded-xl">
                  <p className="text-[10.5px] text-zinc-400 leading-relaxed font-light">
                    {selectedCluster.explainability}
                  </p>
                </div>
              </div>
            )}

            {/* Cluster Nucleus */}
            {selectedCluster.nucleus && (
              <div className="space-y-2">
                <span className="text-[8px] text-zinc-500 font-mono tracking-widest uppercase block">
                  Cluster Nucleus (Representative Core)
                </span>
                <div className="p-3 bg-gradient-to-r from-gold-950/10 to-black border border-gold-500/25 rounded-xl flex items-center justify-between shadow-md relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-8 h-8 bg-gold-500/5 rounded-full blur-md pointer-events-none" />
                  <div className="flex items-center gap-2 overflow-hidden flex-1 mr-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-gold-400 animate-ping shrink-0" />
                    {getTypeIcon(selectedCluster.nucleus.type)}
                    <span className="text-xs font-display font-bold text-white truncate">
                      {selectedCluster.nucleus.name}
                    </span>
                  </div>
                  <span className="text-[8px] px-1.5 py-0.5 rounded bg-gold-500 text-black font-mono font-bold uppercase tracking-wider shrink-0 shadow">
                    {Math.round(selectedCluster.nucleus.similarity * 100)}% Sim
                  </span>
                </div>
              </div>
            )}

            {/* Semantic Bridge */}
            {selectedCluster.bridge && (
              <div className="space-y-2">
                <span className="text-[8px] text-zinc-500 font-mono tracking-widest uppercase block">
                  Semantic Bridge (Cross-Medium Alignment)
                </span>
                <div className="p-3.5 bg-white/5 border border-white/5 rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <div className="flex items-center gap-1.5 text-zinc-300">
                      {getTypeIcon(selectedCluster.bridge.item1.type)}
                      <span className="truncate max-w-[80px] font-display font-semibold">{selectedCluster.bridge.item1.name}</span>
                    </div>
                    <div className="flex flex-col items-center shrink-0 px-2 text-[9px] text-gold-400 font-bold border border-gold-500/20 bg-gold-950/20 rounded-md">
                      <span>{Math.round(selectedCluster.bridge.similarity * 100)}% Align</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-zinc-300">
                      {getTypeIcon(selectedCluster.bridge.item2.type)}
                      <span className="truncate max-w-[80px] font-display font-semibold">{selectedCluster.bridge.item2.name}</span>
                    </div>
                  </div>
                  {selectedCluster.bridge_comment && (
                    <p className="text-[10px] text-zinc-400 leading-normal italic font-light pt-1 border-t border-white/5">
                      "{selectedCluster.bridge_comment}"
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Member Nodes */}
            <div className="space-y-2.5">
              <span className="text-[8px] text-zinc-500 font-mono tracking-widest uppercase block">
                Cluster Members ({selectedCluster.items?.length || 0} nodes)
              </span>
              <div className="max-h-52 overflow-y-auto space-y-1.5 pr-0.5 no-scrollbar">
                {selectedCluster.items?.map((itemId: string) => {
                  const item = atlasData.interests?.find(i => i.id === itemId);
                  if (!item) return null;
                  return (
                    <div
                      key={itemId}
                      className="p-2.5 bg-black/40 border border-white/5 rounded-xl flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2 overflow-hidden flex-1">
                        {getTypeIcon(item.type)}
                        <span className="text-xs font-semibold text-zinc-300 truncate font-display">
                          {item.name}
                        </span>
                      </div>
                      <span className="text-[9px] uppercase tracking-widest font-mono text-zinc-600 font-semibold shrink-0">
                        {item.type}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── GLOBAL OVERVIEW ── */}
        {!selectedNode && !selectedCluster && (
          <div className="h-full flex flex-col justify-center items-center text-center p-4 space-y-4 my-auto">
            <div className="w-12 h-12 rounded-2xl border border-gold-500/10 flex items-center justify-center text-gold-500 bg-gold-950/5 animate-pulse-slow">
              <Telescope className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white tracking-widest uppercase font-display">Discover Your Cosmos</h4>
              <p className="text-[11px] text-zinc-500 leading-relaxed mt-1 max-w-[200px] mx-auto font-light">
                Select any <span className="text-[#d4af37]">✦ star</span> to reveal discovery recommendations, or a <span className="text-zinc-300">● planet</span> to inspect cluster insights.
              </p>
            </div>

            {/* Counterfactual Simulation Addition Tool */}
            <div className="w-full pt-3 border-t border-white/10 text-left space-y-2">
              <span className="text-[9px] font-mono text-gold-400 uppercase tracking-widest block font-bold flex items-center gap-1">
                <Zap className="w-3 h-3 text-gold-400" />
                Simulate Taste Addition
              </span>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="e.g. Interstellar"
                  value={simName}
                  onChange={(e) => setSimName(e.target.value)}
                  className="flex-1 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-gold-500/40"
                />
                <select
                  value={simType}
                  onChange={(e) => setSimType(e.target.value)}
                  className="bg-black/60 border border-white/10 rounded-lg px-2 py-1.5 text-[10px] text-zinc-300 font-mono focus:outline-none cursor-pointer"
                >
                  <option value="movie">movie</option>
                  <option value="music">music</option>
                  <option value="anime">anime</option>
                </select>
              </div>
              <button
                onClick={() => {
                  if (simName.trim()) {
                    simulateAddition(simName.trim(), simType);
                    setSimName("");
                  }
                }}
                disabled={!simName.trim() || counterfactualLoading}
                className="w-full py-1.5 rounded-lg bg-gold-500/20 border border-gold-500/30 hover:bg-gold-500 hover:text-black text-gold-300 text-xs font-medium transition-all disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1"
              >
                <span>Run Addition Simulation</span>
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Taste Engine Console */}
      <div className="mt-3 pt-3 border-t border-white/5 shrink-0 space-y-2">
        <button
          onClick={() => setShowConsole(!showConsole)}
          className="w-full py-2 bg-black/40 hover:bg-black/70 border border-white/5 hover:border-gold-500/25 text-zinc-500 hover:text-zinc-200 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Terminal className="w-3.5 h-3.5 text-gold-500/70" />
          <span className="text-[9px] font-mono tracking-widest uppercase font-bold">Taste Engine Metrics</span>
        </button>

        {showConsole && (
          <div className="p-3 bg-black border border-white/5 rounded-xl font-mono text-[8px] text-zinc-500 space-y-1 bg-[#020202]">
            <div className="flex justify-between items-center text-gold-500/80 border-b border-white/5 pb-1 mb-1">
              <span className="uppercase font-bold tracking-wider">Metric</span>
              <span className="uppercase font-bold tracking-wider">Value</span>
            </div>
            <div className="flex justify-between"><span>Embedding Dimension</span><span className="text-white">384D (MiniLM-L6)</span></div>
            <div className="flex justify-between"><span>UMAP Latent Space</span><span className="text-white">3 Dimensions</span></div>
            <div className="flex justify-between"><span>Projection Metric</span><span className="text-white">Cosine</span></div>
            <div className="flex justify-between"><span>Clustering Algorithm</span><span className="text-white">HDBSCAN</span></div>
            <div className="flex justify-between"><span>Recommender</span><span className="text-white">Hybrid (Content+Cluster)</span></div>
            <div className="flex justify-between"><span>Vector Index</span><span className="text-white">Qdrant HNSW</span></div>
            <div className="flex justify-between"><span>Total Interests Mapped</span><span className="text-white">{atlasData.interests?.length || 0} nodes</span></div>
            <div className="flex justify-between"><span>Active Clusters</span><span className="text-white">{Object.keys(atlasData.clusters || {}).length}</span></div>
          </div>
        )}
      </div>

    </div>
  );
}
