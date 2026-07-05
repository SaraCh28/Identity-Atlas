from ..vector_db import vector_db
from .pipeline import get_embeddings
import numpy as np


def upsert_user_interests_to_qdrant(user_id: str, interests: list[dict], embeddings: list[list[float]]):
    """
    Push interest embeddings and metadata payloads to Qdrant.
    interests: list of dicts with keys "id", "name", "type".
    embeddings: list of 384D floats.
    """
    points = []
    for idx, item in enumerate(interests):
        points.append({
            "id": item["id"],
            "vector": embeddings[idx],
            "payload": {
                "user_id": user_id,
                "name": item["name"],
                "type": item["type"]
            }
        })
    return vector_db.upsert_interests(points)


def _get_cluster_for_item(item_name: str, item_type: str, clusters: dict) -> dict | None:
    """
    Find which cluster an item belongs to based on name matching.
    clusters: the atlas clusters dict (keyed by cluster_id string).
    """
    if not clusters:
        return None
    name_lower = item_name.lower()
    for cid, cdata in clusters.items():
        if "items" in cdata:
            # items is a list of interest UUIDs — we need names to match
            # This is used with interests_by_id lookup from the caller
            pass
    return None


def _rerank_by_cluster_affinity(results: list[dict], source_cluster_id: str | None, clusters: dict) -> list[dict]:
    """
    Re-rank recommendation results by boosting items from adjacent/similar clusters.
    Items from the same thematic neighbourhood get a small score boost.
    """
    if not source_cluster_id or not clusters:
        return results

    # Build a hue-based cluster adjacency: clusters with nearby IDs (sorted by id order) are "adjacent"
    cluster_ids = sorted(clusters.keys())
    source_idx = cluster_ids.index(source_cluster_id) if source_cluster_id in cluster_ids else -1

    adjacent_ids = set()
    if source_idx >= 0:
        # Adjacent = 1 position away in sorted cluster order
        if source_idx > 0:
            adjacent_ids.add(cluster_ids[source_idx - 1])
        if source_idx < len(cluster_ids) - 1:
            adjacent_ids.add(cluster_ids[source_idx + 1])

    reranked = []
    for r in results:
        boost = 0.0
        r_cluster = r.get("cluster_id")
        if r_cluster is not None:
            if str(r_cluster) == source_cluster_id:
                boost = 0.05   # Same cluster — slight penalty to encourage discovery
            elif str(r_cluster) in adjacent_ids:
                boost = 0.03   # Adjacent cluster — slight boost for related-but-different themes
        r["score"] = min(1.0, r["score"] + boost)
        reranked.append(r)

    reranked.sort(key=lambda x: x["score"], reverse=True)
    return reranked


def _generate_discovery_narrative(item_name: str, cluster_label: str | None, recommendations: list[dict]) -> str:
    """
    Generate a human-readable narrative sentence for the recommendation panel.
    Uses the cluster's thematic label to construct a meaningful discovery statement.
    """
    if not recommendations:
        return f"No discoveries found beyond {item_name} yet — your taste is uniquely singular."

    # Pick the top 2 names for the narrative
    top_names = [r["name"] for r in recommendations[:2] if r.get("name")]

    if cluster_label:
        if len(top_names) >= 2:
            return (
                f"Users drawn to {cluster_label} themes often discover "
                f"**{top_names[0]}** and **{top_names[1]}** orbiting nearby in semantic space."
            )
        elif len(top_names) == 1:
            return (
                f"Users drawn to {cluster_label} themes often discover "
                f"**{top_names[0]}** in the same cosmic neighbourhood."
            )
    else:
        if len(top_names) >= 2:
            return (
                f"Your interest in **{item_name}** shares semantic space with "
                f"**{top_names[0]}** and **{top_names[1]}** — thematically entangled works."
            )

    return f"The vector signature of **{item_name}** resonates with closely orbiting cultural works."


def get_hybrid_recommendations(
    name: str,
    item_type: str,
    user_id: str = None,
    clusters: dict = None,
    interests: list[dict] = None,
    limit: int = 6
) -> dict:
    """
    Hybrid recommender combining:
    1. Content-based vector similarity search (Qdrant ANN)
    2. Cluster-aware re-ranking for discovery diversity
    3. Narrative generation for the "Users who enjoy X often discover..." phrase

    Returns:
        {
            "narrative": str,
            "recommendations": list[dict],
            "cluster_context": { "name": str, "themes": list[str] } | None
        }
    """
    # 1. Generate embedding for query item
    embeddings = get_embeddings([name])
    if not embeddings:
        return {
            "narrative": _generate_discovery_narrative(name, None, []),
            "recommendations": [],
            "cluster_context": None
        }

    query_vector = embeddings[0]

    # 2. Search Qdrant for nearest neighbours
    raw_results = vector_db.search_similar(
        query_vector=query_vector,
        limit=limit + 5,  # Fetch extras to allow re-ranking to cull
        filter_user_id=None,
        exclude_name=name
    )

    # 3. Find source item's cluster (to determine context label and re-rank signal)
    source_cluster_id = None
    cluster_context = None

    if interests and clusters:
        # Match this item's name to find its cluster_id
        for interest in interests:
            if interest["name"].lower() == name.lower():
                item_id = interest["id"]
                # Find cluster containing this item_id
                for cid, cdata in clusters.items():
                    if item_id in cdata.get("items", []):
                        source_cluster_id = cid
                        cluster_context = {
                            "name": cdata.get("name", f"Cluster {cid}"),
                            "themes": cdata.get("themes", []),
                            "description": cdata.get("description", "")
                        }
                        break
                break

    # 4. Cluster-aware re-ranking
    if source_cluster_id and clusters:
        raw_results = _rerank_by_cluster_affinity(raw_results, source_cluster_id, clusters)

    # 5. Trim to limit after re-ranking
    results = raw_results[:limit]

    # 6. Fill with thematic fallbacks if vector db is sparse
    if len(results) < limit:
        results = _fill_fallback_recommendations(name, item_type, results, limit)

    # 7. Generate narrative
    cluster_label = cluster_context["name"] if cluster_context else None
    narrative = _generate_discovery_narrative(name, cluster_label, results)

    return {
        "narrative": narrative,
        "recommendations": results,
        "cluster_context": cluster_context
    }


def get_similar_recommendations(name: str, item_type: str, user_id: str = None, limit: int = 5):
    """
    Legacy function — simple Qdrant nearest-neighbour search.
    Kept for backwards compatibility with /api/atlas/recommend.
    """
    embeddings = get_embeddings([name])
    if not embeddings:
        return []

    query_vector = embeddings[0]
    results = vector_db.search_similar(
        query_vector=query_vector,
        limit=limit,
        filter_user_id=None,
        exclude_name=name
    )

    if len(results) < limit:
        results = _fill_fallback_recommendations(name, item_type, results, limit)

    return results


def _fill_fallback_recommendations(name: str, item_type: str, current_recs: list, limit: int) -> list:
    """
    Add smart fallback recommendations based on item type and keywords
    when the Qdrant vector index is sparse (few users have generated atlases).
    """
    needed = limit - len(current_recs)
    if needed <= 0:
        return current_recs

    fallbacks = []
    name_lower = name.lower()

    # Anime fallbacks — thematic keyword matching
    if item_type == "anime":
        if any(kw in name_lower for kw in ["titan", "vinland", "berserk", "demon slayer"]):
            fallbacks = ["Death Note", "Monster", "Code Geass", "Jujutsu Kaisen", "Fullmetal Alchemist: Brotherhood"]
        elif any(kw in name_lower for kw in ["steins", "lain", "psycho", "evangelion"]):
            fallbacks = ["Serial Experiments Lain", "Ergo Proxy", "Neon Genesis Evangelion", "Ghost in the Shell", "Texhnolyze"]
        elif any(kw in name_lower for kw in ["hunter", "hxh"]):
            fallbacks = ["Fullmetal Alchemist: Brotherhood", "Mob Psycho 100", "One Punch Man", "Promised Neverland", "Vinland Saga"]
        else:
            fallbacks = ["Attack on Titan", "Steins;Gate", "Vinland Saga", "Hunter x Hunter", "Fullmetal Alchemist: Brotherhood"]

    # Movie fallbacks — thematic keyword matching
    elif item_type == "movie":
        if any(kw in name_lower for kw in ["interstellar", "blade runner", "arrival", "her", "ex machina"]):
            fallbacks = ["Blade Runner 2049", "Arrival", "Her", "Ex Machina", "Dune", "Moon"]
        elif any(kw in name_lower for kw in ["inception", "tenet", "prestige", "dark knight"]):
            fallbacks = ["The Prestige", "Tenet", "Dunkirk", "Inception", "Memento"]
        elif any(kw in name_lower for kw in ["fight club", "se7en", "zodiac"]):
            fallbacks = ["Se7en", "Zodiac", "American Psycho", "Nightcrawler", "The Social Network"]
        else:
            fallbacks = ["Interstellar", "Inception", "Blade Runner 2049", "The Dark Knight", "Fight Club", "Pulp Fiction"]

    # Music fallbacks — genre/artist keyword matching
    else:
        if any(kw in name_lower for kw in ["daft punk", "justice", "kavinsky", "gesaffelstein", "perturbator"]):
            fallbacks = ["Kavinsky", "Gesaffelstein", "Justice", "M83", "Carpenter Brut", "Deadmau5"]
        elif any(kw in name_lower for kw in ["weeknd", "travis", "drake", "metro"]):
            fallbacks = ["Travis Scott", "Drake", "Metro Boomin", "SZA", "Post Malone", "21 Savage"]
        elif any(kw in name_lower for kw in ["kendrick", "tyler", "frank ocean", "earl"]):
            fallbacks = ["Tyler, The Creator", "Frank Ocean", "Earl Sweatshirt", "Vince Staples", "Saba"]
        elif any(kw in name_lower for kw in ["radiohead", "tame impala", "strokes", "arctic"]):
            fallbacks = ["Radiohead", "Tame Impala", "The Strokes", "LCD Soundsystem", "Foals", "Vampire Weekend"]
        elif any(kw in name_lower for kw in ["phoebe", "mitski", "lana", "boygenius", "bon iver"]):
            fallbacks = ["Phoebe Bridgers", "Mitski", "Lana Del Rey", "Boygenius", "Bon Iver", "Sufjan Stevens"]
        else:
            fallbacks = ["Kendrick Lamar", "Daft Punk", "The Weeknd", "Tame Impala", "Radiohead", "Frank Ocean"]

    # De-duplicate against existing results
    existing_names = {r["name"].lower() for r in current_recs}
    existing_names.add(name_lower)

    for f in fallbacks:
        if f.lower() not in existing_names:
            current_recs.append({
                "id": f"fallback-{f}",
                "score": 0.82,
                "name": f,
                "type": item_type,
                "user_id": "system"
            })
            existing_names.add(f.lower())
            if len(current_recs) >= limit:
                break

    return current_recs
