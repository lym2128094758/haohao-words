import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-14 text-[#101113]">
      <Link href="/login" className="text-sm text-[#696a6d] hover:underline">
        ← 返回登录
      </Link>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">隐私政策</h1>
      <p className="mt-4 text-sm leading-7 text-[#52525b]">
        本应用为本地运行版本，不会向任何外部服务上传您的手机号、邮箱、学习记录或设备信息。所有会话状态仅保存在浏览器本地存储与本机数据文件中。
      </p>
    </main>
  );
}
