from fastapi import APIRouter, Depends, HTTPException, status, Header
from typing import Optional
from datetime import datetime
from sqlalchemy.orm import Session
from ..db import get_db, Interest, AtlasResult, User, AtlasSnapshot
from .auth import get_current_user
from ..ml.pipeline import run_ml_pipeline
from ..ml.insights import generate_insights
from ..ml.recommender import upsert_user_interests_to_qdrant, get_similar_recommendations, get_hybrid_recommendations

router = APIRouter(prefix="/api/atlas", tags=["atlas"])

@router.post("/generate")
def generate_atlas(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    x_gemini_key: Optional[str] = Header(None)
):
    """
    Run the ML pipeline over all connected user interests.
    Generates embeddings, projects to 3D, clusters, and creates AI themes.
    """
    # 1. Fetch all interests for this user
    interests = db.query(Interest).filter(Interest.user_id == current_user.id).all()
    
    if not interests:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No connected accounts or interests found. Please connect Spotify, AniList, or Letterboxd first!"
        )
        
    # Format interest list for pipeline
    interests_list = [
        {"id": item.id, "name": item.name, "type": item.type}
        for item in interests
    ]
    interests_by_id = {item["id"]: item for item in interests_list}
    
    try:
        # 2. Run ML embedding, UMAP reduction, and HDBSCAN clustering
        pipeline_results = run_ml_pipeline(interests_list)
        
        # 3. Generate AI insights/labels for clusters
        enriched_clusters = generate_insights(pipeline_results["clusters"], interests_by_id, api_key=x_gemini_key)
        
        # 4. Save embeddings to Qdrant
        if pipeline_results["embeddings"]:
            upsert_user_interests_to_qdrant(
                user_id=current_user.id,
                interests=interests_list,
                embeddings=pipeline_results["embeddings"]
            )
            
        # 5. Save Atlas Result in PostgreSQL (overwriting/updating past results)
        db.query(AtlasResult).filter(AtlasResult.user_id == current_user.id).delete()
        
        atlas_result = AtlasResult(
            user_id=current_user.id,
            user_embedding=pipeline_results["user_embedding"],
            coordinates=pipeline_results["coordinates"],
            clusters=enriched_clusters,
            insights=None
        )
        
        db.add(atlas_result)
        
        # 6. Save a persistent snapshot in the timeline
        label = datetime.utcnow().strftime("%B %Y - %H:%M")
        snapshot = AtlasSnapshot(
            user_id=current_user.id,
            label=label,
            interests_snapshot=interests_list,
            clusters_snapshot=enriched_clusters,
            user_embedding=pipeline_results["user_embedding"]
        )
        db.add(snapshot)
        
        db.commit()
        db.refresh(atlas_result)
        
        # Return full payload for visualization
        return {
            "user_id": current_user.id,
            "interests": interests_list,
            "user_embedding": atlas_result.user_embedding,
            "coordinates": atlas_result.coordinates,
            "clusters": atlas_result.clusters
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate Identity Atlas: {str(e)}"
        )

@router.get("/latest")
def get_latest_atlas(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """
    Get the latest generated Atlas coordinates and clusters for the user.
    """
    result = db.query(AtlasResult).filter(AtlasResult.user_id == current_user.id).order_by(AtlasResult.created_at.desc()).first()
    
    if not result:
        return {"exists": False}
        
    # Fetch user interests to accompany coordinates
    interests = db.query(Interest).filter(Interest.user_id == current_user.id).all()
    interests_list = [
        {"id": item.id, "name": item.name, "type": item.type}
        for item in interests
    ]
    
    return {
        "exists": True,
        "data": {
            "user_id": current_user.id,
            "interests": interests_list,
            "user_embedding": result.user_embedding,
            "coordinates": result.coordinates,
            "clusters": result.clusters
        }
    }

@router.get("/recommend")
def get_recommendations(name: str, type: str, current_user: User = Depends(get_current_user)):
    """
    Legacy endpoint: simple Qdrant vector space similarity search.
    """
    recs = get_similar_recommendations(
        name=name,
        item_type=type,
        user_id=current_user.id,
        limit=5
    )
    return {"name": name, "type": type, "recommendations": recs}

@router.get("/discover")
def get_discovery(
    name: str,
    type: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Hybrid recommendation endpoint.
    Returns cluster-aware recommendations with a narrative discovery phrase:
    "Users who enjoy [Cluster Theme] themes often discover..."

    Combines:
    - Qdrant vector ANN search (content-based filtering)
    - Cluster-aware re-ranking (items in adjacent clusters get a boost)
    - Narrative generation using real cluster labels
    """
    # Load user's latest atlas result for cluster context
    atlas_result = db.query(AtlasResult).filter(
        AtlasResult.user_id == current_user.id
    ).order_by(AtlasResult.created_at.desc()).first()

    clusters = atlas_result.clusters if atlas_result else None

    # Load user interests for cluster membership lookup
    interests = db.query(Interest).filter(Interest.user_id == current_user.id).all()
    interests_list = [
        {"id": item.id, "name": item.name, "type": item.type}
        for item in interests
    ]

    result = get_hybrid_recommendations(
        name=name,
        item_type=type,
        user_id=current_user.id,
        clusters=clusters,
        interests=interests_list,
        limit=6
    )

    return {
        "name": name,
        "type": type,
        **result
    }
