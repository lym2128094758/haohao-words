# 个人多项目统一跨 Agent 共享记忆中枢（已收录 1 个项目）

> **最后更新**：`2026-12-27T11:32:00.000Z` | **基线版本**：`2026-12-27-v2` | **记忆中枢**：https://42.194.236.167/api/agent-memory | **GitHub 备份**：https://github.com/lym2128094758/haohao-words/blob/main/docs/AGENT_MEMORY.md
> **双备份说明**：本文件由 `docs/AGENT_MEMORY.json` 自动渲染生成，与服务器实时接口 `https://42.194.236.167/api/agent-memory` 双向同步。

## 0. 全局用户长期偏好（所有项目与所有 Agent 通用）
- 每次完成一个任务并验证上线后，主动在结尾给出 2–3 个真正有含金量、未做过的下一步优化方向供用户选择。
- 所有新增模块必须具备真实充实的内容资源与可玩交互（绝不做空壳摆设或极少条目的敷衍数据）。
- 保持 Apple 液态玻璃（Liquid Glass）视觉体系、三种主题（浅色/深色/暖纸）与优雅中英文排版的一致性。
- 中文简洁清晰汇报，提及本地或项目文件时尽量使用清晰路径；所有改动必须跑通类型检查、单元测试、构建与线上回归后再宣告完成。
- 临时部署包与中间脚本不得遗留在项目根目录或 git 仓库内，严格排除密钥与运行时数据库文件。

## 0.1 全局明确拒绝项（严禁重复推荐或开发）
- [REJECTED] PNG 分享卡片 / 打卡海报（用户明确拒绝：这三个不要）
- [REJECTED] 可分享公开测验链接 / 好友 PK 链接（用户明确拒绝：这三个不要）
- [REJECTED] PDF 错词讲义打印导出（用户明确拒绝：这三个不要）
- [REJECTED] 个性化每日备考冲刺计划生成器 /study-plan（用户明确拒绝：这个12不需要）
- [REJECTED] 真题级模拟听写考场模式 Exam Mock Mode（用户明确拒绝：这个12不需要）

## 1. 已入库多项目统一档案（共 1 个项目）
### 项目：好好记单词 (`haohao-words`) [active]
- **简介**：全栈 Next.js 15 英语词汇、词源拆解、外刊精读、智能听写、FSRS 闪卡与口语跟读备考平台，Apple 液态玻璃视觉，支持 PWA 一键离线词包与公网 HTTPS 独立运行。
- **仓库地址**：https://github.com/lym2128094758/haohao-words
- **线上地址**：https://42.194.236.167
- **本地路径**：`d:\Agy\game\haohao-words`
- **服务器路径**：`/home/ubuntu/haohao-words`
- **技术栈**：Next.js 15.5.29 / React 19 / TypeScript / Tailwind CSS / Node 24 SQLite WAL / Edge Neural TTS / PWA SW v4 / Nginx + Let's Encrypt EC-384 IPv4 HTTPS
- **架构说明**：Node 24 原生 SQLite WAL（29 集合）+ Edge TTS 磁盘缓存 + SW v4 1500 条音频离线容灾 + Nginx TLS 1.3 HTTP/2 + 跨 Agent 多项目共享记忆中枢（REST/Markdown/MCP）。
- **核心模块**：
  - 24 本内置词书（20,954+ 独立词汇）与随身听 + 一键离线缓存
  - 智能听写、13,749+ 句整句精听、影子跟读评分与原声/自录 A/B 录音对比
  - 36 词根交互图谱 + 120 题构词拼装实验室
  - 210 组高频搭配 + 150 组熟词僻义 + 84 组音标最小对立组
  - 18 篇双语外刊 + 54 句长难句解剖台 + 雅思写作/口语/150 同义替换/60 题预判
  - FSRS 智能闪卡 + Anki .apkg / 欧路 / 墨墨双向互通 + 7 域 Ctrl+K 全局瞬搜
- **关键文件**：`src/lib/db.ts`, `src/lib/agent-memory.ts`, `public/sw.js`, `src/lib/offline-pack.ts`, `src/lib/speech-scorer.ts`, `src/lib/vocab-exchange.ts`
- **校验命令**：`npx tsc --noEmit` → `npm run verify:grader` → `npm run build` → `$env:BASE_URL="https://42.194.236.167"; node scripts/verify-api-regression.mjs`
- **排坑与运维**：
  - 远端 /home/ubuntu/haohao-words 非 git clone，需打包 tarball 至 scratch 目录 scp 后解压构建并重启 haohao-words.service
  - 服务器内部存在腾讯云 NAT 回环限制，公网 HTTPS 回归需从本地运行
- **关键里程碑**：
  - 54898e7: PWA 一键离线词包与无网模式
  - 19e53b4: 原声 vs 自录 A/B 工作室级对比录音器
  - 392a3d0: 跨 Agent 共享记忆中枢（服务器 + GitHub 双备份）
- **待办与下一步**：
  - [ ] 按需接入其他历史与在研项目至统一共享记忆中枢
  - [ ] 可选：站内 /admin 共享记忆可视化控制台 / 词形家族全景卡 / 写作升格工坊
- **维护 Agent / 更新时间**：`antigravity` · `2026-12-27T11:32:00.000Z`

## 2. 主项目《好好记单词 (haohao-words)》详细索引
- **简介**：全栈 Next.js 15 英语词汇、词源拆解、外刊精读、智能听写、FSRS 闪卡与口语跟读备考平台，采用 Apple 液态玻璃（Liquid Glass）视觉语言，支持 PWA 一键离线词包与公网 HTTPS 独立运行。
- **本地工作区**：`d:\Agy\game\haohao-words` | **服务器**：`/home/ubuntu/haohao-words`（`tencent-remote` / `haohao-words.service`）
- **技术栈**：Next.js 15.5.29 (App Router) / React 19 / TypeScript / Tailwind CSS / Node 24 native SQLite WAL (node:sqlite) / Edge Neural TTS (en-US / en-GB / zh-CN) + 磁盘缓存 / PWA Service Worker v4 + Cache Storage / Nginx + Let's Encrypt EC-384 Shortlived IPv4 HTTPS
- **标准校验命令**：`npx tsc --noEmit` → `npm run verify:grader` → `npm run build` → `$env:BASE_URL="https://42.194.236.167"; node scripts/verify-api-regression.mjs`
- **数据存储**：Node 24 原生 SQLite WAL 引擎（data/haohao.sqlite，walMode=true，29 个持久化集合），原子写入，保留数据备份兼容层；跨 Agent 共享记忆持久化于服务器 data/agent-memory-store.json，并与 GitHub docs/AGENT_MEMORY.json + docs/AGENT_MEMORY.md 双向备份同步。
- **公网 HTTPS 与反代**：腾讯云轻量服务器（广州，Ubuntu-nA4q / lhins-j0cz2yo5）Nginx 监听 80->443 301（保留 /.well-known/acme-challenge/ 与 127.0.0.1 本机健康检查）与 443 TLS 1.3 HTTP/2；证书由 acme.sh v3.1.9 通过 Let's Encrypt shortlived profile + EC-384 直接为 IPv4 42.194.236.167 签发，crontab 每 12 小时自动续期（17 */12 * * *）。
- **语音与离线 PWA**：后端 /api/tts 合成美音/英音/中文真人语音并落盘缓存（X-TTS-Cache: HIT）；前端 public/sw.js v4 提供 1500 条 TTS 音频 Cache-First（haohao-tts-v1）+ 80 条只读词库数据 Network-First 容灾（haohao-vocab-data-v1）；src/lib/offline-pack.ts 负责 3 路并发预热，src/lib/speech.ts 在 navigator.onLine===false 时直通本地缓存语音。
- **认证与安全**：登录态支持 Session Cookie 与 Bearer Token；敏感接口（个人词库修改/导出、错句、AI 批改、管理员日志等）严格 401 鉴权拦截；/api/client-errors 限制 <=4KB 防打爆（413）；共享记忆接口 /api/agent-memory 与 /api/agent-memory/mcp 采用 timingSafeEqual 校验 AGENT_MEMORY_TOKEN（读写）与 AGENT_MEMORY_READ_TOKEN（只读），并内置敏感密钥写入拦截器。
- **发布与双备份流**：本地完成 tsc + verify:grader + next build 后提交推送至 GitHub main；因远端 /home/ubuntu/haohao-words 非 git clone，打包变更文件至临时目录 scratch/deploy-*.tar.gz（严禁留在项目目录内），scp 到 tencent-remote:/tmp/ 解压并执行 npm run verify:grader && npm run build && sudo systemctl restart haohao-words.service，最后从本地 Windows 直连公网 HTTPS 跑 verify-api-regression.mjs 验收。

### 2.1 全站已上线功能模块清单
- **全站词书中心与详情页** (`/ & /vocabulary/[id]`)：24 本内置词库（20,954+ 独立词汇），支持 10 种排序、4 种排版、隐释义背诵、磨耳朵随身听（含锁屏线控与睡眠定时）、未掌握一键送听写、一键离线缓存本页词表与真人语音。 — 关键文件：`src/app/page.tsx`, `src/app/vocabulary/[id]/page.tsx`, `src/components/AudioWalkmanPlayer.tsx`, `src/components/OfflineCacheButton.tsx`
- **智能听写、整句精听与影子跟读** (`/practice`)：支持单词听写、看词选义、12 主题 13,749+ 句整句听写与语义挖空、多词等价批改（50%=50 per cent / $45=45 dollars / cannot=can not / 英美拼写）、连读弱读标注、实时跟读逐词对齐打分与原声 vs 自录 A/B 波形对比。 — 关键文件：`src/app/practice/page.tsx`, `src/lib/dictation-grader.ts`, `src/components/ShadowingTrainer.tsx`, `src/components/VoiceCompareRecorder.tsx`, `src/lib/speech-scorer.ts`
- **词源词根图谱与构词实验室** (`/etymology`)：36 组核心词根交互式放射状 SVG 知识图谱 + 120 题构词拼装与拆词解码特训实验室（30x4 分组）+ 词根收藏与整族批量送练。 — 关键文件：`src/app/etymology/page.tsx`, `src/components/RootGraphExplorer.tsx`, `src/components/MorphemeBuilderLab.tsx`, `src/lib/morpheme-builder-data.ts`
- **高频搭配与动词短语实战** (`/collocations`)：210 组精选考场高频搭配（6 大赛道 x 35 组），含语境挖空 4 选 1、听音拼写、全量词典检索、磨耳朵连播与一键离线缓存本组音频。 — 关键文件：`src/app/collocations/page.tsx`, `src/lib/collocations-data.ts`, `src/lib/collocations-extra.ts`
- **熟词僻义突击本** (`/polysemy`)：150 组真题高频一词多义排雷（5 大分类 x 30 组），含语境盲测、旧义 vs 僻义双句对比卡、记忆钩子、磨耳朵与离线缓存。 — 关键文件：`src/app/polysemy/page.tsx`, `src/lib/polysemy-data.ts`, `src/lib/polysemy-extra.ts`
- **音标最小对立组辨音特训** (`/minimal-pairs`)：84 组易混音素对立组（168 词，6 类 x 14 组），含 IPA 口型发声技巧、盲听闯关与原声-自录 A/B 实时录音对比。 — 关键文件：`src/app/minimal-pairs/page.tsx`, `src/lib/minimal-pairs-data.ts`, `src/components/VoiceCompareRecorder.tsx`
- **外刊精读与长难句解剖台** (`/reader`)：18 篇双语外刊全文 + 4 档考纲词汇实时高亮 + 54 句长难句主干/从句/仿写模板解剖台，支持一键送去整句精听或自定义粘贴文章提取。 — 关键文件：`src/app/reader/page.tsx`, `src/lib/reader-syntax-data.ts`, `src/components/SyntaxDissectionWorkbench.tsx`
- **雅思备考中心（写作·口语·同义·预判）** (`/ielts, /synonym-match, /answer-prediction`)：雅思算分器 + 24 篇写作范文与 AI 批改 + 30 张口语题卡与实时流利度/搭配/停顿填充词评分器 + 150 组剑桥同义替换速配 + 60 题 Part 1–4 听力答案预判。 — 关键文件：`src/app/ielts/page.tsx`, `src/components/IeltsSpeakingScorer.tsx`, `src/app/synonym-match/page.tsx`, `src/app/answer-prediction/page.tsx`
- **FSRS 智能闪卡、自建词库与多平台互通** (`/flashcards & /my-vocabularies`)：真实 FSRS 间隔重复队列 + 滑动闪卡；支持 Anki .apkg（纯 TS ZIP + 二进制 SQLite）、欧路词典 XML/CSV、墨墨 #List TXT 双向无损导入导出。 — 关键文件：`src/app/flashcards/page.tsx`, `src/app/my-vocabularies/page.tsx`, `src/lib/vocab-exchange.ts`, `src/app/api/personal-vocabularies/parse-file/route.ts`, `src/app/api/personal-vocabularies/[id]/export/route.ts`
- **7 域全局 Ctrl+K 极速快查、词汇量快测与词库查重** (`/search, /vocab-test, /vocab-compare, /typing-game, /guides, /statistics`)：跨词库/搭配/熟词僻义/音标/长难句/词根/备考指南 7 域全局搜索；6 档动态词汇量快测；跨词书增量查重；123 木头人打字闯关；顽固错词遗忘风险与拼写病理诊断；Obsidian/Notion Markdown 复习笔记本导出。 — 关键文件：`src/components/OmniCommandPalette.tsx`, `src/app/api/omni-search/route.ts`, `src/app/vocab-test/page.tsx`, `src/app/vocab-compare/page.tsx`, `src/app/guides/page.tsx`, `src/app/statistics/page.tsx`
- **PWA 离线词包与跨 Agent 共享记忆中枢** (`/api/agent-memory & /api/agent-memory/mcp`)：支持一键预热词包音频并离线 0 延迟播放；同时提供服务器 REST/Markdown/MCP 读写与 GitHub 双备份的跨 Agent 共享项目记忆中枢。 — 关键文件：`public/sw.js`, `src/lib/offline-pack.ts`, `src/components/OfflineCacheButton.tsx`, `src/lib/agent-memory.ts`, `src/app/api/agent-memory/route.ts`, `src/app/api/agent-memory/mcp/route.ts`, `docs/AGENT_MEMORY.json`, `docs/AGENT_MEMORY.md`, `AGENTS.md`, `scripts/sync-agent-memory.mjs`

### 2.2 运维排坑与注意事项（Runbook）
- Windows PowerShell 5.1 不支持 && / || 链式语法，命令分隔请用 ; 并检查 $LASTEXITCODE。
- Windows PowerShell 5.1 使用 tar 打包包含 [id] 的动态路由目录时，请打包父目录（如 src/app/vocabulary）而非带方括号的通配路径。
- 不要在 SSH 单行命令里用 tr -d "\r"（双引号剥离会误删字母 r），上传脚本请 scp 后用 sed -i 's/\r$//' 执行。
- 腾讯云轻量服务器存在 NAT 回环限制，服务器内部无法直接 curl 公网 IP 42.194.236.167；服务器内自检请用 http://127.0.0.1:3000 或 --resolve 42.194.236.167:443:127.0.0.1，公网 HTTPS 回归直接从本地运行。
- public/sw.js 必须保留缓存名 haohao-tts-v1 与 haohao-vocab-data-v1（verify-api-regression.mjs 会校验）。
- scripts/verify-dictation-grader.mjs 用 ts.transpileModule 动态执行 TS 模块时，含默认导入的模块需开启 esModuleInterop: true。
- Let's Encrypt IPv4 证书采用 EC-384 shortlived profile，有效期约 6 天，由 root/ubuntu crontab 每 12 小时自动 acme.sh --cron 续期并 reload Nginx。
- 切勿向共享记忆或 GitHub 写入任何密钥、API Key、SMTP 密码、JWT Secret、SSH 私钥或 AGENT_MEMORY_TOKEN 原值。

### 2.3 近期里程碑与验证记录
- `54898e7` (2026-12-27) **PWA 一键离线词包与无网模式**：升级 sw.js v4（TTS 缓存扩容至 1500 条 + haohao-vocab-data-v1 离线词库容灾）、offline-pack.ts 预热引擎、speech.ts 断网直通、词书/搭配/熟词僻义离线缓存按钮与设置页缓存管理卡片。（验收：tsc 0 error, 64/64 unit assertions, 48/48 public HTTPS regression）
- `19e53b4` (2026-12-27) **原声 vs 自录 A/B 工作室级对比录音器**：新增 audio-compare.ts 与 VoiceCompareRecorder.tsx，集成至 ShadowingTrainer 与 /minimal-pairs，支持双轨波形与一键盲听对比。（验收：62/62 unit assertions, 48/48 public HTTPS regression）
- `infra-https` (2026-12-27) **零域名免费 Let's Encrypt EC-384 IPv4 HTTPS 上线**：通过 acme.sh v3.1.9 shortlived profile 为 42.194.236.167 签发权威受信任证书，开通轻量服务器 443 防火墙，配置 Nginx TLS 1.3 HTTP/2 与每 12 小时自动续期。（验收：公网 https://42.194.236.167 TLS 1.3 直连 48/48 PASS）
- `2f98d87` (2026-12-27) **实时影子跟读逐词评分与雅思口语流利度评测**：新增 speech-scorer.ts、browser-stt.ts、IeltsSpeakingScorer.tsx，升级 ShadowingTrainer.tsx 支持实时语音转写对齐、WPM 语速区间与填充词/搭配识别。（验收：60/60 unit assertions, 48/48 regression）
- `c180cdc` (2026-12-27) **120 题构词拼装实验室**：在 /etymology?tab=builder 新增 120 题（30x4）词根词缀拼装与拆解特训，含构词规则与干扰项反馈。（验收：58/58 unit assertions, 48/48 regression）
- `3124a72` (2026-12-27) **熟词僻义 150 词 + 音标最小对立组 84 组 + 7 域 Ctrl+K 全站快查**：上线 /polysemy、/minimal-pairs 与 /api/omni-search，实现全站 7 大学习域统一瞬搜。（验收：57/57 unit assertions, 48/48 regression）
- `c5e2974` (2026-12-27) **210 组高频搭配与动词短语实战工坊**：上线 /collocations（6 大赛道 x 35 组），支持挖空 4 选 1、听音拼写、全量检索与磨耳朵。（验收：55/55 unit assertions）
- `cb16dd2` (2026-12-27) **54 句外刊长难句解剖台 + Anki/欧路/墨墨双向导入导出**：为全部 18 篇 /reader 外刊配备 54 句句法解剖，并实现纯 TS Anki .apkg、欧路 XML/CSV、墨墨 #List 双向无损编解码。（验收：54/54 unit assertions）
- `223a25e` (2026-12-27) **36 词根交互图谱 + Node 24 原生 SQLite WAL 引擎 + /practice 瘦身**：完成全量 SQLite WAL 持久化迁移（29 集合），上线 /etymology?tab=graph 放射图谱，/practice 首屏包体缩减 53KB。（验收：49/49 unit assertions）

## 3. 跨 Agent 实时共享笔记（共 1 条）
### [handoff] 跨 Agent 共享记忆中枢初始化完成（服务器 + GitHub 双备份） [bootstrap, dual-backup, handoff]
> ID: `mem_seed_init_001` | 作者: `antigravity` | 时间: `2026-12-27T11:05:00.000Z`

本项目的完整架构、功能清单、用户偏好、5 项明确拒绝需求（严禁再推荐）、运维避坑清单与近期里程碑已全部沉淀至本共享记忆中枢。后续任何 Agent 接手本项目时：
1. 先读取本记忆（通过服务器 /api/agent-memory?format=md、MCP read_shared_memory 或 GitHub docs/AGENT_MEMORY.md）即可零复制粘贴获取全部上下文。
2. 完成新功能、修复关键 Bug 或收到新的用户偏好/拒绝指令后，请顺手调用 POST /api/agent-memory（或 MCP append_shared_memory / record_user_constraint）写回记忆。
3. 定期执行 npm run memory:pull 将服务器新增的跨 Agent 笔记回写到 GitHub docs/AGENT_MEMORY.json 与 docs/AGENT_MEMORY.md，保持双端一致。
