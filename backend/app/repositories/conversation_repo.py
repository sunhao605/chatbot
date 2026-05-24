from datetime import datetime

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.conversation import Conversation, utcnow
from app.models.message import Message


class ConversationNotFoundError(Exception):
    pass


class ConversationRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def list_conversations(self) -> list[Conversation]:
        result = await self.session.execute(
            select(Conversation).order_by(Conversation.updated_at.desc())
        )
        return list(result.scalars().all())

    async def create_conversation(self, title: str, model: str) -> Conversation:
        conversation = Conversation(title=title, model=model)
        self.session.add(conversation)
        await self.session.flush()
        return conversation

    async def get_conversation(self, conversation_id: str) -> Conversation | None:
        result = await self.session.execute(
            select(Conversation)
            .where(Conversation.id == conversation_id)
            .options(selectinload(Conversation.messages))
        )
        return result.scalar_one_or_none()

    async def update_conversation(
        self,
        conversation_id: str,
        *,
        title: str | None = None,
        model: str | None = None,
    ) -> Conversation:
        conversation = await self.get_conversation(conversation_id)
        if not conversation:
            raise ConversationNotFoundError
        if title is not None:
            conversation.title = title
        if model is not None:
            conversation.model = model
        conversation.updated_at = utcnow()
        await self.session.flush()
        return conversation

    async def delete_conversation(self, conversation_id: str) -> None:
        conversation = await self.get_conversation(conversation_id)
        if not conversation:
            raise ConversationNotFoundError
        await self.session.delete(conversation)

    async def get_messages(self, conversation_id: str) -> list[Message]:
        result = await self.session.execute(
            select(Message)
            .where(Message.conversation_id == conversation_id)
            .order_by(Message.created_at)
        )
        return list(result.scalars().all())

    async def add_message(
        self,
        conversation_id: str,
        role: str,
        content: str,
        reasoning_content: str | None = None,
    ) -> Message:
        message = Message(
            conversation_id=conversation_id,
            role=role,
            content=content,
            reasoning_content=reasoning_content,
        )
        self.session.add(message)
        await self.session.flush()
        return message

    async def delete_message(self, message_id: str) -> None:
        await self.session.execute(delete(Message).where(Message.id == message_id))

    async def delete_last_assistant(self, conversation_id: str) -> None:
        messages = await self.get_messages(conversation_id)
        for message in reversed(messages):
            if message.role == "assistant":
                await self.session.delete(message)
                await self.session.flush()
                return

    async def touch_conversation(self, conversation_id: str) -> None:
        conversation = await self.get_conversation(conversation_id)
        if conversation:
            conversation.updated_at = utcnow()
            await self.session.flush()
