# Identity Atlas — Intelligence Upgrade Implementation Plan

This plan details the implementation of 6 advanced features designed to make Identity Atlas fundamentally smarter, demonstrating deep engineering and machine learning concepts.

---

## Scope

We will implement the following 6 features in an iterative, step-by-step fashion. Each feature is designed to be independently deployable, layering on top of the existing relational database, vector search index (Qdrant), and R3F-based frontend.

| Phase | Feature | Tier | Main Technologies |
|---|---|---|---|
| 1 | **Atlas Replay Animation** | 3 | React Three Fiber, Zustand animations |
| 2 | **Identity DNA Dimensions** | 3 | Heuristic text processing, radar charts, SVG |
| 3 | **Identity Evolution Timeline** | 1 | PostgreSQL database storage, comparison algorithms |
| 4 | **Cross-Medium Semantic Graph** | 1 | Qdrant vector retrieval, `@react-three/drei` Line rendering |
| 5 | **AI Chat with Atlas (RAG)** | 1 | Gemini API, Qdrant search, system prompt context |
| 6 | **Counterfactual Atlas** | Unique | Ephemeral UMAP/HDBSCAN execution, delta calculation |

---

## User Review Required

> [!IMPORTANT]
> **Gemini API Key Dependency**: Phase 5 (AI Chat with Atlas) requires a Gemini API key. If a user has not configured a Gemini API key via the client settings (`X-Gemini-Key` header), the chat will fallback to a deterministic heuristic/rule-based responder.

> [!NOTE]
> **DB Migration Flow**: Three new tables will be added to the PostgreSQL schema via `db.py`:
> 1. `atlas_snapshots` (Phase 3)
> 2. `chat_messages` (Phase 5)
> 3. `dna_profiles` (Phase 2)
> The `init_db()` function automatically creates any missing tables using `Base.metadata.create_all()`, making migrations zero-configuration.

> [!IMPORTANT]
> **GitHub Push Requirement**: After completing each major feature or phase, all modifications and new code files will be committed and pushed to the remote repository `origin/main` on GitHub to preserve history and show progress.

---

## Open Questions

> [!IMPORTANT]
> **Timeline Snapshot Trigger**: Should a new snapshot be generated automatically on every `/api/atlas/generate` execution, or should there be a manual "Save Checkpoint" button in the UI? The plan defaults to **automatic generation** during each new generation to represent a true chronological timeline.

---

## Proposed Changes

---

### Phase 1 — Atlas Replay Animation 🎬
*Animate the WebGL constellation assembly step-by-step, showing nodes and connections materializing sequentially.*

#### [MODIFY] [useAtlasStore.ts](file:///home/sara/Documents/Identity%20Atlas/frontend/store/useAtlasStore.ts)
- Add playback state variables: `replayStep` (number, 0 to 6), `replayPlaying` (boolean), `replaySpeed` (number: 0.5, 1.0, 2.0).
- Add actions: `startReplay()`, `pauseReplay()`, `resetReplay()`, `setReplayStep(step)`, `setReplaySpeed(speed)`.

#### [NEW] [ReplayController.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/hud/ReplayController.tsx)
- Create a floating control panel at the bottom center of the HUD.
- Features: Play/Pause button, Restart button, Step indicators, Speed selector, and a progress bar.

#### [MODIFY] [InterestSatellites.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/3d/InterestSatellites.tsx)
- Accept visibility filter based on the current `replayStep`:
  - Step 0: Render no items.
  - Step 1: Render `music` items.
  - Step 2: Render `music` + `anime` items.
  - Step 3: Render `music` + `anime` + `movie` items.
  - Step 4+: Render all items.
- Animate node entry scaling and opacity using react-spring or basic three.js lerp.

#### [MODIFY] [ClusterPlanets.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/3d/ClusterPlanets.tsx)
- Only render/fade in the cluster planet centroids starting at `replayStep` >= 4.

#### [MODIFY] [ConstellationLines.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/3d/ConstellationLines.tsx)
- Only render/draw cluster connection lines starting at `replayStep` >= 5.

#### [MODIFY] [page.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/app/page.tsx)
- Mount `ReplayController` at the bottom of the HUD when the atlas is loaded.

---

### Phase 2 — Identity DNA Dimensions 🧬
*Calculate and render a psychographic breakdown (Curiosity, Darkness, Nostalgia, Optimism, Adventure, Creativity) of the user's tastes.*

#### [NEW] `backend/app/ml/dna.py`
- Create module containing psychographic calculations.
- Analyze cluster names, themes, items metadata (release years, genre tags, etc.) to derive 6 normalized dimension scores (0–100).
- Generate a short, personalized AI personality synthesis.

#### [NEW] `backend/app/routers/dna.py`
- Create `GET /api/dna` endpoint returning the 6 score dimensions and the description text.
- Save computed profiles in a database table `dna_profiles` associated with the user.

#### [MODIFY] [db.py](file:///home/sara/Documents/Identity%20Atlas/backend/app/db.py)
- Create `DNAProfile` model storing `id`, `user_id`, `scores` (JSON), `summary` (Text), `created_at`.

#### [NEW] [DNAPanel.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/hud/DNAPanel.tsx)
- Create an interactive panel with an SVG-based Radar/Spider Chart rendering the 6 scores.
- Display the personality description and add a toggle to show/hide this panel.

#### [MODIFY] [TopBar.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/hud/TopBar.tsx)
- Add a "DNA" toggle button (DNA helix icon) to open the DNAPanel.

#### [MODIFY] [useAtlasStore.ts](file:///home/sara/Documents/Identity%20Atlas/frontend/store/useAtlasStore.ts)
- Add `dnaData` (scores and summary) and `showDNAPanel` state.
- Add `loadDNAData()` action fetching from the backend.

---

### Phase 3 — Identity Evolution Timeline ⏳
*Record history snapshots of the user's tastes over time, allowing comparison and progress tracking.*

#### [MODIFY] [db.py](file:///home/sara/Documents/Identity%20Atlas/backend/app/db.py)
- Add `AtlasSnapshot` model: `id`, `user_id`, `label` (e.g., "July 2026"), `interests_snapshot` (JSON list), `clusters_snapshot` (JSON), `user_embedding` (JSON/384D), `created_at`.

#### [MODIFY] [atlas.py](file:///home/sara/Documents/Identity%20Atlas/backend/app/routers/atlas.py)
- Update `generate` endpoint to automatically create and persist a new `AtlasSnapshot` in the DB when the pipeline runs.

#### [NEW] `backend/app/routers/timeline.py`
- `GET /api/timeline/snapshots`: Returns all snapshots metadata.
- `GET /api/timeline/snapshots/{id}`: Returns a specific snapshot details.
- `GET /api/timeline/compare`: Computes similarities, additions/removals, and interest count drift between two snapshot IDs.

#### [NEW] [TimelinePanel.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/hud/TimelinePanel.tsx)
- A bottom horizontal timeline strip showing historical check-in nodes.
- Allows selecting two snapshots to view a comparison layout (similarity percentage, items added/removed, drift explanation).

#### [MODIFY] [TopBar.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/hud/TopBar.tsx)
- Add a "Timeline" toggle button (clock icon) to open the TimelinePanel.

#### [MODIFY] [useAtlasStore.ts](file:///home/sara/Documents/Identity%20Atlas/frontend/store/useAtlasStore.ts)
- Add timeline state: `snapshots`, `selectedSnapshotIds` (tuple), `timelineDiff`, `showTimeline`.
- Add actions: `loadSnapshots()`, `compareSnapshots(id1, id2)`.

---

### Phase 4 — Cross-Medium Semantic Graph 🌐
*Draw navigable semantic relationship lines between different media types (e.g. connecting a Synthwave music track to a Cyberpunk movie).*

#### [NEW] `backend/app/routers/graph.py`
- `GET /api/graph/edges`: Computes cross-medium cosine similarity edges (e.g., similarity > 0.68) between interests of different categories (e.g., music and movie).
- Cap edges count per node to keep visual rendering clean (e.g., top 2 per interest).

#### [NEW] [SemanticGraphOverlay.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/3d/SemanticGraphOverlay.tsx)
- Render 3D edges connecting nodes across media categories.
- Render cross-medium edges in gold, and standard edges in light grey.
- Hovering/clicking a line displays a popup with semantic connection context.

#### [MODIFY] [AtlasCanvas.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/3d/AtlasCanvas.tsx)
- Import and render `SemanticGraphOverlay` within the Canvas.

#### [MODIFY] [TopBar.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/hud/TopBar.tsx)
- Add a "Graph Lines" toggle button (network icon).

#### [MODIFY] [useAtlasStore.ts](file:///home/sara/Documents/Identity%20Atlas/frontend/store/useAtlasStore.ts)
- Add `graphData` and `showGraphLines` state.
- Add `loadGraphData()` action.

---

### Phase 5 — AI Chat with Atlas (RAG) 💬
*Build an interactive chatbot that queries the user's vector data to provide personalized taste answers.*

#### [MODIFY] [db.py](file:///home/sara/Documents/Identity%20Atlas/backend/app/db.py)
- Add `ChatMessage` model: `id`, `user_id`, `role` (user/assistant), `content`, `sources` (JSON), `created_at`.

#### [NEW] `backend/app/routers/chat.py`
- `POST /api/chat/message`: Receives a message, embeds it using `all-MiniLM-L6-v2`, queries Qdrant vectors of the user, formats a system prompt with retrieved interests, asks Gemini (or fallback), saves to DB, returns the response.
- `GET /api/chat/history`: Retrieves chat history for current user.

#### [NEW] [ChatPanel.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/hud/ChatPanel.tsx)
- Slide-out panel from the right edge with a clean chatbot UI.
- Support pre-defined suggestion pills (e.g. "What themes define me?", "What should I watch next?").
- Display sources used in the RAG retrieval.

#### [MODIFY] [TopBar.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/hud/TopBar.tsx)
- Add a "Chat" toggle button (message bubble icon).

#### [MODIFY] [useAtlasStore.ts](file:///home/sara/Documents/Identity%20Atlas/frontend/store/useAtlasStore.ts)
- Add `chatMessages` list, `chatLoading` flag, and `showChatPanel` toggle state.
- Add actions: `loadChatHistory()`, `sendChatMessage(message)`.

---

### Phase 6 — Counterfactual Atlas 🔮
*Simulate taste modifications ("What if I removed X?" or "What if I added Y?") and calculate ephemeral UMAP/HDBSCAN projections to see constellation morphing.*

#### [NEW] `backend/app/routers/counterfactual.py`
- `POST /api/counterfactual/remove`: Receives `interest_id`, runs UMAP/HDBSCAN on interest set excluding the ID, returns new 3D coordinates, clusters, and a delta explanation.
- `POST /api/counterfactual/add`: Receives interest name/type, creates mock embedding, appends to set, runs pipeline, and returns coordinates, clusters, and a narrative explanation.

#### [NEW] [CounterfactualPanel.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/hud/CounterfactualPanel.tsx)
- Toggle-able UI showing the delta changes, shifts, and a comparison description.
- Button to reset/restore to the actual atlas state.

#### [MODIFY] [InterestSatellites.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/3d/InterestSatellites.tsx)
- Bind right-click on nodes to open the Counterfactual simulation context menu.

#### [MODIFY] [RightPanel.tsx](file:///home/sara/Documents/Identity%20Atlas/frontend/components/hud/RightPanel.tsx)
- Add input interface to "Simulate Taste Addition" at the bottom of the inspection panel.

#### [MODIFY] [useAtlasStore.ts](file:///home/sara/Documents/Identity%20Atlas/frontend/store/useAtlasStore.ts)
- Add `counterfactualData` (coordinates and cluster maps) and `showCounterfactual` simulation state.
- Add actions: `simulateRemoval(id)`, `simulateAddition(name, type)`, `resetCounterfactual()`.

---

## Verification Plan

### Automated Tests
- Run updated `smoke_test.py` with parameter tags:
  ```bash
  python smoke_test.py --feature timeline
  python smoke_test.py --feature chat
  python smoke_test.py --feature graph
  python smoke_test.py --feature dna
  python smoke_test.py --feature counterfactual
  ```

### Manual Verification
1. **Replay**: Play back and verify correct order (music -> anime -> movie -> planets -> connections).
2. **DNA**: Check radar chart rendering and score logic.
3. **Timeline**: Perform two atlas gens, verify snapshot list, click "Compare" to check interest drifts.
4. **Graph**: Toggle graph view, hover/click lines, verify connections between music artists and movies.
5. **Chat**: Send questions (e.g. "What defines my taste?") and verify vector sources citation.
6. **Counterfactual**: Right-click to simulate deletion, verify shift narrative, add dummy items.

### Version Control & Deployment
- After coding each major phase, stage changes, commit with clean messages:
  `git commit -m "feat: implement Phase X - [Feature Name]"`
- Push to GitHub: `git push origin main`
