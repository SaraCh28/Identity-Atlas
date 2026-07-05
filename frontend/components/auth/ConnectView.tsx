"use client";

import { useEffect, useState } from "react";
import { useAtlasStore } from "@/store/useAtlasStore";
import { ingestApi } from "@/lib/api";
import { Music, Tv, Film, Compass, Sparkles, Loader2, LogOut } from "lucide-react";

export function ConnectView() {
  const {
    spotifyArtists,
    anilistUsername,
    letterboxdUsername,
    setSpotifyArtists,
    setAnilistUsername,
    setLetterboxdUsername,
    generateAtlas,
    loadPresetProfile,
    logout
  } = useAtlasStore();

  const [artistInput, setArtistInput] = useState("");
  const [presets, setPresets] = useState<any[]>([]);
  const [presetsLoading, setPresetsLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    // Fetch presets from backend on mount
    const fetchPresets = async () => {
      setPresetsLoading(true);
      try {
        const response = await ingestApi.getSpotifyPresets();
        setPresets(response.categories || []);
      } catch (err) {
        console.error("Failed to load presets:", err);
      } finally {
        setPresetsLoading(false);
      }
    };
    fetchPresets();
  }, []);

  // Update artistInput when spotifyArtists array changes in the store
  useEffect(() => {
    if (spotifyArtists.length > 0) {
      setArtistInput(spotifyArtists.join(", "));
    } else {
      setArtistInput("");
    }
  }, [spotifyArtists]);

  const handleApplyPreset = (artists: string[]) => {
    setSpotifyArtists(artists);
  };

  const handleApplyPresetProfile = async (type: "cyberpunk" | "indie" | "fantasy") => {
    setGenerating(true);
    try {
      await loadPresetProfile(type);
      // Give store a millisecond to apply, then generate
      setTimeout(async () => {
        await generateAtlas();
        setGenerating(false);
      }, 100);
    } catch (err) {
      setGenerating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Parse artists input
    const parsedArtists = artistInput
      .split(",")
      .map((a) => a.trim())
      .filter((a) => a.length > 0);

    if (parsedArtists.length === 0 && !anilistUsername.trim() && !letterboxdUsername.trim()) {
      alert("Please provide at least one connection input (Spotify, AniList, or Letterboxd) to map.");
      return;
    }

    setSpotifyArtists(parsedArtists);
    setGenerating(true);
    try {
      await generateAtlas();
    } catch (err) {
      // Error handled by store
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#030303] text-zinc-100 flex flex-col justify-center items-center py-12 px-4 relative overflow-hidden">
      
      {/* Background neon glows */}
      <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full bg-gold-900/5 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 rounded-full bg-amber-500/5 blur-3xl pointer-events-none" />

      {/* Main Container */}
      <div className="max-w-2xl w-full glass-panel border-gold-500/10 rounded-3xl p-6 md:p-8 relative">
        
        {/* Header bar inside Card */}
        <div className="flex justify-between items-center mb-8 pb-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-gold-400" />
            <h3 className="text-sm font-display font-black tracking-widest uppercase text-white">
              Connect Taste Coordinates
            </h3>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-1 text-[10px] text-zinc-500 hover:text-white uppercase font-mono tracking-widest cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>

        {/* 1-Click Simulated Preset Profiles */}
        <div className="mb-8 bg-gold-950/10 border border-gold-500/10 rounded-2xl p-4">
          <h4 className="text-[10px] text-gold-300 font-display font-semibold tracking-widest uppercase mb-3 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-gold-400" />
            Instant Demo Profiles
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={() => handleApplyPresetProfile("cyberpunk")}
              disabled={generating}
              className="px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/5 hover:border-gold-500/20 rounded-xl text-center text-xs transition-all cursor-pointer disabled:opacity-40"
            >
              <span className="block font-bold text-white">Cyberpunk Synth</span>
              <span className="text-[9px] text-zinc-500 font-mono mt-0.5 block">Daft Punk • Kavinsky • Justice</span>
            </button>
            <button
              onClick={() => handleApplyPresetProfile("indie")}
              disabled={generating}
              className="px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/5 hover:border-gold-500/20 rounded-xl text-center text-xs transition-all cursor-pointer disabled:opacity-40"
            >
              <span className="block font-bold text-white">Indie Cinephile</span>
              <span className="text-[9px] text-zinc-500 font-mono mt-0.5 block">Tame Impala • Radiohead • Strokes</span>
            </button>
            <button
              onClick={() => handleApplyPresetProfile("fantasy")}
              disabled={generating}
              className="px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/5 hover:border-gold-500/20 rounded-xl text-center text-xs transition-all cursor-pointer disabled:opacity-40"
            >
              <span className="block font-bold text-white">Epic Hip-Hop</span>
              <span className="text-[9px] text-zinc-500 font-mono mt-0.5 block">Kendrick • Travis • Frank Ocean</span>
            </button>
          </div>
        </div>

        {/* Custom Taste Connect Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Spotify Connector */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-gold-400">
              <Music className="w-4 h-4 shrink-0" />
              <label className="text-[10px] uppercase font-display font-semibold tracking-widest">
                Spotify Artists (Mock)
              </label>
            </div>
            <textarea
              rows={2}
              value={artistInput}
              onChange={(e) => setArtistInput(e.target.value)}
              placeholder="Enter comma-separated music artists (e.g. Taylor Swift, Radiohead, SZA)"
              className="w-full bg-black/40 border border-white/5 focus:border-gold-500/35 rounded-xl px-4 py-3 text-xs text-white placeholder-zinc-700 outline-none transition-all resize-none"
            />
            
            {/* Spotify Category Presets */}
            {presets.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {presets.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleApplyPreset(cat.artists)}
                    className="text-[9px] px-2 py-1 rounded bg-white/5 hover:bg-gold-500/10 border border-white/5 hover:border-gold-500/20 text-zinc-400 hover:text-gold-300 transition-all cursor-pointer"
                  >
                    + {cat.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* AniList Username */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-purple-400">
                <Tv className="w-4 h-4 shrink-0" />
                <label className="text-[10px] uppercase font-display font-semibold tracking-widest">
                  AniList Username (Live)
                </label>
              </div>
              <input
                type="text"
                value={anilistUsername}
                onChange={(e) => setAnilistUsername(e.target.value)}
                placeholder="Enter public AniList name"
                className="w-full bg-black/40 border border-white/5 focus:border-gold-500/35 rounded-xl px-4 py-3 text-xs text-white placeholder-zinc-700 outline-none transition-all"
              />
            </div>

            {/* Letterboxd Username */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-emerald-400">
                <Film className="w-4 h-4 shrink-0" />
                <label className="text-[10px] uppercase font-display font-semibold tracking-widest">
                  Letterboxd Username (Live)
                </label>
              </div>
              <input
                type="text"
                value={letterboxdUsername}
                onChange={(e) => setLetterboxdUsername(e.target.value)}
                placeholder="Enter public Letterboxd name"
                className="w-full bg-black/40 border border-white/5 focus:border-gold-500/35 rounded-xl px-4 py-3 text-xs text-white placeholder-zinc-700 outline-none transition-all"
              />
            </div>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={generating}
              className="w-full h-12 bg-gold-500 hover:bg-gold-400 disabled:bg-gold-800 disabled:opacity-40 text-black font-display font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-gold-500/10 cursor-pointer flex items-center justify-center gap-2"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Compute Identity Cosmos"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
