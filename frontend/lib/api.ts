import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Interceptor to inject bearer token and Gemini API key
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("atlas_token");
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const geminiKey = localStorage.getItem("atlas_gemini_key");
    if (geminiKey && config.headers) {
      config.headers["X-Gemini-Key"] = geminiKey;
    }
  }
  return config;
});

export const authApi = {
  loginGuest: async (username: string) => {
    const response = await api.post("/api/auth/guest", { username });
    return response.data;
  },
  
  login: async (email: string, password: string) => {
    const response = await api.post("/api/auth/login", { email, password });
    return response.data;
  },

  register: async (email: string, password: string, name: string) => {
    const response = await api.post("/api/auth/register", { email, password, name });
    return response.data;
  },

  loginGoogle: async (email: string, name: string, googleId: string) => {
    const response = await api.post("/api/auth/google", { email, name, google_id: googleId });
    return response.data;
  },
  
  getMe: async () => {
    const response = await api.get("/api/auth/me");
    return response.data;
  },
};

export const ingestApi = {
  getSpotifyPresets: async () => {
    const response = await api.get("/api/ingest/spotify/presets");
    return response.data;
  },
  
  connectMockSpotify: async (artists: string[]) => {
    const response = await api.post("/api/ingest/spotify/mock", { artists });
    return response.data;
  },
  
  connectAniList: async (username: string) => {
    const response = await api.post("/api/ingest/anilist", { username });
    return response.data;
  },
  
  connectLetterboxd: async (username: string) => {
    const response = await api.post("/api/ingest/letterboxd", { username });
    return response.data;
  },
};

export const atlasApi = {
  generate: async () => {
    const response = await api.post("/api/atlas/generate");
    return response.data;
  },
  
  getLatest: async () => {
    const response = await api.get("/api/atlas/latest");
    return response.data;
  },
  
  getRecommendations: async (name: string, type: string) => {
    const response = await api.get("/api/atlas/recommend", {
      params: { name, type },
    });
    return response.data;
  },

  getDiscovery: async (name: string, type: string) => {
    const response = await api.get("/api/atlas/discover", {
      params: { name, type },
    });
    return response.data;
  },
};
