import redis
from .config import settings

class RedisCache:
    def __init__(self):
        self.client = None

    def connect(self):
        try:
            self.client = redis.from_url(settings.REDIS_URL, decode_responses=True)
            # Test connection
            self.client.ping()
            print("Connected to Redis successfully!")
        except Exception as e:
            print(f"Failed to connect to Redis: {e}")
            self.client = None

    def get(self, key: str):
        if not self.client:
            return None
        try:
            return self.client.get(key)
        except Exception:
            return None

    def set(self, key: str, value: str, expire: int = None):
        if not self.client:
            return False
        try:
            self.client.set(key, value, ex=expire)
            return True
        except Exception:
            return False

    def delete(self, key: str):
        if not self.client:
            return False
        try:
            self.client.delete(key)
            return True
        except Exception:
            return False

redis_cache = RedisCache()
