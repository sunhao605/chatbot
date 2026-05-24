from datetime import datetime

from pydantic import BaseModel, Field


class ConversationCreate(BaseModel):
    title: str = "新对话"
    model: str = "deepseek-v4-pro"


class ConversationUpdate(BaseModel):
    title: str | None = None
    model: str | None = None


class ConversationSummary(BaseModel):
    id: str
    title: str
    model: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class MessageOut(BaseModel):
    id: str
    role: str
    content: str
    reasoning_content: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ConversationDetail(ConversationSummary):
    messages: list[MessageOut]


class ConversationListResponse(BaseModel):
    conversations: list[ConversationSummary]
