import json

from app.config import settings


def sse_event(event_type: str, **payload: object) -> str:
    data = {"type": event_type, **payload}
    return f"data: {json.dumps(data, ensure_ascii=False)}\n\n"


def estimate_tokens(text: str) -> int:
    return max(1, len(text) // 2)


def truncate_messages(
    messages: list[dict[str, str]],
    max_messages: int,
    max_tokens: int,
) -> list[dict[str, str]]:
    if not messages:
        return []

    system_msgs = [m for m in messages if m["role"] == "system"]
    non_system = [m for m in messages if m["role"] != "system"]

    kept: list[dict[str, str]] = [non_system[-1]]
    total_tokens = estimate_tokens(kept[0]["content"])

    for msg in reversed(non_system[:-1]):
        msg_tokens = estimate_tokens(msg["content"])
        if len(kept) + 1 > max_messages:
            break
        if total_tokens + msg_tokens > max_tokens:
            break
        kept.insert(0, msg)
        total_tokens += msg_tokens

    return system_msgs + kept


def to_llm_messages(messages: list) -> list[dict[str, str]]:
    """仅传 role + content，strip reasoning_content。"""
    return [{"role": m.role, "content": m.content} for m in messages if m.content]
