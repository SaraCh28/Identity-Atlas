import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Identity Atlas API"
    
    # Database Configurations
    # Defaults use "localhost" for local execution, but will be overridden in docker by env variables
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "postgresql://postgres:postgrespassword@localhost:5433/identity_atlas"
    ).replace("postgres://", "postgresql://")
    REDIS_URL: str = os.getenv(
        "REDIS_URL", 
        "redis://localhost:6379/0"
    )
    QDRANT_URL: str = os.getenv(
        "QDRANT_URL", 
        "http://localhost:6333"
    )
    
    # API Keys
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    
    # Spotify Configuration
    SPOTIFY_CLIENT_ID: str = os.getenv("SPOTIFY_CLIENT_ID", "")
    SPOTIFY_CLIENT_SECRET: str = os.getenv("SPOTIFY_CLIENT_SECRET", "")
    SPOTIFY_REDIRECT_URI: str = os.getenv(
        "SPOTIFY_REDIRECT_URI", 
        "http://localhost:3000/api/spotify/callback"
    )
    
    # Security
    JWT_SECRET: str = os.getenv("JWT_SECRET", "supersecretatlaskey123")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 1 week

    class Config:
        case_sensitive = True

settings = Settings()
