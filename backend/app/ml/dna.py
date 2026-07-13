import json
import logging
from sqlalchemy.orm import Session
from ..db import AtlasResult, Interest
import google.generativeai as genai

logger = logging.getLogger(__name__)

def calculate_dna_profile(user_id: str, db: Session, gemini_key: str = None) -> dict:
    """
    Computes a psychographic profile (6 dimensions: 0-100) and a personality summary
    based on the user's latest Atlas clusters and interests.
    """
    # 1. Fetch latest AtlasResult and all Interests
    atlas = db.query(AtlasResult).filter(AtlasResult.user_id == user_id).order_by(AtlasResult.created_at.desc()).first()
    interests = db.query(Interest).filter(Interest.user_id == user_id).all()

    if not interests:
        return {
            "scores": {
                "Curiosity": 50,
                "Darkness": 50,
                "Nostalgia": 50,
                "Optimism": 50,
                "Adventure": 50,
                "Creativity": 50
            },
            "summary": "Your taste profile is still expanding. Connect more sources to reveal your DNA."
        }

    # 2. Extract text context from interests and clusters
    text_corpus = []
    
    # Add interest names and types
    for item in interests:
        text_corpus.append(f"{item.name} ({item.type})")
        
    # Add cluster details
    num_bridges = 0
    if atlas and atlas.clusters:
        try:
            clusters_dict = atlas.clusters
            if isinstance(clusters_dict, str):
                clusters_dict = json.loads(clusters_dict)
            
            for cid, cdata in clusters_dict.items():
                name = cdata.get("name", "")
                desc = cdata.get("description", "")
                themes = cdata.get("themes", [])
                explain = cdata.get("explainability", "")
                bridge = cdata.get("bridge", None)
                
                text_corpus.append(name)
                text_corpus.append(desc)
                text_corpus.append(explain)
                if themes:
                    text_corpus.append(" ".join(themes))
                
                if bridge:
                    num_bridges += 1
        except Exception as e:
            logger.error(f"Error parsing clusters for DNA: {e}")

    full_text = " ".join(text_corpus).lower()

    # Helper function to count keyword matches
    def count_keywords(keywords):
        return sum(full_text.count(kw) for kw in keywords)

    # 3. Calculate Scores (0-100)
    
    # Curiosity: medium diversity + bridges count
    unique_types = set(i.type for i in interests)
    curiosity_base = len(unique_types) * 25 # up to 75
    curiosity_bridges = num_bridges * 10
    curiosity = min(100, max(30, curiosity_base + curiosity_bridges))

    # Darkness
    dark_kws = ["existential", "psychological", "dystopia", "tragedy", "dark", "melancholic", "sad", "bleak", "gore", "horror", "cyberpunk", "death", "loneliness", "shadow", "gothic", "angst"]
    darkness = min(100, max(10, 30 + count_keywords(dark_kws) * 6))

    # Nostalgia
    nostalgia_kws = ["retro", "80s", "90s", "classic", "vintage", "nostalgia", "nostalgic", "old school", "synthwave", "tribute", "history", "memory", "decade", "remake", "antique", "past"]
    nostalgia = min(100, max(15, 25 + count_keywords(nostalgia_kws) * 10))

    # Optimism
    optimism_kws = ["hopeful", "lighthearted", "cheerful", "comedy", "happy", "fun", "warm", "slice of life", "optimistic", "joy", "peaceful", "bright", "uplifting", "wholesome", "family", "romantic"]
    optimism = min(100, max(10, 100 - (darkness * 0.6) + count_keywords(optimism_kws) * 8))

    # Adventure
    adventure_kws = ["epic", "saga", "journey", "exploration", "space", "action", "adventure", "quest", "travel", "odyssey", "star", "cosmic", "fantasy", "hero", "battle", "combat", "sci-fi"]
    adventure = min(100, max(20, 25 + count_keywords(adventure_kws) * 8))

    # Creativity
    creativity_kws = ["electronic", "experimental", "avant-garde", "synth", "progressive", "creative", "indie", "art", "psychedelic", "unique", "complex", "hybrid", "fusion", "alternative", "orchestral", "abstract"]
    creativity = min(100, max(20, 30 + count_keywords(creativity_kws) * 8))

    scores = {
        "Curiosity": int(curiosity),
        "Darkness": int(darkness),
        "Nostalgia": int(nostalgia),
        "Optimism": int(optimism),
        "Adventure": int(adventure),
        "Creativity": int(creativity)
    }

    # 4. Generate Summary Text
    summary = ""
    if gemini_key:
        try:
            genai.configure(api_key=gemini_key)
            model = genai.GenerativeModel("gemini-1.5-flash")
            
            prompt = f"""
            You are a poetic cultural psychologist. Analyze the following psychographic scores derived from a user's tastes in music, anime, and film:
            {json.dumps(scores)}
            
            Generate a 2-sentence poetic profile summary synthesis that explains the unique combination of their top traits.
            Do not use markdown formatting. Be insightful, creative, and premium.
            """
            response = model.generate_content(prompt)
            summary = response.text.strip()
        except Exception as e:
            logger.error(f"Gemini DNA generation failed: {e}")
            summary = ""

    # Heuristic fallback if Gemini fails or is not available
    if not summary:
        # Sort dimensions by score to find top 2
        sorted_dims = sorted(scores.items(), key=lambda x: x[1], reverse=True)
        top1, val1 = sorted_dims[0]
        top2, val2 = sorted_dims[1]

        combinations = {
            ("Curiosity", "Creativity"): "A restless seeker of intellectual novelty, your taste blends avant-garde curiosity with high creative expression, constantly crossing borders to find unique semantic synthesis.",
            ("Darkness", "Creativity"): "Drawn to the shadow side of artistic expression, you explore complex psychological depths and experimental textures with a creative eye that finds beauty in melancholy.",
            ("Darkness", "Adventure"): "An explorer of epic yet tragic landscapes, your preferences span dark sci-fi sagas and existential journeys that test the boundaries of human experience.",
            ("Optimism", "Adventure"): "A hopeful wanderer of bright and heroic worlds, your taste highlights uplifting narratives, wholesome journeys, and lighthearted epic exploration.",
            ("Nostalgia", "Creativity"): "A vintage soul in a digital universe, you blend retro synthwave textures with indie artfulness, constantly looking back to recreate the aesthetics of the past.",
        }

        # Default fallback text
        fallback = f"Your identity is defined by a high degree of {top1} ({val1}) and {top2} ({val2}), indicating a profile that is highly responsive to unique {top1.lower()} signals and {top2.lower()} narratives."
        
        # Try to find matching combination pair
        pair = (top1, top2)
        summary = combinations.get(pair, combinations.get((top2, top1), fallback))

    return {
        "scores": scores,
        "summary": summary
    }
