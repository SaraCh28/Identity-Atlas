from fastapi import APIRouter, Depends, HTTPException, status, Header
from pydantic import BaseModel
from typing import Optional, List
from sqlalchemy.orm import Session
import numpy as np
from ..db import get_db, Interest, AtlasResult, ChatMessage, User
from .auth import get_current_user
from ..ml.pipeline import get_embeddings
from ..config import settings

router = APIRouter(prefix="/api/chat", tags=["chat"])

class ChatPayload(BaseModel):
    message: str

def cosine_similarity(v1, v2):
    dot = np.dot(v1, v2)
    norm1 = np.linalg.norm(v1)
    norm2 = np.linalg.norm(v2)
    if norm1 == 0 or norm2 == 0:
        return 0.0
    return float(dot / (norm1 * norm2))

@router.post("/message")
def send_chat_message(
    payload: ChatPayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    x_gemini_key: Optional[str] = Header(None)
):
    """
    RAG-based AI Chat with Atlas.
    Retrieves user's relevant taste vectors from Qdrant/DB to contextually answer questions.
    Uses Gemini API if key is provided, or a fallback RAG responder.
    """
    user_query = payload.message.strip()
    if not user_query:
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    # 1. Save user message in DB
    user_msg = ChatMessage(user_id=current_user.id, role="user", content=user_query)
    db.add(user_msg)
    db.commit()

    # 2. Fetch user interests & latest Atlas clusters
    interests = db.query(Interest).filter(Interest.user_id == current_user.id).all()
    atlas_result = db.query(AtlasResult).filter(AtlasResult.user_id == current_user.id).order_by(AtlasResult.created_at.desc()).first()

    sources = []
    if interests:
        interest_names = [i.name for i in interests]
        # Embed query and interests
        query_emb = get_embeddings([user_query])[0]
        interest_embs = get_embeddings(interest_names)

        sims = []
        for idx, item in enumerate(interests):
            sim = cosine_similarity(query_emb, interest_embs[idx])
            sims.append({"id": item.id, "name": item.name, "type": item.type, "score": round(sim, 2)})

        sims.sort(key=lambda x: x["score"], reverse=True)
        top_matches = sims[:4]
        sources = [{"name": m["name"], "type": m["type"], "score": m["score"]} for m in top_matches]

    # 3. Generate response via Gemini or Fallback RAG synthesis
    gemini_key = x_gemini_key or settings.GEMINI_API_KEY
    assistant_content = None

    if gemini_key:
        try:
            import google.generativeai as genai
            genai.configure(api_key=gemini_key)
            model = genai.GenerativeModel("gemini-1.5-flash")
            
            source_summary = ", ".join([f"{s['name']} ({s['type']})" for s in sources]) if sources else "None"
            cluster_info = str(atlas_result.clusters) if atlas_result and atlas_result.clusters else "Unclustered"

            prompt = f"""You are the Identity Atlas Intelligence AI, an expert in personal culture mapping, psychographics, and recommendation theory.
The user is asking: "{user_query}"

User's top retrieved taste interests: {source_summary}
User's cluster insights: {cluster_info}

Provide a personalized, insightful, and inspiring 2-3 paragraph answer explaining their tastes, themes, and what makes their media constellation unique.
Be analytical yet creative."""

            response = model.generate_content(prompt)
            if response and response.text:
                assistant_content = response.text.strip()
        except Exception as e:
            print(f"Gemini API call failed, falling back to heuristic RAG: {e}")

    # Fallback heuristic RAG responder if Gemini unavailable
    if not assistant_content:
        top_names = [f"'{s['name']}'" for s in sources[:3]] if sources else ["your saved interests"]
        sources_str = ", ".join(top_names)
        
        assistant_content = (
            f"Based on your Identity Atlas constellation, your interest query strongly aligns with {sources_str}. "
            f"These works share deep semantic themes in atmosphere, aesthetic texture, and emotional narrative structure. "
            f"Exploring adjacent clusters in your constellation will yield complementary artistic discoveries."
        )

    # 4. Save assistant response in DB
    assistant_msg = ChatMessage(
        user_id=current_user.id,
        role="assistant",
        content=assistant_content,
        sources=sources
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)

    return {
        "id": assistant_msg.id,
        "role": assistant_msg.role,
        "content": assistant_msg.content,
        "sources": assistant_msg.sources,
        "created_at": assistant_msg.created_at.isoformat()
    }

@router.get("/history")
def get_chat_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """
    Get all chat message history for current user.
    """
    messages = db.query(ChatMessage).filter(
        ChatMessage.user_id == current_user.id
    ).order_by(ChatMessage.created_at.asc()).all()

    return [
        {
            "id": msg.id,
            "role": msg.role,
            "content": msg.content,
            "sources": msg.sources,
            "created_at": msg.created_at.isoformat()
        }
        for msg in messages
    ]
