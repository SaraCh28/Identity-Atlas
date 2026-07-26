"use client";

import { useEffect } from "react";
import { useAtlasStore } from "@/store/useAtlasStore";
import { X, Dna, HelpCircle, Activity } from "lucide-react";

export function DNAPanel() {
  const { dnaData, showDNAPanel, setShowDNAPanel, loadDNAData, dnaLoading, atlasData } = useAtlasStore();

  useEffect(() => {
    if (showDNAPanel && !dnaData && atlasData) {
      loadDNAData();
    }
  }, [showDNAPanel, dnaData, loadDNAData, atlasData]);

  if (!showDNAPanel) return null;

  const scores = dnaData?.scores || {
    Curiosity: 50,
    Darkness: 50,
    Nostalgia: 50,
    Optimism: 50,
    Adventure: 50,
    Creativity: 50,
  };
  const summary = dnaData?.summary || "Analyzing your psychographic DNA profile...";

  // Radar Chart Calculations
  const width = 300;
  const height = 300;
  const cx = width / 2;
  const cy = height / 2;
  const rMax = 95;

  const dimensions = ["Curiosity", "Darkness", "Nostalgia", "Optimism", "Adventure", "Creativity"];
  const angles = dimensions.map((_, i) => (i * 2 * Math.PI) / dimensions.length - Math.PI / 2);

  // Generate background ring coordinates
  const levelRings = [20, 40, 60, 80, 100].map((level) => {
    const r = (level / 100) * rMax;
    const points = angles.map((angle) => {
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      return `${x},${y}`;
    }).join(" ");
    return { level, points };
  });

  // Generate web lines (spokes from center to corners)
  const spokes = angles.map((angle) => {
    const x = cx + rMax * Math.cos(angle);
    const y = cy + rMax * Math.sin(angle);
    return { x1: cx, y1: cy, x2: x, y2: y };
  });

  // Generate the active data polygon points
  const dataPoints = dimensions.map((dim, i) => {
    const score = scores[dim] ?? 50;
    const r = (score / 100) * rMax;
    const angle = angles[i];
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    return `${x},${y}`;
  }).join(" ");

  // Position labels around the radar chart
  const labelOffset = 22;
  const labels = dimensions.map((dim, i) => {
    const angle = angles[i];
    const x = cx + (rMax + labelOffset) * Math.cos(angle);
    const y = cy + (rMax + labelOffset) * Math.sin(angle);
    
    // Adjust text alignment based on position
    let textAnchor: "start" | "middle" | "end" = "middle";
    if (Math.cos(angle) > 0.1) textAnchor = "start";
    else if (Math.cos(angle) < -0.1) textAnchor = "end";

    let dy = "0.35em";
    if (Math.sin(angle) > 0.9) dy = "0.8em";
    else if (Math.sin(angle) < -0.9) dy = "-0.2em";

    return { name: dim, score: scores[dim] ?? 0, x, y, textAnchor, dy };
  });

  return (
    <div className="absolute left-1/2 top-[4.5rem] -translate-x-1/2 w-[560px] max-w-[calc(100vw-2rem)] h-[calc(100vh-6rem)] z-30 glass-panel rounded-2xl border border-gold-500/10 flex flex-col overflow-hidden font-sans">
      {/* Header */}
      <div className="flex items-center justify-between p-5 pb-4 border-b border-white/5 shrink-0">
        <div className="flex items-center gap-2">
          <Dna className="w-5 h-5 text-gold-400 animate-pulse" />
          <div>
            <h2 className="text-sm font-display font-black text-white tracking-widest uppercase">
              Psychographic <span className="gold-gradient-text">DNA</span>
            </h2>
            <p className="text-[10px] text-zinc-500 font-mono mt-0.5 tracking-wider">
              Cognitive breakdown of your cultural interest footprint
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowDNAPanel(false)}
          className="p-2 rounded-xl border border-white/5 bg-white/5 hover:bg-red-950/20 hover:border-red-900/30 text-zinc-500 hover:text-red-400 transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-5 flex flex-col items-center gap-6">
        {dnaLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 py-16">
            <Activity className="w-8 h-8 text-gold-500 animate-spin" />
            <span className="text-xs font-mono text-zinc-500 uppercase tracking-widest">
              Sequencing taste coordinates...
            </span>
          </div>
        ) : (
          <>
            {/* SVG Radar Chart */}
            <div className="relative w-[340px] h-[340px] flex items-center justify-center bg-white/[0.01] border border-white/5 rounded-2xl p-4 shadow-inner">
              <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} className="overflow-visible select-none">
                {/* Level rings */}
                {levelRings.map((ring) => (
                  <polygon
                    key={ring.level}
                    points={ring.points}
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.05)"
                    strokeWidth="1"
                  />
                ))}

                {/* Level Ring Text Indicators */}
                {[40, 80, 100].map((level) => {
                  const r = (level / 100) * rMax;
                  return (
                    <text
                      key={level}
                      x={cx + 3}
                      y={cy - r + 3}
                      fill="rgba(255, 255, 255, 0.15)"
                      fontSize="7"
                      fontFamily="monospace"
                    >
                      {level}
                    </text>
                  );
                })}

                {/* Spoke lines */}
                {spokes.map((spoke, idx) => (
                  <line
                    key={idx}
                    x1={spoke.x1}
                    y1={spoke.y1}
                    x2={spoke.x2}
                    y2={spoke.y2}
                    stroke="rgba(255, 255, 255, 0.05)"
                    strokeWidth="1"
                    strokeDasharray="2,2"
                  />
                ))}

                {/* Active Data Area Fill */}
                <polygon
                  points={dataPoints}
                  fill="rgba(212, 175, 55, 0.12)"
                  stroke="#d4af37"
                  strokeWidth="2"
                  className="transition-all duration-500 ease-in-out"
                />

                {/* Small circles for data points */}
                {dimensions.map((dim, i) => {
                  const score = scores[dim] ?? 50;
                  const r = (score / 100) * rMax;
                  const angle = angles[i];
                  const x = cx + r * Math.cos(angle);
                  const y = cy + r * Math.sin(angle);

                  return (
                    <circle
                      key={dim}
                      cx={x}
                      cy={y}
                      r="4"
                      className="fill-black stroke-[#d4af37] stroke-[2px] transition-all duration-500 ease-in-out"
                    />
                  );
                })}

                {/* Labels and values */}
                {labels.map((lbl) => (
                  <g key={lbl.name}>
                    <text
                      x={lbl.x}
                      y={lbl.y}
                      textAnchor={lbl.textAnchor}
                      dy={lbl.dy}
                      fill="#e4e4e7"
                      fontSize="9"
                      fontWeight="bold"
                      className="font-display tracking-wider uppercase"
                    >
                      {lbl.name}
                    </text>
                    <text
                      x={lbl.x}
                      y={lbl.y + 10}
                      textAnchor={lbl.textAnchor}
                      dy={lbl.dy}
                      fill="#d4af37"
                      fontSize="8"
                      fontFamily="monospace"
                    >
                      {lbl.score}%
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            {/* AI Personality Synthesis */}
            <div className="w-full bg-white/[0.02] border border-white/5 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                <HelpCircle className="w-4 h-4 text-gold-400" />
                <span className="text-[10px] font-display font-black text-white tracking-widest uppercase">
                  AI Personality Synthesis
                </span>
              </div>
              <p className="text-zinc-300 text-xs leading-relaxed font-light font-sans">
                {summary}
              </p>
            </div>

            {/* Explanations list */}
            <div className="w-full space-y-3">
              <h3 className="text-[10px] font-display font-black text-zinc-500 tracking-widest uppercase">
                Dimension Breakdown
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 bg-white/[0.01] border border-white/5 rounded-lg space-y-1">
                  <span className="text-[10px] font-bold text-white uppercase tracking-wider">Curiosity</span>
                  <p className="text-[10px] text-zinc-500 leading-normal">
                    Driven by interest type diversity and the presence of cross-medium semantic bridges in your clusters.
                  </p>
                </div>
                <div className="p-3 bg-white/[0.01] border border-white/5 rounded-lg space-y-1">
                  <span className="text-[10px] font-bold text-white uppercase tracking-wider">Darkness</span>
                  <p className="text-[10px] text-zinc-500 leading-normal">
                    Drawn to melancholic, existential, dystopian, and dark psychological themes in your library.
                  </p>
                </div>
                <div className="p-3 bg-white/[0.01] border border-white/5 rounded-lg space-y-1">
                  <span className="text-[10px] font-bold text-white uppercase tracking-wider">Nostalgia</span>
                  <p className="text-[10px] text-zinc-500 leading-normal">
                    Reflects appreciation for retro, synthwave, classical, and vintage works spanning past eras.
                  </p>
                </div>
                <div className="p-3 bg-white/[0.01] border border-white/5 rounded-lg space-y-1">
                  <span className="text-[10px] font-bold text-white uppercase tracking-wider">Optimism</span>
                  <p className="text-[10px] text-zinc-500 leading-normal">
                    Propensity toward hopeful, cheerful, wholesome, romantic, and lighthearted slice-of-life narratives.
                  </p>
                </div>
                <div className="p-3 bg-white/[0.01] border border-white/5 rounded-lg space-y-1">
                  <span className="text-[10px] font-bold text-white uppercase tracking-wider">Adventure</span>
                  <p className="text-[10px] text-zinc-500 leading-normal">
                    Affinity for epic journeys, high stakes fantasy questing, action-oriented sagas, and space exploration.
                  </p>
                </div>
                <div className="p-3 bg-white/[0.01] border border-white/5 rounded-lg space-y-1">
                  <span className="text-[10px] font-bold text-white uppercase tracking-wider">Creativity</span>
                  <p className="text-[10px] text-zinc-500 leading-normal">
                    Preference for progressive, experimental, electronic, avant-garde, and abstract artistic textures.
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
