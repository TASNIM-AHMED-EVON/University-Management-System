"""
Embedding microservice — Sentence-Transformers (all-MiniLM-L6-v2), self-hosted, free.

Run with:
    uvicorn main:app --host 0.0.0.0 --port 8000

The Node backend calls POST /embed with { "texts": ["..."] } and gets
back { "embeddings": [[...], ...] }, each a 384-dimensional vector
matching the `vector(384)` columns in schema.sql.
"""

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from sentence_transformers import SentenceTransformer
from typing import List

app = FastAPI(title="University RAG Embedding Service")

# Loaded once at startup — reused for every request.
model = SentenceTransformer("all-MiniLM-L6-v2")


class EmbedRequest(BaseModel):
    texts: List[str]


class EmbedResponse(BaseModel):
    embeddings: List[List[float]]


@app.get("/health")
def health():
    return {"status": "ok", "model": "all-MiniLM-L6-v2", "dimensions": 384}


@app.post("/embed", response_model=EmbedResponse)
def embed(req: EmbedRequest):
    if not req.texts:
        raise HTTPException(status_code=400, detail="texts must be a non-empty list")

    vectors = model.encode(req.texts, normalize_embeddings=True)
    return {"embeddings": [v.tolist() for v in vectors]}
