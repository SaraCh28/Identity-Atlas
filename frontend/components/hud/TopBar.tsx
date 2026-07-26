"use client";

import { useState } from "react";
import { useAtlasStore } from "@/store/useAtlasStore";
import { Search, LogOut, Compass, X, BookOpen, Dna, Clock, Share2, MessageSquare } from "lucide-react";

export function TopBar() {
  const {
    atlasData,
    searchQuery,
    setSearchQuery,
    setSelectedNodeId,
    setSelectedClusterId,
    showLearnPanel,
    setShowLearnPanel,
    showDNAPanel,
    setShowDNAPanel,
    showTimeline,
    setShowTimeline,
    showGraphLines,
    setShowGraphLines,
    graphEdges,
    loadGraphData,
    showChatPanel,
    setShowChatPanel,
    logout
  } = useAtlasStore();

  const [isOpen, setIsOpen] = useState(false);

  const interests = atlasData?.interests || [];

  const filteredInterests = searchQuery.trim()
    ? interests.filter((i) =>
        i.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  return (
    <div className="w-full h-16 glass-panel rounded-2xl p-3 px-6 border-gold-500/10 flex items-center justify-between z-10 select-none">
      
      {/* Title / Logo */}
      <div className="flex items-center gap-2">
        <Compass className="w-5 h-5 text-gold-400 animate-pulse-slow" />
        <h1 className="text-sm font-display font-black tracking-widest uppercase text-white">
          Identity <span className="gold-gradient-text">Atlas</span>
        </h1>
        <span className="hidden sm:inline text-[9px] px-1.5 py-0.5 rounded border border-gold-500/20 bg-gold-950/15 text-gold-400 font-mono tracking-widest uppercase">
          v2.0
        </span>
      </div>

      {/* Center Search Input */}
      <div className="relative max-w-xs md:max-w-md w-full mx-4">
        <div className="flex items-center gap-2 bg-black/40 border border-white/5 focus-within:border-gold-500/30 rounded-xl px-3 py-1.5 transition-all">
          <Search className="w-4 h-4 text-zinc-500 shrink-0" />
          <input
            type="text"
            placeholder="Search nodes (e.g. Inception, Daft Punk)..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            className="w-full bg-transparent border-none text-xs text-white focus:outline-none placeholder-zinc-600"
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery("");
                setIsOpen(false);
              }}
              className="text-zinc-500 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Autocomplete Dropdown */}
        {isOpen && filteredInterests.length > 0 && (
          <div className="absolute top-11 left-0 right-0 max-h-60 overflow-y-auto rounded-xl border border-gold-500/20 bg-black/95 backdrop-blur-md shadow-2xl z-30 py-1.5 no-scrollbar">
            {filteredInterests.map((interest) => (
              <button
                key={interest.id}
                onClick={() => {
                  setSelectedClusterId(null);
                  setSelectedNodeId(interest.id);
                  setSearchQuery(interest.name);
                  setIsOpen(false);
                }}
                className="w-full text-left px-4 py-2 hover:bg-white/5 flex items-center justify-between text-xs text-white transition-all cursor-pointer"
              >
                <span className="font-medium truncate max-w-[200px]">{interest.name}</span>
                <span className="text-[8px] text-zinc-500 uppercase tracking-widest font-mono shrink-0">
                  {interest.type}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Session Controls */}
      <div className="flex items-center gap-2">
        {/* DNA Toggle */}
        <button
          onClick={() => setShowDNAPanel(!showDNAPanel)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs transition-all cursor-pointer font-medium ${
            showDNAPanel
              ? "bg-gold-500 text-black border-gold-500 shadow-lg"
              : "bg-white/5 border-white/5 text-zinc-400 hover:bg-gold-950/20 hover:border-gold-500/30 hover:text-gold-300"
          }`}
          title="Toggle DNA Profile"
        >
          <Dna className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">DNA</span>
        </button>

        {/* Timeline Toggle */}
        <button
          onClick={() => setShowTimeline(!showTimeline)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs transition-all cursor-pointer font-medium ${
            showTimeline
              ? "bg-gold-500 text-black border-gold-500 shadow-lg"
              : "bg-white/5 border-white/5 text-zinc-400 hover:bg-gold-950/20 hover:border-gold-500/30 hover:text-gold-300"
          }`}
          title="Toggle Evolution Timeline"
        >
          <Clock className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Timeline</span>
        </button>

        {/* Graph Lines Toggle */}
        <button
          onClick={() => {
            if (!showGraphLines && graphEdges.length === 0) {
              loadGraphData();
            }
            setShowGraphLines(!showGraphLines);
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs transition-all cursor-pointer font-medium ${
            showGraphLines
              ? "bg-gold-500 text-black border-gold-500 shadow-lg"
              : "bg-white/5 border-white/5 text-zinc-400 hover:bg-gold-950/20 hover:border-gold-500/30 hover:text-gold-300"
          }`}
          title="Toggle Semantic Graph Lines"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Graph</span>
        </button>

        {/* Chat Toggle */}
        <button
          onClick={() => setShowChatPanel(!showChatPanel)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs transition-all cursor-pointer font-medium ${
            showChatPanel
              ? "bg-gold-500 text-black border-gold-500 shadow-lg"
              : "bg-white/5 border-white/5 text-zinc-400 hover:bg-gold-950/20 hover:border-gold-500/30 hover:text-gold-300"
          }`}
          title="Chat with Atlas"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Chat</span>
        </button>

        {/* Learn Panel Toggle */}
        <button
          onClick={() => setShowLearnPanel(!showLearnPanel)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs transition-all cursor-pointer font-medium ${
            showLearnPanel
              ? "bg-gold-500 text-black border-gold-500 shadow-lg"
              : "bg-white/5 border-white/5 text-zinc-400 hover:bg-gold-950/20 hover:border-gold-500/30 hover:text-gold-300"
          }`}
          title="Toggle Learn Panel — understand the AI concepts behind your Atlas"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Learn</span>
        </button>

        <button
          onClick={logout}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/5 bg-white/5 hover:bg-red-950/20 hover:border-red-900/30 text-zinc-400 hover:text-red-400 text-xs transition-all cursor-pointer font-medium"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Log out</span>
        </button>
      </div>
    </div>
  );
}
