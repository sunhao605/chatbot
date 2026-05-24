import asyncio
from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.repositories.conversation_repo import ConversationRepository
from app.services.llm.factory import LLMServiceFactory
from app.services.llm_utils import sse_event, to_llm_messages, truncate_messages


class ChatService:
    def __init__(self, session: AsyncSession) -> None:
        self.repo = ConversationRepository(session)

    async def stream_chat(
        self,
        conversation_id: str,
        user_message: str,
        regenerate: bool = False,
        model_override: str | None = None,
    ) -> AsyncGenerator[str, None]:
        conversation = await self.repo.get_conversation(conversation_id)
        if not conversation:
            yield sse_event("error", message="会话不存在")
            return

        model_id = model_override or conversation.model
        llm_service = LLMServiceFactory.create(model_id)
        supports_reasoning = llm_service.supports_reasoning

        history = await self.repo.get_messages(conversation_id)
        is_first_message = len(history) == 0

        if regenerate:
            await self.repo.delete_last_assistant(conversation_id)
            history = await self.repo.get_messages(conversation_id)
            llm_messages = truncate_messages(
                to_llm_messages(history),
                settings.max_context_messages,
                settings.max_context_tokens,
            )
        else:
            llm_messages = truncate_messages(
                to_llm_messages(history) + [{"role": "user", "content": user_message}],
                settings.max_context_messages,
                settings.max_context_tokens,
            )

        reasoning_parts: list[str] = []
        content_parts: list[str] = []
        assistant_message_id: str | None = None

        try:
            async for chunk in llm_service.stream_chat(llm_messages):
                if chunk.type == "reasoning":
                    reasoning_parts.append(chunk.content)
                    yield sse_event("reasoning", content=chunk.content)
                else:
                    content_parts.append(chunk.content)
                    yield sse_event("content", content=chunk.content)

            if not regenerate:
                await self.repo.add_message(conversation_id, "user", user_message)

            reasoning_content = (
                "".join(reasoning_parts) if supports_reasoning and reasoning_parts else None
            )
            content = "".join(content_parts)

            assistant = await self.repo.add_message(
                conversation_id,
                "assistant",
                content,
                reasoning_content=reasoning_content,
            )
            assistant_message_id = assistant.id

            if is_first_message and not regenerate:
                title = user_message.strip()
                if len(title) > 30:
                    title = f"{title[:30]}..."
                await self.repo.update_conversation(conversation_id, title=title)

            if model_override and model_override != conversation.model:
                await self.repo.update_conversation(conversation_id, model=model_id)

            await self.repo.touch_conversation(conversation_id)
            yield sse_event("done", message_id=assistant_message_id)

        except asyncio.CancelledError:
            if content_parts or reasoning_parts:
                if not regenerate:
                    existing = await self.repo.get_messages(conversation_id)
                    if not existing or existing[-1].role != "user":
                        await self.repo.add_message(conversation_id, "user", user_message)
                reasoning_content = (
                    "".join(reasoning_parts)
                    if supports_reasoning and reasoning_parts
                    else None
                )
                await self.repo.add_message(
                    conversation_id,
                    "assistant",
                    "".join(content_parts),
                    reasoning_content=reasoning_content,
                )
                await self.repo.touch_conversation(conversation_id)
            raise

        except Exception as exc:  # noqa: BLE001
            yield sse_event("error", message=str(exc))
