AVAILABLE_MODELS: list[dict[str, str | bool]] = [
    {
        "id": "deepseek-v4-flash",
        "name": "对话模型",
        "description": "DeepSeek V4 Flash，快速直接回答",
        "supports_reasoning": False,
    },
    {
        "id": "deepseek-v4-pro",
        "name": "推理模型",
        "description": "DeepSeek V4 Pro，展示思考过程",
        "supports_reasoning": True,
    },
]

CHAT_MODEL_IDS = {"deepseek-v4-flash", "deepseek-chat"}
REASONER_MODEL_IDS = {"deepseek-v4-pro", "deepseek-reasoner"}
