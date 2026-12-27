#!/usr/bin/env node
/**
 * Dual-Backup Sync CLI for haohao-words Shared Agent Memory (Server <-> GitHub)
 *
 * Usage:
 *   node scripts/sync-agent-memory.mjs --render
 *     Regenerate docs/AGENT_MEMORY.md from local docs/AGENT_MEMORY.json
 *
 *   node scripts/sync-agent-memory.mjs --pull [--url https://42.194.236.167]
 *     Pull latest live memory from server into docs/AGENT_MEMORY.json & docs/AGENT_MEMORY.md
 *
 *   node scripts/sync-agent-memory.mjs --push [--url https://42.194.236.167]
 *     Push local docs/AGENT_MEMORY.json baseline to server (merges live server entries safely)
 *
 * Auth: reads AGENT_MEMORY_TOKEN from process.env or local .env.local (never logged).
 */

import fs from "fs";
import path from "path";

const ROOT = process.cwd();
const JSON_PATH = path.join(ROOT, "docs", "AGENT_MEMORY.json");
const MD_PATH = path.join(ROOT, "docs", "AGENT_MEMORY.md");

function loadTokenFromEnv() {
  if (process.env.AGENT_MEMORY_TOKEN) return process.env.AGENT_MEMORY_TOKEN.trim();
  for (const envFile of [".env.local", ".env"]) {
    const p = path.join(ROOT, envFile);
    if (!fs.existsSync(p)) continue;
    const text = fs.readFileSync(p, "utf8");
    const m = text.match(/^\s*AGENT_MEMORY_TOKEN\s*=\s*(.+?)\s*$/m);
    if (m) return m[1].replace(/^['"]|['"]$/g, "").trim();
  }
  return "";
}

function renderMarkdown(doc) {
  const lines = [];
  lines.push(`# ${doc.project.name} (${doc.project.english_name}) — 跨 Agent 共享项目记忆`);
  lines.push("");
  lines.push(
    `> **最后更新**：\`${doc.updated_at}\` | **基线版本**：\`${doc.revision}\` | **线上公网**：${doc.project.live_url} | **GitHub**：${doc.project.repo_url}`
  );
  lines.push(`> **双备份说明**：本文件由 \`docs/AGENT_MEMORY.json\` 自动渲染生成，与服务器实时接口 \`${doc.project.live_url}/api/agent-memory\` 双向同步。`);
  lines.push("");

  lines.push("## 1. 项目概览与运行拓扑");
  lines.push(`- **简介**：${doc.project.summary}`);
  lines.push(`- **本地工作区**：\`${doc.project.local_workspace}\``);
  lines.push(`- **服务器路径**：\`${doc.project.server_workspace}\`（SSH 别名 \`${doc.project.ssh_alias}\`，服务 \`${doc.project.systemd_service}\`）`);
  lines.push(`- **技术栈**：${(doc.project.tech_stack || []).join(" / ")}`);
  lines.push(`- **标准校验命令**：${(doc.project.verify_commands || []).map((c) => `\`${c}\``).join(" → ")}`);
  lines.push("");

  lines.push("## 2. 核心架构说明");
  lines.push(`- **数据存储**：${doc.architecture.storage}`);
  lines.push(`- **公网 HTTPS 与反代**：${doc.architecture.https_and_proxy}`);
  lines.push(`- **语音与离线 PWA**：${doc.architecture.tts_and_offline}`);
  lines.push(`- **认证与安全**：${doc.architecture.security_and_auth}`);
  lines.push(`- **发布与双备份流**：${doc.architecture.deploy_workflow}`);
  lines.push("");

  lines.push("## 3. 用户长期偏好（所有 Agent 必须遵守）");
  for (const p of doc.preferences || []) lines.push(`- ${p}`);
  lines.push("");

  lines.push("## 4. 用户明确拒绝的功能（严禁重复推荐或开发）");
  for (const ex of doc.exclusions || []) lines.push(`- [REJECTED] ${ex}`);
  lines.push("");

  lines.push("## 5. 全站已上线功能模块清单");
  for (const m of doc.modules || []) {
    const files = (m.key_files || []).map((f) => `\`${f}\``).join(", ");
    lines.push(`- **${m.name}** (\`${m.route}\`)：${m.summary}${files ? ` — 关键文件：${files}` : ""}`);
  }
  lines.push("");

  lines.push("## 6. 运维排坑与注意事项（Runbook）");
  for (const tip of doc.ops_runbook || []) lines.push(`- ${tip}`);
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
    lines.push("- 暂无额外增量笔记。");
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

function getFlagValue(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && process.argv[idx + 1]) return process.argv[idx + 1];
  return fallback;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const baseUrl = getFlagValue("--url", process.env.BASE_URL || "https://42.194.236.167").replace(/\/+$/, "");

  if (args.has("--render") || (!args.has("--pull") && !args.has("--push"))) {
    const doc = JSON.parse(fs.readFileSync(JSON_PATH, "utf8"));
    fs.writeFileSync(MD_PATH, renderMarkdown(doc), "utf8");
    console.log(`[OK] Rendered ${path.relative(ROOT, MD_PATH)} from ${path.relative(ROOT, JSON_PATH)} (${doc.entries?.length || 0} entries)`);
    return;
  }

  const token = loadTokenFromEnv();
  if (!token) {
    console.error("[ERROR] Missing AGENT_MEMORY_TOKEN in environment or .env.local");
    process.exit(1);
  }

  if (args.has("--pull")) {
    const res = await fetch(`${baseUrl}/api/agent-memory?format=json`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      console.error(`[ERROR] Pull failed: HTTP ${res.status} ${await res.text()}`);
      process.exit(1);
    }
    const json = await res.json();
    const data = json?.data;
    if (!data?.project) {
      console.error("[ERROR] Unexpected server memory response");
      process.exit(1);
    }
    const { live_server: _ignore, ...cleanDoc } = data;
    fs.writeFileSync(JSON_PATH, JSON.stringify(cleanDoc, null, 2) + "\n", "utf8");
    fs.writeFileSync(MD_PATH, renderMarkdown(cleanDoc), "utf8");
    console.log(`[OK] Pulled live memory from ${baseUrl} -> docs/AGENT_MEMORY.json & docs/AGENT_MEMORY.md (${cleanDoc.entries?.length || 0} entries)`);
    return;
  }

  if (args.has("--push")) {
    const doc = JSON.parse(fs.readFileSync(JSON_PATH, "utf8"));
    const res = await fetch(`${baseUrl}/api/agent-memory`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ action: "sync_snapshot", snapshot: doc }),
    });
    if (!res.ok) {
      console.error(`[ERROR] Push failed: HTTP ${res.status} ${await res.text()}`);
      process.exit(1);
    }
    const json = await res.json();
    console.log(`[OK] Pushed snapshot to ${baseUrl}:`, JSON.stringify(json.data));
  }
}

main().catch((err) => {
  console.error("[ERROR]", err?.message || err);
  process.exit(1);
});
