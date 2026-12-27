# AGENTS.md — 好好记单词 (`haohao-words`) 跨 Agent 协作入口

欢迎接手或查看 **好好记单词 (`haohao-words`)**。本项目已建立 **GitHub + 线上服务器双备份共享记忆中枢**，你无需向用户反复询问历史背景。

## 1. 首要步骤：读取共享项目记忆

1. **离线 / GitHub 仓库基线（零配置即读）**：
   - 阅读 [`docs/AGENT_MEMORY.md`](./docs/AGENT_MEMORY.md)（完整人类与 LLM 可读档案）
   - 或读取结构化数据 [`docs/AGENT_MEMORY.json`](./docs/AGENT_MEMORY.json)
2. **线上服务器实时共享记忆（若用户提供了 `AGENT_MEMORY_TOKEN`）**：
   - Markdown 全量读取：`GET https://42.194.236.167/api/agent-memory?format=md`（Header: `Authorization: Bearer <TOKEN>` 或查询参数 `?token=<TOKEN>`）
   - JSON / 检索：`GET https://42.194.236.167/api/agent-memory?format=json&q=<关键词>`
   - 标准远程 MCP（JSON-RPC 2.0）：`POST https://42.194.236.167/api/agent-memory/mcp`（工具：`read_shared_memory`、`search_shared_memory`、`append_shared_memory`、`record_user_constraint`）

## 2. 写回记忆与双备份同步（完成改动后）

- 当你完成新功能、修复 Bug、或得知用户新的偏好/拒绝项时：
  - 若有服务器写令牌：调用 `POST https://42.194.236.167/api/agent-memory`（或 MCP `append_shared_memory`）记录关键进展，**严禁写入任何密钥、密码、API Key 或令牌原值**。
  - 若在本地仓库操作：运行 `npm run memory:pull` 将服务器最新共享笔记拉回 `docs/AGENT_MEMORY.json` 与 `docs/AGENT_MEMORY.md`，随代码一同 `git push` 备份到 GitHub。

## 3. 必读红线

- 严格遵守 `docs/AGENT_MEMORY.md` 第 3 节（用户偏好）与第 4 节（用户明确拒绝的功能，切勿重复推荐）。
- 所有修改必须通过 `npx tsc --noEmit`、`npm run verify:grader` 与 `npm run build` 后再提交。
