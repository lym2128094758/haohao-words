import fs from "fs";
import path from "path";
import crypto from "crypto";
import { NextRequest } from "next/server";
import { getAuthUser, readDb } from "./db";

export type MemoryCategory =
  | "progress"
  | "decision"
  | "bugfix"
  | "preference"
  | "handoff"
  | "architecture"
  | "note";

export interface SharedMemoryModule {
  name: string;
  route: string;
  key_files: string[];
  summary: string;
}

export interface SharedMemoryMilestone {
  date: string;
  commit: string;
  title: string;
  summary: string;
  verification?: string;
}

export interface SharedMemoryEntry {
  id: string;
  created_at: string;
  updated_at?: string;
  category: MemoryCategory;
  title: string;
  content: string;
  author_agent: string;
  tags: string[];
  commit_sha?: string;
  files?: string[];
}

export interface SharedMemoryDocument {
  schema_version: number;
  revision: string;
  updated_at: string;
  project: {
    name: string;
    english_name: string;
    summary: string;
    repo_url: string;
    live_url: string;
    local_workspace: string;
    server_workspace: string;
    ssh_alias: string;
    systemd_service: string;
    tech_stack: string[];
    verify_commands: string[];
  };
  architecture: {
    storage: string;
    https_and_proxy: string;
    tts_and_offline: string;
    security_and_auth: string;
    deploy_workflow: string;
  };
  modules: SharedMemoryModule[];
  preferences: string[];
  exclusions: string[];
  ops_runbook: string[];
  milestones: SharedMemoryMilestone[];
  entries: SharedMemoryEntry[];
}

const VALID_CATEGORIES = new Set<MemoryCategory>([
  "progress",
  "decision",
  "bugfix",
  "preference",
  "handoff",
  "architecture",
  "note",
]);

const SEED_JSON_PATH = path.join(process.cwd(), "docs", "AGENT_MEMORY.json");
const RUNTIME_STORE_PATH = path.join(process.cwd(), "data", "agent-memory-store.json");
const MAX_ENTRIES = 200;

/**
 * Prevent accidental credential leakage into shared memory (both server & GitHub backups).
 */
export function containsSensitiveSecret(input: string): string | null {
  const text = String(input || "");
  const patterns: [RegExp, string][] = [
    [/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/, "private key block"],
    [/\bsk-[a-zA-Z0-9_-]{20,}\b/, "API key (sk-...)"],
    [/\bgh[pousr]_[A-Za-z0-9_]{24,}\b/, "GitHub personal token"],
    [/\b(SMTP_PASS|JWT_SECRET|AGENT_MEMORY_TOKEN|AGENT_MEMORY_READ_TOKEN|OPENAI_API_KEY|DEEPSEEK_API_KEY)\s*=\s*\S{6,}/i, "env secret assignment"],
    [/\bBearer\s+[a-f0-9]{32,}\b/i, "raw Bearer secret token"],
  ];
  for (const [re, label] of patterns) {
    if (re.test(text)) return label;
  }
  return null;
}

function safeTimingEqual(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export interface MemoryAuthResult {
  ok: boolean;
  role: "write" | "read" | "none";
  actor: string;
  status: number;
  message?: string;
}

export function verifyAgentMemoryAccess(
  req: NextRequest,
  requireWrite: boolean
): MemoryAuthResult {
  const writeToken = (process.env.AGENT_MEMORY_TOKEN || "").trim();
  const readToken = (process.env.AGENT_MEMORY_READ_TOKEN || "").trim();

  const authHeader = req.headers.get("authorization") || "";
  const headerToken = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : (req.headers.get("x-agent-memory-token") || "").trim();
  const queryToken = (req.nextUrl.searchParams.get("token") || "").trim();
  const candidate = headerToken || queryToken;

  if (candidate) {
    if (writeToken && safeTimingEqual(candidate, writeToken)) {
      return { ok: true, role: "write", actor: "token:rw", status: 200 };
    }
    if (readToken && safeTimingEqual(candidate, readToken)) {
      if (requireWrite) {
        return {
          ok: false,
          role: "read",
          actor: "token:ro",
          status: 403,
          message: "当前令牌仅具备只读权限，写入共享记忆需要读写令牌",
        };
      }
      return { ok: true, role: "read", actor: "token:ro", status: 200 };
    }
    return {
      ok: false,
      role: "none",
      actor: "invalid-token",
      status: 401,
      message: "共享记忆令牌无效",
    };
  }

  // Fallback: allow authenticated site admin session cookie in browser
  try {
    const db = readDb();
    const user = getAuthUser(req, db);
    if (user && user.role === "admin") {
      return { ok: true, role: "write", actor: `admin:${user.id}`, status: 200 };
    }
  } catch {}

  return {
    ok: false,
    role: "none",
    actor: "anonymous",
    status: 401,
    message: "需要提供共享记忆令牌（Authorization: Bearer <TOKEN> 或 ?token=<TOKEN>）",
  };
}

function readJsonSafe<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
  } catch {
    return null;
  }
}

function createEmptyMemoryDoc(): SharedMemoryDocument {
  return {
    schema_version: 1,
    revision: "init",
    updated_at: new Date().toISOString(),
    project: {
      name: "好好记单词",
      english_name: "haohao-words",
      summary: "全栈英语词汇、词源、外刊精读、听写与口语备考平台",
      repo_url: "https://github.com/lym2128094758/haohao-words",
      live_url: "https://42.194.236.167",
      local_workspace: "d:\\Agy\\game\\haohao-words",
      server_workspace: "/home/ubuntu/haohao-words",
      ssh_alias: "tencent-remote",
      systemd_service: "haohao-words.service",
      tech_stack: ["Next.js 15", "React 19", "TypeScript", "Tailwind CSS", "Node 24 SQLite WAL"],
      verify_commands: ["npx tsc --noEmit", "npm run verify:grader", "npm run build"],
    },
    architecture: {
      storage: "Node 24 native SQLite WAL",
      https_and_proxy: "Nginx + Let's Encrypt EC-384 IPv4 HTTPS",
      tts_and_offline: "Edge Neural TTS + Service Worker v4 Cache Storage",
      security_and_auth: "Session cookie + Bearer auth + timingSafeEqual memory token",
      deploy_workflow: "Tarball deploy to tencent-remote + GitHub main sync",
    },
    modules: [],
    preferences: [],
    exclusions: [],
    ops_runbook: [],
    milestones: [],
    entries: [],
  };
}

function mergeSeedAndRuntime(
  seed: SharedMemoryDocument | null,
  runtime: SharedMemoryDocument | null
): SharedMemoryDocument {
  if (!seed && !runtime) return createEmptyMemoryDoc();
  if (!runtime && seed) return seed;
  if (!seed && runtime) return runtime;

  const s = seed!;
  const r = runtime!;

  // If GitHub seed was updated with a newer revision, refresh static baseline fields
  // while keeping all live runtime entries, preferences, exclusions, and milestones merged cleanly.
  const seedNewer = s.revision !== r.revision && String(s.updated_at) >= String(r.updated_at);
  const base = seedNewer ? s : r;

  const uniqStrings = (a: string[], b: string[]) => Array.from(new Set([...a, ...b].filter(Boolean)));

  const entryMap = new Map<string, SharedMemoryEntry>();
  for (const e of [...(s.entries || []), ...(r.entries || [])]) {
    if (!e?.id) continue;
    const prev = entryMap.get(e.id);
    if (!prev || String(e.updated_at || e.created_at) >= String(prev.updated_at || prev.created_at)) {
      entryMap.set(e.id, e);
    }
  }
  const mergedEntries = Array.from(entryMap.values())
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .slice(0, MAX_ENTRIES);

  const milestoneMap = new Map<string, SharedMemoryMilestone>();
  for (const m of [...(r.milestones || []), ...(s.milestones || [])]) {
    const key = m.commit || `${m.date}:${m.title}`;
    if (!milestoneMap.has(key)) milestoneMap.set(key, m);
  }
  const mergedMilestones = Array.from(milestoneMap.values()).slice(0, 60);

  return {
    ...base,
    preferences: uniqStrings(base.preferences || [], (seedNewer ? r.preferences : s.preferences) || []),
    exclusions: uniqStrings(base.exclusions || [], (seedNewer ? r.exclusions : s.exclusions) || []),
    ops_runbook: uniqStrings(base.ops_runbook || [], (seedNewer ? r.ops_runbook : s.ops_runbook) || []),
    milestones: mergedMilestones,
    entries: mergedEntries,
  };
}

export function loadSharedMemory(): SharedMemoryDocument {
  const seed = readJsonSafe<SharedMemoryDocument>(SEED_JSON_PATH);
  const runtime = readJsonSafe<SharedMemoryDocument>(RUNTIME_STORE_PATH);
  const merged = mergeSeedAndRuntime(seed, runtime);

  // Materialize runtime store on first boot so live mutations always have a persisted file
  if (!runtime && seed) {
    try {
      saveSharedMemory(merged);
    } catch {}
  }
  return merged;
}

export function saveSharedMemory(doc: SharedMemoryDocument): SharedMemoryDocument {
  const next: SharedMemoryDocument = {
    ...doc,
    updated_at: new Date().toISOString(),
    entries: (doc.entries || []).slice(0, MAX_ENTRIES),
  };
  const dir = path.dirname(RUNTIME_STORE_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${RUNTIME_STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(next, null, 2), "utf8");
  fs.renameSync(tmpPath, RUNTIME_STORE_PATH);
  return next;
}

export function appendSharedMemoryEntry(input: {
  title: string;
  content: string;
  category?: string;
  author_agent?: string;
  tags?: string[];
  commit_sha?: string;
  files?: string[];
}): { doc: SharedMemoryDocument; entry: SharedMemoryEntry } {
  const title = String(input.title || "").trim().slice(0, 140);
  const content = String(input.content || "").trim().slice(0, 12000);
  if (!title || !content) {
    throw new Error("title 和 content 不能为空");
  }
  const secretHit = containsSensitiveSecret(`${title}\n${content}`);
  if (secretHit) {
    throw new Error(`检测到疑似敏感密钥内容（${secretHit}），为保护仓库与服务器安全已拦截写入`);
  }

  const rawCat = String(input.category || "note").trim().toLowerCase() as MemoryCategory;
  const category: MemoryCategory = VALID_CATEGORIES.has(rawCat) ? rawCat : "note";
  const author_agent = String(input.author_agent || "external-agent").trim().slice(0, 64) || "external-agent";
  const tags = Array.isArray(input.tags)
    ? Array.from(new Set(input.tags.map((t) => String(t).trim().slice(0, 32)).filter(Boolean))).slice(0, 12)
    : [];
  const files = Array.isArray(input.files)
    ? Array.from(new Set(input.files.map((f) => String(f).trim().slice(0, 180)).filter(Boolean))).slice(0, 24)
    : undefined;
  const commit_sha = input.commit_sha ? String(input.commit_sha).trim().slice(0, 40) : undefined;

  const now = new Date().toISOString();
  const entry: SharedMemoryEntry = {
    id: `mem_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`,
    created_at: now,
    updated_at: now,
    category,
    title,
    content,
    author_agent,
    tags,
    ...(commit_sha ? { commit_sha } : {}),
    ...(files && files.length ? { files } : {}),
  };

  const doc = loadSharedMemory();
  const updated = saveSharedMemory({
    ...doc,
    entries: [entry, ...(doc.entries || [])].slice(0, MAX_ENTRIES),
  });
  return { doc: updated, entry };
}

export function deleteSharedMemoryEntry(id: string): { deleted: boolean; doc: SharedMemoryDocument } {
  const cleanId = String(id || "").trim();
  const doc = loadSharedMemory();
  const before = (doc.entries || []).length;
  const remaining = (doc.entries || []).filter((e) => e.id !== cleanId);
  if (remaining.length === before) return { deleted: false, doc };
  const updated = saveSharedMemory({ ...doc, entries: remaining });
  return { deleted: true, doc: updated };
}

export function recordSharedMemoryConstraint(
  kind: "preference" | "exclusion",
  text: string,
  authorAgent = "external-agent"
): SharedMemoryDocument {
  const clean = String(text || "").trim().slice(0, 300);
  if (!clean) throw new Error("约束内容不能为空");
  const secretHit = containsSensitiveSecret(clean);
  if (secretHit) throw new Error(`检测到疑似敏感信息（${secretHit}），已拦截`);

  const doc = loadSharedMemory();
  const targetList = kind === "exclusion" ? doc.exclusions : doc.preferences;
  const nextList = Array.from(new Set([...(targetList || []), clean]));
  const note: SharedMemoryEntry = {
    id: `mem_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`,
    created_at: new Date().toISOString(),
    category: "preference",
    title: kind === "exclusion" ? "新增用户明确拒绝项" : "新增用户长期偏好",
    content: clean,
    author_agent: String(authorAgent || "external-agent").slice(0, 64),
    tags: [kind],
  };

  return saveSharedMemory({
    ...doc,
    ...(kind === "exclusion" ? { exclusions: nextList } : { preferences: nextList }),
    entries: [note, ...(doc.entries || [])].slice(0, MAX_ENTRIES),
  });
}

export function searchSharedMemory(
  doc: SharedMemoryDocument,
  query: string,
  category?: string
): {
  query: string;
  modules: SharedMemoryModule[];
  milestones: SharedMemoryMilestone[];
  preferences: string[];
  exclusions: string[];
  ops_runbook: string[];
  entries: SharedMemoryEntry[];
} {
  const q = String(query || "").trim().toLowerCase();
  const cat = String(category || "").trim().toLowerCase();

  const matches = (txt: string) => !q || txt.toLowerCase().includes(q);

  return {
    query: q,
    modules: (doc.modules || []).filter((m) =>
      matches(`${m.name} ${m.route} ${m.summary} ${(m.key_files || []).join(" ")}`)
    ),
    milestones: (doc.milestones || []).filter((m) =>
      matches(`${m.date} ${m.commit} ${m.title} ${m.summary} ${m.verification || ""}`)
    ),
    preferences: (doc.preferences || []).filter((p) => matches(p)),
    exclusions: (doc.exclusions || []).filter((e) => matches(e)),
    ops_runbook: (doc.ops_runbook || []).filter((o) => matches(o)),
    entries: (doc.entries || []).filter((e) => {
      if (cat && e.category !== cat) return false;
      return matches(`${e.title} ${e.content} ${e.author_agent} ${(e.tags || []).join(" ")} ${(e.files || []).join(" ")}`);
    }),
  };
}

export function renderSharedMemoryMarkdown(
  doc: SharedMemoryDocument,
  liveMeta?: { storageEngine?: string; walMode?: boolean; collections?: number; source?: string }
): string {
  const lines: string[] = [];
  lines.push(`# ${doc.project.name} (${doc.project.english_name}) — 跨 Agent 共享项目记忆`);
  lines.push("");
  lines.push(`> **最后更新**：\`${doc.updated_at}\` | **基线版本**：\`${doc.revision}\` | **线上公网**：${doc.project.live_url} | **GitHub**：${doc.project.repo_url}`);
  if (liveMeta?.storageEngine) {
    lines.push(
      `> **实时服务器状态**：存储引擎 \`${liveMeta.storageEngine}\`（WAL=\`${liveMeta.walMode}\`，集合数 \`${liveMeta.collections}\`） | 来源：\`${liveMeta.source || "live-server"}\``
    );
  }
  lines.push("");
  lines.push("## 1. 项目概览与运行拓扑");
  lines.push(`- **简介**：${doc.project.summary}`);
  lines.push(`- **本地工作区**：\`${doc.project.local_workspace}\``);
  lines.push(`- **服务器路径**：\`${doc.project.server_workspace}\`（SSH 别名 \`${doc.project.ssh_alias}\`，服务 \`${doc.project.systemd_service}\`）`);
  lines.push(`- **技术栈**：${doc.project.tech_stack.join(" / ")}`);
  lines.push(`- **标准校验命令**：${doc.project.verify_commands.map((c) => `\`${c}\``).join(" → ")}`);
  lines.push("");

  lines.push("## 2. 核心架构说明");
  lines.push(`- **数据存储**：${doc.architecture.storage}`);
  lines.push(`- **公网 HTTPS 与反代**：${doc.architecture.https_and_proxy}`);
  lines.push(`- **语音与离线 PWA**：${doc.architecture.tts_and_offline}`);
  lines.push(`- **认证与安全**：${doc.architecture.security_and_auth}`);
  lines.push(`- **发布与双备份流**：${doc.architecture.deploy_workflow}`);
  lines.push("");

  lines.push("## 3. 用户长期偏好（所有 Agent 必须遵守）");
  for (const p of doc.preferences || []) {
    lines.push(`- ${p}`);
  }
  lines.push("");

  lines.push("## 4. 用户明确拒绝的功能（严禁重复推荐或开发）");
  for (const ex of doc.exclusions || []) {
    lines.push(`- [REJECTED] ${ex}`);
  }
  lines.push("");

  lines.push("## 5. 全站已上线功能模块清单");
  for (const m of doc.modules || []) {
    const files = (m.key_files || []).map((f) => `\`${f}\``).join(", ");
    lines.push(`- **${m.name}** (\`${m.route}\`)：${m.summary}${files ? ` — 关键文件：${files}` : ""}`);
  }
  lines.push("");

  lines.push("## 6. 运维排坑与注意事项（Runbook）");
  for (const tip of doc.ops_runbook || []) {
    lines.push(`- ${tip}`);
  }
  lines.push("");

  lines.push("## 7. 近期里程碑与验证记录");
  for (const ms of (doc.milestones || []).slice(0, 20)) {
    lines.push(
      `- \`${ms.commit}\` (${ms.date}) **${ms.title}**：${ms.summary}${ms.verification ? `（验收：${ms.verification}）` : ""}`
    );
  }
  lines.push("");

  lines.push(`## 8. 跨 Agent 实时共享笔记（共 ${(doc.entries || []).length} 条）`);
  if (!doc.entries || doc.entries.length === 0) {
    lines.push("- 暂无额外增量笔记。其他 Agent 可通过 `POST /api/agent-memory` 或 MCP `append_shared_memory` 写入最新进展与交接事项。");
  } else {
    for (const e of doc.entries.slice(0, 40)) {
      const tags = e.tags?.length ? ` [${e.tags.join(", ")}]` : "";
      const commit = e.commit_sha ? ` · commit \`${e.commit_sha}\`` : "";
      lines.push(`### [${e.category}] ${e.title}${tags}`);
      lines.push(`> ID: \`${e.id}\` | 作者: \`${e.author_agent}\` | 时间: \`${e.created_at}\`${commit}`);
      lines.push("");
      lines.push(e.content);
      if (e.files?.length) {
        lines.push("");
        lines.push(`涉及文件：${e.files.map((f) => `\`${f}\``).join(", ")}`);
      }
      lines.push("");
    }
  }

  return lines.join("\n").trim() + "\n";
}
