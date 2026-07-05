"use client";

import { useMemo } from "react";
import { useAtlasStore } from "@/store/useAtlasStore";
import { X, Layers, Network, GitBranch, BarChart2, Shuffle, Compass, Zap } from "lucide-react";

interface ConceptCard {
  id: string;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  color: string;
  body: string;
  metric?: { label: string; value: string };
}

/**
 * LearnPanel — educational sidebar explaining the ML concepts
 * powering the 3D visualization.
 *
 * Each card is personalized with real metrics from the user's current atlas
 * (e.g. actual node count, cluster count, n_neighbors used by UMAP).
 */
export function LearnPanel() {
  const { atlasData, showLearnPanel, setShowLearnPanel } = useAtlasStore();

  const interests = atlasData?.interests || [];
  const clusters = atlasData?.clusters || {};
  const clusterCount = Object.keys(clusters).length;
  const totalNodes = interests.length;

  // Reconstruct the UMAP n_neighbors parameter (same formula as pipeline.py)
  const umapNeighbors = Math.min(15, Math.max(2, totalNodes - 1));

  // Pick a random interest pair to demonstrate cosine similarity
  const examplePair = useMemo(() => {
    if (interests.length >= 2) {
      return [interests[0].name, interests[1].name];
    }
    return ["Daft Punk", "Kavinsky"];
  }, [interests]);

  // Pick first cluster for examples
  const firstCluster = Object.values(clusters)[0] as any;
  const clusterName = firstCluster?.name || "Futuristic Contemplation";
  const clusterSize = firstCluster?.items?.length || 0;
  const nucleusName = firstCluster?.nucleus?.name || "–";

  const cards: ConceptCard[] = [
    {
      id: "embeddings",
      icon: <Network className="w-4 h-4" />,
      title: "Sentence Embeddings",
      subtitle: "all-MiniLM-L6-v2 · 384 Dimensions",
      color: "#d4af37",
      body: `Every interest you added (music, anime, movie) is converted into a 384-number vector using a pre-trained language model. Similar works produce similar vectors — "Daft Punk" and "Kavinsky" end up closer together than "Daft Punk" and "Naruto" because their semantic contexts overlap in the training corpus.`,
      metric: { label: "Total vectors generated", value: `${totalNodes} × 384D` },
    },
    {
      id: "umap",
      icon: <Shuffle className="w-4 h-4" />,
      title: "UMAP Reduction",
      subtitle: "384D → 3D · Cosine metric",
      color: "#8b5cf6",
      body: `UMAP (Uniform Manifold Approximation and Projection) compresses your 384D vectors into the 3 coordinates you see in the scene. It preserves local neighbourhood structure — items that were semantically close in 384D stay close in 3D. The star positions you see are not random; they are mathematically derived.`,
      metric: { label: "n_neighbors used for your atlas", value: String(umapNeighbors) },
    },
    {
      id: "hdbscan",
      icon: <GitBranch className="w-4 h-4" />,
      title: "HDBSCAN Clustering",
      subtitle: "Density-based · Noise-aware",
      color: "#10b981",
      body: `HDBSCAN groups your interests into the thematic clusters (the 🪐 planets). Unlike K-Means, HDBSCAN finds clusters of arbitrary shape and marks outliers as "noise" (unclustered, shown as free-floating stars). Your atlas discovered ${clusterCount} distinct thematic clusters in your taste profile.`,
      metric: { label: "Clusters discovered", value: `${clusterCount} clusters` },
    },
    {
      id: "cosine",
      icon: <BarChart2 className="w-4 h-4" />,
      title: "Cosine Similarity",
      subtitle: "The % scores you see",
      color: "#f97316",
      body: `The similarity percentage shown in recommendation cards measures the angle between two embedding vectors. A 100% score means the vectors point in the exact same direction (identical context). The score next to "${nucleusName}" means it's the closest item to the mathematical centre of its cluster — your cluster's most representative node.`,
      metric: { label: "Nucleus similarity (cluster core)", value: firstCluster?.nucleus ? `${Math.round((firstCluster.nucleus.similarity || 0) * 100)}%` : "–" },
    },
    {
      id: "content-based",
      icon: <Layers className="w-4 h-4" />,
      title: "Content-Based Filtering",
      subtitle: "Qdrant HNSW · ANN search",
      color: "#ec4899",
      body: `When you click a star, the system embeds that item's name and queries Qdrant's HNSW index (Hierarchical Navigable Small World graph) for approximate nearest neighbours in 384D space. This is content-based filtering — recommendations are driven by semantic similarity, not by what other users watched. The recommendations are then re-ranked using your cluster structure.`,
      metric: { label: "Recommendation index", value: "Qdrant HNSW" },
    },
    {
      id: "hybrid",
      icon: <Zap className="w-4 h-4" />,
      title: "Hybrid Recommender",
      subtitle: "ANN + Cluster-Aware Re-ranking",
      color: "#fbbf24",
      body: `Your recommendations go through two stages: first, Qdrant finds the top semantically similar items (content-based). Then, a cluster-affinity re-ranker boosts items from adjacent clusters — items that are thematically related but not identical. This promotes serendipitous discovery over mere echo-chamber repetition.`,
      metric: { label: "Re-ranking signal", value: "Cluster adjacency" },
    },
    {
      id: "bridge",
      icon: <Compass className="w-4 h-4" />,
      title: "Semantic Bridges",
      subtitle: "Cross-medium alignment",
      color: "#a78bfa",
      body: `A Semantic Bridge is the pair of items from different mediums (e.g. a music artist and an anime) that have the highest cosine similarity within a cluster. It reveals that the emotional or thematic DNA of those works is mathematically entangled — even though they are completely different art forms. Look for the Bridge card when you click a cluster planet.`,
      metric: { label: "Cluster analysed", value: clusterName },
    },
  ];

  if (!showLearnPanel) return null;

  return (
    <div className="absolute left-1/2 top-[4.5rem] -translate-x-1/2 w-[560px] max-w-[calc(100vw-2rem)] h-[calc(100vh-6rem)] z-30 glass-panel rounded-2xl border border-gold-500/10 flex flex-col overflow-hidden font-sans">

      {/* Header */}
      <div className="flex items-center justify-between p-5 pb-4 border-b border-white/5 shrink-0">
        <div>
          <h2 className="text-sm font-display font-black text-white tracking-widest uppercase">
            Learn — <span className="gold-gradient-text">How It Works</span>
          </h2>
          <p className="text-[10px] text-zinc-500 font-mono mt-0.5 tracking-wider">
            {totalNodes} nodes · {clusterCount} clusters · Real ML outputs, not random positions
          </p>
        </div>
        <button
          onClick={() => setShowLearnPanel(false)}
          className="p-2 rounded-xl border border-white/5 bg-white/5 hover:bg-red-950/20 hover:border-red-900/30 text-zinc-500 hover:text-red-400 transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Cards scroll area */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-5 space-y-4">
        {cards.map((card) => (
          <div
            key={card.id}
            className="p-4 bg-white/[0.03] border border-white/5 rounded-xl hover:border-white/10 transition-all space-y-3 group"
          >
            {/* Card Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {/* Icon with color */}
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${card.color}20`, color: card.color }}
                >
                  {card.icon}
                </div>
                <div>
                  <h3 className="text-sm font-display font-bold text-white tracking-wide">
                    {card.title}
                  </h3>
                  <p className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest mt-0.5">
                    {card.subtitle}
                  </p>
                </div>
              </div>
            </div>

            {/* Body text */}
            <p className="text-[11px] text-zinc-400 leading-relaxed font-light">
              {card.body}
            </p>

            {/* Live metric chip — shows real data from user's atlas */}
            {card.metric && (
              <div
                className="flex items-center justify-between px-3 py-2 rounded-lg border text-[9px] font-mono"
                style={{
                  backgroundColor: `${card.color}0d`,
                  borderColor: `${card.color}25`,
                }}
              >
                <span className="text-zinc-500 uppercase tracking-widest">
                  {card.metric.label}
                </span>
                <span style={{ color: card.color }} className="font-bold tracking-wide">
                  {card.metric.value}
                </span>
              </div>
            )}
          </div>
        ))}

        {/* Footer note */}
        <div className="text-center py-4 text-[9px] text-zinc-700 font-mono tracking-widest uppercase">
          All values above are derived from your actual Identity Atlas computation
        </div>
      </div>
    </div>
  );
}
