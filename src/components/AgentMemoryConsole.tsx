"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Ban,
  BookMarked,
  Brain,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileJson,
  FolderGit2,
  KeyRound,
  Lock,
  MessageSquarePlus,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  buildCliAgentUploadPrompt,
  buildReadHandoffPrompt,
  buildWebAiExportPrompt,
  parseBatchMemoryInput,
} from "@/lib/agent-memory-client";
import { formatZhDateTime } from "@/lib/format";
import { useToast } from "./ToastProvider";

type MemoryTab = "projects" | "entries" | "import" | "handoff";

interface ProjectProfile {
  slug: string;
  name: string;
  summary: string;
  status: "active" | "paused" | "completed" | "archived";
  repo_url?: string;
  live_url?: string;
  local_workspace?: string;
  server_workspace?: string;
  tech_stack: string[];
  architecture?: string;
  modules: string[];
  key_files: string[];
  verify_commands: string[];
  ops_runbook: string[];
  milestones: string[];
  open_todos: string[];
  owner_agent: string;
  updated_at: string;
}

interface MemoryEntry {
  id: string;
  created_at: string;
  project?: string;
  category: string;
  title: string;
  content: string;
  author_agent: string;
  tags: string[];
  commit_sha?: string;
  files?: string[];
}

interface SharedMemoryPayload {
  schema_version: number;
  revision: string;
  updated_at: string;
  projects?: Record<string, ProjectProfile>;
  preferences: string[];
  exclusions: string[];
  entries: MemoryEntry[];
  live_server?: {
    access_role: "write" | "read";
    server_time: string;
    storage?: { engine?: string; walMode?: boolean; collectionCount?: number };
    project_count?: number;
    total_entries?: number;
  };
}

const SESSION_TOKEN_KEY = "haohao_agent_memory_console_token_v1";

const STATUS_BADGES: Record<string, { label: string; cls: string }> = {
  active: { label: "进行中", cls: "bg-emerald-500/15 text-emerald-700" },
  completed: { label: "已完成", cls: "bg-blue-500/15 text-blue-700" },
  paused: { label: "暂停中", cls: "bg-amber-500/15 text-amber-700" },
  archived: { label: "已归档", cls: "bg-zinc-500/15 text-zinc-600" },
};

const CATEGORY_LABELS: Record<string, string> = {
  handoff: "交接",
  progress: "进展",
  decision: "决策",
  architecture: "架构",
  bugfix: "修坑",
  preference: "偏好",
  note: "笔记",
};

function splitLines(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function splitCommaOrLine(raw: string): string[] {
  return raw
    .split(/[\r\n,，]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function AgentMemoryConsole() {
  const toast = useToast();
  const [token, setToken] = useState<string>("");
  const [tokenInput, setTokenInput] = useState<string>("");
  const [data, setData] = useState<SharedMemoryPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authNeeded, setAuthNeeded] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>("");
  const [activeTab, setActiveTab] = useState<MemoryTab>("projects");

  // Projects filter & editor
  const [projQuery, setProjQuery] = useState("");
  const [projStatusFilter, setProjStatusFilter] = useState<string>("all");
  const [expandedSlugs, setExpandedSlugs] = useState<Record<string, boolean>>({});
  const [editingProj, setEditingProj] = useState<ProjectProfile | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [savingProj, setSavingProj] = useState(false);

  // Project form fields
  const [fSlug, setFSlug] = useState("");
  const [fName, setFName] = useState("");
  const [fSummary, setFSummary] = useState("");
  const [fStatus, setFStatus] = useState<"active" | "paused" | "completed" | "archived">("active");
  const [fRepo, setFRepo] = useState("");
  const [fLive, setFLive] = useState("");
  const [fLocalWs, setFLocalWs] = useState("");
  const [fServerWs, setFServerWs] = useState("");
  const [fStack, setFStack] = useState("");
  const [fArch, setFArch] = useState("");
  const [fModules, setFModules] = useState("");
  const [fKeyFiles, setFKeyFiles] = useState("");
  const [fRunbook, setFRunbook] = useState("");
  const [fTodos, setFTodos] = useState("");
  const [fOwner, setFOwner] = useState("manual-admin");

  // Entries filter & quick composer
  const [entryQuery, setEntryQuery] = useState("");
  const [entryProjectFilter, setEntryProjectFilter] = useState("all");
  const [entryCatFilter, setEntryCatFilter] = useState("all");
  const [noteProject, setNoteProject] = useState("haohao-words");
  const [noteCat, setNoteCat] = useState("note");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteTags, setNoteTags] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  // Batch import JSON
  const [batchRaw, setBatchRaw] = useState("");
  const [importing, setImporting] = useState(false);
  const [importReport, setImportReport] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Constraints form
  const [newPref, setNewPref] = useState("");
  const [newExcl, setNewExcl] = useState("");
  const [copiedId, setCopiedId] = useState<string>("");

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://42.194.236.167";

  const authHeaders = useCallback(
    (overrideToken?: string): Record<string, string> => {
      const tok = (overrideToken ?? token).trim();
      return tok ? { Authorization: `Bearer ${tok}` } : {};
    },
    [token]
  );

  const fetchMemory = useCallback(
    async (overrideToken?: string) => {
      setLoading(true);
      setAuthError("");
      try {
        const res = await fetch("/api/agent-memory?format=json", {
          credentials: "include",
          cache: "no-store",
          headers: authHeaders(overrideToken),
        });
        if (res.status === 401 || res.status === 403) {
          const j = await res.json().catch(() => null);
          setData(null);
          setAuthNeeded(true);
          if (overrideToken) {
            setAuthError(j?.error?.message || "令牌无效或权限不足");
          }
          return false;
        }
        const json = await res.json();
        if (!res.ok || !json?.success) {
          throw new Error(json?.error?.message || `加载失败 (${res.status})`);
        }
        setData(json.data);
        setAuthNeeded(false);
        return true;
      } catch (e: any) {
        setAuthError(e?.message || "加载共享记忆失败");
        return false;
      } finally {
        setLoading(false);
      }
    },
    [authHeaders]
  );

  useEffect(() => {
    let saved = "";
    try {
      saved = sessionStorage.getItem(SESSION_TOKEN_KEY) || "";
    } catch {}
    if (saved) setToken(saved);
    fetchMemory(saved);
  }, [fetchMemory]);

  const handleUnlockWithToken = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = tokenInput.trim();
    if (!clean) return;
    const ok = await fetchMemory(clean);
    if (ok) {
      setToken(clean);
      try {
        sessionStorage.setItem(SESSION_TOKEN_KEY, clean);
      } catch {}
      setTokenInput("");
      toast.success("已通过令牌解锁跨 Agent 共享记忆控制台");
    }
  };

  const handleLockSession = () => {
    setToken("");
    try {
      sessionStorage.removeItem(SESSION_TOKEN_KEY);
    } catch {}
    toast.info("已清除本标签页缓存令牌");
    fetchMemory("");
  };

  const copyText = async (id: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success(`已复制${label}`);
      setTimeout(() => setCopiedId((prev) => (prev === id ? "" : prev)), 1800);
    } catch {
      toast.error("复制失败，请手动选中复制");
    }
  };

  const isWritable = data?.live_server?.access_role === "write";

  const projectsList = useMemo(() => {
    const raw = Object.values(data?.projects || {});
    const q = projQuery.trim().toLowerCase();
    return raw
      .filter((p) => {
        if (projStatusFilter !== "all" && p.status !== projStatusFilter) return false;
        if (!q) return true;
        return `${p.slug} ${p.name} ${p.summary} ${(p.tech_stack || []).join(" ")} ${(p.modules || []).join(" ")}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => String(b.updated_at || "").localeCompare(String(a.updated_at || "")));
  }, [data?.projects, projQuery, projStatusFilter]);

  const filteredEntries = useMemo(() => {
    const list = data?.entries || [];
    const q = entryQuery.trim().toLowerCase();
    return list.filter((e) => {
      if (entryProjectFilter !== "all" && (e.project || "global") !== entryProjectFilter) return false;
      if (entryCatFilter !== "all" && e.category !== entryCatFilter) return false;
      if (!q) return true;
      return `${e.title} ${e.content} ${e.author_agent} ${(e.tags || []).join(" ")} ${e.project || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [data?.entries, entryQuery, entryProjectFilter, entryCatFilter]);

  const batchPreview = useMemo(() => parseBatchMemoryInput(batchRaw), [batchRaw]);

  const openProjectEditor = (proj?: ProjectProfile) => {
    if (proj) {
      setEditingProj(proj);
      setFSlug(proj.slug);
      setFName(proj.name);
      setFSummary(proj.summary);
      setFStatus(proj.status || "active");
      setFRepo(proj.repo_url || "");
      setFLive(proj.live_url || "");
      setFLocalWs(proj.local_workspace || "");
      setFServerWs(proj.server_workspace || "");
      setFStack((proj.tech_stack || []).join(", "));
      setFArch(proj.architecture || "");
      setFModules((proj.modules || []).join("\n"));
      setFKeyFiles((proj.key_files || []).join("\n"));
      setFRunbook((proj.ops_runbook || []).join("\n"));
      setFTodos((proj.open_todos || []).join("\n"));
      setFOwner(proj.owner_agent || "manual-admin");
    } else {
      setEditingProj(null);
      setFSlug("");
      setFName("");
      setFSummary("");
      setFStatus("active");
      setFRepo("");
      setFLive("");
      setFLocalWs("");
      setFServerWs("");
      setFStack("");
      setFArch("");
      setFModules("");
      setFKeyFiles("");
      setFRunbook("");
      setFTodos("");
      setFOwner("manual-admin");
    }
    setEditorOpen(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isWritable) {
      toast.error("当前为只读权限，无法写入项目档案");
      return;
    }
    setSavingProj(true);
    try {
      const res = await fetch("/api/agent-memory", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          action: "upsert_project",
          slug: fSlug,
          name: fName,
          summary: fSummary,
          status: fStatus,
          repo_url: fRepo || undefined,
          live_url: fLive || undefined,
          local_workspace: fLocalWs || undefined,
          server_workspace: fServerWs || undefined,
          tech_stack: splitCommaOrLine(fStack),
          architecture: fArch || undefined,
          modules: splitLines(fModules),
          key_files: splitLines(fKeyFiles),
          ops_runbook: splitLines(fRunbook),
          open_todos: splitLines(fTodos),
          owner_agent: fOwner || "manual-admin",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) throw new Error(json?.error?.message || "保存失败");
      toast.success(`项目档案「${json.data.project.name}」已保存`);
      setEditorOpen(false);
      await fetchMemory();
    } catch (err: any) {
      toast.error(err?.message || "保存项目档案失败");
    } finally {
      setSavingProj(false);
    }
  };

  const handleDeleteProject = async (proj: ProjectProfile) => {
    if (!isWritable) return;
    if (!window.confirm(`确认删除项目档案「${proj.name} (${proj.slug})」？此操作不会影响实际代码仓库，仅从共享记忆中移除。`)) {
      return;
    }
    try {
      const res = await fetch(`/api/agent-memory?project=${encodeURIComponent(proj.slug)}`, {
        method: "DELETE",
        credentials: "include",
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) throw new Error(json?.error?.message || "删除失败");
      toast.success(`已移除项目档案 ${proj.slug}`);
      await fetchMemory();
    } catch (err: any) {
      toast.error(err?.message || "删除失败");
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    setSavingNote(true);
    try {
      const res = await fetch("/api/agent-memory", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          action: "append_entry",
          project: noteProject === "global" ? undefined : noteProject,
          category: noteCat,
          title: noteTitle.trim(),
          content: noteContent.trim(),
          tags: splitCommaOrLine(noteTags),
          author_agent: "admin-console",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) throw new Error(json?.error?.message || "发布失败");
      toast.success("新共享笔记已写入服务器记忆库");
      setNoteTitle("");
      setNoteContent("");
      setNoteTags("");
      await fetchMemory();
    } catch (err: any) {
      toast.error(err?.message || "写入失败");
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    try {
      const res = await fetch(`/api/agent-memory?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) throw new Error(json?.error?.message || "删除失败");
      toast.success("已删除该条共享笔记");
      await fetchMemory();
    } catch (err: any) {
      toast.error(err?.message || "删除失败");
    }
  };

  const handleBatchImport = async () => {
    if (!batchPreview.ok) {
      toast.error(batchPreview.error || "请先检查 JSON 格式");
      return;
    }
    setImporting(true);
    setImportReport(null);
    try {
      const res = await fetch("/api/agent-memory", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          action: "batch_import",
          items: batchPreview.items,
          author_agent: "admin-batch-import",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) throw new Error(json?.error?.message || "批量导入失败");
      setImportReport(json.data);
      const pCnt = json.data.imported_projects?.length || 0;
      const eCnt = json.data.imported_entries?.length || 0;
      toast.success(`批量入库完成：${pCnt} 个项目，${eCnt} 条笔记`);
      if ((json.data.skipped || []).length === 0) {
        setBatchRaw("");
      }
      await fetchMemory();
    } catch (err: any) {
      toast.error(err?.message || "批量导入失败");
    } finally {
      setImporting(false);
    }
  };

  const handleAddConstraint = async (kind: "preference" | "exclusion") => {
    const val = (kind === "preference" ? newPref : newExcl).trim();
    if (!val) return;
    try {
      const res = await fetch("/api/agent-memory", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          action: kind === "preference" ? "add_preference" : "add_exclusion",
          text: val,
          author_agent: "admin-console",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) throw new Error(json?.error?.message || "保存失败");
      if (kind === "preference") setNewPref("");
      else setNewExcl("");
      toast.success(kind === "preference" ? "已新增全局偏好" : "已新增全局拒绝红线");
      await fetchMemory();
    } catch (err: any) {
      toast.error(err?.message || "操作失败");
    }
  };

  const handleDeleteConstraint = async (kind: "preference" | "exclusion", text: string) => {
    try {
      const param = kind === "preference" ? "preference" : "exclusion";
      const res = await fetch(`/api/agent-memory?${param}=${encodeURIComponent(text)}`, {
        method: "DELETE",
        credentials: "include",
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) throw new Error(json?.error?.message || "删除失败");
      toast.success("已移除该条约束");
      await fetchMemory();
    } catch (err: any) {
      toast.error(err?.message || "删除失败");
    }
  };

  const handleDownloadFile = async (format: "md" | "json") => {
    try {
      const res = await fetch(`/api/agent-memory?format=${format}`, {
        credentials: "include",
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const blob = new Blob([text], {
        type: format === "md" ? "text/markdown;charset=utf-8" : "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = format === "md" ? "AGENT_MEMORY.md" : "AGENT_MEMORY.json";
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`已导出 ${a.download}`);
    } catch (err: any) {
      toast.error(err?.message || "导出失败");
    }
  };

  if (loading && !data) {
    return (
      <section className="glass-panel rounded-[26px] p-10 text-center text-xs text-[#696a6d]">
        正在连接共享记忆中枢…
      </section>
    );
  }

  if (authNeeded || !data) {
    return (
      <section className="glass-panel mx-auto max-w-lg rounded-[28px] p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0066d6]/12 text-[#0066d6]">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#101113]">解锁跨 Agent 共享记忆控制台</h2>
            <p className="text-xs text-[#696a6d]">
              登录管理员账号会自动解锁；或直接输入服务器 <code className="font-mono">AGENT_MEMORY_TOKEN</code> 令牌（仅存于当前标签页内存）。
            </p>
          </div>
        </div>

        <form onSubmit={handleUnlockWithToken} className="mt-5 space-y-3">
          <input
            type="password"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="粘贴 hhm_rw_...（读写）或 hhm_ro_...（只读）"
            className="glass-input h-10 w-full rounded-xl px-3.5 font-mono text-xs outline-none"
          />
          {authError && (
            <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs text-rose-700">{authError}</p>
          )}
          <button
            type="submit"
            className="glass-btn-dark inline-flex h-10 w-full items-center justify-center gap-2 rounded-full text-xs font-semibold text-white"
          >
            <Brain className="h-4 w-4" /> 解锁共享记忆中枢
          </button>
        </form>
      </section>
    );
  }

  const allSlugs = Object.keys(data.projects || {});

  return (
    <div className="space-y-5">
      {/* KPI Header Bar */}
      <section className="glass-panel rounded-[26px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0066d6]/12 text-[#0066d6]">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-[#101113]">跨 Agent 多项目统一记忆中枢</h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    isWritable ? "bg-emerald-500/15 text-emerald-700" : "bg-amber-500/15 text-amber-700"
                  }`}
                >
                  {isWritable ? "读写权限" : "只读权限"}
                </span>
              </div>
              <p className="mt-0.5 text-[11.5px] text-[#696a6d]">
                最后更新：{formatZhDateTime(data.updated_at)} · 存储引擎：
                <span className="font-mono">
                  {data.live_server?.storage?.engine || "sqlite-wal"}
                </span>{" "}
                · REST + MCP + GitHub 双备份
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fetchMemory()}
              className="glass-pill inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#101113]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> 刷新
            </button>
            <button
              type="button"
              onClick={() => handleDownloadFile("md")}
              className="glass-pill-blue inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[#1759a8]"
            >
              <Download className="h-3.5 w-3.5" /> 导出 .md
            </button>
            {token && (
              <button
                type="button"
                onClick={handleLockSession}
                title="清除本标签页令牌"
                className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs text-[#696a6d] hover:text-rose-600"
              >
                <Lock className="h-3.5 w-3.5" /> 锁定
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="glass-subcard rounded-2xl px-4 py-3">
            <p className="text-[11px] text-[#696a6d]">已入库项目</p>
            <p className="mt-0.5 font-mono text-xl font-bold text-[#101113]">{allSlugs.length}</p>
          </div>
          <div className="glass-subcard rounded-2xl px-4 py-3">
            <p className="text-[11px] text-[#696a6d]">跨 Agent 笔记</p>
            <p className="mt-0.5 font-mono text-xl font-bold text-[#0066d6]">
              {(data.entries || []).length}
            </p>
          </div>
          <div className="glass-subcard rounded-2xl px-4 py-3">
            <p className="text-[11px] text-[#696a6d]">全局长期偏好</p>
            <p className="mt-0.5 font-mono text-xl font-bold text-emerald-700">
              {(data.preferences || []).length}
            </p>
          </div>
          <div className="glass-subcard rounded-2xl px-4 py-3">
            <p className="text-[11px] text-[#696a6d]">明确拒绝红线</p>
            <p className="mt-0.5 font-mono text-xl font-bold text-rose-600">
              {(data.exclusions || []).length}
            </p>
          </div>
        </div>

        {/* Sub-tab Navigation */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-black/[0.06] pt-4">
          {[
            { id: "projects" as const, label: `项目档案库 (${allSlugs.length})`, icon: FolderGit2 },
            { id: "entries" as const, label: `共享笔记流 (${(data.entries || []).length})`, icon: BookMarked },
            { id: "import" as const, label: "一键批量导入 JSON", icon: FileJson },
            { id: "handoff" as const, label: "偏好·红线·交接提示词", icon: Sparkles },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
                  active ? "glass-btn-dark text-white" : "glass-pill text-[#52525b] hover:text-[#101113]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* ==================== TAB 1: PROJECTS ==================== */}
      {activeTab === "projects" && (
        <section className="space-y-4">
          <div className="glass-panel flex flex-wrap items-center justify-between gap-2.5 rounded-[22px] p-3.5">
            <div className="flex min-w-[200px] flex-1 flex-wrap items-center gap-2">
              <div className="relative min-w-[180px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6e6e73]" />
                <input
                  value={projQuery}
                  onChange={(e) => setProjQuery(e.target.value)}
                  placeholder="搜索项目名、slug、技术栈或模块…"
                  className="glass-input h-9 w-full rounded-full pl-8 pr-3 text-xs outline-none"
                />
              </div>
              <div className="inline-flex items-center rounded-full bg-black/[0.045] p-0.5 text-[11px]">
                {["all", "active", "completed", "paused", "archived"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setProjStatusFilter(st)}
                    className={`rounded-full px-2.5 py-1 font-medium transition ${
                      projStatusFilter === st
                        ? "bg-white/95 text-[#101113] shadow-xs"
                        : "text-[#696a6d] hover:text-[#101113]"
                    }`}
                  >
                    {st === "all" ? "全部" : STATUS_BADGES[st]?.label || st}
                  </button>
                ))}
              </div>
            </div>

            {isWritable && (
              <button
                type="button"
                onClick={() => openProjectEditor()}
                className="glass-btn-dark inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> 新建项目档案
              </button>
            )}
          </div>

          {projectsList.length === 0 ? (
            <div className="glass-panel rounded-[26px] p-10 text-center">
              <p className="text-sm font-semibold text-[#101113]">暂无匹配的项目档案</p>
              <p className="mt-1 text-xs text-[#696a6d]">
                点击右上角「新建项目档案」，或切到「一键批量导入 JSON」粘贴其他 AI 的汇总。
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {projectsList.map((proj) => {
                const badge = STATUS_BADGES[proj.status] || STATUS_BADGES.active;
                const expanded = Boolean(expandedSlugs[proj.slug]);
                return (
                  <article key={proj.slug} className="glass-panel flex flex-col rounded-[26px] p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-[#101113]">{proj.name}</h3>
                          <code className="rounded-md bg-black/[0.05] px-2 py-0.5 font-mono text-[11px] text-[#52525b]">
                            {proj.slug}
                          </code>
                          <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#3f3f46]">{proj.summary}</p>
                      </div>
                    </div>

                    {proj.tech_stack?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {proj.tech_stack.slice(0, 8).map((s) => (
                          <span
                            key={s}
                            className="rounded-full bg-[#0066d6]/10 px-2.5 py-0.5 text-[10.5px] font-medium text-[#1759a8]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-[#696a6d]">
                      {proj.repo_url && (
                        <a
                          href={proj.repo_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#0066d6] hover:underline"
                        >
                          GitHub <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {proj.live_url && (
                        <a
                          href={proj.live_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-emerald-700 hover:underline"
                        >
                          线上地址 <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      <span>维护者：{proj.owner_agent}</span>
                      <span>更新：{formatZhDateTime(proj.updated_at)}</span>
                    </div>

                    {expanded && (
                      <div className="mt-4 space-y-2.5 border-t border-black/[0.06] pt-3.5 text-xs">
                        {proj.local_workspace && (
                          <p className="text-[#52525b]">
                            <strong>本地路径：</strong>
                            <code className="font-mono">{proj.local_workspace}</code>
                          </p>
                        )}
                        {proj.server_workspace && (
                          <p className="text-[#52525b]">
                            <strong>服务器路径：</strong>
                            <code className="font-mono">{proj.server_workspace}</code>
                          </p>
                        )}
                        {proj.architecture && (
                          <div className="rounded-xl bg-black/[0.03] p-3">
                            <p className="font-semibold text-[#101113]">核心架构</p>
                            <p className="mt-1 leading-relaxed text-[#3f3f46]">{proj.architecture}</p>
                          </div>
                        )}
                        {proj.modules?.length > 0 && (
                          <div>
                            <p className="font-semibold text-[#101113]">核心模块 ({proj.modules.length})</p>
                            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#3f3f46]">
                              {proj.modules.map((m, i) => (
                                <li key={i}>{m}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {proj.ops_runbook?.length > 0 && (
                          <div>
                            <p className="font-semibold text-[#101113]">排坑与运维要点</p>
                            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#52525b]">
                              {proj.ops_runbook.map((r, i) => (
                                <li key={i}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {proj.open_todos?.length > 0 && (
                          <div>
                            <p className="font-semibold text-amber-700">待办事项</p>
                            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#3f3f46]">
                              {proj.open_todos.map((td, i) => (
                                <li key={i}>{td}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSlugs((prev) => ({ ...prev, [proj.slug]: !prev[proj.slug] }))
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#52525b] hover:text-[#101113]"
                      >
                        {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        {expanded ? "收起详情" : "展开架构与待办"}
                      </button>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              `proj-${proj.slug}`,
                              buildReadHandoffPrompt(origin, token || "<AGENT_MEMORY_READ_TOKEN>", proj.slug),
                              `「${proj.name}」交接提示词`
                            )
                          }
                          className="glass-pill-blue inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold text-[#1759a8]"
                        >
                          {copiedId === `proj-${proj.slug}` ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          复制交接词
                        </button>
                        {isWritable && (
                          <>
                            <button
                              type="button"
                              onClick={() => openProjectEditor(proj)}
                              className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#101113]"
                            >
                              <Pencil className="h-3 w-3" /> 编辑
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProject(proj)}
                              className="inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] text-rose-600 hover:bg-rose-500/10"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB 2: SHARED ENTRIES ==================== */}
      {activeTab === "entries" && (
        <section className="space-y-4">
          {isWritable && (
            <form onSubmit={handleAddNote} className="glass-panel space-y-3 rounded-[26px] p-5">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#101113]">
                <MessageSquarePlus className="h-4 w-4 text-[#0066d6]" /> 手动追加跨 Agent 共享笔记
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
                <select
                  value={noteProject}
                  onChange={(e) => setNoteProject(e.target.value)}
                  className="glass-input h-9 rounded-xl px-3 text-xs outline-none"
                >
                  <option value="global">全局笔记（不限项目）</option>
                  {allSlugs.map((s) => (
                    <option key={s} value={s}>
                      项目：{data.projects?.[s]?.name || s} ({s})
                    </option>
                  ))}
                </select>
                <select
                  value={noteCat}
                  onChange={(e) => setNoteCat(e.target.value)}
                  className="glass-input h-9 rounded-xl px-3 text-xs outline-none"
                >
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      分类：{v} ({k})
                    </option>
                  ))}
                </select>
                <input
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="笔记标题（必填）"
                  required
                  className="glass-input h-9 rounded-xl px-3 text-xs outline-none sm:col-span-2"
                />
              </div>
              <textarea
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                rows={3}
                required
                placeholder="写下给未来所有 AI 看的交接说明、架构结论或排坑记录（切勿填密码/API Key）…"
                className="glass-input w-full rounded-xl p-3 text-xs outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  value={noteTags}
                  onChange={(e) => setNoteTags(e.target.value)}
                  placeholder="标签（逗号分隔，如 deploy, bugfix）"
                  className="glass-input h-8 w-64 rounded-full px-3 text-xs outline-none"
                />
                <button
                  type="submit"
                  disabled={savingNote}
                  className="glass-btn-dark inline-flex h-9 items-center gap-1.5 rounded-full px-5 text-xs font-semibold text-white disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" /> {savingNote ? "写入中…" : "写入共享记忆"}
                </button>
              </div>
            </form>
          )}

          <div className="glass-panel flex flex-wrap items-center gap-2 rounded-[22px] p-3">
            <div className="relative min-w-[180px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6e6e73]" />
              <input
                value={entryQuery}
                onChange={(e) => setEntryQuery(e.target.value)}
                placeholder="搜索笔记标题、正文、作者或标签…"
                className="glass-input h-8 w-full rounded-full pl-8 pr-3 text-xs outline-none"
              />
            </div>
            <select
              value={entryProjectFilter}
              onChange={(e) => setEntryProjectFilter(e.target.value)}
              className="glass-input h-8 rounded-full px-3 text-xs outline-none"
            >
              <option value="all">全部项目</option>
              <option value="global">全局</option>
              {allSlugs.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={entryCatFilter}
              onChange={(e) => setEntryCatFilter(e.target.value)}
              className="glass-input h-8 rounded-full px-3 text-xs outline-none"
            >
              <option value="all">全部分类</option>
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {filteredEntries.map((entry) => (
              <article key={entry.id} className="glass-panel rounded-[22px] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {entry.project && (
                      <span className="rounded-full bg-[#0066d6]/12 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#1759a8]">
                        {entry.project}
                      </span>
                    )}
                    <span className="rounded-full bg-black/[0.06] px-2 py-0.5 text-[10.5px] font-medium text-[#3f3f46]">
                      {CATEGORY_LABELS[entry.category] || entry.category}
                    </span>
                    <h4 className="text-sm font-bold text-[#101113]">{entry.title}</h4>
                  </div>

                  {isWritable && (
                    <button
                      type="button"
                      onClick={() => handleDeleteEntry(entry.id)}
                      title="删除此笔记"
                      className="rounded-full p-1 text-[#8e8e93] hover:bg-rose-500/10 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <p className="mt-1 text-[11px] text-[#8e8e93]">
                  作者：<span className="font-mono">{entry.author_agent}</span> ·{" "}
                  {formatZhDateTime(entry.created_at)}
                  {entry.commit_sha ? ` · commit ${entry.commit_sha}` : ""}
                </p>

                <p className="mt-2.5 whitespace-pre-wrap text-xs leading-relaxed text-[#27272a]">
                  {entry.content}
                </p>

                {entry.tags?.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {entry.tags.map((t) => (
                      <span key={t} className="rounded bg-black/[0.045] px-2 py-0.5 text-[10px] text-[#52525b]">
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))}
            {filteredEntries.length === 0 && (
              <div className="glass-panel rounded-[22px] p-8 text-center text-xs text-[#8e8e93]">
                当前筛选条件下暂无共享笔记
              </div>
            )}
          </div>
        </section>
      )}

      {/* ==================== TAB 3: ONE-CLICK BATCH JSON IMPORT ==================== */}
      {activeTab === "import" && (
        <section className="glass-panel space-y-4 rounded-[26px] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-[#101113]">
                <FileJson className="h-4 w-4 text-[#0066d6]" /> 一键批量导入 JSON（直接粘贴网页版 AI 输出）
              </h3>
              <p className="mt-1 text-xs text-[#696a6d]">
                支持直接粘贴 ChatGPT / Gemini / Claude 网页版返回的 JSON 数组、单个对象，甚至带有{" "}
                <code className="font-mono">```json</code> 代码块的整段回复，自动剔除包裹并预校验敏感密钥。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => copyText("web-prompt", buildWebAiExportPrompt(), "网页 AI 导出提示词")}
                className="glass-pill-blue inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-[#1759a8]"
              >
                {copiedId === "web-prompt" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                复制网页 AI 导出提示词
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="glass-pill inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#101113]"
              >
                <Upload className="h-3.5 w-3.5" /> 上传 .json 文件
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json,.txt"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  file.text().then((txt) => setBatchRaw(txt)).catch(() => toast.error("读取文件失败"));
                }}
              />
            </div>
          </div>

          <textarea
            value={batchRaw}
            onChange={(e) => setBatchRaw(e.target.value)}
            rows={12}
            placeholder={`粘贴 JSON 数组或单对象，例如：\n[\n  {\n    "action": "upsert_project",\n    "slug": "my-awesome-app",\n    "name": "我的过往项目",\n    "summary": "项目定位与当前状态",\n    "status": "completed",\n    "tech_stack": ["Python", "FastAPI"],\n    "open_todos": []\n  }\n]`}
            className="glass-input w-full rounded-2xl p-4 font-mono text-xs leading-relaxed outline-none"
          />

          {/* Live Client Preview Strip */}
          {batchRaw.trim() && (
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-xs ${
                batchPreview.ok
                  ? "bg-emerald-500/10 text-emerald-800"
                  : "bg-rose-500/10 text-rose-700"
              }`}
            >
              <div className="flex items-center gap-2">
                {batchPreview.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                )}
                {batchPreview.ok ? (
                  <span>
                    预校验通过：识别到 <strong>{batchPreview.projectCount}</strong> 个项目档案、
                    <strong>{batchPreview.entryCount}</strong> 条共享笔记、
                    <strong>{batchPreview.constraintCount}</strong> 条偏好/红线
                    {batchPreview.unknownCount > 0 ? `（另有 ${batchPreview.unknownCount} 项将被跳过）` : ""}
                  </span>
                ) : (
                  <span>{batchPreview.error}</span>
                )}
              </div>

              <button
                type="button"
                disabled={!isWritable || !batchPreview.ok || importing}
                onClick={handleBatchImport}
                className="glass-btn-dark inline-flex h-9 items-center gap-1.5 rounded-full px-5 text-xs font-semibold text-white disabled:opacity-45"
              >
                <Database className="h-3.5 w-3.5" />
                {importing ? "正在批量入库…" : "一键批量入库到服务器"}
              </button>
            </div>
          )}

          {!isWritable && (
            <p className="text-xs text-amber-700">
              当前处于只读模式，如需批量导入请使用管理员账号登录或换用读写令牌（hhm_rw_...）。
            </p>
          )}

          {importReport && (
            <div className="space-y-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4 text-xs">
              <p className="font-bold text-emerald-800">
                批量导入完成：项目 +{importReport.imported_projects?.length || 0}，笔记 +
                {importReport.imported_entries?.length || 0}，偏好 +{importReport.added_preferences || 0}
                ，红线 +{importReport.added_exclusions || 0}
              </p>
              {importReport.imported_projects?.length > 0 && (
                <p className="text-[#3f3f46]">
                  已入库项目：
                  <span className="font-mono">{importReport.imported_projects.join(", ")}</span>
                </p>
              )}
              {importReport.skipped?.length > 0 && (
                <ul className="list-disc pl-4 text-rose-700">
                  {importReport.skipped.map((s: any, i: number) => (
                    <li key={i}>
                      第 #{s.index + 1} 项被跳过：{s.reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB 4: CONSTRAINTS, HANDOFF & BACKUP ==================== */}
      {activeTab === "handoff" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Preferences & Exclusions */}
          <section className="glass-panel space-y-4 rounded-[26px] p-5">
            <h3 className="text-sm font-bold text-[#101113]">全局用户长期偏好（所有 AI 通用）</h3>
            <ul className="space-y-1.5 text-xs">
              {(data.preferences || []).map((pref) => (
                <li
                  key={pref}
                  className="flex items-start justify-between gap-2 rounded-xl bg-emerald-500/8 px-3 py-2 text-[#1f2937]"
                >
                  <span>{pref}</span>
                  {isWritable && (
                    <button
                      type="button"
                      onClick={() => handleDeleteConstraint("preference", pref)}
                      className="shrink-0 text-[#8e8e93] hover:text-rose-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {isWritable && (
              <div className="flex gap-2">
                <input
                  value={newPref}
                  onChange={(e) => setNewPref(e.target.value)}
                  placeholder="新增一条全局长期偏好…"
                  className="glass-input h-9 flex-1 rounded-xl px-3 text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleAddConstraint("preference")}
                  className="glass-btn-dark h-9 rounded-xl px-4 text-xs font-semibold text-white"
                >
                  添加
                </button>
              </div>
            )}

            <div className="border-t border-black/[0.06] pt-4">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-rose-700">
                <Ban className="h-4 w-4" /> 全局明确拒绝红线（[REJECTED]）
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-xs">
                {(data.exclusions || []).map((excl) => (
                  <li
                    key={excl}
                    className="flex items-start justify-between gap-2 rounded-xl bg-rose-500/8 px-3 py-2 text-rose-900"
                  >
                    <span>{excl}</span>
                    {isWritable && (
                      <button
                        type="button"
                        onClick={() => handleDeleteConstraint("exclusion", excl)}
                        className="shrink-0 text-rose-400 hover:text-rose-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {isWritable && (
                <div className="mt-2.5 flex gap-2">
                  <input
                    value={newExcl}
                    onChange={(e) => setNewExcl(e.target.value)}
                    placeholder="新增一条不希望 AI 再推荐的功能…"
                    className="glass-input h-9 flex-1 rounded-xl px-3 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddConstraint("exclusion")}
                    className="rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    加入红线
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* One-Click Copy Prompts & Dual Backup */}
          <section className="glass-panel space-y-4 rounded-[26px] p-5">
            <h3 className="text-sm font-bold text-[#101113]">一键复制交接提示词 & 双备份导出</h3>

            <div className="space-y-2.5">
              <div className="rounded-2xl bg-black/[0.03] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#101113]">1. 发给其他编程 AI（自动上传其负责的项目）</p>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        "cli-upload",
                        buildCliAgentUploadPrompt(origin, token || "<AGENT_MEMORY_TOKEN>"),
                        "编程 AI 自动上传提示词"
                      )
                    }
                    className="glass-pill-blue inline-flex h-7 items-center gap-1 rounded-full px-3 text-[11px] font-semibold text-[#1759a8]"
                  >
                    {copiedId === "cli-upload" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    复制
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-[#696a6d]">
                  适用于 Claude Code / Codex / Cursor / Antigravity，让它通过 REST 或 MCP 自动把历史项目入库。
                </p>
              </div>

              <div className="rounded-2xl bg-black/[0.03] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#101113]">2. 发给纯网页版 AI（输出 JSON 回来批量导入）</p>
                  <button
                    type="button"
                    onClick={() => copyText("web-export-2", buildWebAiExportPrompt(), "网页 AI 导出提示词")}
                    className="glass-pill-blue inline-flex h-7 items-center gap-1 rounded-full px-3 text-[11px] font-semibold text-[#1759a8]"
                  >
                    {copiedId === "web-export-2" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    复制
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-[#696a6d]">
                  适用于 ChatGPT / Gemini / Claude 网页版，复制它输出的 JSON 粘回左侧「一键批量导入 JSON」页签即可。
                </p>
              </div>

              <div className="rounded-2xl bg-black/[0.03] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#101113]">3. 开启新 AI 对话时（1 秒读取全站共同记忆）</p>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        "ro-handoff",
                        buildReadHandoffPrompt(origin, "<AGENT_MEMORY_READ_TOKEN>"),
                        "新 AI 只读交接提示词"
                      )
                    }
                    className="glass-pill-blue inline-flex h-7 items-center gap-1 rounded-full px-3 text-[11px] font-semibold text-[#1759a8]"
                  >
                    {copiedId === "ro-handoff" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    复制
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-[#696a6d]">
                  让新 AI 直接读取服务器实时记忆与 GitHub 静态备份，零复制粘贴秒懂全部历史。
                </p>
              </div>
            </div>

            <div className="space-y-2 border-t border-black/[0.06] pt-4">
              <p className="text-xs font-bold text-[#101113]">服务器 ↔ GitHub 双备份操作</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadFile("md")}
                  className="glass-pill inline-flex h-9 items-center justify-center gap-1.5 rounded-xl text-xs font-medium text-[#101113]"
                >
                  <Download className="h-3.5 w-3.5 text-[#0066d6]" /> 下载 AGENT_MEMORY.md
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadFile("json")}
                  className="glass-pill inline-flex h-9 items-center justify-center gap-1.5 rounded-xl text-xs font-medium text-[#101113]"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-600" /> 下载 AGENT_MEMORY.json
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#101113] px-3 py-2 text-[11px] text-white/90">
                <code className="truncate font-mono">
                  npm run memory:pull; git add docs/AGENT_MEMORY.*; git commit -m &quot;sync memory&quot;; git push
                </code>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      "sync-cmd",
                      'npm run memory:pull; git add docs/AGENT_MEMORY.json docs/AGENT_MEMORY.md; git commit -m "chore(memory): sync shared memory from server"; git push origin main',
                      "GitHub 同步命令"
                    )
                  }
                  className="shrink-0 rounded-md bg-white/15 px-2 py-0.5 text-[10.5px] hover:bg-white/25"
                >
                  {copiedId === "sync-cmd" ? "已复制" : "复制"}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ==================== PROJECT CREATE/EDIT MODAL ==================== */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm"
          onClick={() => setEditorOpen(false)}
        >
          <div
            className="glass-popover max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-[28px] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#101113]">
                {editingProj ? `编辑项目档案：${editingProj.name}` : "新建项目记忆档案"}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-full p-1 text-[#696a6d] hover:bg-black/[0.06]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div>
                  <label className="text-[11px] font-medium text-[#696a6d]">唯一标识 slug *</label>
                  <input
                    value={fSlug}
                    onChange={(e) => setFSlug(e.target.value)}
                    disabled={Boolean(editingProj)}
                    required
                    placeholder="如 my-quant-bot"
                    className="glass-input mt-1 h-9 w-full rounded-xl px-3 font-mono outline-none disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#696a6d]">项目名称 *</label>
                  <input
                    value={fName}
                    onChange={(e) => setFName(e.target.value)}
                    required
                    placeholder="如 量化回测平台"
                    className="glass-input mt-1 h-9 w-full rounded-xl px-3 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#696a6d]">状态</label>
                  <select
                    value={fStatus}
                    onChange={(e) => setFStatus(e.target.value as any)}
                    className="glass-input mt-1 h-9 w-full rounded-xl px-3 outline-none"
                  >
                    <option value="active">进行中 (active)</option>
                    <option value="completed">已完成 (completed)</option>
                    <option value="paused">暂停中 (paused)</option>
                    <option value="archived">已归档 (archived)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-[#696a6d]">项目简介 *</label>
                <textarea
                  value={fSummary}
                  onChange={(e) => setFSummary(e.target.value)}
                  required
                  rows={2}
                  placeholder="一句话说清项目定位、核心功能和当前进度"
                  className="glass-input mt-1 w-full rounded-xl p-2.5 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-medium text-[#696a6d]">GitHub / 仓库地址</label>
                  <input
                    value={fRepo}
                    onChange={(e) => setFRepo(e.target.value)}
                    placeholder="https://github.com/..."
                    className="glass-input mt-1 h-9 w-full rounded-xl px-3 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#696a6d]">线上地址</label>
                  <input
                    value={fLive}
                    onChange={(e) => setFLive(e.target.value)}
                    placeholder="https://..."
                    className="glass-input mt-1 h-9 w-full rounded-xl px-3 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#696a6d]">本地路径</label>
                  <input
                    value={fLocalWs}
                    onChange={(e) => setFLocalWs(e.target.value)}
                    placeholder="d:\projects\..."
                    className="glass-input mt-1 h-9 w-full rounded-xl px-3 font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#696a6d]">技术栈（逗号分隔）</label>
                  <input
                    value={fStack}
                    onChange={(e) => setFStack(e.target.value)}
                    placeholder="Next.js, Python, SQLite"
                    className="glass-input mt-1 h-9 w-full rounded-xl px-3 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-[#696a6d]">架构说明</label>
                <textarea
                  value={fArch}
                  onChange={(e) => setFArch(e.target.value)}
                  rows={2}
                  className="glass-input mt-1 w-full rounded-xl p-2.5 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-medium text-[#696a6d]">核心模块（每行一条）</label>
                  <textarea
                    value={fModules}
                    onChange={(e) => setFModules(e.target.value)}
                    rows={3}
                    className="glass-input mt-1 w-full rounded-xl p-2.5 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#696a6d]">待办与下一步（每行一条）</label>
                  <textarea
                    value={fTodos}
                    onChange={(e) => setFTodos(e.target.value)}
                    rows={3}
                    className="glass-input mt-1 w-full rounded-xl p-2.5 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#696a6d]">关键文件（每行一个路径）</label>
                  <textarea
                    value={fKeyFiles}
                    onChange={(e) => setFKeyFiles(e.target.value)}
                    rows={2}
                    className="glass-input mt-1 w-full rounded-xl p-2.5 font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#696a6d]">踩坑与运维要点（每行一条）</label>
                  <textarea
                    value={fRunbook}
                    onChange={(e) => setFRunbook(e.target.value)}
                    rows={2}
                    className="glass-input mt-1 w-full rounded-xl p-2.5 outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-black/[0.06] pt-3">
                <input
                  value={fOwner}
                  onChange={(e) => setFOwner(e.target.value)}
                  placeholder="维护 Agent 名称"
                  className="glass-input h-8 w-44 rounded-full px-3 text-xs outline-none"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="glass-pill h-9 rounded-full px-4 font-medium"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={savingProj}
                    className="glass-btn-dark h-9 rounded-full px-5 font-semibold text-white disabled:opacity-50"
                  >
                    {savingProj ? "保存中…" : "保存项目档案"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
