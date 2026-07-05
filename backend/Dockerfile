FROM python:3.11-slim

WORKDIR /app

# Install system dependencies needed for compiling UMAP/scikit-learn
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY app/ ./app/

# Expose the default port (Railway might override this)
EXPOSE 8000

# Run FastAPI app (use the PORT environment variable, default to 8000)
CMD uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}
