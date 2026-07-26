from datetime import datetime
import uuid
from sqlalchemy import create_engine, Column, String, DateTime, ForeignKey, JSON
from sqlalchemy.orm import declarative_base, sessionmaker, relationship
from .config import settings

engine = create_engine(settings.DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=True)
    google_id = Column(String, unique=True, index=True, nullable=True)
    password_hash = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    interests = relationship("Interest", back_populates="user", cascade="all, delete-orphan")
    atlas_results = relationship("AtlasResult", back_populates="user", cascade="all, delete-orphan")
    dna_profiles = relationship("DNAProfile", back_populates="user", cascade="all, delete-orphan")
    atlas_snapshots = relationship("AtlasSnapshot", back_populates="user", cascade="all, delete-orphan")
    chat_messages = relationship("ChatMessage", back_populates="user", cascade="all, delete-orphan")

class Interest(Base):
    __tablename__ = "interests"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    type = Column(String, nullable=False)  # 'music', 'anime', 'movie'
    name = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="interests")

class AtlasResult(Base):
    __tablename__ = "atlas_results"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    user_embedding = Column(JSON, nullable=True)  # 384D average vector
    clusters = Column(JSON, nullable=True)  # Discovered clusters details
    coordinates = Column(JSON, nullable=True)  # UMAP 3D coordinates for interests
    insights = Column(JSON, nullable=True)  # Cluster theme text summaries
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="atlas_results")

class DNAProfile(Base):
    __tablename__ = "dna_profiles"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    scores = Column(JSON, nullable=False)  # JSON dict: {Curiosity, Darkness, Nostalgia, Optimism, Adventure, Creativity}
    summary = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="dna_profiles")

class AtlasSnapshot(Base):
    __tablename__ = "atlas_snapshots"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    label = Column(String, nullable=False)
    interests_snapshot = Column(JSON, nullable=False)
    clusters_snapshot = Column(JSON, nullable=False)
    user_embedding = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="atlas_snapshots")

class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    role = Column(String, nullable=False)  # 'user' | 'assistant'
    content = Column(String, nullable=False)
    sources = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="chat_messages")

# Dependency to get db session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    Base.metadata.create_all(bind=engine)
    from sqlalchemy import text
    with engine.connect() as conn:
        try:
            conn.execute(text("SELECT password_hash FROM users LIMIT 1"))
        except Exception:
            # Rollback the aborted transaction block from the failed SELECT query
            try:
                conn.rollback()
            except Exception:
                pass
            print("Adding column 'password_hash' to table 'users'...")
            try:
                conn.execute(text("ALTER TABLE users ADD COLUMN password_hash VARCHAR(255)"))
                conn.commit()
                print("Column 'password_hash' successfully added.")
            except Exception as ex:
                print(f"Failed to add column: {ex}")
