import { NextRequest, NextResponse } from "next/server";
import { getStorageEngineStatus, readDb } from "@/lib/db";
import {
  appendSharedMemoryEntry,
  loadSharedMemory,
  recordSharedMemoryConstraint,
  renderSharedMemoryMarkdown,
  searchSharedMemory,
  upsertSharedProject,
  verifyAgentMemoryAccess,
} from "@/lib/agent-memory";

export const dynamic = "force-dynamic";

const MCP_TOOLS = [
  {
    name: "read_shared_memory",
    description:
      "Read the complete shared project memory dossier for haohao-words (architecture, modules, user preferences, explicit rejected exclusions, ops runbook, milestones, and cross-agent notes).",
    inputSchema: {
      type: "object",
      properties: {
        format: {
          type: "string",
          enum: ["md", "json"],
          description: "Output format: 'md' (recommended Markdown dossier) or 'json'. Defaults to 'md'.",
        },
        category: {
          type: "string",
          description: "Optional filter for entries: progress, decision, bugfix, preference, handoff, architecture, note.",
        },
        project: {
          type: "string",
          description: "Optional project slug filter (e.g. 'haohao-words'). Omit to read ALL projects in the unified memory.",
        },
      },
    },
  },
  {
    name: "upsert_project_memory",
    description:
      "Register or update a project's full structured profile inside the unified multi-project shared memory hub (repo, live URL, stack, architecture, modules, milestones, runbook, open todos). Never include secrets.",
    inputSchema: {
      type: "object",
      required: ["slug", "name", "summary"],
      properties: {
        slug: { type: "string", description: "Short unique project slug (lowercase letters, digits, hyphens, e.g. 'my-app')." },
        name: { type: "string", description: "Human-readable project name." },
        summary: { type: "string", description: "Concise overview of what the project does and its current state." },
        status: { type: "string", enum: ["active", "paused", "completed", "archived"] },
        repo_url: { type: "string" },
        live_url: { type: "string" },
        local_workspace: { type: "string" },
        server_workspace: { type: "string" },
        tech_stack: { type: "array", items: { type: "string" } },
        architecture: { type: "string" },
        modules: { type: "array", items: { type: "string" } },
        key_files: { type: "array", items: { type: "string" } },
        verify_commands: { type: "array", items: { type: "string" } },
        ops_runbook: { type: "array", items: { type: "string" } },
        milestones: { type: "array", items: { type: "string" } },
        open_todos: { type: "array", items: { type: "string" } },
        owner_agent: { type: "string" },
      },
    },
  },
  {
    name: "search_shared_memory",
    description: "Search across all modules, milestones, user constraints, runbook tips, and shared agent notes by keyword.",
    inputSchema: {
      type: "object",
      required: ["query"],
      properties: {
        query: { type: "string", description: "Search keyword (case-insensitive)." },
        category: { type: "string", description: "Optional entry category filter." },
      },
    },
  },
  {
    name: "append_shared_memory",
    description:
      "Append a new shared memory note (progress, architecture decision, bugfix, or handoff) so all future agents share the latest state. Never include secrets or API keys.",
    inputSchema: {
      type: "object",
      required: ["title", "content"],
      properties: {
        title: { type: "string", description: "Short summary title of the memory note." },
        content: { type: "string", description: "Detailed Markdown/plain note for future agents." },
        project: { type: "string", description: "Optional project slug this note belongs to." },
        category: {
          type: "string",
          enum: ["progress", "decision", "bugfix", "preference", "handoff", "architecture", "note"],
        },
        author_agent: { type: "string", description: "Name of the agent writing this memory (e.g., claude-code, codex, antigravity)." },
        tags: { type: "array", items: { type: "string" } },
        commit_sha: { type: "string" },
        files: { type: "array", items: { type: "string" } },
      },
    },
  },
  {
    name: "record_user_constraint",
    description:
      "Record a permanent user preference or explicitly rejected feature exclusion so no future agent suggests declined items again.",
    inputSchema: {
      type: "object",
      required: ["kind", "text"],
      properties: {
        kind: { type: "string", enum: ["preference", "exclusion"] },
        text: { type: "string", description: "Clear statement of the preference or rejected feature." },
        author_agent: { type: "string" },
      },
    },
  },
];

const MCP_RESOURCES = [
  {
    uri: "memory://haohao-words/dossier.md",
    name: "Project Shared Memory Dossier (Markdown)",
    description: "Complete human & LLM readable shared project memory for haohao-words",
    mimeType: "text/markdown",
  },
  {
    uri: "memory://haohao-words/state.json",
    name: "Project Shared Memory State (JSON)",
    description: "Structured JSON representation of haohao-words shared memory",
    mimeType: "application/json",
  },
];

function jsonRpcOk(id: any, result: any) {
  return NextResponse.json({ jsonrpc: "2.0", id: id ?? null, result }, { headers: { "Cache-Control": "no-store" } });
}

function jsonRpcErr(id: any, code: number, message: string, httpStatus = 200) {
  return NextResponse.json(
    { jsonrpc: "2.0", id: id ?? null, error: { code, message } },
    { status: httpStatus, headers: { "Cache-Control": "no-store" } }
  );
}

export async function GET(req: NextRequest) {
  const auth = verifyAgentMemoryAccess(req, false);
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: auth.message } },
      { status: auth.status }
    );
  }
  return NextResponse.json({
    success: true,
    protocol: "MCP Streamable HTTP (JSON-RPC 2.0)",
    endpoint: "/api/agent-memory/mcp",
    access_role: auth.role,
    tools: MCP_TOOLS.map((t) => t.name),
    resources: MCP_RESOURCES.map((r) => r.uri),
  });
}

export async function POST(req: NextRequest) {
  const auth = verifyAgentMemoryAccess(req, false);
  if (!auth.ok) {
    return jsonRpcErr(null, -32001, auth.message || "Unauthorized", auth.status);
  }

  let rpc: any;
  try {
    rpc = await req.json();
  } catch {
    return jsonRpcErr(null, -32700, "Parse error: invalid JSON", 400);
  }

  const id = rpc?.id;
  const method = String(rpc?.method || "");
  const params = rpc?.params || {};

  if (method === "initialize") {
    return jsonRpcOk(id, {
      protocolVersion: "2024-11-05",
      capabilities: {
        tools: { listChanged: false },
        resources: { subscribe: false, listChanged: false },
      },
      serverInfo: {
        name: "haohao-words-shared-memory",
        version: "1.0.0",
      },
    });
  }

  if (method === "notifications/initialized" || method === "ping") {
    return jsonRpcOk(id, {});
  }

  if (method === "tools/list") {
    return jsonRpcOk(id, { tools: MCP_TOOLS });
  }

  if (method === "resources/list") {
    return jsonRpcOk(id, { resources: MCP_RESOURCES });
  }

  if (method === "resources/read") {
    const uri = String(params?.uri || "");
    const doc = loadSharedMemory();
    if (uri === "memory://haohao-words/dossier.md") {
      let storage: any = {};
      try {
        readDb();
        storage = getStorageEngineStatus();
      } catch {}
      const md = renderSharedMemoryMarkdown(doc, {
        storageEngine: storage.engine,
        walMode: storage.walMode,
        collections: storage.collectionCount,
        source: "mcp-server",
      });
      return jsonRpcOk(id, {
        contents: [{ uri, mimeType: "text/markdown", text: md }],
      });
    }
    if (uri === "memory://haohao-words/state.json") {
      return jsonRpcOk(id, {
        contents: [{ uri, mimeType: "application/json", text: JSON.stringify(doc, null, 2) }],
      });
    }
    return jsonRpcErr(id, -32602, `Unknown resource URI: ${uri}`);
  }

  if (method === "tools/call") {
    const toolName = String(params?.name || "");
    const args = params?.arguments || {};

    try {
      if (toolName === "read_shared_memory") {
        const doc = loadSharedMemory();
        const cat = String(args.category || "").trim();
        const proj = String(args.project || "").trim();
        const fmt = String(args.format || "md").toLowerCase();
        const scoped = cat
          ? (() => {
              const r = searchSharedMemory(doc, "", cat, proj);
              return {
                ...doc,
                projects: Object.fromEntries(r.projects.map((p) => [p.slug, p])),
                modules: r.modules,
                milestones: r.milestones,
                entries: r.entries,
              };
            })()
          : doc;
        let storage: any = {};
        try {
          readDb();
          storage = getStorageEngineStatus();
        } catch {}
        const text =
          fmt === "json"
            ? JSON.stringify(scoped, null, 2)
            : renderSharedMemoryMarkdown(scoped, {
                storageEngine: storage.engine,
                walMode: storage.walMode,
                collections: storage.collectionCount,
                source: "mcp-tool",
                projectFilter: proj || undefined,
              });
        return jsonRpcOk(id, { content: [{ type: "text", text }] });
      }

      if (toolName === "search_shared_memory") {
        const doc = loadSharedMemory();
        const res = searchSharedMemory(doc, String(args.query || ""), args.category, args.project);
        return jsonRpcOk(id, {
          content: [{ type: "text", text: JSON.stringify(res, null, 2) }],
        });
      }

      if (
        toolName === "append_shared_memory" ||
        toolName === "record_user_constraint" ||
        toolName === "upsert_project_memory"
      ) {
        if (auth.role !== "write") {
          return jsonRpcErr(id, -32003, "Read-only token cannot write shared memory", 403);
        }
        if (toolName === "upsert_project_memory") {
          const { project, doc } = upsertSharedProject({
            ...args,
            owner_agent: args.owner_agent || auth.actor,
          });
          return jsonRpcOk(id, {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  { saved: true, project, project_count: Object.keys(doc.projects || {}).length },
                  null,
                  2
                ),
              },
            ],
          });
        }
        if (toolName === "append_shared_memory") {
          const { entry, doc } = appendSharedMemoryEntry({
            title: args.title,
            content: args.content,
            project: args.project,
            category: args.category,
            author_agent: args.author_agent || auth.actor,
            tags: args.tags,
            commit_sha: args.commit_sha,
            files: args.files,
          });
          return jsonRpcOk(id, {
            content: [
              {
                type: "text",
                text: JSON.stringify({ saved: true, entry, total_entries: doc.entries.length }, null, 2),
              },
            ],
          });
        }
        const updated = recordSharedMemoryConstraint(
          args.kind === "exclusion" ? "exclusion" : "preference",
          args.text,
          args.author_agent || auth.actor
        );
        return jsonRpcOk(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  saved: true,
                  kind: args.kind,
                  updated_at: updated.updated_at,
                  total_entries: updated.entries.length,
                },
                null,
                2
              ),
            },
          ],
        });
      }

      return jsonRpcErr(id, -32601, `Unknown tool: ${toolName}`);
    } catch (err: any) {
      return jsonRpcOk(id, {
        isError: true,
        content: [{ type: "text", text: err?.message || "Tool execution failed" }],
      });
    }
  }

  return jsonRpcErr(id, -32601, `Method not found: ${method}`);
}
