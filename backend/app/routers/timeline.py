import logging
from fastapi import APIRouter, Depends, HTTPException, status, Header
from typing import Optional
from sqlalchemy.orm import Session
import google.generativeai as genai
import json

from ..db import get_db, AtlasSnapshot, User
from .auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/timeline", tags=["timeline"])

def calculate_cosine_similarity(v1, v2):
    if not v1 or not v2:
        return 0.0
    dot_product = sum(a * b for a, b in zip(v1, v2))
    norm_v1 = sum(a * a for a in v1) ** 0.5
    norm_v2 = sum(b * b for b in v2) ** 0.5
    if norm_v1 == 0 or norm_v2 == 0:
        return 0.0
    return dot_product / (norm_v1 * norm_v2)

@router.get("/snapshots")
def get_snapshots(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get all snapshots for the logged-in user.
    """
    snapshots = db.query(AtlasSnapshot).filter(
        AtlasSnapshot.user_id == current_user.id
    ).order_by(AtlasSnapshot.created_at.desc()).all()
    
    return [
        {
            "id": snap.id,
            "label": snap.label,
            "interest_count": len(snap.interests_snapshot) if snap.interests_snapshot else 0,
            "created_at": snap.created_at
        }
        for snap in snapshots
    ]

@router.get("/snapshots/{id}")
def get_snapshot(
    id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get specific snapshot details.
    """
    snap = db.query(AtlasSnapshot).filter(
        AtlasSnapshot.id == id,
        AtlasSnapshot.user_id == current_user.id
    ).first()
    
    if not snap:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Snapshot not found."
        )
        
    return {
        "id": snap.id,
        "label": snap.label,
        "interests": snap.interests_snapshot,
        "clusters": snap.clusters_snapshot,
        "created_at": snap.created_at
    }

@router.get("/compare")
def compare_snapshots(
    id1: str,
    id2: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    x_gemini_key: Optional[str] = Header(None, alias="X-Gemini-Key")
):
    """
    Compare two snapshots and calculate changes, similarity, and a shift narrative.
    """
    snap1 = db.query(AtlasSnapshot).filter(
        AtlasSnapshot.id == id1,
        AtlasSnapshot.user_id == current_user.id
    ).first()
    
    snap2 = db.query(AtlasSnapshot).filter(
        AtlasSnapshot.id == id2,
        AtlasSnapshot.user_id == current_user.id
    ).first()
    
    if not snap1 or not snap2:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="One or both snapshots not found."
        )
        
    interests1 = snap1.interests_snapshot or []
    interests2 = snap2.interests_snapshot or []
    
    set1 = {(item["name"], item["type"]) for item in interests1}
    set2 = {(item["name"], item["type"]) for item in interests2}
    
    # Calculate additions and removals
    added = [f"{name} ({type_})" for name, type_ in (set2 - set1)]
    removed = [f"{name} ({type_})" for name, type_ in (set1 - set2)]
    
    # Calculate similarity percentage
    similarity_percentage = 50
    
    if snap1.user_embedding and snap2.user_embedding:
        cosine_sim = calculate_cosine_similarity(snap1.user_embedding, snap2.user_embedding)
        # Cosine similarity is [-1, 1]. Let's map typical positive domain [0.5, 1.0] to 0-100
        # or simply return int(cosine_sim * 100)
        similarity_percentage = max(0, min(100, int(cosine_sim * 100)))
    else:
        # Fallback to Jaccard
        union_len = len(set1.union(set2))
        if union_len > 0:
            jaccard = len(set1.intersection(set2)) / union_len
            similarity_percentage = int(jaccard * 100)
            
    # Generate Narrative
    narrative = ""
    if x_gemini_key:
        try:
            genai.configure(api_key=x_gemini_key)
            model = genai.GenerativeModel("gemini-1.5-flash")
            
            prompt = f"""
            You are a poetic cultural psychologist. Analyze the following taste evolution between two periods:
            
            Period 1 Interests: {[item["name"] for item in interests1]}
            Period 2 Interests: {[item["name"] for item in interests2]}
            
            Items Added: {added}
            Items Removed: {removed}
            Overall Semantic Similarity: {similarity_percentage}%
            
            Write a 2-sentence poetic, premium narrative summarizing how their taste has evolved, shifted, or consolidated.
            Do not use markdown. Keep it elegant.
            """
            response = model.generate_content(prompt)
            narrative = response.text.strip()
        except Exception as e:
            logger.error(f"Gemini timeline comparison failed: {e}")
            narrative = ""
            
    if not narrative:
        # Heuristic fallback
        if similarity_percentage >= 90:
            narrative = "Your taste profile remains highly stable. The core constellation of your interests continues to orbit the same semantic themes with minor refinements."
        elif similarity_percentage >= 70:
            narrative = f"Your identity is undergoing a steady evolution. The introduction of works like {', '.join(added[:2]) if added else 'new interests'} has gently shifted your coordinate space while preserving your main aesthetic clusters."
        else:
            narrative = f"A significant drift has occurred in your cultural orbit. By embracing {', '.join(added[:3]) if added else 'new genres'} and stepping away from older tastes, your semantic universe has re-aligned around fresh thematic centers."
            
    return {
        "similarity_percentage": similarity_percentage,
        "items_added": added,
        "items_removed": removed,
        "narrative": narrative
    }
