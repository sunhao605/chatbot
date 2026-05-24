# DeepSeek API 接口探测报告（PackyAPI 实测）

| 属性 | 内容 |
|------|------|
| 探测时间 | 2026-05-24 |
| 聚合平台 | [PackyAPI](https://www.packyapi.com) |
| BASE_URL | `https://www.packyapi.com/v1` |
| 原始 JSON | `backend/data/deepseek_probe/probe_results.json` |

---

## 1. 实测结论：全部成功

| 测试项 | 模型 | 模式 | 结果 |
|--------|------|------|------|
| chat_non_stream | deepseek-v4-flash | 非流式 | 成功 |
| chat_stream | deepseek-v4-flash | 流式 | 成功 |
| reasoner_non_stream | deepseek-v4-pro | 非流式 | 成功 |
| reasoner_stream | deepseek-v4-pro | 流式 | 成功 |

> **重要**：PackyAPI 账号下可用模型为 `deepseek-v4-flash` / `deepseek-v4-pro`，**不是**官方的 `deepseek-chat` / `deepseek-reasoner`。

---

## 2. 接入配置

```env
OPENAI_API_KEY=sk-xxx
OPENAI_BASE_URL=https://www.packyapi.com/v1
CHAT_MODEL=deepseek-v4-flash
REASONER_MODEL=deepseek-v4-pro
```

| 项目角色 | PackyAPI 模型 |
|----------|---------------|
| 对话模型 | `deepseek-v4-flash` |
| 推理模型 | `deepseek-v4-pro` |

---

## 3. 非流式响应字段（实测）

### 顶层字段

`id`, `choices`, `created`, `model`, `object`, `service_tier`, `system_fingerprint`, `usage`

### choices[0].message 字段（两个模型相同）

| 字段 | 类型 | 实测 |
|------|------|------|
| role | string | `"assistant"` |
| content | string | 最终回答，如 `"9.8 更大。"` |
| reasoning_content | string | 思考过程（**两个模型都有**） |
| refusal | null | 未使用 |
| annotations | null | 未使用 |
| audio | null | 未使用 |
| function_call | null | 未使用 |
| tool_calls | null | 未使用 |

**实测示例（deepseek-v4-pro）**：

```json
{
  "role": "assistant",
  "content": "9.8 更大。",
  "reasoning_content": "我们被要求简短回答。问题：9.11 和 9.8 哪个更大？..."
}
```

---

## 4. 流式响应字段（实测）

### chunk 顶层字段

`id`, `object`, `created`, `model`, `choices`, `service_tier`, `system_fingerprint`, `usage`

- `object`: `"chat.completion.chunk"`
- 中间 chunk 的 `usage` 为 `null`，最后一包可能带 usage

### choices[0].delta 出现过的字段

`role`, `content`, `reasoning_content`, `refusal`, `function_call`, `tool_calls`

### 流式阶段顺序

```
首个 chunk: delta.role = "assistant"
→ reasoning_content chunks（思考过程）
→ content chunks（正式回答）
→ finish_reason = "stop"
```

**首个 chunk 实测**：

```json
{
  "choices": [{
    "delta": {
      "role": "assistant",
      "content": null,
      "reasoning_content": ""
    },
    "finish_reason": null
  }],
  "object": "chat.completion.chunk",
  "model": "deepseek-v4-flash"
}
```

**reasoning chunk 实测**：

```json
{
  "choices": [{
    "delta": { "reasoning_content": "我们被问到" },
    "finish_reason": null
  }]
}
```

---

## 5. 后端 → 前端 SSE 映射

| PackyAPI delta 字段 | 后端 SSE | 前端处理 |
|---------------------|----------|----------|
| `reasoning_content`（非空） | `{ "type": "reasoning", "content": "..." }` | ReasoningBlock |
| `content`（非空） | `{ "type": "content", "content": "..." }` | Markdown 回答 |
| 流结束 | `{ "type": "done", "message_id": "uuid" }` | 停止 loading |

**解析注意**：
- 忽略 `content: null` 和 `reasoning_content: ""` 的空 chunk
- 仅当字段有**非空字符串**时才推送 SSE

---

## 6. Phase 2 / Phase 3 模型映射建议

| 前端 model id | PackyAPI 实际模型 | supports_reasoning |
|---------------|-------------------|--------------------|
| `deepseek-v4-flash` | deepseek-v4-flash | true（实测有 reasoning_content） |
| `deepseek-v4-pro` | deepseek-v4-pro | true |

前端 Phase 1 使用的 `deepseek-chat` / `deepseek-reasoner` 需在 Phase 3 改为上述 PackyAPI 模型名，或做 id 映射。

---

## 7. 多轮对话约束

1. 请求 messages 仅含 `{ role, content }`
2. **禁止**回传 `reasoning_content`
3. 数据库存储保留 `reasoning_content` 供 UI 回看

---

## 8. 错误码（PackyAPI）

| HTTP | type | 说明 |
|------|------|------|
| 401 | packy_api_error | 无效的令牌 |
| 503 | packy_api_error | model_not_found，模型无可用渠道 |

```json
{
  "error": {
    "code": "model_not_found",
    "message": "分组 xxx 下模型 deepseek-chat 无可用渠道",
    "type": "packy_api_error"
  }
}
```

---

## 9. 参考

- [PackyAPI](https://www.packyapi.com)
- 探测脚本：`backend/scripts/test_deepseek_api.py`
