import { NextRequest, NextResponse } from "next/server";
import { getStorageEngineStatus, readDb } from "@/lib/db";
import {
  appendSharedMemoryEntry,
  batchImportSharedMemory,
  containsSensitiveSecret,
  deleteSharedMemoryEntry,
  deleteSharedProject,
  loadSharedMemory,
  recordSharedMemoryConstraint,
  removeSharedMemoryConstraint,
  renderSharedMemoryMarkdown,
  saveSharedMemory,
  searchSharedMemory,
  SharedMemoryDocument,
  upsertSharedProject,
  verifyAgentMemoryAccess,
} from "@/lib/agent-memory";

export const dynamic = "force-dynamic";

const MAX_POST_BYTES = 262144;

export async function GET(req: NextRequest) {
  const auth = verifyAgentMemoryAccess(req, false);
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: { code: auth.status === 403 ? "FORBIDDEN" : "AUTH_REQUIRED", message: auth.message } },
      { status: auth.status }
    );
  }

  const doc = loadSharedMemory();
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  const category = (req.nextUrl.searchParams.get("category") || "").trim();
  const projectFilter = (req.nextUrl.searchParams.get("project") || "").trim();
  const formatParam = (req.nextUrl.searchParams.get("format") || "").trim().toLowerCase();
  const accept = (req.headers.get("accept") || "").toLowerCase();
  const wantMarkdown = formatParam === "md" || formatParam === "markdown" || (!formatParam && accept.includes("text/markdown"));

  // Gather live server telemetry safely
  let storageInfo: { engine?: string; walMode?: boolean; collectionCount?: number } = {};
  try {
    readDb();
    storageInfo = getStorageEngineStatus();
  } catch {}

  if (wantMarkdown) {
    const filteredDoc: SharedMemoryDocument =
      q || category
        ? {
            ...doc,
            ...(() => {
              const res = searchSharedMemory(doc, q, category, projectFilter);
              return {
                projects: Object.fromEntries(res.projects.map((p) => [p.slug, p])),
                modules: res.modules,
                milestones: res.milestones,
                preferences: res.preferences,
                exclusions: res.exclusions,
                ops_runbook: res.ops_runbook,
                entries: res.entries,
              };
            })(),
          }
        : doc;
    const md = renderSharedMemoryMarkdown(filteredDoc, {
      storageEngine: storageInfo.engine,
      walMode: storageInfo.walMode,
      collections: storageInfo.collectionCount,
      source: "live-server",
      projectFilter: projectFilter || undefined,
    });
    return new NextResponse(md, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Agent-Memory-Access": auth.role,
      },
    });
  }

  if (q || category || projectFilter) {
    const results = searchSharedMemory(doc, q, category, projectFilter);
    return NextResponse.json(
      {
        success: true,
        data: {
          mode: "search",
          access_role: auth.role,
          project_filter: projectFilter || null,
          updated_at: doc.updated_at,
          revision: doc.revision,
          results,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      success: true,
      data: {
        ...doc,
        live_server: {
          access_role: auth.role,
          server_time: new Date().toISOString(),
          storage: storageInfo,
          project_count: Object.keys(doc.projects || {}).length,
          total_entries: (doc.entries || []).length,
        },
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  const auth = verifyAgentMemoryAccess(req, true);
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: { code: auth.status === 403 ? "FORBIDDEN" : "AUTH_REQUIRED", message: auth.message } },
      { status: auth.status }
    );
  }

  const rawText = await req.text();
  if (Buffer.byteLength(rawText, "utf8") > MAX_POST_BYTES) {
    return NextResponse.json(
      { success: false, error: { code: "PAYLOAD_TOO_LARGE", message: "单次写入大小不得超过 256KB" } },
      { status: 413 }
    );
  }

  let body: any;
  try {
    body = rawText ? JSON.parse(rawText) : {};
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_JSON", message: "请求体必须是合法 JSON" } },
      { status: 400 }
    );
  }

  // Allow pasting a raw JSON array directly for batch_import
  const isRawArray = Array.isArray(body);
  const action = isRawArray ? "batch_import" : String(body?.action || "append_entry").trim();

  try {
    if (action === "batch_import") {
      const items = isRawArray ? body : body.items;
      const report = batchImportSharedMemory(items, body?.author_agent || auth.actor);
      return NextResponse.json({
        success: true,
        data: { action: "batch_import", ...report },
      });
    }

    if (action === "upsert_project") {
      const { doc, project } = upsertSharedProject({
        slug: body.slug,
        name: body.name,
        summary: body.summary,
        status: body.status,
        repo_url: body.repo_url,
        live_url: body.live_url,
        local_workspace: body.local_workspace,
        server_workspace: body.server_workspace,
        tech_stack: body.tech_stack,
        architecture: body.architecture,
        modules: body.modules,
        key_files: body.key_files,
        verify_commands: body.verify_commands,
        ops_runbook: body.ops_runbook,
        milestones: body.milestones,
        open_todos: body.open_todos,
        owner_agent: body.owner_agent || body.author_agent || auth.actor,
        preferences: body.preferences,
        exclusions: body.exclusions,
      });
      return NextResponse.json({
        success: true,
        data: {
          action,
          project,
          project_count: Object.keys(doc.projects || {}).length,
          updated_at: doc.updated_at,
        },
      });
    }

    if (action === "add_exclusion" || action === "add_preference") {
      const kind = action === "add_exclusion" ? "exclusion" : "preference";
      const updated = recordSharedMemoryConstraint(kind, body.text, body.author_agent || auth.actor);
      return NextResponse.json({
        success: true,
        data: {
          action,
          updated_at: updated.updated_at,
          total_entries: updated.entries.length,
        },
      });
    }

    if (action === "add_milestone") {
      const title = String(body.title || "").trim().slice(0, 140);
      const summary = String(body.summary || "").trim().slice(0, 600);
      const commit = String(body.commit || "").trim().slice(0, 40) || "uncommitted";
      const date = String(body.date || new Date().toISOString().slice(0, 10)).slice(0, 20);
      const verification = body.verification ? String(body.verification).trim().slice(0, 200) : undefined;
      if (!title || !summary) {
        return NextResponse.json(
          { success: false, error: { code: "BAD_REQUEST", message: "title 和 summary 不能为空" } },
          { status: 400 }
        );
      }
      const secretHit = containsSensitiveSecret(`${title}\n${summary}\n${verification || ""}`);
      if (secretHit) {
        return NextResponse.json(
          { success: false, error: { code: "SECRET_DETECTED", message: `检测到敏感内容（${secretHit}），已拦截` } },
          { status: 400 }
        );
      }
      const doc = loadSharedMemory();
      const filtered = (doc.milestones || []).filter((m) => m.commit !== commit || commit === "uncommitted");
      const updated = saveSharedMemory({
        ...doc,
        milestones: [{ date, commit, title, summary, ...(verification ? { verification } : {}) }, ...filtered].slice(0, 60),
      });
      return NextResponse.json({
        success: true,
        data: { action, updated_at: updated.updated_at, milestone_count: updated.milestones.length },
      });
    }

    if (action === "sync_snapshot") {
      const snapshot = body.snapshot as SharedMemoryDocument | undefined;
      if (!snapshot || !snapshot.project || !Array.isArray(snapshot.modules)) {
        return NextResponse.json(
          { success: false, error: { code: "BAD_REQUEST", message: "snapshot 格式无效" } },
          { status: 400 }
        );
      }
      const secretHit = containsSensitiveSecret(JSON.stringify(snapshot));
      if (secretHit) {
        return NextResponse.json(
          { success: false, error: { code: "SECRET_DETECTED", message: `快照含疑似敏感信息（${secretHit}），已拦截` } },
          { status: 400 }
        );
      }
      const current = loadSharedMemory();
      const entryMap = new Map<string, any>();
      for (const e of [...(current.entries || []), ...(snapshot.entries || [])]) {
        if (e?.id) entryMap.set(e.id, e);
      }
      const mergedEntries = Array.from(entryMap.values()).sort((a, b) =>
        String(b.created_at).localeCompare(String(a.created_at))
      );
      const updated = saveSharedMemory({
        ...snapshot,
        entries: mergedEntries,
      });
      return NextResponse.json({
        success: true,
        data: {
          action,
          revision: updated.revision,
          updated_at: updated.updated_at,
          total_entries: updated.entries.length,
        },
      });
    }

    // Default: append_entry
    const { doc, entry } = appendSharedMemoryEntry({
      title: body.title,
      content: body.content,
      project: body.project,
      category: body.category,
      author_agent: body.author_agent || auth.actor,
      tags: body.tags,
      commit_sha: body.commit_sha,
      files: body.files,
    });
    return NextResponse.json({
      success: true,
      data: {
        entry,
        updated_at: doc.updated_at,
        total_entries: doc.entries.length,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "BAD_REQUEST", message: err?.message || "写入共享记忆失败" } },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = verifyAgentMemoryAccess(req, true);
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: { code: auth.status === 403 ? "FORBIDDEN" : "AUTH_REQUIRED", message: auth.message } },
      { status: auth.status }
    );
  }

  const projectSlug = (req.nextUrl.searchParams.get("project") || "").trim();
  if (projectSlug) {
    const res = deleteSharedProject(projectSlug);
    if (!res.deleted) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: `未找到项目档案 ${projectSlug}` } },
        { status: 404 }
      );
    }
    return NextResponse.json({
      success: true,
      data: {
        deleted_project: projectSlug,
        remaining_projects: Object.keys(res.doc.projects || {}).length,
        updated_at: res.doc.updated_at,
      },
    });
  }

  const prefToRemove = (req.nextUrl.searchParams.get("preference") || "").trim();
  if (prefToRemove) {
    const res = removeSharedMemoryConstraint("preference", prefToRemove);
    if (!res.deleted) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "未找到对应全局偏好条目" } },
        { status: 404 }
      );
    }
    return NextResponse.json({
      success: true,
      data: { removed_preference: prefToRemove, remaining: res.doc.preferences.length },
    });
  }

  const exclToRemove = (req.nextUrl.searchParams.get("exclusion") || "").trim();
  if (exclToRemove) {
    const res = removeSharedMemoryConstraint("exclusion", exclToRemove);
    if (!res.deleted) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "未找到对应拒绝红线条目" } },
        { status: 404 }
      );
    }
    return NextResponse.json({
      success: true,
      data: { removed_exclusion: exclToRemove, remaining: res.doc.exclusions.length },
    });
  }

  const id = (req.nextUrl.searchParams.get("id") || "").trim();
  if (!id) {
    return NextResponse.json(
      { success: false, error: { code: "BAD_REQUEST", message: "请通过 ?id=<ENTRY_ID> 指定要删除的记忆条" } },
      { status: 400 }
    );
  }

  const res = deleteSharedMemoryEntry(id);
  if (!res.deleted) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: `未找到记忆条目 ${id}` } },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    data: { deleted_id: id, remaining_entries: res.doc.entries.length, updated_at: res.doc.updated_at },
  });
}
