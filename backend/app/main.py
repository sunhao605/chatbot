from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import lifespan_engine
from app.routers import chat, conversations, models


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with lifespan_engine():
        yield


app = FastAPI(
    title="Chatbot API",
    description="类 ChatGPT 对话问答系统后端",
    version="0.2.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(conversations.router)
app.include_router(chat.router)
app.include_router(models.router)


@app.get("/health")
async def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "chatbot-backend"}
