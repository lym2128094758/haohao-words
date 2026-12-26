"use client";

import React from "react";
import { Keyboard, X } from "lucide-react";

interface ShortcutCheatsheetModalProps {
  open: boolean;
  onClose: () => void;
}

const GROUPS: { title: string; items: { keys: string[]; desc: string }[] }[] = [
  {
    title: "全局效率",
    items: [
      { keys: ["Ctrl / ⌘", "K"], desc: "随时呼出极速查词弹窗" },
      { keys: ["?"], desc: "打开 / 关闭本快捷键速查卡" },
      { keys: ["双击 / 划词"], desc: "全站任意页选中英文词弹出液态玻璃迷你词卡" },
      { keys: ["Esc"], desc: "关闭当前弹窗、设置页或下拉菜单" },
    ],
  },
  {
    title: "听写与精听工作台 (/practice)",
    items: [
      { keys: ["F2", "Ctrl+Space"], desc: "按当前倍速重播单词或整句真人发音" },
      { keys: ["F3"], desc: "以 0.75x 慢速拆解重播当前句/词" },
      { keys: ["Enter"], desc: "提交作答 / 批改后进入下一题" },
      { keys: ["Ctrl", "Enter"], desc: "一秒标为「已掌握」熟词并跳过下一题" },
      { keys: ["Tab"], desc: "整句默写/听写时揭示并补全下一个词" },
      { keys: ["Space", "Backspace"], desc: "语义挖空听写时快速跳下一空 / 回上一空" },
      { keys: ["1", "2", "3"], desc: "标记式精听秒选：1 听懂 / 2 模糊 / 3 茫然" },
      { keys: ["1–4"], desc: "听音选义 / 看词选义四选一速答" },
    ],
  },
  {
    title: "闪卡与随身听",
    items: [
      { keys: ["Space"], desc: "FSRS 闪卡翻转查看释义与例句" },
      { keys: ["耳机线控"], desc: "随身磨耳朵支持系统/蓝牙耳机暂停与切上下词" },
    ],
  },
];

export function ShortcutCheatsheetModal({ open, onClose }: ShortcutCheatsheetModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[220] flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="全站快捷键速查"
        onClick={(e) => e.stopPropagation()}
        className="glass-popover animate-glass-pop relative max-h-[86vh] w-full max-w-lg overflow-y-auto rounded-[28px] p-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭快捷键速查"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#696a6d] hover:bg-black/[0.06]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#0066d6]/12 text-[#0055b8]">
            <Keyboard className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-[#101113]">全站键盘快捷键速查</h2>
            <p className="text-[11px] text-[#696a6d]">在非输入状态下按 ? 随时呼出</p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {GROUPS.map((g) => (
            <div key={g.title}>
              <p className="text-[11px] font-semibold text-[#0055b8]">{g.title}</p>
              <div className="mt-2 space-y-1.5">
                {g.items.map((item) => (
                  <div
                    key={item.desc}
                    className="glass-subcard flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-xs"
                  >
                    <span className="text-[#27272a]">{item.desc}</span>
                    <div className="flex shrink-0 items-center gap-1">
                      {item.keys.map((k) => (
                        <kbd
                          key={k}
                          className="rounded-md border border-black/[0.1] bg-white/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#101113]"
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
