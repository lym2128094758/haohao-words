// Pure client-side helpers for the Shared Agent Memory Console
// Zero Node.js dependencies so it bundles cleanly in client components and unit tests.

export interface ParsedBatchPreview {
  ok: boolean;
  error?: string;
  items: any[];
  projectCount: number;
  entryCount: number;
  constraintCount: number;
  unknownCount: number;
}

/**
 * Tolerant JSON extractor that strips Markdown ```json ... ``` code fences,
 * accepts a single object, a JSON array, or { items: [...] }.
 */
export function parseBatchMemoryInput(rawText: string): ParsedBatchPreview {
  const trimmed = String(rawText || "").trim();
  if (!trimmed) {
    return {
      ok: false,
      error: "请先粘贴来自其他 AI 的 JSON 内容",
      items: [],
      projectCount: 0,
      entryCount: 0,
      constraintCount: 0,
      unknownCount: 0,
    };
  }

  let candidate = trimmed;
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    candidate = fenced[1].trim();
  }

  let parsed: any;
  try {
    parsed = JSON.parse(candidate);
  } catch (err: any) {
    return {
      ok: false,
      error: `JSON 解析失败：${err?.message || "格式不合法"}`,
      items: [],
      projectCount: 0,
      entryCount: 0,
      constraintCount: 0,
      unknownCount: 0,
    };
  }

  let items: any[] = [];
  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (parsed && typeof parsed === "object") {
    if (Array.isArray(parsed.items)) {
      items = parsed.items;
    } else if (parsed.projects && typeof parsed.projects === "object" && !Array.isArray(parsed.projects)) {
      // Allow pasting a full AGENT_MEMORY.json snapshot too!
      items = Object.values(parsed.projects).map((p: any) => ({ action: "upsert_project", ...p }));
    } else {
      items = [parsed];
    }
  } else {
    return {
      ok: false,
      error: "必须是 JSON 对象或 JSON 数组",
      items: [],
      projectCount: 0,
      entryCount: 0,
      constraintCount: 0,
      unknownCount: 0,
    };
  }

  let projectCount = 0;
  let entryCount = 0;
  let constraintCount = 0;
  let unknownCount = 0;

  for (const it of items) {
    if (!it || typeof it !== "object") {
      unknownCount += 1;
      continue;
    }
    const act = String(
      it.action || (it.slug && it.name ? "upsert_project" : it.title && it.content ? "append_entry" : "")
    )
      .trim()
      .toLowerCase();
    if (act === "upsert_project") projectCount += 1;
    else if (act === "append_entry") entryCount += 1;
    else if (act === "add_preference" || act === "add_exclusion") constraintCount += 1;
    else unknownCount += 1;
  }

  return {
    ok: items.length > 0 && projectCount + entryCount + constraintCount > 0,
    error:
      items.length === 0 || projectCount + entryCount + constraintCount === 0
        ? "未识别到有效的项目档案（slug+name+summary）或记忆笔记（title+content）"
        : undefined,
    items,
    projectCount,
    entryCount,
    constraintCount,
    unknownCount,
  };
}

export function buildWebAiExportPrompt(): string {
  return `请把我们在这个对话里讨论或开发过的所有项目、技术决策、踩坑经验、我的个人偏好以及未完成待办，整理成一个严格的 JSON 数组（绝不包含任何密码、API Key 或敏感密钥），以便我一键导入到我的统一跨 Agent 共享记忆系统。

请只输出合法 JSON，数组中每个对象按以下字段填写：
[
  {
    "action": "upsert_project",
    "slug": "小写英文短横线唯一标识",
    "name": "项目名称",
    "summary": "项目核心目标与当前状态",
    "status": "active | paused | completed | archived",
    "repo_url": "",
    "live_url": "",
    "local_workspace": "",
    "tech_stack": [],
    "architecture": "",
    "modules": [],
    "key_files": [],
    "verify_commands": [],
    "ops_runbook": [],
    "milestones": [],
    "open_todos": [],
    "preferences": [],
    "exclusions": [],
    "owner_agent": "填你的模型/平台名"
  }
]`;
}

export function buildCliAgentUploadPrompt(origin: string, rwTokenPlaceholder: string): string {
  const base = origin.replace(/\/+$/, "");
  const tok = rwTokenPlaceholder || "<AGENT_MEMORY_TOKEN>";
  return `请把我在这个环境/对话里和你做过的所有项目（含历史项目、架构、踩坑记录与待办）整理去敏，直接调用我的共享记忆中枢上传：
- 接口：POST ${base}/api/agent-memory（Header: Authorization: Bearer ${tok}）
- MCP：${base}/api/agent-memory/mcp（工具 upsert_project_memory / append_shared_memory）
- 先 GET ${base}/api/agent-memory?format=md 了解已有项目与全局偏好/拒绝项
- 逐个以 {"action":"upsert_project","slug":"...","name":"...","summary":"...","status":"active","tech_stack":[...],"architecture":"...","modules":[...],"key_files":[...],"ops_runbook":[...],"open_todos":[...],"owner_agent":"你的名字"} 上传
- 严禁上传任何 API Key、密码、Token 或私钥。上传完成后回读确认并汇报项目清单。`;
}

export function buildReadHandoffPrompt(
  origin: string,
  roTokenPlaceholder: string,
  projectSlug?: string
): string {
  const base = origin.replace(/\/+$/, "");
  const tok = roTokenPlaceholder || "<AGENT_MEMORY_READ_TOKEN>";
  const query = projectSlug ? `?format=md&project=${encodeURIComponent(projectSlug)}&token=${tok}` : `?format=md&token=${tok}`;
  return `在开始之前，请先读取我的跨 Agent 共享项目记忆档案：
- 实时记忆地址：${base}/api/agent-memory${query}
- GitHub 静态备份：https://raw.githubusercontent.com/lym2128094758/haohao-words/main/docs/AGENT_MEMORY.md
请务必遵守其中的「全局用户长期偏好」与「全局明确拒绝项（[REJECTED]）」，读完后简短确认你看到的上下文，然后我们继续。`;
}
