"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, FolderHeart, FolderPlus, Plus } from "lucide-react";

export interface GlassSelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
}

interface GlassSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: GlassSelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  variant?: "default" | "blue" | "field";
  size?: "sm" | "md";
  align?: "left" | "right";
  menuWidth?: number;
  className?: string;
  icon?: React.ReactNode;
}

export function GlassSelect({
  value,
  onChange,
  options,
  placeholder = "请选择",
  ariaLabel,
  variant = "default",
  size = "sm",
  align = "left",
  menuWidth,
  className = "",
  icon,
}: GlassSelectProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    minWidth: number;
    maxHeight: number;
  }>({ top: 0, left: 0, minWidth: 180, maxHeight: 300 });

  useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const desiredWidth = Math.max(menuWidth || 0, rect.width, 196);
    const clampedWidth = Math.min(desiredWidth, vw - 24);

    let left = align === "right" ? rect.right - clampedWidth : rect.left;
    if (left + clampedWidth > vw - 12) left = vw - clampedWidth - 12;
    if (left < 12) left = 12;

    const spaceBelow = vh - rect.bottom - 16;
    const spaceAbove = rect.top - 16;
    const estimatedHeight = Math.min(options.length * 42 + 16, 320);

    let top = rect.bottom + 8;
    let maxHeight = Math.min(320, Math.max(160, spaceBelow));
    if (spaceBelow < Math.min(estimatedHeight, 210) && spaceAbove > spaceBelow) {
      maxHeight = Math.min(320, Math.max(160, spaceAbove));
      const actualH = Math.min(estimatedHeight, maxHeight);
      top = Math.max(12, rect.top - actualH - 8);
    }

    setCoords({ top, left, minWidth: clampedWidth, maxHeight });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const onScrollOrResize = () => updatePosition();
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    return () => {
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, options.length]);

  useEffect(() => {
    if (!open) return;
    const onDocDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const selected = options.find((o) => o.value === value);

  const triggerVariantCls =
    variant === "blue"
      ? "glass-pill-blue text-[#1759a8] font-medium"
      : variant === "field"
      ? "glass-input w-full justify-between rounded-2xl px-4 text-[#111318]"
      : "glass-pill text-[#1d1d1f] font-medium";

  const sizeCls =
    variant === "field"
      ? "h-11 text-sm"
      : size === "md"
      ? "h-9 rounded-full px-3.5 text-xs"
      : "h-8 rounded-full px-3 text-xs";

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap outline-none ${triggerVariantCls} ${sizeCls} ${className}`}
      >
        {icon && <span className="shrink-0 opacity-80">{icon}</span>}
        <span className="min-w-0 truncate">{selected ? selected.label : placeholder}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 opacity-60 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: coords.minWidth,
              maxHeight: coords.maxHeight,
              zIndex: 9999,
            }}
            className="glass-popover animate-glass-pop overflow-y-auto rounded-[20px] p-1.5"
          >
            {options.map((opt) => {
              const active = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-[14px] px-3 py-2 text-left transition-colors ${
                    active
                      ? "bg-[#007aff]/12 text-[#0066d6]"
                      : "text-[#1d1d1f] hover:bg-black/[0.055]"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[13px] font-medium">{opt.label}</span>
                      {opt.badge && (
                        <span className="shrink-0 rounded-full bg-black/[0.05] px-1.5 py-0.5 text-[10px] text-[#696a6d]">
                          {opt.badge}
                        </span>
                      )}
                    </div>
                    {opt.description && (
                      <p className="mt-0.5 truncate text-[11px] text-[#6e6e73]">{opt.description}</p>
                    )}
                  </div>
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                    {active && <Check className="h-3.5 w-3.5 stroke-[2.5] text-[#007aff]" />}
                  </span>
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}

interface GlassCollectionPickerProps {
  collections: { id: string; name: string; word_count?: number }[];
  onSelect: (vocabId: string) => void | Promise<void>;
  onCreateAndSelect?: (name: string) => void | Promise<void>;
  label?: string;
  variant?: "default" | "blue";
  align?: "left" | "right";
  className?: string;
}

const LAST_COLLECT_STORAGE_KEY = "haohao_last_collect_vocab_id";

export function GlassCollectionPicker({
  collections,
  onSelect,
  onCreateAndSelect,
  label = "收藏到自建词库",
  variant = "default",
  align = "right",
  className = "",
}: GlassCollectionPickerProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [lastUsedId, setLastUsedId] = useState<string>("");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 248 });

  useEffect(() => {
    setMounted(true);
    try {
      setLastUsedId(localStorage.getItem(LAST_COLLECT_STORAGE_KEY) || "");
    } catch {}
  }, []);

  useEffect(() => {
    if (!open) return;
    try {
      setLastUsedId(localStorage.getItem(LAST_COLLECT_STORAGE_KEY) || "");
    } catch {}
  }, [open]);

  const orderedCollections = React.useMemo(() => {
    if (!lastUsedId) return collections;
    const hit = collections.find((c) => c.id === lastUsedId);
    if (!hit) return collections;
    return [hit, ...collections.filter((c) => c.id !== lastUsedId)];
  }, [collections, lastUsedId]);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(256, vw - 24);
    let left = align === "right" ? rect.right - width : rect.left;
    if (left + width > vw - 12) left = vw - width - 12;
    if (left < 12) left = 12;

    const estH = Math.min(collections.length * 42 + (onCreateAndSelect ? 94 : 56), 320);
    const spaceBelow = vh - rect.bottom - 14;
    const top =
      spaceBelow < estH && rect.top > estH ? Math.max(12, rect.top - estH - 8) : rect.bottom + 8;

    setCoords({ top, left, width });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const fn = () => updatePosition();
    window.addEventListener("resize", fn);
    window.addEventListener("scroll", fn, true);
    return () => {
      window.removeEventListener("resize", fn);
      window.removeEventListener("scroll", fn, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, collections.length, creating]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
      setCreating(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setCreating(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed || !onCreateAndSelect) return;
    await onCreateAndSelect(trimmed);
    setNewName("");
    setCreating(false);
    setOpen(false);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-medium outline-none ${
          variant === "blue" ? "glass-pill-blue text-[#1759a8]" : "glass-pill text-[#1d1d1f]"
        } ${className}`}
      >
        <FolderPlus className="h-3.5 w-3.5 opacity-80" />
        <span>{label}</span>
        <ChevronDown
          className={`h-3 w-3 opacity-55 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: coords.width,
              zIndex: 9999,
            }}
            className="glass-popover animate-glass-pop overflow-hidden rounded-[22px] p-1.5"
          >
            <div className="px-3 pb-1.5 pt-1 text-[11px] font-medium text-[#6e6e73]">
              选择要收录的自建词库
            </div>
            <div className="max-h-56 space-y-0.5 overflow-y-auto">
              {orderedCollections.length > 0 ? (
                orderedCollections.map((c) => {
                  const isLast = c.id === lastUsedId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={async () => {
                        try {
                          localStorage.setItem(LAST_COLLECT_STORAGE_KEY, c.id);
                        } catch {}
                        setLastUsedId(c.id);
                        await onSelect(c.id);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-[14px] px-3 py-2 text-left text-[13px] font-medium transition-colors hover:bg-[#007aff]/10 hover:text-[#0066d6] ${
                        isLast ? "bg-[#007aff]/[0.07] text-[#0066d6]" : "text-[#1d1d1f]"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <FolderHeart className="h-3.5 w-3.5 shrink-0 opacity-65" />
                        <span className="truncate">{c.name}</span>
                        {isLast && (
                          <span className="shrink-0 rounded-full bg-[#007aff]/15 px-1.5 py-0.5 text-[9px] font-semibold text-[#0066d6]">
                            沿用上次
                          </span>
                        )}
                      </span>
                      {typeof c.word_count === "number" && (
                        <span className="shrink-0 rounded-full bg-black/[0.05] px-2 py-0.5 text-[10px] text-[#6e6e73]">
                          {c.word_count} 词
                        </span>
                      )}
                    </button>
                  );
                })
              ) : (
                <p className="px-3 py-3 text-center text-xs text-[#8e8e93]">暂无自建词库</p>
              )}
            </div>

            {onCreateAndSelect && (
              <div className="mt-1.5 border-t border-black/[0.06] pt-1.5">
                {creating ? (
                  <form onSubmit={handleCreate} className="flex items-center gap-1.5 px-1 py-0.5">
                    <input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      autoFocus
                      placeholder="新词库名称…"
                      className="glass-input h-8 min-w-0 flex-1 rounded-xl px-2.5 text-xs outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!newName.trim()}
                      className="glass-btn-blue h-8 shrink-0 rounded-xl px-2.5 text-[11px] font-medium text-white disabled:opacity-40"
                    >
                      保存
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCreating(true)}
                    className="flex w-full items-center gap-1.5 rounded-[14px] px-3 py-2 text-xs font-medium text-[#0066d6] transition-colors hover:bg-[#007aff]/10"
                  >
                    <Plus className="h-3.5 w-3.5" /> 新建词库并立即收藏
                  </button>
                )}
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
