"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Mail } from "lucide-react";
import { authApi, authStorage } from "@/lib/api-client";
import { BrandLogo } from "@/components/AvatarSvg";
import { useToast } from "@/components/ToastProvider";

export default function LoginPage() {
  const router = useRouter();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sentEmail, setSentEmail] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const until = Number(sessionStorage.getItem("haohao_otp_cooldown_until") || "0");
      const savedEmail = sessionStorage.getItem("haohao_otp_sent_email") || "";
      const rem = Math.ceil((until - Date.now()) / 1000);
      if (rem > 0) {
        setCountdown(rem);
        if (savedEmail) {
          setEmail(savedEmail);
          setSentEmail(savedEmail);
          setOtpSent(true);
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [countdown]);

  const handleSendOtp = async () => {
    setErrorMsg("");
    const normalized = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return setErrorMsg("请输入正确的邮箱地址");
    }
    setLoading(true);
    try {
      await authApi.sendEmailOtp(normalized);
      setSentEmail(normalized);
      setOtpSent(true);
      setCountdown(60);
      try {
        sessionStorage.setItem("haohao_otp_cooldown_until", String(Date.now() + 60_000));
        sessionStorage.setItem("haohao_otp_sent_email", normalized);
      } catch {}
      toast.success(`验证码已发送至 ${normalized}，请查收邮件`);
    } catch (e: any) {
      setErrorMsg(e?.message || "验证码发送失败，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setErrorMsg("");
    if (!sentEmail) return setErrorMsg("请先获取邮箱验证码");
    if (!/^\d{6}$/.test(otp)) return setErrorMsg("请输入 6 位数字验证码");
    setLoading(true);
    try {
      const res = await authApi.completeEmailOtp(sentEmail, otp, {
        preserveAuthOnError: true,
      });

      authStorage.setToken(null);
      authStorage.setUserPhone(res.data.user.email || res.data.user.phone || "");
      try {
        sessionStorage.removeItem("haohao_otp_cooldown_until");
        sessionStorage.removeItem("haohao_otp_sent_email");
      } catch {}
      await authApi.getProfile({ preserveAuthOnError: true });
      toast.success("登录成功，欢迎回来");
      const rawNext =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("next") || ""
          : "";
      const safeNext = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
      router.replace(safeNext);
    } catch (e: any) {
      setErrorMsg(e?.message || "验证失败，请检查验证码后重试");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "glass-input h-14 w-full rounded-2xl px-4 text-base outline-none placeholder:text-[#8e8e93] disabled:opacity-65";

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="glass-panel w-full max-w-md rounded-[32px]">
        <div className="flex flex-col items-center px-8 pb-0 pt-10 text-center sm:px-10 sm:pt-12">
          <Link href="/vocabulary-preview">
            <BrandLogo />
          </Link>
          <h1 className="pt-7 text-[30px] font-semibold tracking-tight text-[#101113]">
            邮箱验证码登录
          </h1>
          <p className="mt-1.5 text-[14px] text-[#6e6e73]">
            首次登录自动为你建立个人词库和复习计划
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (otpSent) handleVerify();
            else handleSendOtp();
          }}
          className="px-8 pb-10 pt-8 sm:px-10"
        >
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e8e93]" />
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              maxLength={200}
              aria-label="邮箱地址"
              value={email}
              disabled={otpSent || loading}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="请输入你的常用邮箱（QQ / 163 / Gmail 等）"
              className={`${inputClass} pl-11`}
            />
          </div>

          {otpSent && sentEmail && (
            <div className="mt-4 space-y-3">
              <div className="flex items-start gap-2 rounded-2xl border border-emerald-500/20 bg-emerald-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  验证码已发送至 <strong>{sentEmail}</strong>（10 分钟内有效，如未收到请检查垃圾箱或稍候重发）
                </span>
              </div>

              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={6}
                aria-label="6位邮箱验证码"
                value={otp}
                disabled={loading}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="请输入邮件中的 6 位数字验证码"
                className={`${inputClass} text-center font-mono text-lg tracking-[0.35em]`}
              />

              <div className="flex items-center justify-between px-1 text-sm text-[#8e8e93]">
                <button
                  type="button"
                  className="underline-offset-4 hover:text-[#101113] hover:underline"
                  disabled={loading}
                  onClick={() => {
                    setOtpSent(false);
                    setSentEmail("");
                    setOtp("");
                    setErrorMsg("");
                    setCountdown(0);
                  }}
                >
                  更换邮箱
                </button>
                <button
                  type="button"
                  disabled={loading || countdown > 0}
                  className="underline-offset-4 hover:text-[#101113] hover:underline disabled:text-[#b0b0b6]"
                  onClick={handleSendOtp}
                >
                  {countdown > 0 ? `${countdown} 秒后可重发` : "重新发送验证码"}
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div role="alert" className="mt-3 text-center text-sm text-[#dc2626]">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="glass-btn-dark mt-5 h-13 w-full rounded-2xl py-3.5 text-base font-medium text-white disabled:opacity-50"
          >
            {loading ? "正在处理…" : otpSent ? "验证并登录" : "发送邮箱验证码"}
          </button>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-center">
            <Link
              href="/"
              className="text-xs font-medium text-[#0066d6] underline-offset-4 hover:underline"
            >
              先直接体验
            </Link>
          </div>

          <p className="mt-6 text-center text-[12px] leading-6 text-[#8e8e93]">
            继续登录即表示同意{" "}
            <Link className="underline underline-offset-2 hover:text-[#101113]" href="/terms">
              服务协议
            </Link>{" "}
            和{" "}
            <Link className="underline underline-offset-2 hover:text-[#101113]" href="/privacy">
              隐私政策
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
