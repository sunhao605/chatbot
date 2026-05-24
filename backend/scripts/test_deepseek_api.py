#!/usr/bin/env python3
"""
DeepSeek API 接口探测脚本（Phase 2 前置测试）

用途：
- 验证 deepseek-chat / deepseek-reasoner 的请求与响应字段
- 记录流式 / 非流式返回结构，供前后端 SSE 对接参考

运行：
    cd backend
    source .venv/bin/activate
    pip install openai
    python scripts/test_deepseek_api.py
"""

from __future__ import annotations

import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from openai import OpenAI

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

# 从环境变量读取，配置方式与 backend/.env.example 一致
API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
BASE_URL = os.getenv("OPENAI_BASE_URL", "https://www.packyapi.com/v1").strip()
CHAT_MODEL = os.getenv("CHAT_MODEL", "deepseek-v4-flash").strip()
REASONER_MODEL = os.getenv("REASONER_MODEL", "deepseek-v4-pro").strip()
TEST_MESSAGE = "9.11 和 9.8 哪个更大？请简短回答。"

OUTPUT_DIR = BACKEND_DIR / "data" / "deepseek_probe"
OUTPUT_JSON = OUTPUT_DIR / "probe_results.json"
OUTPUT_MD = BACKEND_DIR.parent / "docs" / "DeepSeek接口探测报告.md"


def _require_api_key() -> None:
    if API_KEY:
        return
    print(
        "ERROR: 未配置 OPENAI_API_KEY。\n"
        "请复制 backend/.env.example 为 backend/.env，并填入你的 API Key。",
        file=sys.stderr,
    )
    sys.exit(1)


def _serialize(obj: Any) -> Any:
    """将 SDK 对象递归转为可 JSON 序列化的 dict。"""
    if obj is None or isinstance(obj, (str, int, float, bool)):
        return obj
    if isinstance(obj, list):
        return [_serialize(item) for item in obj]
    if isinstance(obj, dict):
        return {k: _serialize(v) for k, v in obj.items()}
    if hasattr(obj, "model_dump"):
        return _serialize(obj.model_dump())
    if hasattr(obj, "__dict__"):
        return _serialize(vars(obj))
    return str(obj)


def _collect_non_stream(client: OpenAI, model: str) -> dict[str, Any]:
    response = client.chat.completions.create(
        model=model,
        messages=[{"role": "user", "content": TEST_MESSAGE}],
        stream=False,
    )
    message = response.choices[0].message
    return {
        "mode": "non_stream",
        "model": model,
        "request": {
            "model": model,
            "messages": [{"role": "user", "content": TEST_MESSAGE}],
            "stream": False,
        },
        "response_top_level_keys": list(_serialize(response).keys()),
        "response_full": _serialize(response),
        "message_keys": list(_serialize(message).keys()),
        "content": getattr(message, "content", None),
        "reasoning_content": getattr(message, "reasoning_content", None),
        "role": getattr(message, "role", None),
    }


def _collect_stream(client: OpenAI, model: str, max_chunks: int = 30) -> dict[str, Any]:
    stream = client.chat.completions.create(
        model=model,
        messages=[{"role": "user", "content": TEST_MESSAGE}],
        stream=True,
    )

    chunks: list[dict[str, Any]] = []
    delta_keys_seen: set[str] = set()
    chunk_top_keys_seen: set[str] = set()
    reasoning_parts: list[str] = []
    content_parts: list[str] = []

    for i, chunk in enumerate(stream):
        chunk_dict = _serialize(chunk)
        chunks.append(chunk_dict)
        chunk_top_keys_seen.update(chunk_dict.keys())

        if chunk.choices:
            delta = chunk.choices[0].delta
            delta_dict = _serialize(delta)
            delta_keys_seen.update(delta_dict.keys())

            rc = getattr(delta, "reasoning_content", None)
            if rc:
                reasoning_parts.append(rc)
            c = getattr(delta, "content", None)
            if c:
                content_parts.append(c)

        if i + 1 >= max_chunks:
            break

    return {
        "mode": "stream",
        "model": model,
        "request": {
            "model": model,
            "messages": [{"role": "user", "content": TEST_MESSAGE}],
            "stream": True,
        },
        "chunks_collected": len(chunks),
        "chunk_top_level_keys": sorted(chunk_top_keys_seen),
        "delta_keys_seen": sorted(delta_keys_seen),
        "first_chunk": chunks[0] if chunks else None,
        "sample_chunks": chunks[:5],
        "last_chunk": chunks[-1] if chunks else None,
        "aggregated_reasoning_content": "".join(reasoning_parts) or None,
        "aggregated_content": "".join(content_parts) or None,
        "stream_phase_order": _detect_stream_phases(chunks),
    }


def _detect_stream_phases(chunks: list[dict[str, Any]]) -> list[str]:
    """检测流式 chunk 中 reasoning / content 的出现顺序。"""
    phases: list[str] = []
    last_phase: str | None = None

    for chunk in chunks:
        choices = chunk.get("choices") or []
        if not choices:
            continue
        delta = choices[0].get("delta") or {}
        phase: str | None = None
        if delta.get("reasoning_content"):
            phase = "reasoning"
        elif delta.get("content"):
            phase = "content"
        if phase and phase != last_phase:
            phases.append(phase)
            last_phase = phase

    return phases


def _build_markdown_report(results: dict[str, Any]) -> str:
    lines = [
        "# DeepSeek API 接口探测报告",
        "",
        f"> 自动生成时间：{results['generated_at']}",
        f"> 测试脚本：`backend/scripts/test_deepseek_api.py`",
        "",
        "## 1. 测试配置",
        "",
        "| 项 | 值 |",
        "|---|---|",
        f"| BASE_URL | `{results['base_url']}` |",
        f"| CHAT_MODEL | `{CHAT_MODEL}` |",
        f"| REASONER_MODEL | `{REASONER_MODEL}` |",
        f"| 测试问题 | {TEST_MESSAGE} |",
        "",
        "## 2. 探测结论（供 Phase 2 / 前端 SSE 对接）",
        "",
    ]

    for key, label in [
        ("chat_non_stream", "deepseek-chat 非流式"),
        ("chat_stream", "deepseek-chat 流式"),
        ("reasoner_non_stream", "deepseek-reasoner 非流式"),
        ("reasoner_stream", "deepseek-reasoner 流式"),
    ]:
        item = results["tests"][key]
        lines.append(f"### {label}")
        lines.append("")
        if item.get("error"):
            lines.append(f"**错误**: `{item['error']}`")
            lines.append("")
            continue

        if item["mode"] == "non_stream":
            lines.extend(
                [
                    f"- **响应顶层字段**: `{', '.join(item['response_top_level_keys'])}`",
                    f"- **message 字段**: `{', '.join(item['message_keys'])}`",
                    f"- **content**: {'有' if item.get('content') else '无'}",
                    f"- **reasoning_content**: {'有' if item.get('reasoning_content') else '无'}",
                    "",
                    "**message 示例（截断）**:",
                    "```json",
                    json.dumps(
                        {
                            "role": item.get("role"),
                            "content": (item.get("content") or "")[:200],
                            "reasoning_content": (item.get("reasoning_content") or "")[:200]
                            if item.get("reasoning_content")
                            else None,
                        },
                        ensure_ascii=False,
                        indent=2,
                    ),
                    "```",
                    "",
                ]
            )
        else:
            lines.extend(
                [
                    f"- **chunk 顶层字段**: `{', '.join(item['chunk_top_level_keys'])}`",
                    f"- **delta 出现过的字段**: `{', '.join(item['delta_keys_seen'])}`",
                    f"- **流式阶段顺序**: `{' → '.join(item['stream_phase_order']) or '无'}`",
                    f"- **聚合 reasoning_content 长度**: {len(item.get('aggregated_reasoning_content') or '')}",
                    f"- **聚合 content 长度**: {len(item.get('aggregated_content') or '')}",
                    "",
                    "**首个 chunk 结构**:",
                    "```json",
                    json.dumps(item.get("first_chunk"), ensure_ascii=False, indent=2),
                    "```",
                    "",
                    "**含 reasoning 的 chunk 示例**:",
                    "```json",
                    json.dumps(
                        _find_sample_chunk(item.get("sample_chunks", []), "reasoning_content"),
                        ensure_ascii=False,
                        indent=2,
                    ),
                    "```",
                    "",
                    "**含 content 的 chunk 示例**:",
                    "```json",
                    json.dumps(
                        _find_sample_chunk(item.get("sample_chunks", []), "content"),
                        ensure_ascii=False,
                        indent=2,
                    ),
                    "```",
                    "",
                ]
            )

    lines.extend(
        [
            "## 3. 前后端 SSE 事件映射建议",
            "",
            "| DeepSeek 流式字段 | 后端 SSE type | 前端处理 |",
            "|---|---|---|",
            "| `delta.reasoning_content` | `reasoning` | 追加到 `reasoning_content`，展示在 ReasoningBlock |",
            "| `delta.content` | `content` | 追加到 assistant `content`，Markdown 渲染 |",
            "| 流结束 | `done` | 结束 loading，持久化消息 |",
            "",
            "## 4. 多轮对话注意事项",
            "",
            "1. **传给 DeepSeek 的 messages 只能包含 `role` + `content`**",
            "2. **`reasoning_content` 不得回传**，否则 API 返回 400",
            "3. **数据库存储** 可保留 `reasoning_content` 供 UI 回看",
            "4. **deepseek-chat** 仅有 `content`，无 `reasoning_content`",
            "",
            "## 5. 完整 JSON 原始结果",
            "",
            f"详见：`backend/data/deepseek_probe/probe_results.json`",
            "",
        ]
    )

    return "\n".join(lines)


def _find_sample_chunk(chunks: list[dict[str, Any]], field: str) -> dict[str, Any] | None:
    for chunk in chunks:
        choices = chunk.get("choices") or []
        if not choices:
            continue
        delta = choices[0].get("delta") or {}
        if delta.get(field):
            return chunk
    return None


def main() -> int:
    _require_api_key()
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    client = OpenAI(api_key=API_KEY, base_url=BASE_URL)
    results: dict[str, Any] = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "base_url": BASE_URL,
        "tests": {},
    }

    test_cases = [
        ("chat_non_stream", CHAT_MODEL, False),
        ("chat_stream", CHAT_MODEL, True),
        ("reasoner_non_stream", REASONER_MODEL, False),
        ("reasoner_stream", REASONER_MODEL, True),
    ]

    for name, model, is_stream in test_cases:
        print(f"\n{'='*60}\nTesting: {name} ({model}, stream={is_stream})\n{'='*60}")
        try:
            if is_stream:
                data = _collect_stream(client, model)
            else:
                data = _collect_non_stream(client, model)
            results["tests"][name] = data
            print(json.dumps({k: v for k, v in data.items() if k not in ("response_full", "sample_chunks")}, ensure_ascii=False, indent=2))
        except Exception as exc:  # noqa: BLE001 - 测试脚本需要捕获所有 API 错误
            err = str(exc)
            results["tests"][name] = {"model": model, "mode": "stream" if is_stream else "non_stream", "error": err}
            print(f"ERROR: {err}")

    OUTPUT_JSON.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    OUTPUT_MD.write_text(_build_markdown_report(results), encoding="utf-8")

    print(f"\n✓ JSON 结果: {OUTPUT_JSON}")
    print(f"✓ Markdown 报告: {OUTPUT_MD}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
