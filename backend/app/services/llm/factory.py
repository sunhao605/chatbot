from app.config import settings
from app.models_registry import CHAT_MODEL_IDS
from app.services.llm.services import ChatModelService, ReasonerModelService


class LLMServiceFactory:
    @staticmethod
    def create(model_id: str) -> ChatModelService | ReasonerModelService:
        api_model = settings.resolve_model(model_id)
        if model_id in CHAT_MODEL_IDS:
            return ChatModelService(model_id=model_id, api_model=api_model)
        return ReasonerModelService(model_id=model_id, api_model=api_model)

    @staticmethod
    def supports_reasoning(model_id: str) -> bool:
        return model_id not in CHAT_MODEL_IDS
