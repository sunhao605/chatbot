from collections.abc import AsyncGenerator

from app.services.llm.openai_client import OpenAIStreamClient
from app.services.llm.types import StreamChunk


class ChatModelService:
    """对话模型：仅向前端推送 content，忽略 reasoning。"""

    supports_reasoning = False

    def __init__(self, model_id: str, api_model: str) -> None:
        self.model_id = model_id
        self.api_model = api_model
        self._client = OpenAIStreamClient()

    async def stream_chat(
        self, messages: list[dict[str, str]]
    ) -> AsyncGenerator[StreamChunk, None]:
        async for event_type, text in self._client.stream_raw(messages, self.api_model):
            if event_type == "content":
                yield StreamChunk(type="content", content=text)


class ReasonerModelService:
    """推理模型：推送 reasoning + content 双流。"""

    supports_reasoning = True

    def __init__(self, model_id: str, api_model: str) -> None:
        self.model_id = model_id
        self.api_model = api_model
        self._client = OpenAIStreamClient()

    async def stream_chat(
        self, messages: list[dict[str, str]]
    ) -> AsyncGenerator[StreamChunk, None]:
        async for event_type, text in self._client.stream_raw(messages, self.api_model):
            yield StreamChunk(type=event_type, content=text)
