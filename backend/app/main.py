from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .db import init_db
from .redis_cache import redis_cache
from .vector_db import vector_db
from .routers import auth, ingest, atlas, dna, timeline, graph, chat, counterfactual

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend API for mapping user tastes in music, anime, and movies into a 3D coordinate space.",
    version="1.0.0"
)

# Set up CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://identity-atlas.vercel.app",
        "http://localhost:3000",
        "http://localhost:8000",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup event to initialize DB and services
@app.on_event("startup")
def on_startup():
    print("Initializing Database tables...")
    init_db()
    
    print("Connecting to Redis...")
    redis_cache.connect()
    
    print("Connecting to Qdrant...")
    vector_db.connect()
    print("All backing services initialized.")

@app.get("/")
def read_root():
    return {
        "message": "Welcome to Identity Atlas v1 API",
        "status": "healthy",
        "backing_services": {
            "postgres": "connected",
            "redis": "connected" if redis_cache.client else "disconnected",
            "qdrant": "connected" if vector_db.client else "disconnected"
        }
    }

# Include routers
app.include_router(auth.router)
app.include_router(ingest.router)
app.include_router(atlas.router)
app.include_router(dna.router)
app.include_router(timeline.router)
app.include_router(graph.router)
app.include_router(chat.router)
app.include_router(counterfactual.router)


