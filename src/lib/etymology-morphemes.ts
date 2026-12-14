import { getCocaRank, getVocabularyBooks, searchAllWords } from "./vocab-store";

export interface MorphemeRule {
  part: string;
  patterns: string[];
  gloss: string;
  origin: string;
  kind: "prefix" | "root" | "suffix";
}

export const PREFIX_RULES: MorphemeRule[] = [
  { part: "anti-", patterns: ["anti"], gloss: "反对、对抗", origin: "古希腊语 anti-", kind: "prefix" },
  { part: "auto-", patterns: ["auto"], gloss: "自我、自动", origin: "古希腊语 autos", kind: "prefix" },
  { part: "circum-", patterns: ["circum"], gloss: "环绕、周围", origin: "拉丁语 circum", kind: "prefix" },
  { part: "contra-", patterns: ["contra", "contro", "counter"], gloss: "相反、对抗", origin: "拉丁语 contra", kind: "prefix" },
  { part: "extra-", patterns: ["extra"], gloss: "超出、在……之外", origin: "拉丁语 extra", kind: "prefix" },
  { part: "hyper-", patterns: ["hyper"], gloss: "过度、超越", origin: "古希腊语 hyper", kind: "prefix" },
  { part: "hypo-", patterns: ["hypo"], gloss: "在……之下、不足", origin: "古希腊语 hypo", kind: "prefix" },
  { part: "inter-", patterns: ["inter"], gloss: "在……之间、相互", origin: "拉丁语 inter", kind: "prefix" },
  { part: "intra-", patterns: ["intra", "intro"], gloss: "在……内部、向内", origin: "拉丁语 intra", kind: "prefix" },
  { part: "macro-", patterns: ["macro"], gloss: "宏观、宏大", origin: "古希腊语 makros", kind: "prefix" },
  { part: "micro-", patterns: ["micro"], gloss: "微小、微观", origin: "古希腊语 mikros", kind: "prefix" },
  { part: "multi-", patterns: ["multi"], gloss: "多、多重", origin: "拉丁语 multus", kind: "prefix" },
  { part: "omni-", patterns: ["omni"], gloss: "全部、无所不", origin: "拉丁语 omnis", kind: "prefix" },
  { part: "over-", patterns: ["over"], gloss: "过度、在……上方", origin: "古英语 ofer", kind: "prefix" },
  { part: "para-", patterns: ["para"], gloss: "在旁、类似、防护", origin: "古希腊语 para", kind: "prefix" },
  { part: "peri-", patterns: ["peri"], gloss: "周围、环绕", origin: "古希腊语 peri", kind: "prefix" },
  { part: "poly-", patterns: ["poly"], gloss: "多、多元", origin: "古希腊语 polys", kind: "prefix" },
  { part: "post-", patterns: ["post"], gloss: "在……之后", origin: "拉丁语 post", kind: "prefix" },
  { part: "pseudo-", patterns: ["pseudo"], gloss: "伪、假", origin: "古希腊语 pseudes", kind: "prefix" },
  { part: "retro-", patterns: ["retro"], gloss: "向后、回溯", origin: "拉丁语 retro", kind: "prefix" },
  { part: "semi-", patterns: ["semi"], gloss: "一半、半", origin: "拉丁语 semi", kind: "prefix" },
  { part: "super-", patterns: ["super", "sur"], gloss: "超越、在……之上", origin: "拉丁语 super", kind: "prefix" },
  { part: "tele-", patterns: ["tele"], gloss: "遥远、远程", origin: "古希腊语 tele", kind: "prefix" },
  { part: "trans-", patterns: ["trans"], gloss: "跨越、转变", origin: "拉丁语 trans", kind: "prefix" },
  { part: "ultra-", patterns: ["ultra"], gloss: "极端、超越", origin: "拉丁语 ultra", kind: "prefix" },
  { part: "under-", patterns: ["under"], gloss: "在……之下、不足", origin: "古英语 under", kind: "prefix" },
  { part: "bene-", patterns: ["bene"], gloss: "善、良好", origin: "拉丁语 bene", kind: "prefix" },
  { part: "mal-", patterns: ["mal"], gloss: "恶、不良", origin: "拉丁语 malus", kind: "prefix" },
  { part: "meta-", patterns: ["meta"], gloss: "转变、超越、元", origin: "古希腊语 meta", kind: "prefix" },
  { part: "mono-", patterns: ["mono"], gloss: "单一、独", origin: "古希腊语 monos", kind: "prefix" },
  { part: "neo-", patterns: ["neo"], gloss: "新、现代", origin: "古希腊语 neos", kind: "prefix" },
  { part: "non-", patterns: ["non"], gloss: "非、不", origin: "拉丁语 non", kind: "prefix" },
  { part: "out-", patterns: ["out"], gloss: "向外、胜过", origin: "古英语 ut", kind: "prefix" },
  { part: "pre-", patterns: ["pre"], gloss: "在……之前、预先", origin: "拉丁语 prae-", kind: "prefix" },
  { part: "pro-", patterns: ["pro"], gloss: "向前、支持、代理", origin: "拉丁/希腊语 pro", kind: "prefix" },
  { part: "sub-", patterns: ["sub", "suc", "suf", "sup", "sus"], gloss: "在……之下、次级", origin: "拉丁语 sub", kind: "prefix" },
  { part: "syn-", patterns: ["syn", "sym"], gloss: "共同、一起", origin: "古希腊语 syn", kind: "prefix" },
  { part: "tri-", patterns: ["tri"], gloss: "三、三重", origin: "拉丁/希腊语 tri-", kind: "prefix" },
  { part: "uni-", patterns: ["uni"], gloss: "一、统一", origin: "拉丁语 unus", kind: "prefix" },
  { part: "dis-", patterns: ["dis", "dif"], gloss: "分离、否定、去除", origin: "拉丁语 dis-", kind: "prefix" },
  { part: "mis-", patterns: ["mis"], gloss: "错误、不当", origin: "古英语/古法语 mis-", kind: "prefix" },
  { part: "com-", patterns: ["com", "con", "col", "cor", "co"], gloss: "共同、彻底加强", origin: "拉丁语 cum", kind: "prefix" },
  { part: "ab-", patterns: ["ab", "abs"], gloss: "离开、偏离", origin: "拉丁语 ab", kind: "prefix" },
  { part: "ad-", patterns: ["ad", "ac", "af", "ag", "al", "ap", "ar", "as", "at"], gloss: "朝向、接近、加强", origin: "拉丁语 ad", kind: "prefix" },
  { part: "de-", patterns: ["de"], gloss: "向下、去除、彻底", origin: "拉丁语 de", kind: "prefix" },
  { part: "ex-", patterns: ["ex", "ef"], gloss: "向外、超出、前任", origin: "拉丁语 ex", kind: "prefix" },
  { part: "in-", patterns: ["in", "im", "il", "ir"], gloss: "向内 / 否定「不」", origin: "拉丁语 in-", kind: "prefix" },
  { part: "re-", patterns: ["re"], gloss: "再次、回返、相反", origin: "拉丁语 re-", kind: "prefix" },
  { part: "un-", patterns: ["un"], gloss: "不、相反动作", origin: "古英语 un-", kind: "prefix" },
  { part: "bi-", patterns: ["bi"], gloss: "二、双", origin: "拉丁语 bi-", kind: "prefix" },
  { part: "en-", patterns: ["en", "em"], gloss: "使进入、使成为", origin: "古法语/拉丁语 en-", kind: "prefix" },
];

export const ROOT_RULES: MorphemeRule[] = [
  { part: "spect / spic", patterns: ["spect", "spic"], gloss: "看、观察、审视", origin: "拉丁语 specere", kind: "root" },
  { part: "scrib / script", patterns: ["scrib", "script"], gloss: "书写、刻画", origin: "拉丁语 scribere", kind: "root" },
  { part: "struct", patterns: ["struct"], gloss: "建造、堆叠结构", origin: "拉丁语 struere", kind: "root" },
  { part: "graph / gram", patterns: ["graph", "gram"], gloss: "写、画、记录文字", origin: "古希腊语 graphein", kind: "root" },
  { part: "chron", patterns: ["chron"], gloss: "时间", origin: "古希腊语 khronos", kind: "root" },
  { part: "psych", patterns: ["psych"], gloss: "灵魂、心理、精神", origin: "古希腊语 psykhe", kind: "root" },
  { part: "morph", patterns: ["morph"], gloss: "形状、形态", origin: "古希腊语 morphe", kind: "root" },
  { part: "therm", patterns: ["therm"], gloss: "热、温度", origin: "古希腊语 thermos", kind: "root" },
  { part: "hydr", patterns: ["hydr"], gloss: "水、液体", origin: "古希腊语 hydor", kind: "root" },
  { part: "photo", patterns: ["photo"], gloss: "光、光线", origin: "古希腊语 phos (phot-)", kind: "root" },
  { part: "scope", patterns: ["scop"], gloss: "观察仪器、视野", origin: "古希腊语 skopein", kind: "root" },
  { part: "phon", patterns: ["phon"], gloss: "声音、语音", origin: "古希腊语 phone", kind: "root" },
  { part: "phil", patterns: ["phil"], gloss: "爱、喜爱", origin: "古希腊语 philos", kind: "root" },
  { part: "phob", patterns: ["phob"], gloss: "恐惧、排斥", origin: "古希腊语 phobos", kind: "root" },
  { part: "path", patterns: ["path"], gloss: "感受、痛苦、疾病", origin: "古希腊语 pathos", kind: "root" },
  { part: "crac / crat", patterns: ["crac", "crat"], gloss: "统治、权力制度", origin: "古希腊语 kratos", kind: "root" },
  { part: "arch", patterns: ["arch"], gloss: "首位、统治、古老", origin: "古希腊语 arkhe", kind: "root" },
  { part: "tract", patterns: ["tract"], gloss: "拉、牵引、拖曳", origin: "拉丁语 trahere", kind: "root" },
  { part: "press", patterns: ["press"], gloss: "压、按压", origin: "拉丁语 premere", kind: "root" },
  { part: "spire", patterns: ["spir"], gloss: "呼吸、气息、灵气", origin: "拉丁语 spirare", kind: "root" },
  { part: "spect / scop", patterns: ["spec"], gloss: "看、种类、外观", origin: "拉丁语 species/specere", kind: "root" },
  { part: "dict", patterns: ["dict"], gloss: "说、宣告、命令", origin: "拉丁语 dicere", kind: "root" },
  { part: "duct / duc", patterns: ["duct", "duc"], gloss: "引导、带领", origin: "拉丁语 ducere", kind: "root" },
  { part: "port", patterns: ["port"], gloss: "搬运、携带、港口", origin: "拉丁语 portare/portus", kind: "root" },
  { part: "ject", patterns: ["ject"], gloss: "投掷、抛出", origin: "拉丁语 jacere", kind: "root" },
  { part: "mit / miss", patterns: ["miss", "mit"], gloss: "发送、派遣、放出", origin: "拉丁语 mittere", kind: "root" },
  { part: "pel / puls", patterns: ["puls", "pel"], gloss: "推动、驱赶", origin: "拉丁语 pellere", kind: "root" },
  { part: "pend / pens", patterns: ["pend", "pens"], gloss: "悬挂、称重、支付", origin: "拉丁语 pendere", kind: "root" },
  { part: "rupt", patterns: ["rupt"], gloss: "断裂、爆裂", origin: "拉丁语 rumpere", kind: "root" },
  { part: "sect", patterns: ["sect"], gloss: "切割、切分", origin: "拉丁语 secare", kind: "root" },
  { part: "sent / sens", patterns: ["sent", "sens"], gloss: "感觉、感知、想法", origin: "拉丁语 sentire", kind: "root" },
  { part: "serv", patterns: ["serv"], gloss: "服务、守卫、保留", origin: "拉丁语 servare/servire", kind: "root" },
  { part: "sist", patterns: ["sist"], gloss: "站立、坚持", origin: "拉丁语 sistere", kind: "root" },
  { part: "solv / solut", patterns: ["solut", "solv"], gloss: "解开、松开、溶解", origin: "拉丁语 solvere", kind: "root" },
  { part: "stat / sta", patterns: ["stat", "stan"], gloss: "站立、稳固状态", origin: "拉丁语 stare", kind: "root" },
  { part: "tain / ten", patterns: ["tain", "tend", "tens"], gloss: "握住、保持 / 伸展", origin: "拉丁语 tenere/tendere", kind: "root" },
  { part: "vent / ven", patterns: ["vent", "ven"], gloss: "来、到达", origin: "拉丁语 venire", kind: "root" },
  { part: "vert / vers", patterns: ["vert", "vers"], gloss: "转、旋转、转向", origin: "拉丁语 vertere", kind: "root" },
  { part: "cred", patterns: ["cred"], gloss: "相信、托付信用", origin: "拉丁语 credere", kind: "root" },
  { part: "cide / cis", patterns: ["cide", "cis"], gloss: "切、杀灭", origin: "拉丁语 caedere", kind: "root" },
  { part: "cept / cap", patterns: ["cept", "capt", "ceiv"], gloss: "拿取、抓住、容纳", origin: "拉丁语 capere", kind: "root" },
  { part: "clud / clus", patterns: ["clud", "clus", "clos"], gloss: "关闭、封锁", origin: "拉丁语 claudere", kind: "root" },
  { part: "curr / curs", patterns: ["curr", "curs", "cour"], gloss: "奔跑、流动、发生", origin: "拉丁语 currere", kind: "root" },
  { part: "fact / fect", patterns: ["fact", "fect", "fict"], gloss: "做、制造、形成", origin: "拉丁语 facere", kind: "root" },
  { part: "flect / flex", patterns: ["flect", "flex"], gloss: "弯曲、折射", origin: "拉丁语 flectere", kind: "root" },
  { part: "flu / flux", patterns: ["flu", "flux"], gloss: "流动、涌流", origin: "拉丁语 fluere", kind: "root" },
  { part: "form", patterns: ["form"], gloss: "形状、塑形", origin: "拉丁语 forma", kind: "root" },
  { part: "grad / gress", patterns: ["gress", "grad"], gloss: "迈步、前进、等级", origin: "拉丁语 gradi", kind: "root" },
  { part: "lect / leg", patterns: ["lect", "lig"], gloss: "挑选、阅读、收集", origin: "拉丁语 legere", kind: "root" },
  { part: "loc", patterns: ["loc"], gloss: "地点、位置", origin: "拉丁语 locus", kind: "root" },
  { part: "lum / luc", patterns: ["lum", "luc"], gloss: "光、明亮", origin: "拉丁语 lux/lumen", kind: "root" },
  { part: "manu", patterns: ["manu", "mani"], gloss: "手、手工", origin: "拉丁语 manus", kind: "root" },
  { part: "medi", patterns: ["medi"], gloss: "中间、媒介", origin: "拉丁语 medius", kind: "root" },
  { part: "mem", patterns: ["mem"], gloss: "记忆、铭记", origin: "拉丁语 memor", kind: "root" },
  { part: "migr", patterns: ["migr"], gloss: "迁移、搬家", origin: "拉丁语 migrare", kind: "root" },
  { part: "mob / mot", patterns: ["mob", "mot", "mov"], gloss: "移动、推动", origin: "拉丁语 movere", kind: "root" },
  { part: "mort", patterns: ["mort"], gloss: "死亡", origin: "拉丁语 mors (mort-)", kind: "root" },
  { part: "mut", patterns: ["mut"], gloss: "改变、交换", origin: "拉丁语 mutare", kind: "root" },
  { part: "nat / nasc", patterns: ["nasc", "nat"], gloss: "出生、天性", origin: "拉丁语 nasci", kind: "root" },
  { part: "nom / nym", patterns: ["nom", "nym"], gloss: "名字、名称 / 规则", origin: "拉丁/希腊语 nomen/onoma", kind: "root" },
  { part: "nov", patterns: ["nov"], gloss: "新、革新", origin: "拉丁语 novus", kind: "root" },
  { part: "oper", patterns: ["oper"], gloss: "工作、运作", origin: "拉丁语 opus (oper-)", kind: "root" },
  { part: "ord", patterns: ["ord"], gloss: "秩序、排列", origin: "拉丁语 ordo", kind: "root" },
  { part: "patr / pater", patterns: ["patr", "pater"], gloss: "父亲、祖国", origin: "拉丁/希腊语 pater", kind: "root" },
  { part: "ped / pod", patterns: ["ped", "pod"], gloss: "脚、足", origin: "拉丁/希腊语 pes/pous", kind: "root" },
  { part: "plic / plex", patterns: ["plic", "plex", "ply"], gloss: "折叠、交织", origin: "拉丁语 plicare", kind: "root" },
  { part: "pon / pos", patterns: ["pos", "pon"], gloss: "放置、摆放", origin: "拉丁语 ponere", kind: "root" },
  { part: "prim", patterns: ["prim"], gloss: "第一、最初", origin: "拉丁语 primus", kind: "root" },
  { part: "prob / prov", patterns: ["prob", "prov"], gloss: "检验、证明、正直", origin: "拉丁语 probare", kind: "root" },
  { part: "reg / rect", patterns: ["rect", "reg"], gloss: "笔直、引导、统治", origin: "拉丁语 regere", kind: "root" },
  { part: "sal", patterns: ["sal"], gloss: "盐 / 跳跃 / 安康", origin: "拉丁语 sal/salire", kind: "root" },
  { part: "sci", patterns: ["sci"], gloss: "知道、知识", origin: "拉丁语 scire", kind: "root" },
  { part: "sequ / secut", patterns: ["sequ", "secut", "sue"], gloss: "跟随、连续", origin: "拉丁语 sequi", kind: "root" },
  { part: "sign", patterns: ["sign"], gloss: "记号、标志、签字", origin: "拉丁语 signum", kind: "root" },
  { part: "simil / simul", patterns: ["simil", "simul"], gloss: "相似、同时", origin: "拉丁语 similis", kind: "root" },
  { part: "son", patterns: ["son"], gloss: "声音、共鸣", origin: "拉丁语 sonus", kind: "root" },
  { part: "temp", patterns: ["temp"], gloss: "时间、时节 / 调和", origin: "拉丁语 tempus", kind: "root" },
  { part: "term", patterns: ["term"], gloss: "界限、终点", origin: "拉丁语 terminus", kind: "root" },
  { part: "terr", patterns: ["terr"], gloss: "土地、大地", origin: "拉丁语 terra", kind: "root" },
  { part: "test", patterns: ["test"], gloss: "见证、作证", origin: "拉丁语 testis", kind: "root" },
  { part: "text", patterns: ["text"], gloss: "编织、织物文本", origin: "拉丁语 texere", kind: "root" },
  { part: "turb", patterns: ["turb"], gloss: "搅动、骚乱", origin: "拉丁语 turbare", kind: "root" },
  { part: "urb", patterns: ["urb"], gloss: "城市", origin: "拉丁语 urbs", kind: "root" },
  { part: "vac / van", patterns: ["vac", "van"], gloss: "空、空虚", origin: "拉丁语 vacare", kind: "root" },
  { part: "val", patterns: ["val"], gloss: "强壮、价值", origin: "拉丁语 valere", kind: "root" },
  { part: "ver", patterns: ["ver"], gloss: "真实", origin: "拉丁语 verus", kind: "root" },
  { part: "via", patterns: ["via"], gloss: "道路、途径", origin: "拉丁语 via", kind: "root" },
  { part: "vid / vis", patterns: ["vid", "vis"], gloss: "看见、视野", origin: "拉丁语 videre", kind: "root" },
  { part: "viv / vit", patterns: ["viv", "vit"], gloss: "生命、活着", origin: "拉丁语 vivere/vita", kind: "root" },
  { part: "voc / vok", patterns: ["voc", "vok"], gloss: "声音、呼唤", origin: "拉丁语 vocare", kind: "root" },
  { part: "volv / volut", patterns: ["volv", "volut"], gloss: "滚动、旋转演变", origin: "拉丁语 volvere", kind: "root" },
  { part: "aud", patterns: ["aud"], gloss: "听、听觉", origin: "拉丁语 audire", kind: "root" },
  { part: "bio", patterns: ["bio"], gloss: "生命、生物", origin: "古希腊语 bios", kind: "root" },
  { part: "geo", patterns: ["geo"], gloss: "地球、土地", origin: "古希腊语 ge", kind: "root" },
  { part: "log", patterns: ["log"], gloss: "言辞、理性、学科", origin: "古希腊语 logos", kind: "root" },
  { part: "gen", patterns: ["gen"], gloss: "产生、起源、种类", origin: "拉丁/希腊语 genos", kind: "root" },
  { part: "fer", patterns: ["fer"], gloss: "携带、带来、产生", origin: "拉丁语 ferre", kind: "root" },
  { part: "fin", patterns: ["fin"], gloss: "边界、终点、精细", origin: "拉丁语 finis", kind: "root" },
  { part: "fid", patterns: ["fid"], gloss: "信任、忠诚", origin: "拉丁语 fides", kind: "root" },
  { part: "jur / jus", patterns: ["jur", "jus"], gloss: "法律、正义、起誓", origin: "拉丁语 jus (juris)", kind: "root" },
  { part: "lib", patterns: ["lib"], gloss: "自由 / 书籍", origin: "拉丁语 liber", kind: "root" },
  { part: "min", patterns: ["min"], gloss: "小、少 / 突出", origin: "拉丁语 minor", kind: "root" },
  { part: "pan", patterns: ["pan"], gloss: "全部、泛", origin: "古希腊语 pan", kind: "root" },
  { part: "pel", patterns: ["pel"], gloss: "推动、驱动", origin: "拉丁语 pellere", kind: "root" },
];

export const SUFFIX_RULES: MorphemeRule[] = [
  { part: "-ology", patterns: ["ology"], gloss: "……学、系统研究", origin: "古希腊语 -logia", kind: "suffix" },
  { part: "-phobia", patterns: ["phobia"], gloss: "……恐惧症", origin: "古希腊语 phobos", kind: "suffix" },
  { part: "-cracy", patterns: ["cracy"], gloss: "……统治制度", origin: "古希腊语 -kratia", kind: "suffix" },
  { part: "-ation / -tion", patterns: ["ation", "ition", "tion", "sion"], gloss: "名词后缀：行为、过程或结果", origin: "拉丁语 -tio", kind: "suffix" },
  { part: "-ment", patterns: ["ment"], gloss: "名词后缀：行为结果、手段", origin: "拉丁/法语 -mentum", kind: "suffix" },
  { part: "-able / -ible", patterns: ["able", "ible"], gloss: "形容词后缀：能够……的、值得……的", origin: "拉丁语 -bilis", kind: "suffix" },
  { part: "-ious / -ous", patterns: ["ious", "eous", "ous"], gloss: "形容词后缀：充满……的", origin: "拉丁语 -osus", kind: "suffix" },
  { part: "-ness", patterns: ["ness"], gloss: "名词后缀：性质、状态", origin: "古英语 -nes", kind: "suffix" },
  { part: "-ship", patterns: ["ship"], gloss: "名词后缀：身份、关系、技艺", origin: "古英语 -scipe", kind: "suffix" },
  { part: "-hood", patterns: ["hood"], gloss: "名词后缀：时期、身份状态", origin: "古英语 -had", kind: "suffix" },
  { part: "-less", patterns: ["less"], gloss: "形容词后缀：无……的、缺乏", origin: "古英语 -leas", kind: "suffix" },
  { part: "-ful", patterns: ["ful"], gloss: "形容词后缀：充满……的", origin: "古英语 -ful", kind: "suffix" },
  { part: "-ize / -ise", patterns: ["ize", "ise"], gloss: "动词后缀：使……化", origin: "古希腊/法语 -izein", kind: "suffix" },
  { part: "-ify", patterns: ["ify"], gloss: "动词后缀：使成为、使……化", origin: "拉丁语 -ficare", kind: "suffix" },
  { part: "-ism", patterns: ["ism"], gloss: "名词后缀：主义、学说、现象", origin: "古希腊语 -ismos", kind: "suffix" },
  { part: "-ist", patterns: ["ist"], gloss: "名词后缀：从事者、信奉者", origin: "古希腊语 -istes", kind: "suffix" },
  { part: "-ity / -ty", patterns: ["ity", "ty"], gloss: "名词后缀：抽象特质、状态", origin: "拉丁语 -itas", kind: "suffix" },
  { part: "-ive", patterns: ["ive"], gloss: "形容词后缀：有……倾向的", origin: "拉丁语 -ivus", kind: "suffix" },
  { part: "-ance / -ence", patterns: ["ance", "ence"], gloss: "名词后缀：状态、行为", origin: "拉丁语 -antia/-entia", kind: "suffix" },
  { part: "-ant / -ent", patterns: ["ant", "ent"], gloss: "形容词/名词后缀：……的、执行者", origin: "拉丁语分词后缀", kind: "suffix" },
  { part: "-ary / -ory", patterns: ["ary", "ory"], gloss: "名词/形容词后缀：场所、与……相关", origin: "拉丁语 -arius/-orius", kind: "suffix" },
  { part: "-al / -ial", patterns: ["ial", "al"], gloss: "形容词后缀：属于……的", origin: "拉丁语 -alis", kind: "suffix" },
  { part: "-ic / -ical", patterns: ["ical", "ic"], gloss: "形容词后缀：具有……性质的", origin: "古希腊/拉丁语 -ikos", kind: "suffix" },
  { part: "-ly", patterns: ["ly"], gloss: "副词/形容词后缀：以……方式", origin: "古英语 -lice", kind: "suffix" },
  { part: "-er / -or", patterns: ["er", "or"], gloss: "名词后缀：施动者、器具", origin: "古英语/拉丁语", kind: "suffix" },
];

export interface AnalyzedMorpheme {
  part: string;
  gloss: string;
  origin: string;
  kind: "prefix" | "root" | "suffix";
  matchedPattern: string;
}

export interface MorphologicalAnalysis {
  word: string;
  morphemes: AnalyzedMorpheme[];
  primaryRoot: AnalyzedMorpheme | null;
  summaryZh: string;
}

/**
 * Pure local morphological analyzer for ANY English word.
 * Zero external API calls; grounds both LLM prompts and offline/rate-limited fallbacks.
 */
export function analyzeWordMorphemes(rawWord: string): MorphologicalAnalysis {
  const clean = (rawWord || "").trim();
  const lower = clean.toLowerCase().replace(/[^a-z]/g, "");
  if (lower.length < 4) {
    return { word: clean, morphemes: [], primaryRoot: null, summaryZh: "" };
  }

  let matchedPrefix: AnalyzedMorpheme | null = null;
  let matchedRoot: AnalyzedMorpheme | null = null;
  let matchedSuffix: AnalyzedMorpheme | null = null;

  let rem = lower;

  // 1) Match longest valid prefix leaving at least 3 chars
  for (const rule of PREFIX_RULES) {
    for (const pat of rule.patterns) {
      if (rem.startsWith(pat) && rem.length - pat.length >= 3) {
        // Guard short 2-letter prefixes against false splits unless root matches afterwards
        if (pat.length <= 2) {
          const rest = rem.slice(pat.length);
          const hasRootInRest = ROOT_RULES.some((r) =>
            r.patterns.some((rp) => rp.length >= 3 && rest.includes(rp))
          );
          if (!hasRootInRest) continue;
        }
        matchedPrefix = {
          part: `${pat}-`,
          gloss: rule.gloss,
          origin: rule.origin,
          kind: "prefix",
          matchedPattern: pat,
        };
        rem = rem.slice(pat.length);
        break;
      }
    }
    if (matchedPrefix) break;
  }

  // 2) Match longest valid suffix leaving at least 3 chars
  for (const rule of SUFFIX_RULES) {
    for (const pat of rule.patterns) {
      if (rem.endsWith(pat) && rem.length - pat.length >= 3) {
        if (pat.length <= 2 && !matchedPrefix) {
          const stem = rem.slice(0, -pat.length);
          const hasRootInStem = ROOT_RULES.some((r) =>
            r.patterns.some((rp) => rp.length >= 3 && stem.includes(rp))
          );
          if (!hasRootInStem) continue;
        }
        matchedSuffix = {
          part: `-${pat}`,
          gloss: rule.gloss,
          origin: rule.origin,
          kind: "suffix",
          matchedPattern: pat,
        };
        rem = rem.slice(0, -pat.length);
        break;
      }
    }
    if (matchedSuffix) break;
  }

  // 3) Match strongest root inside remaining stem (or full word if stem missed)
  const searchPool = [rem, lower];
  for (const target of searchPool) {
    for (const rule of ROOT_RULES) {
      for (const pat of rule.patterns) {
        if (pat.length < 3) continue;
        const idx = target.indexOf(pat);
        if (idx === -1) continue;
        // Avoid matching a 3-letter root purely inside a prefix/suffix
        if (target === lower && matchedPrefix && idx < matchedPrefix.matchedPattern.length) {
          continue;
        }
        matchedRoot = {
          part: pat,
          gloss: rule.gloss,
          origin: rule.origin,
          kind: "root",
          matchedPattern: pat,
        };
        break;
      }
      if (matchedRoot) break;
    }
    if (matchedRoot) break;
  }

  const morphemes: AnalyzedMorpheme[] = [];
  if (matchedPrefix) morphemes.push(matchedPrefix);
  if (matchedRoot) morphemes.push(matchedRoot);
  if (matchedSuffix) morphemes.push(matchedSuffix);

  const summaryParts = morphemes.map((m) => `${m.part}（${m.gloss}，${m.origin}）`);
  const summaryZh = summaryParts.length > 0 ? summaryParts.join(" + ") : "";

  return {
    word: clean,
    morphemes,
    primaryRoot: matchedRoot,
    summaryZh,
  };
}

/**
 * Finds real words in our 125,762-word local dictionary sharing a given morpheme/root part,
 * ranked by COCA word frequency so users see genuinely useful sibling words!
 */
export function findRootFamilyWords(
  rawPart: string,
  excludeWord = "",
  limit = 12
): {
  queryPart: string;
  rule: MorphemeRule | null;
  words: { word: string; phonetic: string; meaning: string; book: string }[];
} {
  const cleaned = (rawPart || "").trim().toLowerCase();
  // Extract primary Latin alphabetic token from strings like "spect / spic" or "al-" or "-ology"
  const isPrefixHint = cleaned.endsWith("-") && !cleaned.startsWith("-");
  const isSuffixHint = cleaned.startsWith("-") && !cleaned.endsWith("-");
  const token = cleaned
    .split(/[/,，\s(（]/)[0]
    .replace(/[^a-z]/g, "");

  if (token.length < 2) {
    return { queryPart: rawPart, rule: null, words: [] };
  }

  // Find matching rule metadata if any
  const allRules = [...ROOT_RULES, ...PREFIX_RULES, ...SUFFIX_RULES];
  const matchedRule =
    allRules.find((r) => r.patterns.includes(token)) || null;

  // Search patterns to query in local dictionary
  const searchTokens =
    matchedRule && matchedRule.kind === "root"
      ? matchedRule.patterns.filter((p) => p.length >= 3).slice(0, 2)
      : [token];

  const excludeLower = (excludeWord || "").trim().toLowerCase();
  const seen = new Set<string>([excludeLower]);
  const candidates: {
    word: string;
    phonetic: string;
    meaning: string;
    book: string;
    rank: number;
  }[] = [];

  for (const st of searchTokens) {
    const hits = searchAllWords(st, 120);
    for (const h of hits) {
      const lw = h.word.toLowerCase();
      if (seen.has(lw) || !/^[a-z]{4,20}$/.test(lw)) continue;
      if (isPrefixHint && !lw.startsWith(st)) continue;
      if (isSuffixHint && !lw.endsWith(st)) continue;
      if (!isPrefixHint && !isSuffixHint && !lw.includes(st)) continue;
      seen.add(lw);
      candidates.push({
        word: h.word,
        phonetic: h.phonetic || "",
        meaning: h.meaning || "",
        book: h.vocabulary_name || "",
        rank: getCocaRank(h.word),
      });
    }
  }

  candidates.sort((a, b) => a.rank - b.rank || a.word.length - b.word.length);

  // Ensure books cache is warm if empty
  if (candidates.length === 0) {
    getVocabularyBooks();
  }

  return {
    queryPart: rawPart,
    rule: matchedRule,
    words: candidates.slice(0, limit).map(({ word, phonetic, meaning, book }) => ({
      word,
      phonetic,
      meaning,
      book,
    })),
  };
}
