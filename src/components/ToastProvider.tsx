"use client";

import React, { createContext, useCallback, useContext, useState } from "react";

interface ToastItem {
  id: number;
  kind: "success" | "error" | "info";
  message: string;
}

interface ToastContextValue {
  success: (msg: string) => void;
  error: (msg: string) => void;
  info: (msg: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
  success: () => {},
  error: () => {},
  info: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback((kind: ToastItem["kind"], message: string) => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev, { id, kind, message }]);
    window.setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const value: ToastContextValue = {
    success: useCallback((m: string) => push("success", m), [push]),
    error: useCallback((m: string) => push("error", m), [push]),
    info: useCallback((m: string) => push("info", m), [push]),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed left-1/2 top-5 z-[300] flex -translate-x-1/2 flex-col items-center gap-2"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto flex max-w-[min(88vw,420px)] items-center gap-2 rounded-full border px-5 py-2.5 text-[13px] font-medium shadow-[0_18px_45px_rgba(15,23,42,0.2)] backdrop-blur-2xl backdrop-saturate-[200%] transition-all animate-glass-pop ${
              item.kind === "error"
                ? "border-red-400/35 bg-[#991b1b]/88 text-white"
                : item.kind === "success"
                ? "border-white/25 bg-[#16181d]/82 text-white"
                : "border-white/25 bg-[#1f2430]/82 text-white"
            }`}
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                item.kind === "error"
                  ? "bg-red-300"
                  : item.kind === "success"
                  ? "bg-emerald-400"
                  : "bg-sky-400"
              }`}
            />
            <span>{item.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
