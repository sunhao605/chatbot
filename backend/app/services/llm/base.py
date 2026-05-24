from collections.abc import AsyncGenerator
from typing import Protocol

from app.services.llm.types import StreamChunk


class BaseLLMService(Protocol):
    model_id: str
    api_model: str
    supports_reasoning: bool

    async def stream_chat(
        self, messages: list[dict[str, str]]
    ) -> AsyncGenerator[StreamChunk, None]: ...
