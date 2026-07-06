<p align="center">
  <img src="https://img.shields.io/badge/Identity-Atlas-gold?style=for-the-badge&labelColor=000000" alt="Identity Atlas" />
  <img src="https://img.shields.io/badge/Python-3.11-blue?style=for-the-badge&logo=python&logoColor=white&labelColor=000000" />
  <img src="https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js&labelColor=000000" />
  <img src="https://img.shields.io/badge/Three.js-R3F-white?style=for-the-badge&logo=three.js&labelColor=000000" />
</p>

# ✦ Identity Atlas

**Map your music, anime, and cinema tastes into an interactive 3D WebGL constellation — powered by real ML embeddings, not random positions.
live at : https://identity-atlas.vercel.app**

Identity Atlas ingests your cultural preferences from **Spotify**, **AniList**, and **Letterboxd**, converts them into 384-dimensional sentence embeddings, projects them into 3D space with UMAP, clusters them with HDBSCAN, and renders the result as a navigable star-field with a hybrid recommendation engine — all wrapped in a premium dark-gold glassmorphism UI.

---

## Table of Contents

- [Features](#-features)
- [Architecture](#-architecture)
- [Tech Stack](#-tech-stack)
- [ML Pipeline — How It Works](#-ml-pipeline--how-it-works)
- [3D Visualization](#-3d-visualization)
- [Recommendation Engine](#-recommendation-engine)
- [AI Insights & Explainability](#-ai-insights--explainability)
- [Authentication](#-authentication)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [API Reference](#-api-reference)
- [Project Structure](#-project-structure)

---

## ✦ Features

### Data Ingestion (3 Sources)

| Source | Method | What It Fetches |
|--------|--------|-----------------|
| **Spotify** | Mock artist input + curated genre presets | Top artists (comma-separated or preset packs: Global Hits, Hip Hop & R&B, Synthwave, Indie) |
| **AniList** | Live GraphQL API (`graphql.anilist.co`) | Public anime watchlist — English and Romaji titles, up to 25 entries |
| **Letterboxd** | Multi-source web scraping (RSS + HTML) | RSS diary, watched films, and liked films with paginated HTML parsing, up to 50 titles |

- Letterboxd scraper uses browser-grade `User-Agent` headers, handles 403/429 rate limits gracefully, and paginates up to 5 pages per source.
- All ingestion runs in parallel via `Promise.allSettled` — partial failures don't block the pipeline.

### ML Pipeline

- **Sentence Embeddings** — `all-MiniLM-L6-v2` (384D vectors) via SentenceTransformers
- **UMAP Dimensionality Reduction** — 384D → 3D with cosine metric, adaptive `n_neighbors`
- **HDBSCAN Clustering** — density-based, noise-aware grouping with adaptive `min_cluster_size`
- **Cluster Nuclei** — the item closest to each cluster's 384D centroid (cosine similarity)
- **Semantic Bridges** — highest-similarity cross-medium pair within each cluster
- **User Embedding** — mean of all 384D interest vectors

### 3D Interactive Visualization

- **React Three Fiber (R3F)** WebGL canvas with 5,000-star deep-space background
- **Interest Stars** — twinkling nodes with per-type glow colours (🎵 Gold, 📺 Lavender, 🎬 Emerald)
- **Cluster Planets** — centroid spheres with orbiting rings and HSL-distinct colours
- **Constellation Lines** — edge lines connecting all nodes within a cluster
- **Light Trails** — lines from user core → cluster centroids → satellite nodes
- **User Core** — animated pulsing golden star at origin with 3 corona rings and orbital dust
- **Cinematic Camera** — smooth lerp fly-to animation on node/cluster selection with adaptive speed
- **OrbitControls** — manual pan, zoom, and rotate

### Hybrid Recommendation Engine

- **Content-Based Filtering** — Qdrant HNSW approximate nearest-neighbour search in 384D
- **Cluster-Aware Re-Ranking** — boosts items from adjacent clusters for serendipitous discovery
- **Discovery Narratives** — auto-generated phrases: *"Users drawn to [Cluster Theme] often discover **X** and **Y** orbiting nearby in semantic space."*
- **Smart Fallbacks** — keyword-matched thematic recommendations when the vector index is sparse

### AI-Powered Insights

- **Gemini 1.5 Flash** integration for rich cluster labels, descriptions, theme tags, explainability paragraphs, and bridge commentary
- **Heuristic Fallback** — keyword-based rule engine generates premium labels when no API key is configured (Futuristic Contemplation, Epic Conflict, Melancholic Introspection, etc.)
- **User-Supplied Gemini API Key** — optional, stored locally in the browser, injected via `X-Gemini-Key` header

### Premium HUD Interface

- **Left Panel** — user profile, identity archetype classification, SVG ring vibe distribution chart, AI persona synthesis, and cluster navigator
- **Right Panel** — node focus (UMAP coordinates, discovery engine, similarity scores), cluster focus (themes, explainability, nucleus, semantic bridge, member list), and taste engine metrics console
- **Top Bar** — real-time search with autocomplete dropdown, Learn panel toggle, session controls
- **Pipeline Overlay** — 5-step animated loader showing each ML stage in real time
- **Learn Panel** — 7 educational cards explaining Embeddings, UMAP, HDBSCAN, Cosine Similarity, Content-Based Filtering, Hybrid Recommender, and Semantic Bridges — all populated with live metrics from the user's atlas

### Authentication (4 Methods)

| Method | Description |
|--------|-------------|
| **Guest** | Instant access with a profile handle |
| **Email Register** | PBKDF2-HMAC-SHA256 hashed passwords |
| **Email Login** | JWT Bearer token (1-week expiry) |
| **Google OAuth (Mock)** | Simulated Google account picker with 3 preset identities |

### Instant Demo Profiles

Three 1-click preset profiles skip ingestion and go straight through the ML pipeline:
- **Cyberpunk Synth** — Daft Punk, Justice, Kavinsky, Gesaffelstein, Perturbator...
- **Indie Cinephile** — Tame Impala, Radiohead, The Strokes, Arctic Monkeys, Phoebe Bridgers...
- **Epic Hip-Hop** — Kendrick Lamar, Travis Scott, Frank Ocean, Tyler the Creator, SZA...

---

## ✦ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (Next.js 16)                    │
│  ┌──────────┐  ┌──────────┐  ┌────────────┐  ┌──────────┐  │
│  │ Landing  │  │ Connect  │  │  3D Canvas │  │ HUD Panels│  │
│  │  View    │→ │  View    │→ │  (R3F/3js) │  │ Left/Right│  │
│  └──────────┘  └──────────┘  └────────────┘  └──────────┘  │
│                   Zustand State · Axios API Client          │
└───────────────────────────┬─────────────────────────────────┘
                            │ REST API (Bearer JWT)
┌───────────────────────────▼─────────────────────────────────┐
│                  BACKEND (FastAPI + Uvicorn)                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────┐  │
│  │ Auth     │  │ Ingest   │  │ Atlas    │  │ ML Pipeline│  │
│  │ Router   │  │ Router   │  │ Router   │  │ (pipeline, │  │
│  │ (JWT)    │  │ (3 srcs) │  │ (gen/rec)│  │  insights, │  │
│  └──────────┘  └──────────┘  └──────────┘  │  recommender)│ │
│                                             └────────────┘  │
└─────┬──────────────┬──────────────┬─────────────────────────┘
      │              │              │
┌─────▼─────┐  ┌─────▼─────┐  ┌────▼──────┐
│ PostgreSQL│  │   Redis   │  │  Qdrant   │
│  (Users,  │  │  (Cache)  │  │ (384D ANN │
│  Interests│  │           │  │  Vectors) │
│  Atlas)   │  │           │  │           │
└───────────┘  └───────────┘  └───────────┘
```

---

## ✦ Tech Stack

### Backend
| Component | Technology |
|-----------|-----------|
| API Framework | FastAPI 0.111 + Uvicorn |
| Embeddings | SentenceTransformers (`all-MiniLM-L6-v2`) |
| Dim. Reduction | UMAP (`umap-learn 0.5.6`) |
| Clustering | HDBSCAN (`scikit-learn 1.5`) |
| Vector DB | Qdrant 1.9 (HNSW index, cosine distance) |
| Relational DB | PostgreSQL 16 (SQLAlchemy ORM) |
| Cache | Redis 7 |
| AI Insights | Google Gemini 1.5 Flash |
| Auth | JWT (python-jose) + PBKDF2-HMAC-SHA256 |
| ML Runtime | PyTorch 2.3 (CPU-only) |
| Container | Docker + Docker Compose |

### Frontend
| Component | Technology |
|-----------|-----------|
| Framework | Next.js 16 (React 19, App Router) |
| 3D Engine | React Three Fiber 9 + Three.js r185 |
| 3D Helpers | @react-three/drei (OrbitControls, Stars, Html) |
| Animations | Framer Motion 12 |
| State | Zustand 5 |
| HTTP Client | Axios |
| Icons | Lucide React |
| Styling | Tailwind CSS 4 |

---

## ✦ ML Pipeline — How It Works

### Step 1: Sentence Embedding (384D)
Each interest name (e.g. "Daft Punk", "Attack on Titan", "Interstellar") is encoded into a **384-dimensional vector** using the `all-MiniLM-L6-v2` sentence transformer. Semantically similar items produce vectors that point in similar directions.

### Step 2: UMAP Projection (384D → 3D)
The high-dimensional vectors are projected into **3D coordinates** using UMAP with:
- **Cosine distance** metric (angle-based, not magnitude-based)
- **Adaptive `n_neighbors`** = `min(15, n_samples - 1)` for small datasets
- **Normalization** to [-5, +5] range for scene placement
- Random fallback if UMAP fails

### Step 3: HDBSCAN Clustering
Density-based clustering on the 384D embeddings (not the 3D projections) discovers thematic groups:
- **Adaptive `min_cluster_size`** = `max(2, min(5, n // 8))`
- Noise points (cluster_id = -1) appear as free-floating unclustered stars
- Works without requiring a pre-specified number of clusters

### Step 4: Cluster Analysis
For each discovered cluster:
- **Centroid** — mean of all member 3D coordinates (planet position)
- **Nucleus** — the item with highest cosine similarity to the 384D centroid (most representative)
- **Semantic Bridge** — the cross-medium pair with highest cosine similarity (e.g. a music artist and an anime that are mathematically entangled)

### Step 5: AI Enrichment
Clusters are enriched with labels, descriptions, theme tags, explainability paragraphs, and bridge commentary via Gemini 1.5 Flash (or heuristic fallback).

### Step 6: Vector Indexing
All 384D embeddings are upserted to **Qdrant** for real-time approximate nearest-neighbour search, enabling the hybrid recommendation engine.

---

## ✦ 3D Visualization

The constellation is rendered with **React Three Fiber** and contains:

| Element | Visual | Purpose |
|---------|--------|---------|
| User Core | Pulsing golden sphere with 3 corona rings + dust cloud | Represents the user at origin (0,0,0) |
| Interest Stars | Twinkling spheres (per-node phase offset) | Each mapped interest, colour-coded by type |
| Cluster Planets | Rotating ringed spheres at centroids | Thematic cluster centres |
| Constellation Lines | Glowing edge lines within clusters | Shows cluster membership structure |
| Light Trails | Lines from core → centroids → nodes | Connects the hierarchy visually |
| Star Field | 5,000 deep-space stars | Ambient background |
| Camera Controller | Lerp-based fly-to on selection | Cinematic navigation |

**Interactivity:**
- Click any star → fly-to + right panel shows UMAP coords, discovery recommendations, similarity scores
- Click any planet → fly-to + right panel shows cluster theme, explainability, nucleus, semantic bridge, members
- Search bar with autocomplete → highlights matching nodes with selection rings
- Manual orbit, pan, zoom via OrbitControls

---

## ✦ Recommendation Engine

### Hybrid Pipeline
1. **Embed** the query item name → 384D vector
2. **ANN Search** via Qdrant HNSW → top candidates by cosine similarity
3. **Cluster-Aware Re-Ranking** — items from adjacent clusters get a +0.03 boost, same-cluster items get +0.05 (promotes discovery over echo chambers)
4. **Smart Fallbacks** — if vector index is sparse, keyword-matched thematic recommendations fill the gaps (curated lists per genre/medium)
5. **Narrative Generation** — constructs discovery phrases using the source cluster's AI-generated label

---

## ✦ AI Insights & Explainability

Each cluster receives:

| Field | Description |
|-------|-------------|
| `label` | 2-4 word poetic title (e.g. "Futuristic Contemplation") |
| `description` | 1-2 sentence taste analysis |
| `themes` | 3-5 genre/vibe tags |
| `explainability` | Paragraph explaining WHY items clustered together in embedding space |
| `bridge_comment` | Creative explanation of cross-medium alignment |
| `nucleus` | Most representative item + similarity % |
| `bridge` | Highest-similarity cross-medium pair + alignment % |

**Two engines:**
- **Gemini 1.5 Flash** — rich, contextual, creative (requires API key)
- **Heuristic Rules** — keyword-matched fallback with curated labels for sci-fi, dark/epic, melancholic, electronic, and generic clusters

---

## ✦ Authentication

- **JWT Bearer Tokens** — HS256, 1-week expiry, injected via Axios interceptor
- **Password Hashing** — PBKDF2-HMAC-SHA256 with 16-byte random salt and 100,000 iterations
- **Four auth flows:** Guest, Email Register, Email Login, Google OAuth (mock)
- **Session persistence** — token stored in `localStorage`, auto-loaded on mount

---

## ✦ Getting Started

### Prerequisites
- Docker & Docker Compose
- Node.js 20+ and npm
- Python 3.11+ (for local backend dev)

### 1. Clone

```bash
git clone https://github.com/SaraCh28/Identity-Atlas.git
cd Identity-Atlas
```

### 2. Start Backend Services

```bash
docker compose up -d
```

This starts **PostgreSQL**, **Redis**, **Qdrant**, and the **FastAPI backend** on port 8000.

> The first backend start downloads the `all-MiniLM-L6-v2` model (~80MB). Subsequent starts are cached.

### 3. Start Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:3000`.

### 4. Open the App

Navigate to `http://localhost:3000`. Choose a login method, connect your taste sources, and generate your atlas.

---

## ✦ Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `postgresql://postgres:postgrespassword@localhost:5433/identity_atlas` | PostgreSQL connection |
| `REDIS_URL` | `redis://localhost:6379/0` | Redis connection |
| `QDRANT_URL` | `http://localhost:6333` | Qdrant vector DB |
| `GEMINI_API_KEY` | *(empty)* | Google Gemini API key for AI cluster labels |
| `JWT_SECRET` | `supersecretatlaskey123` | JWT signing secret |
| `SPOTIFY_CLIENT_ID` | *(empty)* | Spotify OAuth client ID (optional) |
| `SPOTIFY_CLIENT_SECRET` | *(empty)* | Spotify OAuth client secret (optional) |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Backend API URL for frontend |

---

## ✦ API Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/guest` | Guest login (username) |
| POST | `/api/auth/register` | Email registration |
| POST | `/api/auth/login` | Email login |
| POST | `/api/auth/google` | Google OAuth (mock) |
| GET | `/api/auth/me` | Get current user |

### Ingestion
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ingest/anilist` | Fetch anime from AniList |
| POST | `/api/ingest/letterboxd` | Scrape movies from Letterboxd |
| POST | `/api/ingest/spotify/mock` | Submit artist list |
| GET | `/api/ingest/spotify/presets` | Get curated genre presets |

### Atlas
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/atlas/generate` | Run full ML pipeline |
| GET | `/api/atlas/latest` | Get latest atlas result |
| GET | `/api/atlas/recommend?name=X&type=Y` | Simple ANN recommendations |
| GET | `/api/atlas/discover?name=X&type=Y` | Hybrid recommendations + narrative |

---

## ✦ Project Structure

```
Identity-Atlas/
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── main.py              # FastAPI app entry, CORS, startup
│       ├── config.py            # Pydantic settings (env vars)
│       ├── db.py                # SQLAlchemy models (User, Interest, AtlasResult)
│       ├── redis_cache.py       # Redis client wrapper
│       ├── vector_db.py         # Qdrant client (upsert, ANN search)
│       ├── ml/
│       │   ├── pipeline.py      # Embeddings → UMAP → HDBSCAN → Nuclei/Bridges
│       │   ├── insights.py      # Gemini AI labels + heuristic fallback
│       │   └── recommender.py   # Hybrid recommender (ANN + cluster re-ranking)
│       └── routers/
│           ├── auth.py          # JWT auth (guest, register, login, google)
│           ├── ingest.py        # AniList, Letterboxd, Spotify ingestion
│           └── atlas.py         # Generate, latest, recommend, discover
├── frontend/
│   ├── app/
│   │   ├── page.tsx             # Main page (auth guard → connect → 3D scene)
│   │   ├── layout.tsx           # Root layout + metadata
│   │   └── globals.css          # Design tokens, glassmorphism, gold theme
│   ├── components/
│   │   ├── auth/
│   │   │   ├── LandingView.tsx  # Login/register page (4 auth methods)
│   │   │   └── ConnectView.tsx  # Taste source connection + presets
│   │   ├── 3d/
│   │   │   ├── AtlasCanvas.tsx  # R3F Canvas wrapper
│   │   │   ├── UserCore.tsx     # Central golden star + corona rings
│   │   │   ├── InterestSatellites.tsx  # Twinkling interest nodes
│   │   │   ├── ClusterPlanets.tsx      # Centroid planet spheres
│   │   │   ├── ConstellationLines.tsx  # Intra-cluster edge lines
│   │   │   ├── LightTrails.tsx         # Hierarchical connection lines
│   │   │   └── CameraController.tsx    # Smooth fly-to camera
│   │   └── hud/
│   │       ├── TopBar.tsx       # Search, learn toggle, logout
│   │       ├── LeftPanel.tsx    # Profile, archetype, vibe ring, clusters
│   │       ├── RightPanel.tsx   # Node/cluster focus, discovery, metrics
│   │       ├── LearnPanel.tsx   # ML education cards (7 concepts)
│   │       └── PipelineOverlay.tsx  # 5-step generation loader
│   ├── store/
│   │   └── useAtlasStore.ts    # Zustand global state
│   └── lib/
│       └── api.ts              # Axios client + JWT/Gemini interceptors
├── docker-compose.yml           # PostgreSQL + Redis + Qdrant + Backend
├── smoke_test.py                # End-to-end pipeline smoke test
└── README.md
```

---

<p align="center">
  <sub>Built with ♦ by <a href="https://github.com/SaraCh28">Sara</a> — ML Embeddings × 3D WebGL × Hybrid Recommendations</sub>
</p>
