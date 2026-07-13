from fastapi import APIRouter, Depends, HTTPException, status, Header
from typing import Optional
from sqlalchemy.orm import Session
from ..db import get_db, DNAProfile, AtlasResult, User
from .auth import get_current_user
from ..ml.dna import calculate_dna_profile

router = APIRouter(prefix="/api/dna", tags=["dna"])

@router.get("")
def get_dna_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    x_gemini_key: Optional[str] = Header(None, alias="X-Gemini-Key")
):
    """
    Retrieves the latest cached DNA Profile for the user.
    If the profile does not exist or is stale (i.e. older than the latest AtlasResult),
    re-calculates the scores and summary and updates the database.
    """
    # 1. Fetch latest AtlasResult
    latest_atlas = db.query(AtlasResult).filter(AtlasResult.user_id == current_user.id).order_by(AtlasResult.created_at.desc()).first()
    if not latest_atlas:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No AtlasResult found. Please generate your Identity Atlas first!"
        )

    # 2. Fetch latest DNAProfile
    latest_dna = db.query(DNAProfile).filter(DNAProfile.user_id == current_user.id).order_by(DNAProfile.created_at.desc()).first()

    # 3. Recalculate if DNA profile doesn't exist or is older than the atlas result
    if not latest_dna or latest_dna.created_at < latest_atlas.created_at:
        try:
            profile_data = calculate_dna_profile(current_user.id, db, gemini_key=x_gemini_key)
            
            # Delete older profiles to save space, keeping only the latest
            db.query(DNAProfile).filter(DNAProfile.user_id == current_user.id).delete()
            
            latest_dna = DNAProfile(
                user_id=current_user.id,
                scores=profile_data["scores"],
                summary=profile_data["summary"]
            )
            db.add(latest_dna)
            db.commit()
            db.refresh(latest_dna)
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to calculate DNA profile: {str(e)}"
            )

    return {
        "scores": latest_dna.scores,
        "summary": latest_dna.summary,
        "created_at": latest_dna.created_at
    }
