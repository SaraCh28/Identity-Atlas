# Identity Atlas — Intelligence Upgrade Implementation Plan

## Goal

Add 6 features that make the system fundamentally *smarter* — not just more UI. Each feature introduces a new ML or data concept that demonstrates real engineering depth.

---

## Scope

The 10-feature wishlist is filtered to the 6 that are:
- **Buildable** with the existing stack (no new infrastructure except one new DB table per feature)
- **Unique** — things interviewers haven't seen
- **Layered** — each feature builds on the ML pipeline already in place

| # | Feature | Tier | Why It's Here |
|---|---|---|---|
| 1 | **Identity Evolution Timeline** | 1 | Temporal analysis — rare in portfolios |
| 2 | **AI Chat with Atlas (RAG)** | 1 | RAG over personal vector data — resume highlight |
| 3 | **Cross-Medium Semantic Graph** | 1 | Extends existing bridges into a full knowledge graph |
| 4 | **Identity DNA Dimensions** | 3 | Unique psychographic scoring from cluster data |
| 5 | **Atlas Replay Animation** | 3 | Demo-worthy visual storytelling |
| 6 | **Counterfactual Atlas** | Unique | Nothing like it exists in portfolio projects |

**Deferred to later (not in this plan):**
- Community Discovery (requires many active users)
- Full Knowledge Graph DB (neo4j adds infra complexity)
- Multi-Level Embeddings (can be layered after Tier 1)
- Export PDF (nice-to-have, not intelligence)

---

## User Review Required

> [!IMPORTANT]
> **Phase ordering**: The plan is written so each phase is independently deployable. You do not need to ship all 6 to get value — shipping Phase 1 + Phase 2 alone is already a strong portfolio upgrade.

> [!WARNING]
> **Gemini API key dependency**: Features 2 (AI Chat) requires a Gemini API key. The system already has a user-provided key mechanism (`x-gemini-key` header), so this is wired through existing infra. Without a key, the chat will use a static fallback responder.

> [!NOTE]
> **DB migrations**: Three new PostgreSQL tables are added (`atlas_snapshots`, `chat_messages`, `dna_profiles`). These are additive — no existing columns are changed. The `init_db()` function already calls `create_all()` so new models auto-provision on startup.

---

## Open Questions

> [!IMPORTANT]
> **Chat history**: Should chat history persist across sessions (saved to DB) or be session-only (client-side)? The plan defaults to **DB-persisted** for the "RAG" demo story, but can be switched to in-memory if you want simpler infra.

> [!IMPORTANT]
> **Timeline trigger**: Should a new snapshot be saved automatically every time atlas is re-generated, OR require a manual "Save Checkpoint" button? Plan defaults to **automatic**, so every `POST /api/atlas/generate` appends a snapshot.

> [!NOTE]
> **Counterfactual realism**: The Counterfactual Atlas (Phase 6) re-runs the UMAP/HDBSCAN pipeline on the modified interest set. This is a real computation (~2–4s). A loading state will be shown. Alternatively, we could do a lightweight "approximate" version. The plan uses the real pipeline for accuracy.

---

## Proposed Changes

---

### Phase 1 — Identity Evolution Timeline

Store every atlas generation as an immutable snapshot and surface a timeline view.

---

#### Backend

##### [MODIFY] [db.py](file:///home/sara/Documents/Identity%20Atlas/backend/app/db.py)
- Add `AtlasSnapshot` model: `id`, `user_id` (FK), `label` (e.g. "July 2026"), `interests_snapshot` (JSON list), `clusters_snapshot` (JSON), `user_embedding` (JSON/384D), `created_at`
- Keep `AtlasResult` as-is (latest pointer)

##### [NEW] `backend/app/routers/timeline.py`
- `GET /api/timeline/snapshots` — returns list of all snapshots for current user (id, label, created_at, interest_count, cluster_count)
- `GET /api/timeline/snapshots/{snapshot_id}` — returns full snapshot data (coordinates, clusters, interests)
- `GET /api/timeline/compare` — compares two snapshot IDs and returns a delta object:
  ```json
  {
    "added_interests": [...],
    "removed_interests": [...],
    "cluster_changes": {
      "grew": [{"name": "Sci-Fi", "delta_pct": 37}],
      "shrank": [{"name": "Slice of Life", "delta_pct": -22}]
    },
    "embedding_similarity": 0.81,
    "embedding_drift": 0.19
  }
  ```

##### [MODIFY] [atlas.py](file:///home/sara/Documents/Identity%20Atlas/backend/app/routers/atlas.py)
- After saving `AtlasResult`, also insert a new `AtlasSnapshot` record with the same data + auto-generated label (`strftime("%B %Y")`)

---

#### Frontend

##### [NEW] `frontend/components/hud/TimelinePanel.tsx`
- Horizontal timeline strip (bottom of screen, collapsible)
- Each snapshot shown as a labeled point on the timeline axis
- Selecting two points shows a diff panel:
  - Green badges for new interests ("+ Attack on Titan")
  - Red badges for removed interests ("- Naruto")
  - Cluster growth/decay bar chart (SVG)
  - Embedding similarity ring meter (cosine score 0–1)
  - Example: *"Your Sci-Fi cluster grew by 37%. Your average similarity to your January profile is 0.81."*

##### [MODIFY] [TopBar.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/hud/TopBar.tsx)
- Add "Timeline" toggle button (clock icon) next to "Learn"

##### [MODIFY] [useAtlasStore.ts](file:///home/sara/Documents/Identity Atlas/frontend/store/useAtlasStore.ts)
- Add `snapshots`, `selectedSnapshotIds: [string, string]`, `timelineDiff`, `showTimeline` state
- Add `loadSnapshots()`, `fetchTimelineDiff(id1, id2)` actions

---

### Phase 2 — AI Chat with Atlas (RAG)

A chatbot that answers questions using the user's actual vector data and cluster context as the retrieval corpus.

---

#### Backend

##### [NEW] `backend/app/routers/chat.py`
- `POST /api/chat/message` — accepts `{ message: str }`, returns `{ reply: str, sources: [...] }`

RAG pipeline inside:
1. **Embed the question** using the same `all-MiniLM-L6-v2` model
2. **Search Qdrant** for top-5 most relevant interests from the user's own vector space
3. **Build a grounded context** from the retrieved interests + their cluster labels + cluster explainability text
4. **Call Gemini** with a system prompt that contains the user's atlas context:
   ```
   You are an AI assistant that knows the user's cultural identity.
   Their taste profile contains these items: [...]
   Their thematic clusters are: [...]
   The following are most relevant to the user's question: [...]
   Answer grounded only in this data.
   ```
5. Return the reply + source citations (which interests were retrieved)

**Example Q&A the system can answer:**
- *"What themes define my taste?"* → Synthesizes cluster descriptions
- *"Why is Kendrick Lamar connected to Vinland Saga?"* → Uses semantic bridge + cosine similarity data
- *"What anime should I watch next?"* → Calls hybrid recommender, wraps in natural language

##### [NEW] `backend/app/db.py` addition — `ChatMessage` model
- `id`, `user_id` (FK), `role` (user/assistant), `content`, `sources` (JSON), `created_at`

##### [MODIFY] [main.py](file:///home/sara/Documents/Identity%20Atlas/backend/app/main.py)
- Register `chat.router`

---

#### Frontend

##### [NEW] `frontend/components/hud/ChatPanel.tsx`
- Slide-in panel from the right edge (full height, 380px wide)
- Message thread with user bubbles (right, gold) and Atlas replies (left, glass)
- Source citations shown as small tags below each reply: `[Daft Punk · music]`
- Suggested starter prompts: "What defines my taste?", "What should I watch next?", "Why is X connected to Y?"
- Loading state with animated "Atlas thinking..." dots

##### [MODIFY] [TopBar.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/hud/TopBar.tsx)
- Add "Chat" toggle button (message icon) next to "Learn"

##### [MODIFY] [useAtlasStore.ts](file:///home/sara/Documents/Identity Atlas/frontend/store/useAtlasStore.ts)
- Add `chatMessages`, `showChatPanel`, `chatLoading` state
- Add `sendChatMessage(message: string)` action

---

### Phase 3 — Cross-Medium Semantic Graph

Extend the existing per-cluster Semantic Bridge into a **full navigable graph** across all interests.

---

#### Backend

##### [NEW] `backend/app/routers/graph.py`
- `GET /api/graph/edges` — computes all pairwise cosine similarities above a threshold (e.g. `> 0.65`) across the user's interest embeddings. Returns:
  ```json
  {
    "nodes": [{ "id": "...", "name": "Daft Punk", "type": "music" }],
    "edges": [{ "source": "id1", "target": "id2", "weight": 0.81, "cross_medium": true }]
  }
  ```
  - Only the top-N strongest edges per node are returned (cap at 3 edges per node, else the graph becomes a hairball)
  - `cross_medium: true` edges are highlighted — these are the "surprising" connections

> [!NOTE]
> Computation is done at request time using stored embeddings from the `AtlasResult.coordinates` JSON (which contains cluster_id per item). Embeddings are re-fetched from Qdrant. This is fast (~100ms) for ≤100 interests.

---

#### Frontend

##### [NEW] `frontend/components/3d/SemanticGraphOverlay.tsx`
- Toggle-able overlay on top of the existing 3D scene
- Renders graph edges as `<Line>` components (from `@react-three/drei`)
- Cross-medium edges shown in **gold** and thicker; same-medium edges in dim white
- Clicking an edge shows a tooltip: *"Daft Punk ↔ Blade Runner 2049 — 81% semantic alignment"*

##### [MODIFY] [TopBar.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/hud/TopBar.tsx)
- Add "Graph" toggle button (network icon)

##### [MODIFY] [useAtlasStore.ts](file:///home/sara/Documents/Identity Atlas/frontend/store/useAtlasStore.ts)
- Add `graphData`, `showGraph`, `loadGraphData()` state + action

---

### Phase 4 — Identity DNA Dimensions

Generate **psychographic dimension scores** from the user's cluster data — no external API needed.

---

#### Backend

##### [NEW] `backend/app/ml/dna.py`
Pure computation module — derives 6 dimension scores (0–100) from cluster data using keyword analysis and cluster metrics. Scoring logic:

| Dimension | Signal Source |
|---|---|
| **Curiosity** | Cross-medium cluster count × bridge diversity |
| **Darkness** | Keywords: existentialism, psychological, dystopia, tragedy |
| **Nostalgia** | Keywords: retro, 80s, classic, vintage + older release years in cluster |
| **Optimism** | Inverse of darkness score + keywords: hopeful, lighthearted |
| **Adventure** | Keywords: epic, saga, journey, exploration, space |
| **Creativity** | Electronic/experimental artists present, avant-garde tags |

Each score is a weighted combination of:
- Cluster theme tag keywords
- Cross-medium bridge count
- Cluster explainability text sentiment
- Interest type distribution

##### [NEW] `backend/app/routers/dna.py`
- `GET /api/dna` — computes and returns the 6 DNA scores using the latest atlas clusters

---

#### Frontend

##### [NEW] `frontend/components/hud/DNAPanel.tsx`
- A radial/radar chart (SVG) showing all 6 dimensions
- Each axis is a dimension with a colored fill area
- Below the chart: 2-sentence personality synthesis
- Example: *"You show extreme Curiosity (92) and Darkness (83) — a rare combination that defines the modern analytical thinker drawn to philosophical depth and existential complexity."*
- Appears as a tab within the LeftPanel or as a standalone overlay

---

### Phase 5 — Atlas Replay Animation

Animate the atlas being built step by step — showing data flowing in, stars materializing, clusters forming.

---

#### Frontend only — no backend changes needed

##### [NEW] `frontend/components/hud/ReplayController.tsx`
- A playback toolbar (bottom center): ▶ Play | ⏸ Pause | ↺ Reset | speed selector (0.5×, 1×, 2×)
- Controls a `replayStep` state: 0 = empty, 1 = music stars, 2 = anime stars, 3 = movie stars, 4 = cluster planets form, 5 = constellation lines draw, 6 = complete

##### [MODIFY] [InterestSatellites.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/3d/InterestSatellites.tsx)
- Accept `visibleTypes` prop — only render stars whose type is in this array
- Apply a staggered `opacity` + `scale` spring animation as each star materializes

##### [MODIFY] [ClusterPlanets.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/3d/ClusterPlanets.tsx)
- Accept `visible` prop — fade in planets only at replay step 4

##### [MODIFY] [ConstellationLines.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/3d/ConstellationLines.tsx)
- Accept `visible` prop — draw lines with a `dashOffset` animation at step 5

##### [MODIFY] [useAtlasStore.ts](file:///home/sara/Documents/Identity Atlas/frontend/store/useAtlasStore.ts)
- Add `replayStep: number`, `replayPlaying: boolean`, `replaySpeed: number`
- Add `startReplay()`, `pauseReplay()`, `resetReplay()`, `stepReplay()` actions

The replay uses `setInterval` timed to `replaySpeed` — no backend calls.

---

### Phase 6 — Counterfactual Atlas 🌌

*"What would my identity look like if I removed one interest? What if I added Dune?"*

This is the most unique feature — it demonstrates causal reasoning over the ML pipeline.

---

#### Backend

##### [NEW] `backend/app/routers/counterfactual.py`
- `POST /api/counterfactual/remove` — body: `{ interest_id: str }`
  - Loads current interests, **removes** the specified one
  - Runs the full `run_ml_pipeline()` on the modified set
  - Does NOT save to DB — returns ephemeral result
  - Returns a delta comparing current atlas vs counterfactual:
    ```json
    {
      "coordinates": {...},
      "clusters": {...},
      "delta": {
        "cluster_dissolved": "Sci-Fi",
        "embedding_shift": 0.08,
        "affected_clusters": ["Sci-Fi", "Cyberpunk"],
        "cluster_size_changes": [{"name": "Sci-Fi", "before": 8, "after": 5}],
        "new_recommendations": [...],
        "narrative": "Removing Attack on Titan dissolves your Dark Epic cluster. Your Sci-Fi affinity drops from 84% → 71%."
      }
    }
    ```

- `POST /api/counterfactual/add` — body: `{ name: str, type: str }`
  - Adds a hypothetical interest (NOT saved to DB)
  - Re-runs pipeline with the extra item
  - Returns delta:
    ```json
    {
      "delta": {
        "embedding_shift": 0.06,
        "nearest_cluster": "Space Opera & Philosophy",
        "new_cluster_formed": false,
        "joined_cluster": "Sci-Fi Contemplation",
        "narrative": "Adding Dune shifts your embedding by 0.06 cosine distance. It joins your Sci-Fi cluster, strengthening it by 12%."
      }
    }
    ```

Delta computation logic:
- `embedding_shift` = cosine distance between old and new user_embedding
- `cluster_dissolved` = any cluster that had ≥2 items but now has ≤1 (HDBSCAN noise)
- `cluster_size_changes` = diff of items per cluster before/after
- Narrative generated by Gemini (or heuristic fallback)

---

#### Frontend

##### [NEW] `frontend/components/hud/CounterfactualPanel.tsx`
- Triggered by right-clicking (or long-pressing) any star node in the 3D scene
- Shows a context menu: "What if I removed this?" / "Simulate removal"
- For "add": a text input in the Right Panel "Simulate adding: ___" with type selector
- While computing: overlay the 3D scene with a ghosted "before" state + animated "after" state morphing in
- Delta panel shows:
  - Embedding drift meter (ring gauge 0–1)
  - Cluster impact list (grew / shrank / dissolved)
  - The counterfactual narrative paragraph
  - "Dismiss" button to return to real atlas

##### [MODIFY] [InterestSatellites.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/3d/InterestSatellites.tsx)
- Add `onRightClick` handler to each star to open the counterfactual context menu

##### [MODIFY] [RightPanel.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/hud/RightPanel.tsx)
- Add "Simulate Addition" input section in the Node Focus mode bottom area

##### [MODIFY] [useAtlasStore.ts](file:///home/sara/Documents/Identity Atlas/frontend/store/useAtlasStore.ts)
- Add `counterfactualData`, `counterfactualLoading`, `counterfactualDelta` state
- Add `simulateRemoval(interestId)`, `simulateAddition(name, type)`, `dismissCounterfactual()` actions

---

## Verification Plan

### Automated Tests

```bash
# Backend smoke test (extend existing smoke_test.py)
python smoke_test.py --feature timeline   # Tests snapshot creation + compare endpoint
python smoke_test.py --feature chat       # Tests RAG pipeline with a sample question
python smoke_test.py --feature graph      # Tests edge computation + threshold filtering
python smoke_test.py --feature dna        # Tests all 6 dimension scores return 0–100
python smoke_test.py --feature counterfactual  # Tests remove + add with delta structure
```

### Manual Verification Steps

| Phase | Check |
|---|---|
| Timeline | Generate atlas twice → verify 2 snapshots appear → compare them and confirm delta shows diffs |
| Chat | Ask "What anime should I watch?" → verify response cites actual interests from the atlas |
| Graph | Toggle Graph view → verify gold edges appear for cross-medium pairs → click edge shows tooltip |
| DNA | Verify all 6 scores are between 0–100 → radar chart renders with correct axis labels |
| Replay | Press ▶ → music stars appear first → anime → movies → clusters form → lines draw |
| Counterfactual | Right-click a node → select remove → verify delta narrative and cluster impact appears |

---

## Execution Order

```
Phase 5 (Replay)       ← Pure frontend, zero backend, fastest win
Phase 4 (DNA)          ← 1 new ML module + 1 new endpoint + 1 new panel
Phase 1 (Timeline)     ← 1 new DB table + 2 endpoints + 1 new panel
Phase 3 (Graph)        ← 1 new endpoint + 1 new 3D component
Phase 2 (Chat/RAG)     ← Most complex backend; Gemini RAG + chat history
Phase 6 (Counterfactual) ← Re-uses pipeline; most complex frontend delta UI
```

Total new files: **~14** | Modified files: **~8** | New DB tables: **3**
