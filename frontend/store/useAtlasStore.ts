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
    
    try {
      // 1. Submit Tastes to Backend
      const { spotifyArtists, anilistUsername, letterboxdUsername } = get();
      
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
      
      if (ingestPromises.length === 0) {
        throw new Error("Please connect at least one source (Spotify artists, AniList, or Letterboxd) before generating!");
      }
      
      // Run all ingest connections in parallel — use allSettled so one failure (e.g. bad Letterboxd username)
      // doesn't block the others from succeeding.
      const ingestResults = await Promise.allSettled(ingestPromises);
      
      // Check if ALL sources failed
      const allFailed = ingestResults.every((r) => r.status === "rejected");
      if (allFailed) {
        const firstError = ingestResults[0] as PromiseRejectedResult;
        throw new Error(
          firstError.reason?.response?.data?.detail ||
          "All taste sources failed to connect. Please check your usernames."
        );
      }
      
      // Warn about partial failures
      const failed = ingestResults.filter((r) => r.status === "rejected");
      if (failed.length > 0) {
        console.warn(`${failed.length} source(s) failed to connect, continuing with available data.`);
      }
      
      // Artificial delay for futuristic visualization
      await new Promise((r) => setTimeout(r, 1000));
      
      // 2. Generate embeddings
      set({ generationStep: 2, generationStatus: "Embedding items with SentenceTransformers..." });
      await new Promise((r) => setTimeout(r, 1200));
      
      // 3. Project to 3D
      set({ generationStep: 3, generationStatus: "Applying UMAP dimensionality reduction (384D -> 3D)..." });
      await new Promise((r) => setTimeout(r, 1200));
      
      // 4. Clustering & Insights
      set({ generationStep: 4, generationStatus: "Clustering tastes & generating AI insights..." });
      const atlasResponse = await atlasApi.generate();
      
      // 5. Finished
      set({ generationStep: 5, generationStatus: "Initializing 3D Universe..." });
      await new Promise((r) => setTimeout(r, 800));
      
      set({
        atlasData: atlasResponse,
        isGenerating: false,
        generationStep: 0,
        generationStatus: "",
      });
    } catch (error: any) {
      console.error("Generation failed:", error);
      set({ isGenerating: false, generationStep: 0, generationStatus: "" });
      alert(error.response?.data?.detail || error.message || "Failed to generate Identity Atlas.");
    }
  },

  loadPresetProfile: async (presetType) => {
    // Presets use Spotify mock only — no AniList/Letterboxd to avoid external API failures.
    // Each preset populates a curated list of artists that go through the full ML embedding pipeline.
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
      console.error("Failed to load DNA data:", error);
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
      console.error("Failed to load snapshots:", error);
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
      console.error("Failed to compare snapshots:", error);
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
      console.error("Failed to load graph data:", error);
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
      console.error("Failed to load chat history:", error);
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
      console.error("Failed to send chat message:", error);
      const errMsg = { role: "assistant", content: "Error: Failed to get response. Please try again.", created_at: new Date().toISOString() };
      set((state) => ({
        chatMessages: [...state.chatMessages, errMsg],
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
      console.error("Failed to simulate removal:", error);
      alert("Failed to simulate removal. Please try again.");
      set({ showCounterfactual: false });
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
      console.error("Failed to simulate addition:", error);
      alert("Failed to simulate taste addition. Please try again.");
      set({ showCounterfactual: false });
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

