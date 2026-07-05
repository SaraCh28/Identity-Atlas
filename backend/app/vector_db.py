from qdrant_client import QdrantClient
from qdrant_client.http import models
from .config import settings

class VectorDB:
    def __init__(self):
        self.client = None
        self.collection_name = "interests"

    def connect(self):
        try:
            self.client = QdrantClient(url=settings.QDRANT_URL)
            self.init_collection()
            print("Connected to Qdrant and collection initialized!")
        except Exception as e:
            print(f"Failed to connect to Qdrant: {e}")
            self.client = None

    def init_collection(self):
        if not self.client:
            return
        
        # Check if collection exists
        collections = self.client.get_collections().collections
        exists = any(c.name == self.collection_name for c in collections)
        
        if not exists:
            # Create collection for 384D vectors (all-MiniLM-L6-v2 size)
            self.client.create_collection(
                collection_name=self.collection_name,
                vectors_config=models.VectorParams(
                    size=384,
                    distance=models.Distance.COSINE
                )
            )
            print(f"Created Qdrant collection: {self.collection_name}")

    def upsert_interests(self, points):
        """
        points: List of dicts containing id, vector, and payload.
        """
        if not self.client or not points:
            return False
        
        try:
            qdrant_points = [
                models.PointStruct(
                    id=p["id"],
                    vector=p["vector"],
                    payload=p["payload"]
                )
                for p in points
            ]
            self.client.upsert(
                collection_name=self.collection_name,
                points=qdrant_points
            )
            return True
        except Exception as e:
            print(f"Error upserting to Qdrant: {e}")
            return False

    def search_similar(self, query_vector: list, limit: int = 5, filter_user_id: str = None, exclude_name: str = None):
        """
        Find items with vectors close to the query_vector.
        Optionally filter by user_id or exclude a specific interest name.
        """
        if not self.client:
            return []
        
        try:
            # Construct filters if needed
            must_filters = []
            if filter_user_id:
                must_filters.append(
                    models.FieldCondition(
                        key="user_id",
                        match=models.MatchValue(value=filter_user_id)
                    )
                )
            
            # Note: We can search globally or restrict search depending on preference.
            # To get recommendations from all users' data or a global pool, we do not filter by user_id.
            # But we can exclude the current item name from recommendations.
            if exclude_name:
                # We can add an exclude filter. Let's do that if needed.
                pass

            query_filter = models.Filter(must=must_filters) if must_filters else None

            results = self.client.search(
                collection_name=self.collection_name,
                query_vector=query_vector,
                query_filter=query_filter,
                limit=limit + 1,  # Fetch one extra in case we filter out the input item itself
                with_payload=True
            )
            
            cleaned_results = []
            for r in results:
                # Exclude the input item name if it's the exact same item
                if exclude_name and r.payload.get("name").lower() == exclude_name.lower():
                    continue
                cleaned_results.append({
                    "id": r.id,
                    "score": r.score,
                    "name": r.payload.get("name"),
                    "type": r.payload.get("type"),
                    "user_id": r.payload.get("user_id")
                })
            
            return cleaned_results[:limit]
        except Exception as e:
            print(f"Error searching Qdrant: {e}")
            return []

vector_db = VectorDB()
