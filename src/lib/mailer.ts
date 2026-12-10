import nodemailer, { type Transporter } from "nodemailer";

export function getSmtpConfig() {
  const host = (process.env.SMTP_HOST || "").trim();
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = (process.env.SMTP_SECURE || "true").trim().toLowerCase() !== "false";
  const user = (process.env.SMTP_USER || "").trim();
  const pass = (process.env.SMTP_PASS || "").trim();
  const fromName = (process.env.SMTP_FROM_NAME || "好好记单词").trim();
  return {
    configured: Boolean(host && user && pass),
    host,
    port: Number.isFinite(port) ? port : 465,
    secure,
    user,
    pass,
    fromName,
  };
}

declare global {
  // eslint-disable-next-line no-var
  var __haohaoMailerTransport: Transporter | undefined;
}

function getTransporter(): Transporter {
  const cfg = getSmtpConfig();
  if (!cfg.configured) {
    throw new Error("SMTP 邮件服务尚未配置");
  }
  if (!globalThis.__haohaoMailerTransport) {
    globalThis.__haohaoMailerTransport = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
      connectionTimeout: 12000,
      greetingTimeout: 12000,
      socketTimeout: 15000,
    });
  }
  return globalThis.__haohaoMailerTransport;
}

export async function sendOtpEmail(toEmail: string, code: string): Promise<void> {
  const cfg = getSmtpConfig();
  const transporter = getTransporter();

  const html = `
  <div style="margin:0;padding:32px 16px;background:#f2f5fb;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;">
    <div style="max-width:460px;margin:0 auto;background:#ffffff;border-radius:24px;padding:32px 28px;border:1px solid #e6ebf4;box-shadow:0 12px 32px rgba(15,23,42,0.06);">
      <div style="font-size:18px;font-weight:700;color:#101113;letter-spacing:-0.02em;">好好记单词</div>
      <p style="margin:14px 0 0;font-size:14px;line-height:1.7;color:#3f3f46;">
        你好！你正在登录或注册 <strong>好好记单词</strong>，本次邮箱验证码为：
      </p>
      <div style="margin:22px 0;padding:18px 16px;text-align:center;background:#f5f7fc;border-radius:16px;border:1px solid #e2e8f5;">
        <span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#0066d6;">${code}</span>
      </div>
      <p style="margin:0;font-size:12px;line-height:1.6;color:#6e6e73;">
        验证码 <strong>10 分钟</strong> 内有效，请勿转发给他人。如非本人操作，请忽略此邮件。
      </p>
    </div>
  </div>`;

  await transporter.sendMail({
    from: `"${cfg.fromName}" <${cfg.user}>`,
    to: toEmail,
    subject: `【好好记单词】登录验证码：${code}`,
    text: `【好好记单词】你的登录验证码为：${code}（10 分钟内有效，请勿泄露给他人）。`,
    html,
  });
}
