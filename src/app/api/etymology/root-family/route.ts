import { NextRequest, NextResponse } from "next/server";
import {
  analyzeWordMorphemes,
  findRootFamilyWords,
  ROOT_RULES,
} from "@/lib/etymology-morphemes";

export const dynamic = "force-dynamic";

interface FeaturedRootDef {
  id: string;
  query: string;
  label: string;
  gloss: string;
  origin: string;
  group: "motion" | "perception" | "structure" | "life";
  groupLabel: string;
}

const FEATURED_ROOTS: FeaturedRootDef[] = [
  // 1. 动作与方向 (10)
  { id: "port", query: "port", label: "port", gloss: "搬运、携带、港口", origin: "拉丁语 portare", group: "motion", groupLabel: "动作与方向" },
  { id: "duct", query: "duct", label: "duct / duc", gloss: "引导、带领", origin: "拉丁语 ducere", group: "motion", groupLabel: "动作与方向" },
  { id: "ject", query: "ject", label: "ject", gloss: "投掷、抛出", origin: "拉丁语 jacere", group: "motion", groupLabel: "动作与方向" },
  { id: "mit", query: "mit", label: "mit / miss", gloss: "发送、派遣、放出", origin: "拉丁语 mittere", group: "motion", groupLabel: "动作与方向" },
  { id: "tract", query: "tract", label: "tract", gloss: "拉、牵引、拖曳", origin: "拉丁语 trahere", group: "motion", groupLabel: "动作与方向" },
  { id: "pel", query: "pel", label: "pel / puls", gloss: "推动、驱赶", origin: "拉丁语 pellere", group: "motion", groupLabel: "动作与方向" },
  { id: "vert", query: "vert", label: "vert / vers", gloss: "转、转向、翻转", origin: "拉丁语 vertere", group: "motion", groupLabel: "动作与方向" },
  { id: "vent", query: "vent", label: "vent / ven", gloss: "来、到达", origin: "拉丁语 venire", group: "motion", groupLabel: "动作与方向" },
  { id: "curr", query: "curr", label: "curr / curs", gloss: "奔跑、流动、发生", origin: "拉丁语 currere", group: "motion", groupLabel: "动作与方向" },
  { id: "grad", query: "grad", label: "grad / gress", gloss: "迈步、前进、等级", origin: "拉丁语 gradi", group: "motion", groupLabel: "动作与方向" },

  // 2. 观察与言语 (9)
  { id: "spect", query: "spect", label: "spect / spic", gloss: "看、观察、审视", origin: "拉丁语 specere", group: "perception", groupLabel: "观察与言语" },
  { id: "vid", query: "vid", label: "vid / vis", gloss: "看见、视野", origin: "拉丁语 videre", group: "perception", groupLabel: "观察与言语" },
  { id: "dict", query: "dict", label: "dict", gloss: "说、宣告、命令", origin: "拉丁语 dicere", group: "perception", groupLabel: "观察与言语" },
  { id: "scrib", query: "scrib", label: "scrib / script", gloss: "书写、刻画", origin: "拉丁语 scribere", group: "perception", groupLabel: "观察与言语" },
  { id: "graph", query: "graph", label: "graph / gram", gloss: "写、画、记录文字", origin: "古希腊语 graphein", group: "perception", groupLabel: "观察与言语" },
  { id: "sent", query: "sent", label: "sent / sens", gloss: "感觉、感知、想法", origin: "拉丁语 sentire", group: "perception", groupLabel: "观察与言语" },
  { id: "voc", query: "voc", label: "voc / vok", gloss: "声音、呼唤", origin: "拉丁语 vocare", group: "perception", groupLabel: "观察与言语" },
  { id: "cred", query: "cred", label: "cred", gloss: "相信、信用", origin: "拉丁语 credere", group: "perception", groupLabel: "观察与言语" },
  { id: "aud", query: "aud", label: "aud", gloss: "听、听觉", origin: "拉丁语 audire", group: "perception", groupLabel: "观察与言语" },

  // 3. 建构、控制与变化 (10)
  { id: "struct", query: "struct", label: "struct", gloss: "建造、堆叠结构", origin: "拉丁语 struere", group: "structure", groupLabel: "建构与变化" },
  { id: "press", query: "press", label: "press", gloss: "压、按压", origin: "拉丁语 premere", group: "structure", groupLabel: "建构与变化" },
  { id: "cept", query: "cept", label: "cept / cap", gloss: "拿取、抓住、容纳", origin: "拉丁语 capere", group: "structure", groupLabel: "建构与变化" },
  { id: "pon", query: "pos", label: "pon / pos", gloss: "放置、摆放", origin: "拉丁语 ponere", group: "structure", groupLabel: "建构与变化" },
  { id: "tain", query: "tain", label: "tain / tend", gloss: "握住、保持 / 伸展", origin: "拉丁语 tenere", group: "structure", groupLabel: "建构与变化" },
  { id: "fact", query: "fact", label: "fact / fect", gloss: "做、制造、形成", origin: "拉丁语 facere", group: "structure", groupLabel: "建构与变化" },
  { id: "form", query: "form", label: "form", gloss: "形状、塑形", origin: "拉丁语 forma", group: "structure", groupLabel: "建构与变化" },
  { id: "clud", query: "clud", label: "clud / clus", gloss: "关闭、封锁", origin: "拉丁语 claudere", group: "structure", groupLabel: "建构与变化" },
  { id: "rupt", query: "rupt", label: "rupt", gloss: "断裂、爆裂", origin: "拉丁语 rumpere", group: "structure", groupLabel: "建构与变化" },
  { id: "solv", query: "solv", label: "solv / solut", gloss: "解开、松开、溶解", origin: "拉丁语 solvere", group: "structure", groupLabel: "建构与变化" },

  // 4. 生命、时间与秩序 (7)
  { id: "pend", query: "pend", label: "pend / pens", gloss: "悬挂、称重、支付", origin: "拉丁语 pendere", group: "life", groupLabel: "生命与时间" },
  { id: "sist", query: "sist", label: "sist", gloss: "站立、坚持", origin: "拉丁语 sistere", group: "life", groupLabel: "生命与时间" },
  { id: "serv", query: "serv", label: "serv", gloss: "守卫、服务、保留", origin: "拉丁语 servare", group: "life", groupLabel: "生命与时间" },
  { id: "flu", query: "flu", label: "flu / flux", gloss: "流动、涌流", origin: "拉丁语 fluere", group: "life", groupLabel: "生命与时间" },
  { id: "viv", query: "viv", label: "viv / vit", gloss: "生命、活着", origin: "拉丁语 vivere", group: "life", groupLabel: "生命与时间" },
  { id: "volv", query: "volv", label: "volv / volut", gloss: "滚动、旋转演变", origin: "拉丁语 volvere", group: "life", groupLabel: "生命与时间" },
  { id: "chron", query: "chron", label: "chron", gloss: "时间、编年", origin: "古希腊语 khronos", group: "life", groupLabel: "生命与时间" },
];

const PREFIX_COLOR_MAP: Record<string, string> = {
  "in-": "#0066d6",
  "ex-": "#e11d48",
  "re-": "#059669",
  "pro-": "#7c3aed",
  "pre-": "#9333ea",
  "con-": "#0284c7",
  "com-": "#0284c7",
  "de-": "#d97706",
  "dis-": "#ea580c",
  "sub-": "#4f46e5",
  "trans-": "#0d9488",
  "ad-": "#2563eb",
  "inter-": "#0891b2",
  "ob-": "#b45309",
  "per-": "#be123c",
};

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  if (sp.get("catalog") === "1") {
    return NextResponse.json({
      success: true,
      data: {
        featured: FEATURED_ROOTS,
        total_rules: ROOT_RULES.length,
      },
    });
  }

  const part = String(sp.get("part") || "").trim();
  const exclude = String(sp.get("exclude") || "").trim();
  const limit = Math.min(24, Math.max(4, Number(sp.get("limit") || 16)));

  if (!part) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_PART", message: "请提供词根或词缀" } },
      { status: 400 }
    );
  }

  const result = findRootFamilyWords(part, exclude, limit);
  const enrichedWords = result.words.map((w) => {
    const analysis = analyzeWordMorphemes(w.word);
    const prefix = analysis.morphemes.find((m) => m.kind === "prefix") || null;
    const root = analysis.morphemes.find((m) => m.kind === "root") || null;
    const suffix = analysis.morphemes.find((m) => m.kind === "suffix") || null;
    const color = prefix ? PREFIX_COLOR_MAP[prefix.part] || "#0066d6" : "#475569";

    return {
      ...w,
      prefix_part: prefix?.part || "",
      prefix_gloss: prefix?.gloss || "",
      root_part: root?.part || result.rule?.part || part,
      suffix_part: suffix?.part || "",
      suffix_gloss: suffix?.gloss || "",
      morpheme_formula: analysis.morphemes.map((m) => `${m.part}(${m.gloss})`).join(" + "),
      branch_color: color,
    };
  });

  return NextResponse.json({
    success: true,
    data: {
      ...result,
      words: enrichedWords,
    },
  });
}
