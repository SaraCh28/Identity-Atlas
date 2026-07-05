"use client";

import { useState, useEffect } from "react";
import { useAtlasStore } from "@/store/useAtlasStore";
import { Compass, Sparkles, Folder, Settings, ShieldAlert, Key, Check } from "lucide-react";

export function LeftPanel() {
  const { 
    user, 
    atlasData, 
    selectedClusterId, 
    setSelectedClusterId, 
    setSelectedNodeId,
    geminiKey,
    setGeminiKey
  } = useAtlasStore();

  const [showSettings, setShowSettings] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    setKeyInput(geminiKey || "");
  }, [geminiKey]);

  if (!atlasData) return null;

  const clusters = Object.values(atlasData.clusters || {});
  
  // Calculate total items
  const totalInterests = atlasData.interests?.length || 0;
  const musicCount = atlasData.interests?.filter(i => i.type === "music").length || 0;
  const animeCount = atlasData.interests?.filter(i => i.type === "anime").length || 0;
  const movieCount = atlasData.interests?.filter(i => i.type === "movie").length || 0;

  // Percentages for SVG Ring
  const musicPct = totalInterests ? (musicCount / totalInterests) * 100 : 0;
  const animePct = totalInterests ? (animeCount / totalInterests) * 100 : 0;
  const moviePct = totalInterests ? (movieCount / totalInterests) * 100 : 0;

  // Determine Archetype
  let archetypeTitle = "Eclectic Cosmopolitan";
  let archetypeDesc = "You possess a balanced appreciation across multiple artistic mediums, blending sounds, stories, and screens.";
  
  if (totalInterests > 0) {
    if (musicCount / totalInterests > 0.55) {
      archetypeTitle = "Sonic Audiophile";
      archetypeDesc = "Your cultural core is anchored in acoustic textures and auditory identities, viewing the world through a sonic canvas.";
    } else if (animeCount / totalInterests > 0.55) {
      archetypeTitle = "Otaku Archivist";
      archetypeDesc = "You have a deep connection with character lore, epic animation sagas, and stylized visual storytelling.";
    } else if (movieCount / totalInterests > 0.55) {
      archetypeTitle = "Cinematic Cinephile";
      archetypeDesc = "You are drawn to directorial vision, screenplays, and structured theatrical storytelling, analyzing auteur aesthetics.";
    }
  }

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    setGeminiKey(keyInput.trim() || null);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      setShowSettings(false);
    }, 1500);
  };

  return (
    <div className="w-80 h-[calc(100vh-7rem)] glass-panel rounded-2xl p-5 border-gold-500/10 flex flex-col z-10 select-none overflow-hidden font-sans">
      
      {/* Profile summary header */}
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/5 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full border border-gold-500/30 flex items-center justify-center bg-gold-950/20 text-gold-400 font-display font-semibold shadow-inner">
            {user?.name?.[0]?.toUpperCase() || "G"}
          </div>
          <div>
            <h4 className="text-xs font-bold text-white tracking-wider uppercase font-display">{user?.name || "Guest User"}</h4>
            <span className="text-[9px] text-zinc-500 font-mono tracking-widest block uppercase">
              {totalInterests} nodes mapped
            </span>
          </div>
        </div>
        
        {/* Settings Gear */}
        <button
          onClick={() => setShowSettings(!showSettings)}
          className={`p-2 rounded-lg border transition-all cursor-pointer ${
            showSettings 
              ? "bg-gold-500 text-black border-gold-500" 
              : "bg-white/5 text-zinc-400 border-white/5 hover:text-white hover:border-white/10"
          }`}
        >
          <Settings className={`w-3.5 h-3.5 ${showSettings ? "" : "animate-spin-slow"}`} />
        </button>
      </div>

      {/* Settings Panel Content */}
      {showSettings ? (
        <form onSubmit={handleSaveKey} className="mb-4 p-4 bg-gold-950/15 border border-gold-500/20 rounded-xl space-y-3 shrink-0">
          <h5 className="text-[10px] text-gold-300 font-display font-bold tracking-widest uppercase flex items-center gap-1.5">
            <Key className="w-3.5 h-3.5" />
            Gemini API Token
          </h5>
          <p className="text-[9px] text-zinc-500 leading-normal">
            Optionally paste your Gemini API Key to enable rich, custom AI personas instead of standard fallback templates. (Saved locally)
          </p>
          <div className="space-y-2">
            <input
              type="password"
              placeholder="AIzaSy..."
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              className="w-full bg-black/55 border border-white/5 focus:border-gold-500/40 rounded-lg px-2.5 py-2 text-[10px] font-mono text-white placeholder-zinc-800 outline-none outline-0"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-1.5 bg-gold-500 hover:bg-gold-400 text-black font-display font-bold text-[9px] uppercase tracking-wider rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1"
              >
                {saveSuccess ? (
                  <>
                    <Check className="w-3 h-3" /> Saved
                  </>
                ) : (
                  "Save Key"
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setKeyInput("");
                  setGeminiKey(null);
                  setSaveSuccess(true);
                  setTimeout(() => {
                    setSaveSuccess(false);
                    setShowSettings(false);
                  }, 1000);
                }}
                className="py-1.5 px-3 bg-white/5 hover:bg-red-950/20 border border-white/5 hover:border-red-900/35 text-zinc-400 hover:text-red-400 text-[9px] font-mono uppercase tracking-wider rounded-lg transition-all cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {/* Scrollable dashboard elements */}
      <div className="flex-1 overflow-y-auto no-scrollbar pr-0.5 space-y-5">
        
        {/* Identity Archetype Card */}
        <div className="p-4 bg-gradient-to-br from-gold-950/20 to-black border border-gold-500/15 rounded-xl shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-gold-500/5 rounded-full blur-xl pointer-events-none" />
          <span className="text-[8px] text-gold-400 font-mono tracking-widest uppercase block mb-1">
            Cosmic Alignment
          </span>
          <h4 className="text-sm font-display font-black text-white tracking-wide uppercase flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-gold-400" />
            {archetypeTitle}
          </h4>
          <p className="text-[10px] text-zinc-400 leading-relaxed mt-1.5 font-light">
            {archetypeDesc}
          </p>
        </div>

        {/* Dynamic Vibe Stats with SVG Ring */}
        <div className="space-y-3">
          <h5 className="text-[10px] text-gold-400 font-display font-bold tracking-widest uppercase flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            Vibe Distribution
          </h5>
          
          <div className="flex items-center gap-4 bg-black/30 border border-white/5 p-3 rounded-xl">
            {/* SVG Segmented Ring */}
            <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                {/* Background Ring */}
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="2.5" />
                
                {/* Music segment */}
                <circle 
                  cx="18" cy="18" r="15.915" fill="none" stroke="#d4af37" strokeWidth="3"
                  strokeDasharray={`${musicPct} ${100 - musicPct}`} 
                  strokeDashoffset="0"
                />
                
                {/* Anime segment */}
                <circle 
                  cx="18" cy="18" r="15.915" fill="none" stroke="#8b5cf6" strokeWidth="3"
                  strokeDasharray={`${animePct} ${100 - animePct}`} 
                  strokeDashoffset={-musicPct}
                />
                
                {/* Movie segment */}
                <circle 
                  cx="18" cy="18" r="15.915" fill="none" stroke="#10b981" strokeWidth="3"
                  strokeDasharray={`${moviePct} ${100 - moviePct}`} 
                  strokeDashoffset={-(musicPct + animePct)}
                />
              </svg>
              <div className="absolute text-[9px] font-mono font-bold text-zinc-400">{totalInterests}</div>
            </div>

            {/* Metrics List */}
            <div className="flex-1 space-y-1.5 text-[9px] font-mono tracking-wider uppercase">
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1.5 text-zinc-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37]" /> Music
                </span>
                <span className="text-white font-bold">{musicCount} ({Math.round(musicPct)}%)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1.5 text-zinc-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8b5cf6]" /> Anime
                </span>
                <span className="text-white font-bold">{animeCount} ({Math.round(animePct)}%)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1.5 text-zinc-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10b981]" /> Movies
                </span>
                <span className="text-white font-bold">{movieCount} ({Math.round(moviePct)}%)</span>
              </div>
            </div>
          </div>
        </div>

        {/* AI Insight Statement */}
        <div className="p-3.5 bg-gold-950/10 border border-gold-500/10 rounded-xl space-y-1.5">
          <h5 className="text-[10px] text-gold-300 font-display font-bold tracking-widest uppercase flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-gold-400 animate-pulse" />
            AI Persona Synthesis
          </h5>
          <p className="text-[11px] text-zinc-300 leading-relaxed italic font-light">
            "Your cultural universe is anchored by {clusters.length} distinct thematic clusters, bridging modern auditory production, cinematic introspection, and animated lore into a unified aesthetic signature."
          </p>
        </div>

        {/* List of Clusters */}
        <div className="space-y-2.5 pb-2">
          <h5 className="text-[10px] text-zinc-400 font-display font-bold tracking-widest uppercase flex items-center gap-1.5">
            <Folder className="w-3.5 h-3.5" />
            Thematic Clusters ({clusters.length})
          </h5>
          
          <div className="space-y-2">
            {clusters.map((cluster: any, idx) => {
              const { cluster_id, name, description, items } = cluster;
              const isSelected = selectedClusterId === String(cluster_id);
              
              const hue = (idx * 137.5) % 360;
              const colorStr = `hsl(${hue}, 80%, 65%)`;

              return (
                <button
                  key={cluster_id}
                  onClick={() => {
                    setSelectedNodeId(null);
                    setSelectedClusterId(isSelected ? null : String(cluster_id));
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? "bg-white/10 border-gold-500/30 shadow-lg shadow-black/45 scale-[1.01]"
                      : "bg-white/5 border-white/5 hover:bg-white/8 hover:border-white/10"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5 justify-between">
                    <span className="text-xs font-display font-bold text-white tracking-wide truncate max-w-[150px]">
                      {name}
                    </span>
                    <span
                      className="text-[8px] px-1.5 py-0.5 rounded font-mono shrink-0 uppercase tracking-widest font-semibold"
                      style={{
                        backgroundColor: `hsla(${hue}, 70%, 40%, 0.25)`,
                        color: colorStr,
                      }}
                    >
                      {items.length} nodes
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-400 line-clamp-2 leading-relaxed font-light">
                    {description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
        
      </div>
      
      <div className="pt-3 mt-3 border-t border-white/5 shrink-0 text-center text-[9px] text-zinc-600 font-mono tracking-widest uppercase flex items-center justify-center gap-1">
        {!geminiKey && (
          <span className="inline-flex items-center gap-0.5 text-amber-500/50 mr-1" title="API Key not configured - using local template engine">
            <ShieldAlert className="w-2.5 h-2.5" /> Static Fallback
          </span>
        )}
        Identity Atlas • Cosmic Core
      </div>
    </div>
  );
}
