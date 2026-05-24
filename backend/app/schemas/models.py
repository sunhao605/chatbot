from pydantic import BaseModel


class ModelInfo(BaseModel):
    id: str
    name: str
    description: str
    supports_reasoning: bool


class ModelListResponse(BaseModel):
    models: list[ModelInfo]
