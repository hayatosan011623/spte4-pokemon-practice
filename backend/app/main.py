"""
FastAPI メインアプリ — Pokemon MVP Backend
@spec SPEC-API-001
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db
from app.routers import auth, save


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(title="Pokemon MVP API", version="0.2.0", lifespan=lifespan)

# CORS（フロントエンドから接続可能に）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(save.router)


@app.get("/api/health")
async def health():
    return {"status": "ok"}
