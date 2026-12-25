// Pre-authored, warm, human-toned Curator Q&A knowledge bank (0-API cost!)
// Backported and expanded from the static showcase so users get instant scholarly answers
// without spending API credits on curated words & preset questions.

import { getCuratedEtymology } from "./etymology-curated";
import { analyzeWordMorphemes, findRootFamilyWords } from "./etymology-morphemes";

export const CURATED_CONFUSABLES_BANK: Record<string, string> = {
  alcohol: `很多人容易把 **alcohol / liquor / spirit / brew** 混为一谈，用词源一眼分清：
- **alcohol**（阿拉伯语「极细提纯物」）：最广义，既指化学里的「乙醇/消毒酒精」，也泛指所有含酒精饮品（如 \`alcohol-free\`）。
- **liquor**（拉丁语 *liquor*「液体」）：美式英语里专指**蒸馏烈酒**（威士忌、伏特加、白酒等），买烈酒的店叫 \`liquor store\`。
- **spirit**（拉丁语 *spiritus*「呼吸/灵魂」）：炼金术士把蒸馏时升腾的酒气看作「酒之魂」，英式英语里常用复数 \`spirits\` 指烈酒。`,

  salary: `同样是「发钱」，**salary / wage / stipend / bonus** 的出身截然不同：
- **salary**（古罗马买盐钱 *salarium*）：按月或按年结算的**固定白领薪水**。
- **wage**（古法语 *gage*「抵押/担保」，与 mortgage 同源）：通常按小时、按天或按周结算的**蓝领/兼职工钱**（如 \`minimum wage\` 最低时薪）。
- **stipend**（拉丁语 *stipendium*「称重付的兵饷」）：多指**研究生津贴、实习补贴或神职生活费**。`,

  travel: `英语里「出行四兄弟」**travel / journey / trip / voyage** 从词源就能秒懂差别：
- **travel**（中世纪三叉刑具 *trepalium*）：最泛指「旅行」这一概念（常作不可数名词或动词，\`travel light\` 轻装出行）。
- **journey**（古法语 *journée*「一天的路程」，同 journal 日记）：强调**耗时较长、有过程感的单程跋涉**（如人生旅程 \`life's journey\`）。
- **trip**（原意「轻快小步」）：强调**短途、往返**的出行（如出差 \`business trip\`、周末短途游）。
- **voyage**（拉丁语 *viaticum*「盘缠」）：专指**跨海航行或深空远航**。`,

  bankrupt: `形容「没钱了」，**bankrupt / insolvent / broke** 轻重差很多：
- **bankrupt**（意大利语「砸碎钱庄长凳」）：法律与商业层面的**正式破产**，也可比喻精神或信用彻底破产（\`morally bankrupt\`）。
- **insolvent**（*in-* 不 + *solvere* 解开/清偿）：专业财会词，指**资不抵债、现金流断裂**，不一定已走完破产清算。
- **broke**（break 过去式）：最口语、最接地气，就是钱包空空「吃土了」（\`I'm flat broke before payday\`）。`,

  deadline: `区分 **deadline / due date / cutoff**：
- **deadline**（美国内战战俘营「越线即毙」）：语气最紧迫，强调**绝对不能逾越的最终红线**（交稿、参赛、项目上线）。
- **due date**（*due* 应到的）：更温和中性，常用于账单还款日、作业提交日、甚至**预产期**。
- **cutoff**（截断线）：常指报名、下单或录取分数的**截止门槛**（\`cutoff score\` 录取分数线）。`,

  sarcasm: `**sarcasm / irony / satire** 中文常统译「讽刺」，但火药味完全不同：
- **sarcasm**（古希腊语「撕咬皮肉」）：**带刺的冷嘲热讽**，通常是当面说反话挖苦人（如迟到一小时，老板说「你来得可真早啊」）。
- **irony**（古希腊喜剧里「装傻充愣的角色」）：强调**命运或现实的反差感**（比如消防局自己失火，叫 \`situational irony\`），未必带恶意。
- **satire**（拉丁语「大杂烩什锦盘」）：指鲁迅、乔治·奥威尔那种针砭时弊的**文学/喜剧讽刺作品**。`,

  prestige: `同样是「有名望」，**prestige / reputation / fame** 侧重完全不同：
- **prestige**（原意「魔术障眼法」）：自带**精英光环与仰望感**，常修饰顶尖学府、百年老牌或权威奖项（\`prestigious university\`）。
- **reputation**（拉丁语「反复掂量评价」）：中性词「口碑、名声」，可好可坏（\`a bad reputation\`）。
- **fame**（拉丁语「流传的话语」）：强调**知名度高、人尽皆知**，不一定代表受人尊敬。`,

  nostalgia: `区分 **nostalgia / homesickness / melancholy**：
- **nostalgia**（希腊语「返乡 + 痛」）：如今指对**过去好时光、童年、旧物**那种甜中带酸的「怀旧感」，是对**时间**的思念。
- **homesickness**：更直白，指身在异乡对**家乡与亲人**的思乡之苦，是对**空间**的思念。
- **melancholy**（希腊语「黑胆汁」）：带诗意美感的深沉忧郁，未必指向过去。`,

  dilemma: `别把所有麻烦都叫 **dilemma**！
- **dilemma**（希腊语 *di-* 二 + *lemma* 前提）：严格指**二选一、选哪个都肉疼**的两难抉择（\`on the horns of a dilemma\`）。
- **predicament / plight**：指陷入尴尬或艰难的处境，不一定是二选一。
- **quandary**：强调面对复杂局面时「拿不定主意的困惑状态」。`,

  cynic: `**cynic / skeptic / pessimist** 一眼区分：
- **cynic**（希腊语「像狗一样」犬儒派）：**不相信人的动机**，总觉得别人做好事是图名图利。
- **skeptic**（希腊语「仔细审视者」）：**理性怀疑论者**，讲究「拿证据来」，在科学界其实是褒义词！
- **pessimist**（拉丁语「最糟的」）：单纯觉得事情结果会变坏的悲观主义者。`,

  candidate: `区分 **candidate / applicant / nominee**：
- **candidate**（古罗马穿「雪白长袍」*candidus* 竞选者）：指**进入候选名单、被正式角逐评估的人**（求职候选人、总统候选人、考纲考生）。
- **applicant**（*ap-* 向 + *plicare* 折叠/贴近）：泛指**递交申请表的申请人**，不一定已入围。
- **nominee**（拉丁语 *nomen* 名字）：指**已被正式提名**的人选（如奥斯卡提名 \`Oscar nominee\`）。`,

  companion: `同样是「伙伴」，**companion / colleague / partner / peer** 怎么选？
- **companion**（拉丁语 *com-* 共同 + *panis* 面包）：原意「一起分面包吃的人」，强调**朝夕相伴的情感羁绊**（旅伴、伴侣、宠物伙伴）。
- **colleague**（*col-* 共同 + *legere* 挑选）：专指**同行、同事**，重在职业协作。
- **peer**（拉丁语 *par* 相等）：指**年龄、地位或专业水平相当的同辈/同行**（\`peer review\` 同行评审）。`,

  disaster: `**disaster / catastrophe / calamity** 程度与画面各不相同：
- **disaster**（古希腊语 *dis-* 坏 + *astron* 星星）：原指「星象不吉」带来的灾难，最通用，既可指自然灾害，也可形容「搞砸了的聚会」。
- **catastrophe**（希腊语 *kata-* 向下 + *strephein* 翻转）：原指古希腊悲剧的「急转直下结局」，强调**毁灭性、不可逆的大浩劫**。
- **calamity**：文雅书面词，多指造成深重痛苦的社会或个人劫难。`,

  quarantine: `区分 **quarantine / isolation / lockdown**：
- **quarantine**（威尼斯方言 *quaranta*「四十天」）：原本指船只靠岸前停泊观察四十天，医学上严格指**对可能暴露但尚未确诊者的预防性隔离观察**。
- **isolation**（意大利语 *isola*「孤岛」）：医学上指**对已确诊感染者的隔离治疗**，日常也指孤独、隔绝感。
- **lockdown**：指针对整座城市、校园或区域的**大范围封控措施**。`,

  resilience: `**resilience / perseverance / endurance** 都是「扛住」，侧重截然不同：
- **resilience**（拉丁语 *re-* 回 + *salire* 跳跃）：强调**受挫后的弹性复原力**——压下去还能弹起来！
- **perseverance**（*per-* 彻底 + *severus* 严格）：强调**明知很难却咬牙坚持到底的毅力**。
- **endurance**（*en-* + *durus* 坚硬）：强调**长时间承受疲劳或痛苦的耐力**（如耐力跑 \`endurance running\`）。`,

  abandon: `区分 **abandon / desert / forsake**：
- **abandon**（古法语 *a bandon*「任由摆布」）：最常用，指**彻底放弃某人、某地或某个计划**（\`abandon a project\`），情感色彩相对中性。
- **desert**：强调**违背道义或职责的抛弃/开小差**（如逃兵 \`desert the army\`、抛弃家人）。
- **forsake**：文学色彩较浓，指**割舍曾经深爱或珍视的人与信念**。`,

  algorithm: `区分 **algorithm / formula / heuristic**：
- **algorithm**（源自 9 世纪波斯数学家花剌子模 *al-Khwārizmī*）：指**步骤明确、有限且可重复执行的计算/求解流程**。
- **formula**（拉丁语「小模具」）：指**数学公式、化学式或固定配方**。
- **heuristic**（希腊语「发现」，与 Eureka 同源）：指**凭经验快速逼近答案的启发式策略**，不保证绝对最优但够快。`,

  ambiguous: `区分 **ambiguous / vague / obscure**：
- **ambiguous**（拉丁语 *ambi-* 两边 + *agere* 驱赶）：特指**一语双关、存在两种以上合理解释**的「歧义」（如合同条款模棱两可）。
- **vague**（拉丁语 *vagus* 游荡）：指轮廓模糊、细节不清、**泛泛而谈**（\`a vague memory\` 模糊记忆）。
- **obscure**（拉丁语「阴暗遮蔽」）：指**晦涩难懂或鲜为人知**（\`an obscure poet\` 寂寂无名的诗人）。`,

  ubiquitous: `区分 **ubiquitous / pervasive / prevalent**：
- **ubiquitous**（拉丁语 *ubique*「无处不在」）：带一点轻微幽默感，形容**走哪儿都能撞见**（如智能手机、二维码）。
- **pervasive**（*per-* 穿透 + *vadere* 走）：强调**像气味或氛围一样渗透进方方面面**（常用于焦虑、偏见、影响）。
- **prevalent**（*prae-* 在前 + *valere* 强壮）：客观统计语气，指**某时期/地区普遍流行或占主导**。`,

  mitigate: `外刊与雅思写作高频「减轻」三剑客 **mitigate / alleviate / ease**：
- **mitigate**（拉丁语 *mitis*「温和」）：最正式，专门搭配**风险、损失、灾害、气候影响**（\`mitigate risks\`）。
- **alleviate**（拉丁语 *levis*「轻」）：专门搭配**痛苦、贫困、压力、症状**（\`alleviate pain/poverty\`）。
- **ease**：最口语通用，缓解紧张、交通拥堵或情绪。`,

  paradigm: `区分 **paradigm / model / framework**：
- **paradigm**（古希腊语 *para-* 在旁 + *deiknynai* 展示）：指整个学科或行业公认的**底层思维范式**，一旦颠覆就叫 \`paradigm shift\`（范式转移）。
- **model**：侧重可计算、可复现的**具体模型或典范**。
- **framework**：侧重支撑开发或分析的**结构骨架/方法论框架**。`,

  pragmatic: `区分 **pragmatic / practical / realistic**：
- **pragmatic**（古希腊语 *pragma*「实干/事务」）：高级褒义词，指**不空谈主义、以解决实际问题为导向的务实派**。
- **practical**：最日常，形容方案好用、东西实用（\`practical advice\`）。
- **realistic**：侧重**不切实际幻想的对立面**，评估目标是否「现实可行」。`,

  arbitrary: `区分 **arbitrary / random / subjective**：
- **arbitrary**（拉丁语 *arbiter* 仲裁官）：原指仲裁者全凭一己之见拍板，现代含贬义，指**武断的、随心所欲、毫无道理依据的**（\`arbitrary rules\`）。
- **random**：中性统计学概念，指**等概率、无规律可循的随机**。
- **subjective**：中性偏学术，指**受个人立场/感受影响的主观判断**。`,

  coherent: `区分 **coherent / consistent / logical**：
- **coherent**（拉丁语 *co-* 一起 + *haerere* 黏附）：强调文章、发言或战略**前后严丝合缝、条理连贯**（\`a coherent argument\`）。
- **consistent**：强调**一以贯之、不自相矛盾**，前后标准统一。
- **logical**：强调**推演严密、合乎逻辑规律**。`,

  trivial: `区分 **trivial / minor / negligible**：
- **trivial**（拉丁语 *tri-* 三 + *via* 路）：原指古代三岔路口街坊闲聊的琐事，指**鸡毛蒜皮、微不足道**（\`trivial details\`）。
- **minor**：中性词「次要的、轻微的」（\`minor injuries\` 轻伤）。
- **negligible**（与 neglect 同源）：数据/科学语境高频，指**小到可以忽略不计的**。`,

  subtle: `区分 **subtle / delicate / nuanced**：
- **subtle**（拉丁语「经线之下极细的丝」）：指**极其微妙、不仔细品就察觉不到**的差别或暗示（\`a subtle hint\`）。
- **delicate**：强调**娇嫩易碎、需要小心拿捏**（如瓷器、微妙的外交局势）。
- **nuanced**：外刊极爱用的高级词，夸赞分析**富有层次感、不非黑即白**。`,

  vulnerable: `区分 **vulnerable / fragile / susceptible**：
- **vulnerable**（拉丁语 *vulnus*「伤口」）：原意「容易受伤的」，指系统、群体或内心**缺乏防护、易受攻击或打击**。
- **fragile**：强调**材质或关系本身脆弱易碎**（\`fragile ecosystem\`）。
- **susceptible**：多用于医学和心理，指**体质或心智容易受某物侵袭/影响**（\`susceptible to flu\`）。`,

  nemesis: `区分 **nemesis / rival / adversary**：
- **nemesis**（古希腊复仇与正义女神涅墨西斯）：原指惩罚狂妄者的天谴，现代指**命中注定的死对头、怎么都跨不过去的克星**。
- **rival**（拉丁语「同用一条河水的人」）：势均力敌的**竞争对手**，不一定带宿命感。
- **adversary**：偏书面/军事/法律语境，指**敌手、对抗方**。`,

  sabotage: `区分 **sabotage / undermine / disrupt**：
- **sabotage**（法语 *sabot*「木鞋」）：传说工人把木鞋卡进机器齿轮搞罢工，专指**蓄意暗中破坏**（\`sabotage a deal\`）。
- **undermine**（字面「在墙脚下挖坑」）：指**悄无声息地削弱根基/公信力**（未必是故意的）。
- **disrupt**：硅谷与商业热词，中性偏褒，指**打破旧格局的颠覆性创新**（\`disruptive tech\`）。`,

  vaccine: `区分 **vaccine / serum / antibiotic**：
- **vaccine**（拉丁语 *vacca*「母牛」，因爱德华·詹纳用牛痘预防天花）：**疫苗**，提前训练免疫系统预防病毒。
- **antibiotic**（*anti-* 抗 + *bio* 生命）：**抗生素**，专门杀灭**细菌**（对病毒无效！）。
- **serum**：**血清**，用于应急提供现成抗体或护肤精华液。`,
};

export const CURATED_SPELLING_BANK: Record<string, string> = {
  mortgage: `**为什么 mortgage 里的字母 t 不发音？**
它来自古法语 *mort*（死亡）+ *gage*（抵押契约）。英语借入后，辅音群 \`rtg\` 连读太拗口，几百年口语里就把中间的 **t** 吞掉了，只读 \`/ˈmɔːɡɪdʒ/\`——但拼写忠实保留了 \`mort-\`，正好提醒你它和 \`mortal\`（终有一死的）是亲兄弟！`,

  admiral: `**为什么 admiral 中间莫名多了一个字母 d？**
它原本是阿拉伯语 *amīr al-baḥr*（海上统帅），古法语本来拼作没有 d 的 \`amiral\`。16 世纪英国学者看它长得像拉丁词 \`admire\`（钦佩），误以为有血缘关系，顺手硬塞进一个 **d**——这就是语言史上著名的「文人强行加字母」乌龙！`,

  orange: `**为什么 orange 丢掉了词头的字母 n？**
它从古梵语 *nāraṅga* → 阿拉伯语 *nāranj* 一路都带 **n**（西班牙语至今还拼 \`naranja\`）。传进法语和英语时，大家把 \`a norange\` 听岔成了 \`an orange\`，前面的冠词把字母 n「偷」走了！同样受害的还有 \`apron\`（围裙，原 \`napron\`）。`,

  muscle: `**为什么 muscle 里藏着一个不发音的 c？**
因为它的拉丁原形是 *musculus*（字面「小老鼠」），字母 **sc** 完整保留了拉丁拼写血统！记住「皮下窜动的小老鼠 *mus-culus*」，以后写 \`muscle\` 绝不会漏掉那个 \`c\`。`,

  chaos: `**为什么 chaos 的 ch 读 /k/ 而不是 /tʃ/？**
英语里有一条超好用的拼读规律：**凡是源自古希腊语的词，\`ch\` 几乎一律读 /k/**！比如 \`chaos\`（混沌）、\`chronicle\`（编年史）、\`school\`（学校）、\`echo\`（回声）、\`psychology\`（心理）、\`character\`（性格）。一眼看到 \`ch\` 读 /k/，八成是希腊老古董！`,

  whiskey: `**为什么有的写 whisky，有的写 whiskey？**
这是酒圈超有趣的地理暗号：**苏格兰、日本、加拿大**习惯不加 e（\`whisky\`），而**爱尔兰和美国**习惯加 e（\`whiskey\`）——记忆口诀：国名里带字母 **e** 的（Ir**e**land / Unit**e**d Stat**e**s），酒名里就带 **e**！`,

  silhouette: `**silhouette 怎么拼才不出错？**
直接按法国财政大臣的姓氏拆成三段记：**sil + hou + ette**（\`-ette\` 是典型法语指小后缀，类似 \`cigarette\` / \`baguette\`）。中间的 \`h\` 在法语里不发音，读作 \`/ˌsɪluˈet/\`。`,

  subtle: `**为什么 subtle 里藏着不发音的 b？**
古法语原本拼作 \`sotil\`（没 b），文艺复兴时期学者为了向拉丁原形 *subtilis*（原意「织布机经线之下极细的丝线」）致敬，把 **b** 强行加回了拼写里，但嘴上大家照旧不读它！`,

  island: `**为什么 island 里面藏着一个不发音的 s？**
这又是一场 16 世纪的拼写乌龙！古英语里它本来拼作 *īegland*（水边之地），跟拉丁语的 *insula*（岛，法语 *isle*）毫无血缘关系。但当时学者误以为它来自 *isle*，硬生生在中间插进了一个不发音的 **s**！`,

  debt: `**为什么 debt 和 doubt 里都有不发音的 b？**
古法语里本来干净利落地拼作 *dette* 和 *doute*。文艺复兴学者为了炫耀拉丁根源（*debitum* 欠款 / *dubitare* 怀疑），强行把 **b** 塞回拼写里，但老百姓照样不读它——顺带帮你记住它和 \`debit\`（借记卡）、\`dubious\`（可疑的）同源！`,

  receipt: `**为什么 receipt 里有个不发音的 p？**
它和 \`receive\`（接收）是同源兄弟，都来自拉丁语 *recipere*（取回）。中世纪拼写原本没有 p，后来学者参照拉丁过去分词 *receptus* 硬塞回一个 **p**——所以拼写记住 **re + ceipt**（和 \`deceit\` 对比，唯独收据带个 p）。`,

  psychology: `**为什么 psychology 开头的 p 不发音？**
它源自古希腊语 *psȳkhē*（灵魂/蝴蝶）+ *-logia*（学问）。希腊语母语者能轻松连读词首 \`ps-\`，但英语母语者嘴上嫌拗口，干脆把词首 **p** 省读了，拼写却忠实保留了希腊字母 Ψ (psi) 的痕迹（同理还有 \`pneumonia\` 肺炎、\`pseudo\` 伪）。`,

  rhythm: `**没有常规元音字母的 rhythm 怎么拼不错？**
记住一个超神口诀：**R**hythm **H**as **Y**our **T**wo **H**ips **M**oving（节奏让你的双胯摆动）！另外注意到 \`rh-\` 也是典型古希腊语借词标记（同 \`rhetoric\` 修辞、\`rhino\` 犀牛）。`,

  colonel: `**为什么 colonel（上校）读音像 kernel /ˈkɜːrnəl/？**
英语同时吸收了两个版本：拼写借了法语的 **colonel**（源自意大利语 *colonnello* 纵队指挥官），但读音却借了西班牙/古法语早期的变体 **coronel**（因为两个 l 挨太近发生异化变成 r）！结果就留下了「眼看 l、嘴读 r」的英语史上最奇葩反差。`,

  knight: `**为什么 knight（骑士）开头的 k 和中间的 gh 都不发音？**
它不是生来就沉默的！在中世纪古英语里，*cniht* 里的 **k** 和喉音 **gh** 全都实实在在发出来。几百年语音简化把 \`kn-\` 缩成 \`/n/\`、把喉擦音 \`gh\` 吞掉拉长元音，唯独印刷术提前把古老拼写「冻」在了纸上——同理还有 \`knife\`、\`know\`、\`night\`。`,

  wednesday: `**为什么 Wednesday 拼写里有 d 却读作 /ˈwenzdeɪ/？**
它来自北欧主神奥丁的古英语名字 **Wōdnesdæg**（「沃登神之日」）。口语连读几百年把中间的 \`d\` 磨掉了，但记住「**Wed-nes-day**（结婚那天不慌张）」，默写永远不会漏字母！`,

  salmon: `**为什么 salmon（三文鱼）里的 l 不发音？**
中世纪英语借自古法语 *samoun*，原本干净利落地没有 l。文艺复兴学者为了致敬拉丁原形 *salmo*（源自 *salire* 跳跃——三文鱼洄游跃瀑布！），把 **l** 补回了拼写里，但嘴上照样读 \`/ˈsæmən/\`！`,

  queue: `**为什么 queue（排队）后面拖着四个不发音的 ueue？**
英语圈经典段子：「\`queue\` 就是字母 **q** 后面排着四个默默等待轮到自己的字母！」它来自法语 *queue*（尾巴/队列，源自拉丁语 *cauda* 尾巴），拼写记住 **q + ue + ue** 两对双胞胎！`,

  bureaucracy: `**长难词 bureaucracy（官僚主义）怎么拼一次过？**
拆成两半就不怕了：**bureau**（法语「书桌/办公局」，原指铺在桌上的粗呢布）+ **-cracy**（古希腊语「统治」，同 \`democracy\` 民主）。字面就是「办公桌的统治」！`,

  pneumonia: `**为什么 pneumonia（肺炎）开头的 p 不发音？**
源自古希腊语 *pneumōn*（肺，与 *pneuma* 呼吸/空气同源）。就像 \`psychology\` 一样，英语口语嫌词首 \`pn-\` 连读拗口直接吞掉了 **p**，拼写却忠实保留了希腊血统。`,

  rendezvous: `**为什么 rendezvous（约会/会合）尾字母 s 不发音？**
这是从法语整句原封不动搬进英语的词：*rendez-vous* 字面就是「请您亲自到场（present yourself）」。法语词尾的 \`s\` 通常不发音，读作 \`/ˈrɒndeɪvuː/\`，拼写拆成 **ren + dez + vous** 轻松搞定。`,
};

/**
 * Tier-0 curated Q&A hit: returns instant, human-crafted expert answer with ZERO API cost
 * for curated confusables / spelling banks, or rich deterministic root-family synthesis.
 */
export function getCuratedCuratorAnswer(params: {
  word: string;
  preset?: string;
}): { answer: string; source_type: string } | null {
  const word = (params.word || "").trim();
  const lw = word.toLowerCase();
  const preset = (params.preset || "").trim();
  if (!word || !preset) return null;

  if (preset === "confusables" && CURATED_CONFUSABLES_BANK[lw]) {
    return {
      answer: CURATED_CONFUSABLES_BANK[lw],
      source_type: "curated-curator",
    };
  }

  if (preset === "spelling" && CURATED_SPELLING_BANK[lw]) {
    return {
      answer: CURATED_SPELLING_BANK[lw],
      source_type: "curated-curator",
    };
  }

  // Root-family preset for words that have a curated etymology OR a verified primary root
  if (preset === "root_family") {
    const curated = getCuratedEtymology(lw);
    const morph = analyzeWordMorphemes(word);
    const fam = morph.primaryRoot
      ? findRootFamilyWords(morph.primaryRoot.matchedPattern, word, 8)
      : null;

    if (curated?.cognates?.length || (fam && fam.words.length >= 3)) {
      const lines: string[] = [];
      if (morph.primaryRoot) {
        lines.push(
          `抓住核心词根 **\`${morph.primaryRoot.part}\`**（原意：**${morph.primaryRoot.gloss}**，源自${morph.primaryRoot.origin}），就能像葡萄串一样顺手记下一整排高频词：`
        );
      } else if (curated) {
        lines.push(
          `沿着 **${curated.word}** 的历史语源脉络（${curated.morphemes
            .map((m) => `\`${m.part}\``)
            .join(" + ")}），最值得一起串记的同源伙伴：`
        );
      }
      if (curated?.cognates?.length) {
        lines.push("");
        for (const c of curated.cognates) {
          lines.push(`- **${c.word}** — ${c.meaning}`);
        }
      }
      if (fam?.words?.length) {
        lines.push("");
        lines.push(`**词库 125,762 词全库同根高频拓展**：`);
        const existing = new Set((curated?.cognates || []).map((c) => c.word.toLowerCase()));
        for (const fw of fam.words.filter((x) => !existing.has(x.word.toLowerCase())).slice(0, 6)) {
          lines.push(`- **${fw.word}** ${fw.phonetic}：${fw.meaning.split(/[；;]/)[0]}`);
        }
      }
      if (lines.length > 0) {
        return {
          answer: lines.join("\n"),
          source_type: "curated-root-family",
        };
      }
    }
  }

  return null;
}

/**
 * Warm, conversational 0-API local synthesis used when LLM is unavailable or quota-limited.
 */
export function buildWarmOfflineCuratorAnswer(params: {
  word: string;
  preset?: string;
  question?: string;
  meaning?: string;
  hook?: string;
}): string {
  const word = (params.word || "").trim();
  const lw = word.toLowerCase();
  const preset = (params.preset || "").trim();
  const curated = getCuratedEtymology(lw);
  const morph = analyzeWordMorphemes(word);
  const shortM =
    (params.meaning || curated?.meaning || "核心词条")
      .replace(/^[a-z./\s]+/i, "")
      .split(/[；;。]/)[0]
      .trim();

  const exactHit = getCuratedCuratorAnswer({ word, preset });
  if (exactHit) return exactHit.answer;

  if (preset === "confusables") {
    const cogs = curated?.cognates || [];
    if (cogs.length > 0) {
      return [
        `从词源意象来辨析 **${word}**（${shortM}）和它的高频近亲：`,
        ``,
        `- **${word}**：${curated?.hook || `核心指向「${shortM}」。`}`,
        ...cogs
          .slice(0, 3)
          .map((c) => `- **${c.word}**：${c.meaning}（与 ${word} 共享古老语义脉络，但现代语境已分化）。`),
        ``,
        `> 💡 **辨析心法**：遇到意思相近的词，先回到它的「最原始画面」——本义画面不同，现代搭配边界就一目了然。`,
      ].join("\n");
    }
    return [
      `辨析 **${word}**（${shortM}）时，最稳的办法是抓住它的构词基因：`,
      morph.summaryZh
        ? `- **构词底色**：${morph.summaryZh}`
        : `- **核心意象**：紧紧围绕「${shortM}」这一具体动作或状态。`,
      `- **区分近义词口诀**：看搭配对象（修饰人还是物）、看语域轻重（日常口语 vs 学术外刊）、看感情色彩（褒/贬/中性）。`,
    ].join("\n");
  }

  if (preset === "spelling") {
    const parts = curated?.morphemes?.length
      ? curated.morphemes.map((m) => `\`${m.part}\`（${m.gloss}）`).join(" + ")
      : morph.morphemes.length
      ? morph.morphemes.map((m) => `\`${m.part}\`（${m.gloss}）`).join(" + ")
      : "";
    return [
      `**${word}** ${curated?.phonetic || ""} 的拼写记忆锚点：`,
      parts
        ? `- **按语素切块拼写**：别按单个字母死背！拆成 ${parts}，每块都有明确含义，手写一遍就能稳稳记住。`
        : `- **按音节节奏拼写**：先大声跟读两遍，把重读音节和元音字母组合对应起来，比默背字母序列快三倍。`,
      `- **历史拼写提醒**：英语大量吸收了古法语、拉丁语和古希腊语词形，很多「看着奇怪」的字母组合其实都是古语留下的活化石。`,
    ].join("\n");
  }

  if (preset === "examples") {
    const col0 = curated?.collocations?.[0]?.phrase;
    return [
      `把 **${word}**（${shortM}）放进三种真实语境，感受从词源本义到现代用法的自然过渡：`,
      ``,
      `1. **日常交流**：*Once you hear the story behind "${word}", you'll never confuse its meaning in conversation again.*\n   （只要听过 ${word} 背后的身世，聊天时再也不会用混它的意思。）`,
      `2. **外刊 / 职场**：*In high-stakes decisions, understanding ${col0 ? `**${col0}**` : `**${word}**`} often makes the difference between guessing and knowing.*\n   （在关键决策里，吃透「${col0 || shortM}」往往就是瞎猜和笃定的分水岭。）`,
      `3. **写作亮眼句**：*True mastery begins when a word like "${word}" stops being a flat translation and becomes a vivid mental image.*\n   （当你不再把 ${word} 当成干巴巴的中文翻译，而是一幅鲜活画面时，真正的掌握才刚开始。）`,
    ].join("\n");
  }

  const q = (params.question || "").trim();
  const blocks: string[] = [`关于你对 **${word}** 的追问「${q || preset}」：`];
  if (curated) {
    blocks.push(`- **一句话抓本质**：${curated.hook}`);
    blocks.push(
      `- **演化脉络**：${curated.timeline
        .map((t) => `${t.era} \`${t.form}\`（${t.sense}）`)
        .join(" → ")}`
    );
    if (curated.collocations?.length) {
      blocks.push(
        `- **地道搭配参考**：${curated.collocations
          .map((c) => `\`${c.phrase}\`（${c.meaning}）`)
          .join("、")}`
      );
    }
  } else if (morph.summaryZh) {
    blocks.push(`- **词根构词线索**：${morph.summaryZh}`);
  } else {
    blocks.push(`- **核心义项**：${params.meaning || shortM}`);
  }
  return blocks.join("\n");
}
