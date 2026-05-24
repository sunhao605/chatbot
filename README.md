# Chatbot — 类 ChatGPT 对话问答系统

基于 Next.js + FastAPI 构建的对话系统，支持 DeepSeek 对话模型与推理模型。

## 项目结构

```
chatbot/
├── frontend/     # Next.js 前端
├── backend/      # FastAPI 后端
└── docs/         # 项目文档
```

## 快速启动

### 1. 后端

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # 按需编辑
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- API 文档：http://localhost:8000/docs
- 健康检查：http://localhost:8000/health

### 2. 前端

```bash
cd frontend
npm install
cp .env.example .env.local  # 默认指向 http://localhost:8000
npm run dev
```

访问：http://localhost:3000

## 环境变量

本项目**不会**在代码仓库中保存 API Key。首次克隆后请自行配置：

### 后端 `backend/.env`

```bash
cd backend
cp .env.example .env
# 编辑 .env，填入 OPENAI_API_KEY
```

| 变量 | 必填 | 说明 |
|------|------|------|
| `OPENAI_API_KEY` | 是 | PackyAPI / OpenAI 兼容平台的 API Key |
| `OPENAI_BASE_URL` | 否 | 默认 `https://www.packyapi.com/v1` |
| `CHAT_MODEL` | 否 | 对话模型，默认 `deepseek-v4-flash` |
| `REASONER_MODEL` | 否 | 推理模型，默认 `deepseek-v4-pro` |
| `DATABASE_URL` | 否 | SQLite 连接串 |
| `CORS_ORIGINS` | 否 | 允许的前端来源，默认 `http://localhost:3000` |

### 前端 `frontend/.env.local`

```bash
cd frontend
cp .env.example .env.local
```

| 变量 | 必填 | 说明 |
|------|------|------|
| `NEXT_PUBLIC_API_URL` | 否 | 后端地址，默认 `http://localhost:8000` |

> **安全提示**：`.env` 与 `.env.local` 已在 `.gitignore` 中忽略。若 Key 曾泄露，请在平台侧轮换后再使用。

## 开发阶段

| 阶段 | 状态 | 说明 |
|------|------|------|
| Phase 0 | 已完成 | 项目初始化 + 健康检查 |
| Phase 1 | 已完成 | 前端 UI（Mock 数据 + 思考过程展示） |
| Phase 2 | 已完成 | 后端 API + PackyAPI 流式对话 |
| Phase 3 | 已完成 | 双模型服务层 + `/api/models` + 前端模型选择器 |

详细任务见 [docs/开发任务.md](docs/开发任务.md)。

## 文档

- [需求文档](docs/需求文档.md)
- [技术方案](docs/技术方案.md)
- [技术文档](docs/技术文档.md)
- [开发任务](docs/开发任务.md)
