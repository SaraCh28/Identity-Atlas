import json
import google.generativeai as genai
from ..config import settings

def get_gemini_label(items: list[dict], api_key: str = None) -> dict:
    """
    Query Gemini API to get a cluster title, theme, tags, and detailed explainability.
    """
    key_to_use = api_key or settings.GEMINI_API_KEY
    if not key_to_use:
        return None
        
    try:
        genai.configure(api_key=key_to_use)
        model = genai.GenerativeModel('gemini-1.5-flash')
        
        # Prepare list of items
        items_desc = ", ".join([f"'{item['name']}' ({item['type']})" for item in items])
        
        prompt = f"""
        Analyze the following group of cultural interests (music artists, anime, and movies):
        {items_desc}
        
        Identify the underlying common theme, vibe, or philosophical connection between these works.
        
        Return a JSON object containing:
        1. "label": A short, poetic, and premium 2-4 word title for this cluster (e.g., "Futuristic Philosophy", "Melodic Melancholy", "Epic Conflicts").
        2. "description": A 1-2 sentence description explaining the connection and what this says about the user's taste.
        3. "themes": A list of 3-5 tags representing key genres, vibes, or philosophical concepts (e.g., ["Cyberpunk", "Dystopian", "Existentialism"]).
        4. "explainability": A detailed paragraph explaining WHY these items are grouped together in a vector embedding space. Discuss shared structural themes, mood, or concepts.
        5. "bridge_comment": A short creative explanation of how the music, movies, or anime in this cluster complement each other (e.g. "The melancholic sound of Radiohead acts as the perfect soundtrack to the quiet isolation in Her").
        
        Format the output strictly as JSON. No markdown wrappers.
        """
        
        response = model.generate_content(prompt)
        text = response.text.strip()
        
        # Strip potential markdown formatting
        if text.startswith("```json"):
            text = text[7:]
        if text.endswith("```"):
            text = text[:-3]
            
        data = json.loads(text.strip())
        required_keys = ["label", "description", "themes", "explainability", "bridge_comment"]
        if all(k in data for k in required_keys):
            return data
    except Exception as e:
        print(f"Gemini API failed: {e}")
        
    return None

def get_heuristic_label(items: list[dict], cluster_id: str) -> dict:
    """
    Heuristic rule-based fallback when Gemini API is unavailable.
    Analyzes item types and keywords to build detailed, premium explainability structures.
    """
    # Count types
    types = [it["type"] for it in items]
    names = [it["name"].lower() for it in items]
    
    # Check for specific genre associations by keywords
    sci_fi_keywords = ["interstellar", "blade runner", "arrival", "her", "matrix", "steins;gate", "dune", "lupin", "psycho pass", "cyberpunk", "daft punk", "kavinsky", "justice"]
    dark_epic_keywords = ["attack on titan", "vinland", "berserk", "death note", "monster", "demon slayer", "dark knight", "fight club", "se7en", "kendrick", "travis", "drake"]
    melancholic_keywords = ["the weeknd", "lanadel rey", "frank ocean", "phoebe bridgers", "charlotte", "her", "eternal sunshine", "silent voice", "your name", "radiohead", "strokes", "mitski"]
    electronic_pop_keywords = ["daft punk", "justice", "deadmau5", "kanye", "travis scott", "drake", "dua lipa", "the weeknd", "gesaffelstein", "perturbator", "carpenter"]
    
    has_scifi = any(kw in name for name in names for kw in sci_fi_keywords)
    has_dark = any(kw in name for name in names for kw in dark_epic_keywords)
    has_melancholy = any(kw in name for name in names for kw in melancholic_keywords)
    has_pop_electro = any(kw in name for name in names for kw in electronic_pop_keywords)
    
    if has_scifi:
        label = "Futuristic Contemplation"
        description = "You are drawn to speculative narratives that question human identity, technology, and our place in the cosmos."
        themes = ["Sci-Fi", "Cyberpunk", "Existentialism", "Futurism"]
        explainability = "These works share a deep philosophical focus on speculation, human consciousness, and technology. UMAP positioned them closely because they examine the interface between humans and the digital/cosmic frontier, combining neon aesthetics with introspective inquiries."
        bridge_comment = "The synths of Kavinsky and Daft Punk form the perfect cyberpunk soundscape for the neon-drenched dystopias of Blade Runner and Psycho-Pass."
    elif has_dark:
        label = "Epic Conflict & Human Nature"
        description = "Your taste leans towards intense, high-stakes narratives exploring morality, struggle, and the darker facets of the human condition."
        themes = ["Psychological Thriller", "Dark Drama", "Moral Ambiguity", "Epic Struggle"]
        explainability = "This cluster contains high-tension psychological works exploring tragedy, survival, and moral degradation. The sentence embeddings cluster them together because they share themes of existential struggle, survival, and dark psychological battles."
        bridge_comment = "The grand, tragic energy of Vinland Saga and Attack on Titan pairs naturally with the heavy, atmospheric beats of Travis Scott and Kendrick Lamar."
    elif has_melancholy:
        label = "Melancholic Introspection"
        description = "You connect deeply with reflective, emotionally charged works that explore loneliness, heartbreak, and quiet beauty."
        themes = ["Melancholy", "Dream Pop", "Introspection", "Indie Drama"]
        explainability = "This cluster groups reflective and emotional works focused on human relationships, alienation, and vulnerability. UMAP aligned these because they share soft, dreamlike moods and a focus on intimate human feelings."
        bridge_comment = "The fragile emotional states in Eternal Sunshine of the Spotless Mind are mirrored beautifully by Phoebe Bridgers' and Frank Ocean's introspective lyrics."
    elif has_pop_electro:
        label = "Sleek Synthetics & Heavy Beats"
        description = "A combination of modern production, electronic textures, and strong rhythmic structures that create a premium auditory landscape."
        themes = ["Electronic", "Modern Pop", "Synthwave", "Rhythmic Beats"]
        explainability = "This cluster groups modern beat-driven artists and works defined by high-fidelity synth production and electronic design. UMAP positioned these together due to shared musical syntax and sleek late-night vibes."
        bridge_comment = "The driving rhythm of Daft Punk matches perfectly with modern high-energy rap and late-night cinematic pop like Kavinsky."
    else:
        # Generic labeling based on dominant types
        music_count = types.count("music") + types.count("artist")
        anime_count = types.count("anime")
        movie_count = types.count("movie")
        
        if music_count > anime_count and music_count > movie_count:
            label = f"Sonic Soundscapes {cluster_id}"
            description = "A cluster of musical influences that set the rhythm of your identity."
            themes = ["Music", "Auditory", "Sonic Culture"]
            explainability = "A cluster formed entirely by musical taste. These artists are linked mathematically through genre tropes, lyrical structure, and audio styling, forming a major node in your sonic identity."
            bridge_comment = "These music tracks provide the overarching cadence for your daily aesthetic experience."
        elif anime_count > music_count and anime_count > movie_count:
            label = f"Animated Chronicles {cluster_id}"
            description = "A collection of epic stories, expressive visuals, and Japanese narratives that capture your imagination."
            themes = ["Anime", "Shonen", "Seinen", "Visual Lore"]
            explainability = "A cluster centered around anime and animated adaptations. These works share visual themes, high-stakes narratives, and expressive character designs that represent your animation preferences."
            bridge_comment = "The high-fantasy animations in this cluster form the visual backbone of your digital preferences."
        elif movie_count > music_count and movie_count > anime_count:
            label = f"Cinematic Narratives {cluster_id}"
            description = "A gallery of films and directors that shape your visual and storytelling preferences."
            themes = ["Cinema", "Auteur", "Directorial", "Screenplays"]
            explainability = "A group of films clustered together by semantic alignment. These screenplays and directorial styles share critical pacing, visual palettes, and storytelling conventions."
            bridge_comment = "These films collectively define the cinematography and narrative styles that move you."
        else:
            label = f"Eclectic Fusion {cluster_id}"
            description = "A diverse cluster blending music, visual cinema, and animation, bridging multiple mediums."
            themes = ["Cross-Medium", "Fusion", "Eclectic Vibe"]
            explainability = "An eclectic cluster bridging music, animation, and cinema. UMAP identified conceptual links between the audio styles and visual themes of these items, creating a multi-sensory taste node."
            bridge_comment = "The musical rhythm of these artists is mirrored by the pacing and visual vibes of the movies in this node."
            
    return {
        "label": label, 
        "description": description,
        "themes": themes,
        "explainability": explainability,
        "bridge_comment": bridge_comment
    }

def generate_insights(clusters: dict, interests_by_id: dict, api_key: str = None) -> dict:
    """
    Enrich clusters with titles, thematic descriptions, themes tags, explainability, and bridges.
    """
    enriched_clusters = {}
    
    for cid, cdata in clusters.items():
        # Get list of interests belonging to this cluster
        items = [interests_by_id[item_id] for item_id in cdata["items"] if item_id in interests_by_id]
        
        if not items:
            continue
            
        # Try Gemini API
        insight = get_gemini_label(items, api_key)
        
        # Fallback to heuristics
        if not insight:
            insight = get_heuristic_label(items, cid)
            
        enriched_clusters[cid] = {
            "cluster_id": cdata["cluster_id"],
            "centroid": cdata["centroid"],
            "items": cdata["items"],
            "name": insight["label"],
            "description": insight["description"],
            "themes": insight["themes"],
            "explainability": insight["explainability"],
            "bridge_comment": insight["bridge_comment"],
            "nucleus": cdata.get("nucleus"),
            "bridge": cdata.get("bridge")
        }
        
    return enriched_clusters
