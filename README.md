# 好好记单词（Haohao Words）

一款基于 **Next.js 15 App Router + TypeScript + Tailwind CSS + FSRS-6** 构建的全栈英语词汇学习与智能记忆应用，采用 **Apple Liquid Glass** 视觉风格，集离线全量词库、滑动双面 FSRS 闪卡、真实语料速记卡与 AI 情景剧场于一体。

## 核心特性

- **24 本全量离线词库（125,762 词条）**：覆盖四级、六级、考研、专四、专八、雅思、托福、GRE、SAT、GMAT、PTE、中小学、高考、新概念 1–4、牛津 5000、COCA 20000、BEC、TOEIC 与程序员词汇；支持 10 种排序、字母索引与 4 种自适应视图。
- **堆叠式滑动双面智能闪卡（真实 FSRS-6）**：接入官方 [`ts-fsrs`](https://github.com/open-spaced-repetition/ts-fsrs) 算法，支持左滑忘记/右滑记住、3D 翻面、3 级防泄密渐进提示、极简 2 键 / 专业 4 键预测间隔、幂等提交、并发安全撤销、4 种回忆方向（英译中 / 中译英 / 听音辨词 / 例句填空）独立记忆曲线与 7 日到期预测看板。
- **全能速记卡与真实语境实战**：集成词根词缀、柯林斯/外刊真实语料挖空自测、四线三格手写抄写板与真人美/英双口音朗读。
- **AI 情景剧场与多词串烧微短剧**：支持「宫廷风云 / 职场风云 / 长安穿越 / 科幻星舰 / 奇趣童话 / 校园备考 / 实用日常」7 大题材互动台词闯关，以及一键将生词本/错词本/到期词串烧成连贯微短剧（SSE 流式输出 + 本地缓存）。
- **多用户邮箱验证码登录与安全防护**：支持真实 SMTP 邮箱验证码登录、管理员与普通用户权限隔离（RBAC）、普通用户 AI 每日配额与频率限制。

## 技术栈

- **框架**：Next.js 15 (`App Router`)、React 19、TypeScript、Tailwind CSS 3、Lucide Icons
- **核心算法**：`ts-fsrs`（FSRS-6，MIT）
- **邮件服务**：`nodemailer`（SMTP SSL 465）
- **数据存储**：内置全量离线词库 JSON + 本地持久化 `data/db.json`（可扩展至 SQLite / PostgreSQL）

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 复制环境变量模板并填入你自己的大模型 API 与邮箱 SMTP 授权码
cp .env.example .env.local

# 3. 本地开发启动
npm run dev

# 4. 生产构建与启动
npm run build
npm run start
```

打开浏览器访问 `http://localhost:3000` 即可使用。

## 自动化验证

```bash
# 校验 ts-fsrs 确定性调度（如服务已运行在 3000 端口可附加 --live 运行完整 API 集成测试）
node scripts/verify-fsrs-flashcards.mjs
```
