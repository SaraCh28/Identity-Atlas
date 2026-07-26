import numpy as np
from sentence_transformers import SentenceTransformer
import umap
from sklearn.cluster import HDBSCAN

# Global model cache (lazy initialization)
_model = None

def get_model():
    global _model
    if _model is None:
        print("Loading SentenceTransformer model 'all-MiniLM-L6-v2'...")
        _model = SentenceTransformer('all-MiniLM-L6-v2')
        print("Model loaded successfully.")
    return _model

def get_embeddings(texts: list[str]) -> list[list[float]]:
    """
    Generate 384D embeddings for a list of interest names.
    """
    if not texts:
        return []
    model = get_model()
    embeddings = model.encode(texts)
    return [vec.tolist() for vec in embeddings]

def project_to_3d(embeddings: list[list[float]]) -> list[list[float]]:
    """
    Project 384D embeddings down to 3D space using UMAP.
    Includes adaptive parameter settings for small sample sizes.
    """
    n_samples = len(embeddings)
    if n_samples == 0:
        return []
    
    # Fallback for extremely small datasets where UMAP cannot fit
    if n_samples < 4:
        # Place them at simple geometric offsets
        offsets = [
            [0.0, 0.0, 0.0],
            [1.5, 1.0, -1.0],
            [-1.0, 2.0, 1.5]
        ]
        return [offsets[i % len(offsets)] for i in range(n_samples)]

    # Adaptive n_neighbors (must be less than number of samples)
    n_neighbors = min(15, max(2, n_samples - 1))
    
    try:
        reducer = umap.UMAP(
            n_components=3,
            n_neighbors=n_neighbors,
            min_dist=0.1,
            metric='cosine',
            random_state=42
        )
        coords = reducer.fit_transform(np.array(embeddings))
        # Normalize coordinates between -10 and 10 for better 3D scene placement
        coords_min = coords.min(axis=0)
        coords_max = coords.max(axis=0)
        coords_range = coords_max - coords_min
        
        # Avoid division by zero if all values are identical
        coords_range[coords_range == 0] = 1.0
        
        normalized_coords = -5.0 + 10.0 * (coords - coords_min) / coords_range
        return normalized_coords.tolist()
    except Exception as e:
        print(f"UMAP failed, using PCA/random fallback: {e}")
        # Simplistic random fallback centered at origin
        np.random.seed(42)
        random_coords = np.random.uniform(-5.0, 5.0, size=(n_samples, 3))
        return random_coords.tolist()

def cluster_interests(embeddings: list[list[float]], coords_3d: list[list[float]]) -> list[int]:
    """
    Cluster interests using HDBSCAN.
    """
    n_samples = len(embeddings)
    if n_samples < 5:
        # Too few items for real clustering, put them all in cluster -1 (unclustered/noise)
        return [-1] * n_samples
    
    # Adaptive cluster size
    min_cluster_size = max(2, min(5, n_samples // 8))
    min_samples = max(1, min_cluster_size // 2)
    
    try:
        # Clustering on the high-dimensional embeddings is often more accurate than on 3D coordinates,
        # but 3D coordinates can also be clustered. High-D embeddings yield better semantic groups.
        clusterer = HDBSCAN(
            min_cluster_size=min_cluster_size,
            min_samples=min_samples,
            metric='euclidean'
        )
        labels = clusterer.fit_predict(np.array(embeddings))
        return labels.tolist()
    except Exception as e:
        print(f"HDBSCAN failed: {e}")
        return [-1] * n_samples

def run_ml_pipeline(interests: list[dict]):
    """
    Full ML Pipeline wrapper.
    interests: list of dicts with keys "id", "name", "type".
    """
    if not interests:
        return {
            "user_embedding": None,
            "coordinates": {},
            "clusters": {}
        }
        
    names = [item["name"] for item in interests]
    
    # 1. Embed
    embeddings = get_embeddings(names)
    
    # 2. Reduce dimensions
    coords_3d = project_to_3d(embeddings)
    
    # 3. Cluster
    labels = cluster_interests(embeddings, coords_3d)
    
    # 4. Calculate User Embedding (Mean)
    user_emb = np.mean(np.array(embeddings), axis=0).tolist()
    
    # Organize outputs
    coordinates = {}
    clusters_map = {}
    
    id_to_emb = {item["id"]: embeddings[idx] for idx, item in enumerate(interests)}
    id_to_name = {item["id"]: item["name"] for item in interests}
    id_to_type = {item["id"]: item["type"] for item in interests}
    
    for idx, item in enumerate(interests):
        item_id = item["id"]
        coords = coords_3d[idx]
        cluster_id = int(labels[idx])
        
        coordinates[item_id] = {
            "x": coords[0],
            "y": coords[1],
            "z": coords[2],
            "cluster_id": cluster_id
        }
        
        if cluster_id != -1:
            if cluster_id not in clusters_map:
                clusters_map[cluster_id] = {
                    "cluster_id": cluster_id,
                    "items": [],
                    "coords_list": [],
                    "embeddings_list": []
                }
            clusters_map[cluster_id]["items"].append(item_id)
            clusters_map[cluster_id]["coords_list"].append(coords)
            clusters_map[cluster_id]["embeddings_list"].append(id_to_emb[item_id])
            
    # Helper for cosine similarity
    def cosine_similarity(v1, v2):
        dot = np.dot(v1, v2)
        norm1 = np.linalg.norm(v1)
        norm2 = np.linalg.norm(v2)
        if norm1 == 0 or norm2 == 0:
            return 0.0
        return float(dot / (norm1 * norm2))

    # Calculate Centroids, Nuclei, and Semantic Bridges for clusters
    clusters = {}
    for cid, cdata in clusters_map.items():
        coords_arr = np.array(cdata["coords_list"])
        centroid_3d = np.mean(coords_arr, axis=0).tolist()
        
        # Calculate 384D centroid
        embs_arr = np.array(cdata["embeddings_list"])
        centroid_384 = np.mean(embs_arr, axis=0)
        
        # Find Cluster Nucleus
        similarities = [cosine_similarity(emb, centroid_384) for emb in cdata["embeddings_list"]]
        nucleus_idx = int(np.argmax(similarities))
        nucleus_item_id = cdata["items"][nucleus_idx]
        nucleus = {
            "id": nucleus_item_id,
            "name": id_to_name[nucleus_item_id],
            "type": id_to_type[nucleus_item_id],
            "similarity": float(similarities[nucleus_idx])
        }
        
        # Find Semantic Bridges
        bridge = None
        best_sim = -1.0
        items_in_cluster = cdata["items"]
        
        # Try to find the best cross-medium pair first
        for i in range(len(items_in_cluster)):
            id1 = items_in_cluster[i]
            type1 = id_to_type[id1]
            emb1 = id_to_emb[id1]
            for j in range(i + 1, len(items_in_cluster)):
                id2 = items_in_cluster[j]
                type2 = id_to_type[id2]
                emb2 = id_to_emb[id2]
                
                if type1 != type2:
                    sim = cosine_similarity(emb1, emb2)
                    if sim > best_sim:
                        best_sim = sim
                        bridge = {
                            "item1": {"id": id1, "name": id_to_name[id1], "type": type1},
                            "item2": {"id": id2, "name": id_to_name[id2], "type": type2},
                            "similarity": float(sim)
                        }
                        
        # Fallback to the overall best pair if no cross-medium pair exists
        if not bridge and len(items_in_cluster) >= 2:
            for i in range(len(items_in_cluster)):
                id1 = items_in_cluster[i]
                emb1 = id_to_emb[id1]
                for j in range(i + 1, len(items_in_cluster)):
                    id2 = items_in_cluster[j]
                    emb2 = id_to_emb[id2]
                    sim = cosine_similarity(emb1, emb2)
                    if sim > best_sim:
                        best_sim = sim
                        bridge = {
                            "item1": {"id": id1, "name": id_to_name[id1], "type": id_to_type[id1]},
                            "item2": {"id": id2, "name": id_to_name[id2], "type": id_to_type[id2]},
                            "similarity": float(sim)
                        }
                        
        clusters[str(cid)] = {
            "cluster_id": cid,
            "centroid": {
                "x": centroid_3d[0],
                "y": centroid_3d[1],
                "z": centroid_3d[2]
            },
            "items": cdata["items"],
            "name": f"Cluster {cid}", # Will be overwritten by AI theme labeling
            "nucleus": nucleus,
            "bridge": bridge
        }
        
    return {
        "user_embedding": user_emb,
        "embeddings": embeddings,
        "coordinates": coordinates,
        "clusters": clusters
    }
