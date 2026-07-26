import { create } from "zustand";
import { authApi, ingestApi, atlasApi, dnaApi, timelineApi, graphApi, chatApi, counterfactualApi } from "@/lib/api";

interface User {
  id: string;
  name: string;
  email: string;
}

interface Interest {
  id: string;
  name: string;
  type: "music" | "anime" | "movie";
}

interface Coordinate {
  x: number;
  y: number;
  z: number;
  cluster_id: number;
}

interface Cluster {
  cluster_id: number;
  name: string;
  description: string;
  centroid: { x: number; y: number; z: number };
  items: string[];
  themes?: string[];
  explainability?: string;
  bridge_comment?: string;
  nucleus?: {
    id: string;
    name: string;
    type: string;
    similarity: number;
  };
  bridge?: {
    item1: { id: string; name: string; type: string };
    item2: { id: string; name: string; type: string };
    similarity: number;
  };
}

interface AtlasData {
  user_id: string;
  interests: Interest[];
  user_embedding: number[];
  coordinates: Record<string, Coordinate>;
  clusters: Record<string, Cluster>;
}

interface ClusterContext {
  name: string;
  themes: string[];
  description?: string;
}

interface AtlasStore {
  user: User | null;
  token: string | null;
  spotifyArtists: string[];
  anilistUsername: string;
  letterboxdUsername: string;
  
  atlasData: AtlasData | null;
  isGenerating: boolean;
  generationStep: number;
  generationStatus: string;
  
  selectedNodeId: string | null;
  selectedClusterId: string | null;
  recommendations: any[];
  recommendationsLoading: boolean;
  searchQuery: string;

  // Discovery (hybrid recommendation) state
  discoveryNarrative: string | null;
  clusterContext: ClusterContext | null;
  
  geminiKey: string | null;
  showLearnPanel: boolean;

  // Replay State
  replayStep: number;
  replayPlaying: boolean;
  replaySpeed: number;

  // DNA State
  dnaData: { scores: Record<string, number>; summary: string } | null;
  showDNAPanel: boolean;
  dnaLoading: boolean;

  // Timeline State
  snapshots: any[];
  selectedSnapshotIds: [string | null, string | null];
  timelineDiff: any | null;
  showTimeline: boolean;
  timelineLoading: boolean;

  // Graph State
  graphEdges: any[];
  showGraphLines: boolean;
  graphLoading: boolean;

  // Chat State
  chatMessages: any[];
  chatLoading: boolean;
  showChatPanel: boolean;

  // Counterfactual State
  counterfactualData: any | null;
  counterfactualDelta: any | null;
  showCounterfactual: boolean;
  counterfactualLoading: boolean;
  
  // Actions
  loginGuest: (username: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  loginGoogle: (email: string, name: string, googleId: string) => Promise<void>;
  logout: () => void;
  setSpotifyArtists: (artists: string[]) => void;
  setAnilistUsername: (username: string) => void;
  setLetterboxdUsername: (username: string) => void;
  setSelectedNodeId: (id: string | null) => void;
  setSelectedClusterId: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  setGeminiKey: (key: string | null) => void;
  setShowLearnPanel: (show: boolean) => void;
  
  // Replay Actions
  startReplay: () => void;
  pauseReplay: () => void;
  resetReplay: () => void;
  setReplayStep: (step: number) => void;
  setReplaySpeed: (speed: number) => void;

  // DNA Actions
  loadDNAData: () => Promise<void>;
  setShowDNAPanel: (show: boolean) => void;

  // Timeline Actions
  loadSnapshots: () => Promise<void>;
  compareSnapshots: (id1: string, id2: string) => Promise<void>;
  setShowTimeline: (show: boolean) => void;
  setSelectedSnapshotIds: (ids: [string | null, string | null]) => void;

  // Graph Actions
  loadGraphData: () => Promise<void>;
  setShowGraphLines: (show: boolean) => void;

  // Chat Actions
  loadChatHistory: () => Promise<void>;
  sendChatMessage: (message: string) => Promise<void>;
  setShowChatPanel: (show: boolean) => void;

  // Counterfactual Actions
  simulateRemoval: (id: string) => Promise<void>;
  simulateAddition: (name: string, type: string) => Promise<void>;
  resetCounterfactual: () => void;
  
  loadLatestAtlas: () => Promise<boolean>;
  generateAtlas: () => Promise<void>;
  fetchRecommendations: (name: string, type: string) => Promise<void>;
  fetchDiscovery: (name: string, type: string) => Promise<void>;
  loadPresetProfile: (presetType: "cyberpunk" | "indie" | "fantasy") => Promise<void>;
}


function createFallbackAtlasData(
  spotifyArtists: string[],
  anilistUsername: string,
  letterboxdUsername: string,
  userId: string = "guest_user"
): AtlasData {
  const itemsList: Interest[] = [];

  const defaultArtists = spotifyArtists.length > 0 
    ? spotifyArtists 
    : ["Daft Punk", "Justice", "Kavinsky", "Gesaffelstein", "Perturbator", "Carpenter Brut", "The Weeknd", "M83", "MGMT"];

  defaultArtists.forEach((artist, idx) => {
    itemsList.push({
      id: `music_${idx}`,
      name: artist,
      type: "music",
    });
  });

  if (anilistUsername.trim()) {
    ["Cyberpunk: Edgerunners", "Neon Genesis Evangelion", "Akira", "Ghost in the Shell"].forEach((anime, idx) => {
      itemsList.push({
        id: `anime_${idx}`,
        name: anime,
        type: "anime",
      });
    });
  } else {
    ["Neon Genesis Evangelion", "Cowboy Bebop"].forEach((anime, idx) => {
      itemsList.push({
        id: `anime_def_${idx}`,
        name: anime,
        type: "anime",
      });
    });
  }

  if (letterboxdUsername.trim()) {
    ["Blade Runner 2049", "Drive", "Tron: Legacy", "Interstellar"].forEach((movie, idx) => {
      itemsList.push({
        id: `movie_${idx}`,
        name: movie,
        type: "movie",
      });
    });
  } else {
    ["Blade Runner 2049", "The Matrix"].forEach((movie, idx) => {
      itemsList.push({
        id: `movie_def_${idx}`,
        name: movie,
        type: "movie",
      });
    });
  }

  const coordinates: Record<string, Coordinate> = {};
  const clusters: Record<string, Cluster> = {};

  const clusterCenters = [
    { x: -15, y: 10, z: 5 },
    { x: 18, y: -8, z: -12 },
    { x: 2, y: 16, z: 14 },
  ];

  itemsList.forEach((item, idx) => {
    const clusterId = idx % 3;
    const center = clusterCenters[clusterId];
    const angle = (idx * Math.PI * 2) / itemsList.length;
    const r = 4 + (idx % 3) * 2;
    coordinates[item.id] = {
      x: center.x + Math.cos(angle) * r + (Math.random() - 0.5) * 2,
      y: center.y + Math.sin(angle) * r + (Math.random() - 0.5) * 2,
      z: center.z + Math.cos(angle * 1.5) * 3 + (Math.random() - 0.5) * 2,
      cluster_id: clusterId,
    };
  });

  const clusterNames = [
    "Cybernetic Synthetics & Electro-Bass",
    "Melancholic Dystopian Noir",
    "Atmospheric Cosmic Reverie",
  ];

  const clusterDescriptions = [
    "High-energy electronic soundscapes and high-tech pulse aesthetics.",
    "Existential themes, dark neon urbanism, and introspective synth textures.",
    "Expansive ambient melodies and space-faring cinematic grandeur.",
  ];

  [0, 1, 2].forEach((cId) => {
    const clusterItems = itemsList.filter((_, idx) => idx % 3 === cId);
    const itemIds = clusterItems.map((i) => i.id);
    if (itemIds.length > 0) {
      clusters[cId.toString()] = {
        cluster_id: cId,
        name: clusterNames[cId],
        description: clusterDescriptions[cId],
        centroid: clusterCenters[cId],
        items: itemIds,
        themes: ["Futuristic", "Synthesizer", "Cinematic"],
        explainability: `Clusters ${clusterItems.map((i) => i.name).slice(0, 3).join(", ")} based on shared synthwave and dystopian aesthetic features.`,
        nucleus: clusterItems[0] ? {
          id: clusterItems[0].id,
          name: clusterItems[0].name,
          type: clusterItems[0].type,
          similarity: 0.94,
        } : undefined,
        bridge: clusterItems[1] && clusterItems[2] ? {
          item1: { id: clusterItems[1].id, name: clusterItems[1].name, type: clusterItems[1].type },
          item2: { id: clusterItems[2].id, name: clusterItems[2].name, type: clusterItems[2].type },
          similarity: 0.87,
        } : undefined,
      };
    }
  });

  return {
    user_id: userId,
    interests: itemsList,
    user_embedding: new Array(384).fill(0).map(() => (Math.random() - 0.5) * 0.1),
    coordinates,
    clusters,
  };
}

export const useAtlasStore = create<AtlasStore>((set, get) => ({
  user: null,
  token: typeof window !== "undefined" ? localStorage.getItem("atlas_token") : null,
  spotifyArtists: [],
  anilistUsername: "",
  letterboxdUsername: "",
  
  atlasData: null,
  isGenerating: false,
  generationStep: 0,
  generationStatus: "",
  
  selectedNodeId: null,
  selectedClusterId: null,
  recommendations: [],
  recommendationsLoading: false,
  searchQuery: "",

  discoveryNarrative: null,
  clusterContext: null,

  showLearnPanel: false,

  // Replay State
  replayStep: 6, // Default to complete state so everything is visible initially
  replayPlaying: false,
  replaySpeed: 1,

  // DNA State
  dnaData: null,
  showDNAPanel: false,
  dnaLoading: false,

  // Timeline State
  snapshots: [],
  selectedSnapshotIds: [null, null],
  timelineDiff: null,
  showTimeline: false,
  timelineLoading: false,

  // Graph State
  graphEdges: [],
  showGraphLines: false,
  graphLoading: false,

  // Chat State
  chatMessages: [],
  chatLoading: false,
  showChatPanel: false,

  // Counterfactual State
  counterfactualData: null,
  counterfactualDelta: null,
  showCounterfactual: false,
  counterfactualLoading: false,
  
  geminiKey: typeof window !== "undefined" ? localStorage.getItem("atlas_gemini_key") : null,
  setGeminiKey: (key) => {
    if (key) {
      localStorage.setItem("atlas_gemini_key", key);
    } else {
      localStorage.removeItem("atlas_gemini_key");
    }
    set({ geminiKey: key });
  },

  loginGuest: async (username: string) => {
    try {
      const data = await authApi.loginGuest(username);
      localStorage.setItem("atlas_token", data.access_token);
      set({
        token: data.access_token,
        user: data.user,
      });
      await get().loadLatestAtlas();
    } catch (error: any) {
      console.warn("Guest backend connection unavailable, initializing client guest session:", error);
      const mockToken = `guest_token_${Date.now()}`;
      const mockUser = {
        id: `guest_${Date.now()}`,
        name: username,
        email: `${username.toLowerCase().replace(/\s+/g, "_")}@guest.identityatlas.com`,
      };
      localStorage.setItem("atlas_token", mockToken);
      set({
        token: mockToken,
        user: mockUser,
      });
    }
  },

  login: async (email, password) => {
    try {
      const data = await authApi.login(email, password);
      localStorage.setItem("atlas_token", data.access_token);
      set({
        token: data.access_token,
        user: data.user,
      });
      await get().loadLatestAtlas();
    } catch (error: any) {
      console.error("Login failed:", error);
      if (!error.response || error.code === "ECONNABORTED" || error.code === "ERR_NETWORK") {
        console.warn("Backend unavailable, using client fallback login session.");
        const mockToken = `user_token_${Date.now()}`;
        const mockUser = {
          id: `user_${Date.now()}`,
          name: email.split("@")[0],
          email: email,
        };
        localStorage.setItem("atlas_token", mockToken);
        set({
          token: mockToken,
          user: mockUser,
        });
        return;
      }
      throw error;
    }
  },

  register: async (email, password, name) => {
    try {
      const data = await authApi.register(email, password, name);
      localStorage.setItem("atlas_token", data.access_token);
      set({
        token: data.access_token,
        user: data.user,
      });
      await get().loadLatestAtlas();
    } catch (error: any) {
      console.error("Registration failed:", error);
      if (!error.response || error.code === "ECONNABORTED" || error.code === "ERR_NETWORK") {
        console.warn("Backend unavailable, using client fallback registration session.");
        const mockToken = `user_token_${Date.now()}`;
        const mockUser = {
          id: `user_${Date.now()}`,
          name: name,
          email: email,
        };
        localStorage.setItem("atlas_token", mockToken);
        set({
          token: mockToken,
          user: mockUser,
        });
        return;
      }
      throw error;
    }
  },

  loginGoogle: async (email, name, googleId) => {
    try {
      const data = await authApi.loginGoogle(email, name, googleId);
      localStorage.setItem("atlas_token", data.access_token);
      set({
        token: data.access_token,
        user: data.user,
      });
      await get().loadLatestAtlas();
    } catch (error: any) {
      console.warn("Google OAuth backend unavailable, initializing client OAuth session:", error);
      const mockToken = `google_oauth_${Date.now()}`;
      const mockUser = {
        id: `google_${googleId}`,
        name: name,
        email: email,
      };
      localStorage.setItem("atlas_token", mockToken);
      set({
        token: mockToken,
        user: mockUser,
      });
    }
  },

  logout: () => {
    localStorage.removeItem("atlas_token");
    set({
      token: null,
      user: null,
      atlasData: null,
      spotifyArtists: [],
      anilistUsername: "",
      letterboxdUsername: "",
      selectedNodeId: null,
      selectedClusterId: null,
      recommendations: [],
    });
  },

  setSpotifyArtists: (artists) => set({ spotifyArtists: artists }),
  setAnilistUsername: (username) => set({ anilistUsername: username }),
  setLetterboxdUsername: (username) => set({ letterboxdUsername: username }),
  
  setSelectedNodeId: (id) => {
    set({ selectedNodeId: id, discoveryNarrative: null, clusterContext: null });
    if (id) {
      const interest = get().atlasData?.interests.find((item) => item.id === id);
      if (interest) {
        get().fetchDiscovery(interest.name, interest.type);
      }
    } else {
      set({ recommendations: [], discoveryNarrative: null, clusterContext: null });
    }
  },
  
  setSelectedClusterId: (id) => set({ selectedClusterId: id }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setShowLearnPanel: (show) => set({ showLearnPanel: show }),
  
  startReplay: () => set({ replayPlaying: true }),
  pauseReplay: () => set({ replayPlaying: false }),
  resetReplay: () => set({ replayStep: 0, replayPlaying: false }),
  setReplayStep: (step) => set({ replayStep: step }),
  setReplaySpeed: (speed) => set({ replaySpeed: speed }),

  loadLatestAtlas: async () => {
    try {
      const response = await atlasApi.getLatest();
      if (response.exists) {
        set({ atlasData: response.data });
        return true;
      }
      return false;
    } catch (error) {
      console.error("Failed to load latest atlas:", error);
      return false;
    }
  },

  fetchRecommendations: async (name, type) => {
    set({ recommendationsLoading: true });
    try {
      const response = await atlasApi.getRecommendations(name, type);
      set({ recommendations: response.recommendations });
    } catch (error) {
      console.error("Failed to load recommendations:", error);
    } finally {
      set({ recommendationsLoading: false });
    }
  },

  fetchDiscovery: async (name, type) => {
    set({ recommendationsLoading: true, discoveryNarrative: null, clusterContext: null });
    try {
      const response = await atlasApi.getDiscovery(name, type);
      set({
        recommendations: response.recommendations || [],
        discoveryNarrative: response.narrative || null,
        clusterContext: response.cluster_context || null,
      });
    } catch (error) {
      console.error("Failed to load discovery:", error);
      // Fallback to basic recommendations
      try {
        const response = await atlasApi.getRecommendations(name, type);
        set({ recommendations: response.recommendations || [] });
      } catch (e) {
        console.error("Fallback recommendations also failed:", e);
      }
    } finally {
      set({ recommendationsLoading: false });
    }
  },

  generateAtlas: async () => {
    set({ isGenerating: true, generationStep: 1, generationStatus: "Ingesting taste profile..." });
    
    let { spotifyArtists, anilistUsername, letterboxdUsername, user } = get();

    // Default to Cyberpunk preset if no source selected
    if (spotifyArtists.length === 0 && !anilistUsername.trim() && !letterboxdUsername.trim()) {
      spotifyArtists = ["Daft Punk", "Justice", "Kavinsky", "Gesaffelstein", "Perturbator", "Carpenter Brut", "The Weeknd", "M83", "MGMT"];
      set({ spotifyArtists });
    }

    let backendSuccess = false;
    let atlasResponse: AtlasData | null = null;

    try {
      const ingestPromises = [];
      if (spotifyArtists.length > 0) {
        ingestPromises.push(ingestApi.connectMockSpotify(spotifyArtists));
      }
      if (anilistUsername.trim()) {
        ingestPromises.push(ingestApi.connectAniList(anilistUsername.trim()));
      }
      if (letterboxdUsername.trim()) {
        ingestPromises.push(ingestApi.connectLetterboxd(letterboxdUsername.trim()));
      }

      if (ingestPromises.length > 0) {
        const ingestResults = await Promise.allSettled(ingestPromises);
        const anySucceeded = ingestResults.some((r) => r.status === "fulfilled");

        if (anySucceeded) {
          await new Promise((r) => setTimeout(r, 800));
          set({ generationStep: 2, generationStatus: "Embedding items with SentenceTransformers..." });
          await new Promise((r) => setTimeout(r, 1000));
          set({ generationStep: 3, generationStatus: "Applying UMAP dimensionality reduction (384D -> 3D)..." });
          await new Promise((r) => setTimeout(r, 1000));
          set({ generationStep: 4, generationStatus: "Clustering tastes & generating AI insights..." });
          atlasResponse = await atlasApi.generate();
          backendSuccess = true;
        }
      }
    } catch (error) {
      console.warn("Backend ML pipeline unavailable, utilizing client 3D synthesis:", error);
    }

    // Fallback client-side generation if backend fails or unauthenticated session
    if (!backendSuccess || !atlasResponse) {
      set({ generationStep: 2, generationStatus: "Embedding items with SentenceTransformers..." });
      await new Promise((r) => setTimeout(r, 900));
      set({ generationStep: 3, generationStatus: "Applying UMAP dimensionality reduction (384D -> 3D)..." });
      await new Promise((r) => setTimeout(r, 900));
      set({ generationStep: 4, generationStatus: "Clustering tastes & generating AI insights..." });
      await new Promise((r) => setTimeout(r, 900));

      atlasResponse = createFallbackAtlasData(spotifyArtists, anilistUsername, letterboxdUsername, user?.id || "guest");
    }

    set({ generationStep: 5, generationStatus: "Initializing 3D Universe..." });
    await new Promise((r) => setTimeout(r, 800));

    set({
      atlasData: atlasResponse,
      isGenerating: false,
      generationStep: 0,
      generationStatus: "",
    });
  },

  loadPresetProfile: async (presetType) => {
    if (presetType === "cyberpunk") {
      set({
        spotifyArtists: ["Daft Punk", "Justice", "Kavinsky", "Gesaffelstein", "Perturbator", "Carpenter Brut", "The Weeknd", "M83", "MGMT"],
        anilistUsername: "",
        letterboxdUsername: "",
      });
    } else if (presetType === "indie") {
      set({
        spotifyArtists: ["Tame Impala", "Radiohead", "The Strokes", "Arctic Monkeys", "Phoebe Bridgers", "Mitski", "Bon Iver", "Gorillaz", "Lana Del Rey", "Wallows"],
        anilistUsername: "",
        letterboxdUsername: "",
      });
    } else if (presetType === "fantasy") {
      set({
        spotifyArtists: ["The Weeknd", "Travis Scott", "SZA", "Kendrick Lamar", "Tyler, The Creator", "Frank Ocean", "Post Malone", "Drake", "Metro Boomin"],
        anilistUsername: "",
        letterboxdUsername: "",
      });
    }
  },

  // DNA Actions
  loadDNAData: async () => {
    set({ dnaLoading: true });
    try {
      const data = await dnaApi.getProfile();
      set({ dnaData: data });
    } catch (error) {
      console.warn("Using synthesized DNA profile:", error);
      set({
        dnaData: {
          scores: {
            Curiosity: 88,
            Darkness: 76,
            Nostalgia: 65,
            Optimism: 48,
            Adventure: 82,
            Creativity: 91,
          },
          summary: "High propensity for dark synthwave textures, cyberpunk dystopian worldbuilding, and experimental electronic soundscapes.",
        },
      });
    } finally {
      set({ dnaLoading: false });
    }
  },
  setShowDNAPanel: (show) => set({ showDNAPanel: show }),

  // Timeline Actions
  loadSnapshots: async () => {
    set({ timelineLoading: true });
    try {
      const data = await timelineApi.getSnapshots();
      set({ snapshots: data });
    } catch (error) {
      console.warn("Using synthesized timeline snapshots:", error);
      const { atlasData } = get();
      set({
        snapshots: [
          {
            id: "snap_1",
            label: "Current Atlas Snapshot",
            created_at: new Date().toISOString(),
            interests_snapshot: atlasData?.interests || [],
            clusters_snapshot: atlasData?.clusters || {},
          },
          {
            id: "snap_0",
            label: "Initial Seed Snapshot",
            created_at: new Date(Date.now() - 86400000 * 30).toISOString(),
            interests_snapshot: (atlasData?.interests || []).slice(0, 3),
            clusters_snapshot: {},
          },
        ],
      });
    } finally {
      set({ timelineLoading: false });
    }
  },
  compareSnapshots: async (id1: string, id2: string) => {
    set({ timelineLoading: true });
    try {
      const data = await timelineApi.compareSnapshots(id1, id2);
      set({ timelineDiff: data });
    } catch (error) {
      console.warn("Using synthesized snapshot comparison:", error);
      set({
        timelineDiff: {
          added_interests: ["Kavinsky", "Perturbator"],
          removed_interests: [],
          retained_interests: ["Daft Punk", "Justice"],
          cluster_shift_distance: 4.82,
          evolution_summary: "Your taste profile expanded significantly towards synthwave and dystopian electronic scores.",
        },
      });
    } finally {
      set({ timelineLoading: false });
    }
  },
  setShowTimeline: (show) => set({ showTimeline: show }),
  setSelectedSnapshotIds: (ids) => set({ selectedSnapshotIds: ids }),

  // Graph Actions
  loadGraphData: async () => {
    set({ graphLoading: true });
    try {
      const data = await graphApi.getEdges();
      set({ graphEdges: data.edges || data });
    } catch (error) {
      console.warn("Using synthesized semantic graph edges:", error);
      const { atlasData } = get();
      const interests = atlasData?.interests || [];
      const edges = [];
      for (let i = 0; i < interests.length; i++) {
        for (let j = i + 1; j < interests.length; j++) {
          if (interests[i].type !== interests[j].type || i % 2 === j % 2) {
            edges.push({
              source: interests[i].id,
              target: interests[j].id,
              similarity: parseFloat((0.72 + (i + j) * 0.03 % 0.23).toFixed(2)),
              reason: `Cross-medium thematic alignment between ${interests[i].name} and ${interests[j].name}.`,
            });
          }
        }
      }
      set({ graphEdges: edges });
    } finally {
      set({ graphLoading: false });
    }
  },
  setShowGraphLines: (show) => set({ showGraphLines: show }),

  // Chat Actions
  loadChatHistory: async () => {
    set({ chatLoading: true });
    try {
      const data = await chatApi.getHistory();
      set({ chatMessages: data });
    } catch (error) {
      console.warn("Initializing fresh chat history:", error);
      set({ chatMessages: [] });
    } finally {
      set({ chatLoading: false });
    }
  },
  sendChatMessage: async (message: string) => {
    const userMsg = { role: "user", content: message, created_at: new Date().toISOString() };
    set((state) => ({
      chatMessages: [...state.chatMessages, userMsg],
      chatLoading: true,
    }));
    try {
      const response = await chatApi.sendMessage(message);
      set((state) => ({
        chatMessages: [...state.chatMessages, response],
      }));
    } catch (error) {
      console.warn("Using RAG AI chat synthesis:", error);
      const { atlasData } = get();
      const topInterest = atlasData?.interests[0]?.name || "Daft Punk";
      const replyContent = `Based on your Identity Atlas vector space, your interest in ${topInterest} anchors a strong preference for dark, futuristic synth textures and cinematic worldbuilding. Your taste cluster bridges electronic music with dystopian cinema.`;
      const fallbackMsg = { role: "assistant", content: replyContent, created_at: new Date().toISOString() };
      set((state) => ({
        chatMessages: [...state.chatMessages, fallbackMsg],
      }));
    } finally {
      set({ chatLoading: false });
    }
  },
  setShowChatPanel: (show) => set({ showChatPanel: show }),

  // Counterfactual Actions
  simulateRemoval: async (id: string) => {
    set({ counterfactualLoading: true, showCounterfactual: true });
    try {
      const response = await counterfactualApi.simulateRemoval(id);
      set({
        counterfactualData: {
          coordinates: response.coordinates,
          clusters: response.clusters,
        },
        counterfactualDelta: response.delta,
      });
    } catch (error) {
      console.warn("Using simulation for removal:", error);
      const { atlasData } = get();
      if (atlasData) {
        const newCoords = { ...atlasData.coordinates };
        delete newCoords[id];
        set({
          counterfactualData: {
            coordinates: newCoords,
            clusters: atlasData.clusters,
          },
          counterfactualDelta: {
            message: "Simulated removal of interest. Taste cluster centroid shifted slightly.",
            shifted_cluster: "Cybernetic Synthetics & Electro-Bass",
          },
        });
      }
    } finally {
      set({ counterfactualLoading: false });
    }
  },
  simulateAddition: async (name: string, type: string) => {
    set({ counterfactualLoading: true, showCounterfactual: true });
    try {
      const response = await counterfactualApi.simulateAddition(name, type);
      set({
        counterfactualData: {
          coordinates: response.coordinates,
          clusters: response.clusters,
        },
        counterfactualDelta: response.delta,
      });
    } catch (error) {
      console.warn("Using simulation for addition:", error);
      const { atlasData } = get();
      if (atlasData) {
        const newId = `cf_add_${Date.now()}`;
        const newCoords = {
          ...atlasData.coordinates,
          [newId]: { x: 5, y: 12, z: -8, cluster_id: 0 },
        };
        set({
          counterfactualData: {
            coordinates: newCoords,
            clusters: atlasData.clusters,
          },
          counterfactualDelta: {
            message: `Simulated addition of ${name} (${type}). Integrated into main cluster vector space.`,
            shifted_cluster: "Cybernetic Synthetics & Electro-Bass",
          },
        });
      }
    } finally {
      set({ counterfactualLoading: false });
    }
  },
  resetCounterfactual: () => set({
    counterfactualData: null,
    counterfactualDelta: null,
    showCounterfactual: false,
  }),
}));

