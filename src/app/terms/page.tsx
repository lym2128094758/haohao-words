import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-14 text-[#101113]">
      <Link href="/login" className="text-sm text-[#696a6d] hover:underline">
        ← 返回登录
      </Link>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">服务协议</h1>
      <p className="mt-4 text-sm leading-7 text-[#52525b]">
        本应用为运行于本地环境的「好好记单词」功能复刻演示版，所有账号、词库进度、会员套餐、模拟支付与兑换码数据均保存在本机{" "}
        <code>data/db.json</code> 中，不连接外部支付通道或第三方服务器。
      </p>
    </main>
  );
}
