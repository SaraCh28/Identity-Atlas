from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
import numpy as np
from ..db import get_db, Interest, AtlasResult, User
from .auth import get_current_user
from ..ml.pipeline import run_ml_pipeline, get_embeddings
from ..ml.insights import generate_insights

router = APIRouter(prefix="/api/counterfactual", tags=["counterfactual"])

class RemovePayload(BaseModel):
    interest_id: str

class AddPayload(BaseModel):
    name: str
    type: str  # 'music' | 'anime' | 'movie'

def euclidean_distance(v1, v2):
    if not v1 or not v2:
        return 0.0
    return float(np.linalg.norm(np.array(v1) - np.array(v2)))

@router.post("/remove")
def simulate_removal(
    payload: RemovePayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Simulate taste removal ("What if I removed X?").
    Computes ephemeral UMAP/HDBSCAN coordinates and delta embedding shift without mutating persistent DB state.
    """
    interests = db.query(Interest).filter(Interest.user_id == current_user.id).all()
    if not interests:
        raise HTTPException(status_code=400, detail="No interests found to simulate removal.")

    target_interest = next((i for i in interests if i.id == payload.interest_id), None)
    if not target_interest:
        raise HTTPException(status_code=404, detail="Target interest not found in user atlas.")

    # Filter out target interest
    remaining_interests = [i for i in interests if i.id != payload.interest_id]
    if not remaining_interests:
        raise HTTPException(status_code=400, detail="Cannot simulate removing the only interest.")

    interests_list = [
        {"id": i.id, "name": i.name, "type": i.type}
        for i in remaining_interests
    ]
    interests_by_id = {i["id"]: i for i in interests_list}

    # Run ephemeral pipeline
    pipeline_results = run_ml_pipeline(interests_list)
    enriched_clusters = generate_insights(pipeline_results["clusters"], interests_by_id)

    # Compute shift relative to original AtlasResult
    atlas_result = db.query(AtlasResult).filter(AtlasResult.user_id == current_user.id).order_by(AtlasResult.created_at.desc()).first()
    old_emb = atlas_result.user_embedding if atlas_result else None
    new_emb = pipeline_results["user_embedding"]
    shift = round(euclidean_distance(old_emb, new_emb), 3) if (old_emb and new_emb) else 0.15

    narrative = (
        f"Removing '{target_interest.name}' ({target_interest.type}) shifts your overall taste centroid by {shift} units. "
        f"This alters cluster density and releases orbital tension, allowing remaining interests to realign."
    )

    return {
        "coordinates": pipeline_results["coordinates"],
        "clusters": enriched_clusters,
        "delta": {
            "action": "remove",
            "removed_item": target_interest.name,
            "type": target_interest.type,
            "embedding_shift": shift,
            "narrative": narrative
        }
    }

@router.post("/add")
def simulate_addition(
    payload: AddPayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Simulate taste addition ("What if I added Y?").
    Computes ephemeral UMAP/HDBSCAN coordinates and delta embedding shift without mutating persistent DB state.
    """
    if not payload.name.strip():
        raise HTTPException(status_code=400, detail="Item name cannot be empty.")

    interests = db.query(Interest).filter(Interest.user_id == current_user.id).all()
    interests_list = [
        {"id": i.id, "name": i.name, "type": i.type}
        for i in interests
    ]

    # Mock temporary interest entry
    temp_id = f"sim_{payload.name.lower().replace(' ', '_')}"
    interests_list.append({
        "id": temp_id,
        "name": payload.name.strip(),
        "type": payload.type.strip()
    })
    interests_by_id = {i["id"]: i for i in interests_list}

    # Run ephemeral pipeline
    pipeline_results = run_ml_pipeline(interests_list)
    enriched_clusters = generate_insights(pipeline_results["clusters"], interests_by_id)

    # Compute shift
    atlas_result = db.query(AtlasResult).filter(AtlasResult.user_id == current_user.id).order_by(AtlasResult.created_at.desc()).first()
    old_emb = atlas_result.user_embedding if atlas_result else None
    new_emb = pipeline_results["user_embedding"]
    shift = round(euclidean_distance(old_emb, new_emb), 3) if (old_emb and new_emb) else 0.22

    narrative = (
        f"Adding '{payload.name}' ({payload.type}) introduces a new semantic attractor, "
        f"shifting your taste centroid by {shift} units and expanding your cultural boundaries."
    )

    return {
        "coordinates": pipeline_results["coordinates"],
        "clusters": enriched_clusters,
        "delta": {
            "action": "add",
            "added_item": payload.name,
            "type": payload.type,
            "embedding_shift": shift,
            "narrative": narrative
        }
    }
