from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import numpy as np
from ..db import get_db, Interest, AtlasResult, User
from .auth import get_current_user
from ..ml.pipeline import get_embeddings

router = APIRouter(prefix="/api/graph", tags=["graph"])

def cosine_similarity(v1, v2):
    dot = np.dot(v1, v2)
    norm1 = np.linalg.norm(v1)
    norm2 = np.linalg.norm(v2)
    if norm1 == 0 or norm2 == 0:
        return 0.0
    return float(dot / (norm1 * norm2))

@router.get("/edges")
def get_graph_edges(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """
    Calculate cross-medium semantic relationship edges (e.g. music <-> movie).
    Returns coordinates and similarity metrics for rendering 3D connections.
    """
    interests = db.query(Interest).filter(Interest.user_id == current_user.id).all()
    if len(interests) < 2:
        return {"edges": []}

    atlas_result = db.query(AtlasResult).filter(AtlasResult.user_id == current_user.id).order_by(AtlasResult.created_at.desc()).first()
    coords_map = atlas_result.coordinates if (atlas_result and atlas_result.coordinates) else {}

    interest_list = [
        {"id": item.id, "name": item.name, "type": item.type}
        for item in interests
    ]
    names = [item["name"] for item in interest_list]
    embeddings = get_embeddings(names)

    # Compute cross-medium candidate pairs
    candidate_edges = []
    for i in range(len(interest_list)):
        item1 = interest_list[i]
        emb1 = embeddings[i]
        c1 = coords_map.get(item1["id"], {"x": 0, "y": 0, "z": 0})
        
        for j in range(i + 1, len(interest_list)):
            item2 = interest_list[j]
            emb2 = embeddings[j]
            
            # Must be across different media types
            if item1["type"] != item2["type"]:
                sim = cosine_similarity(emb1, emb2)
                if sim >= 0.30:  # Threshold for semantic relevance
                    c2 = coords_map.get(item2["id"], {"x": 0, "y": 0, "z": 0})
                    candidate_edges.append({
                        "id": f"edge_{item1['id']}_{item2['id']}",
                        "source": item1["id"],
                        "target": item2["id"],
                        "source_name": item1["name"],
                        "target_name": item2["name"],
                        "source_type": item1["type"],
                        "target_type": item2["type"],
                        "similarity": round(sim, 3),
                        "source_coords": [c1.get("x", 0), c1.get("y", 0), c1.get("z", 0)],
                        "target_coords": [c2.get("x", 0), c2.get("y", 0), c2.get("z", 0)]
                    })

    # Sort edges by highest similarity and cap to top connections per node to avoid visual clutter
    candidate_edges.sort(key=lambda x: x["similarity"], reverse=True)
    
    # Cap edges per node to max 2
    node_edge_counts = {}
    filtered_edges = []
    for edge in candidate_edges:
        s, t = edge["source"], edge["target"]
        if node_edge_counts.get(s, 0) < 2 and node_edge_counts.get(t, 0) < 2:
            filtered_edges.append(edge)
            node_edge_counts[s] = node_edge_counts.get(s, 0) + 1
            node_edge_counts[t] = node_edge_counts.get(t, 0) + 1

    return {"edges": filtered_edges}
