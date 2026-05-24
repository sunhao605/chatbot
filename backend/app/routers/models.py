from fastapi import APIRouter

from app.models_registry import AVAILABLE_MODELS
from app.schemas.models import ModelInfo, ModelListResponse

router = APIRouter(prefix="/api/models", tags=["models"])


@router.get("", response_model=ModelListResponse)
async def list_models() -> ModelListResponse:
    models = [ModelInfo(**item) for item in AVAILABLE_MODELS]  # type: ignore[arg-type]
    return ModelListResponse(models=models)
