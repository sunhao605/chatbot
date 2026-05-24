from collections.abc import AsyncGenerator

from openai import AsyncOpenAI

from app.config import settings
from app.services.llm.types import StreamChunk


class OpenAIStreamClient:
    def __init__(self) -> None:
        self.client = AsyncOpenAI(
            api_key=settings.openai_api_key,
            base_url=settings.openai_base_url,
        )

    async def stream_raw(
        self,
        messages: list[dict[str, str]],
        api_model: str,
    ) -> AsyncGenerator[tuple[str, str], None]:
        settings.require_llm_configured()
        stream = await self.client.chat.completions.create(
            model=api_model,
            messages=messages,
            stream=True,
        )

        async for chunk in stream:
            if not chunk.choices:
                continue
            delta = chunk.choices[0].delta

            reasoning = getattr(delta, "reasoning_content", None)
            if reasoning:
                yield "reasoning", reasoning

            content = getattr(delta, "content", None)
            if content:
                yield "content", content
