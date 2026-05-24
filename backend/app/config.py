from pydantic_settings import BaseSettings, SettingsConfigDict

from app.models_registry import CHAT_MODEL_IDS, REASONER_MODEL_IDS

# 前端 model id → PackyAPI 实际模型名
MODEL_MAP: dict[str, str] = {
    "deepseek-v4-flash": "deepseek-v4-flash",
    "deepseek-v4-pro": "deepseek-v4-pro",
    "deepseek-chat": "deepseek-v4-flash",
    "deepseek-reasoner": "deepseek-v4-pro",
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    openai_api_key: str = ""
    openai_base_url: str = "https://www.packyapi.com/v1"
    chat_model: str = "deepseek-v4-flash"
    reasoner_model: str = "deepseek-v4-pro"
    default_model: str = "deepseek-v4-pro"
    database_url: str = "sqlite+aiosqlite:///./data/chatbot.db"
    cors_origins: str = "http://localhost:3000"
    max_context_messages: int = 20
    max_context_tokens: int = 8000

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    def resolve_model(self, model_id: str) -> str:
        return MODEL_MAP.get(model_id, model_id)

    def supports_reasoning(self, model_id: str) -> bool:
        return model_id in REASONER_MODEL_IDS

    @property
    def llm_configured(self) -> bool:
        return bool(self.openai_api_key.strip())

    def require_llm_configured(self) -> None:
        if not self.llm_configured:
            raise RuntimeError(
                "未配置 OPENAI_API_KEY。请复制 backend/.env.example 为 backend/.env 并填入 API Key。"
            )


settings = Settings()
