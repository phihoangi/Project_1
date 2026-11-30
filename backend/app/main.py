from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.agent.llm import is_llm_configured
from app.api.routes import router as api_router
from app.config import settings
from app.db import SessionLocal
from app.seed.seed import seed_database
from app.services.knowledge_service import knowledge_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    with SessionLocal() as db:
        seed_database(db, reset=False)
    knowledge_service.index_documents()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description=(
        "Backend API & Hybrid AI Agent (LangGraph + Function Calling + RAG) hỗ trợ cư dân "
        "và quản lý dịch vụ khu đô thị Vinhomes Ocean Park 1 (Bản mô phỏng học thuật Project 1)."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.get("/health")
@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "version": app.version,
        "env": settings.APP_ENV,
        "llm_provider": settings.LLM_PROVIDER,
        "gemini_model": settings.GEMINI_MODEL,
        "llm_configured": is_llm_configured(),
        "rag_chunks_indexed": len(knowledge_service.chunks),
    }

