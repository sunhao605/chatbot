import asyncio

from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import async_session_factory
from app.schemas.chat import ChatStreamRequest
from app.services.chat_service import ChatService

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("/stream")
async def chat_stream(body: ChatStreamRequest) -> StreamingResponse:
    async def event_generator():
        async with async_session_factory() as session:
            service = ChatService(session)
            try:
                async for event in service.stream_chat(
                    body.conversation_id,
                    body.message,
                    regenerate=body.regenerate,
                    model_override=body.model,
                ):
                    yield event
                await session.commit()
            except asyncio.CancelledError:
                await session.commit()
                raise
            except Exception:
                await session.rollback()
                raise

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
