# Campus Hub

校园互动平台毕设项目，覆盖问答、活动、搭子、校园地图、通知中心、账号安全和 AI 助手等场景。项目采用 `Next.js App Router + Prisma + PostgreSQL + NextAuth`，面向校园社区的内容沉淀、活动协作和信息触达。

## 核心能力

- 问答社区：问题发布、回答、编辑、软删除、标签管理。
- 活动协作：活动发布、报名/取消报名、管理员隐藏与恢复。
- 搭子匹配：公开招募、我的发布、我的申请、候补 (`WAITLIST`) 与审核流转。
- 校园地图：地点标记、食堂窗口定位、地址解析、评价与地点摘要。
- 通知中心：站内通知、未读统计、分类筛选、全部已读、邮件同步。
- 账号体系：GitHub 登录、邮箱注册、邮箱验证、忘记密码、密码重置。
- AI 助手：社区简报、内容草稿、工作台摘要、地图地点总结、管理台周报。
- 管理后台：社区治理、审计日志、问题/回答/活动管理。

## 技术栈

- 前端：Next.js 16、React 19、TypeScript、App Router
- 认证：NextAuth
- 数据层：Prisma 6、PostgreSQL
- 地图：Leaflet
- 校验：Zod
- 邮件：Nodemailer
- AI：DeepSeek API

## 快速启动

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env`，至少补齐以下配置：

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/campus_hub?schema=public"
NEXTAUTH_SECRET="replace_with_a_strong_secret"
NEXTAUTH_URL="http://localhost:3000"
APP_URL="http://localhost:3000"
GITHUB_ID="replace_with_github_client_id"
GITHUB_SECRET="replace_with_github_client_secret"
ADMIN_EMAILS="admin@local.test"
```

可选能力：

- 邮件链路：`SMTP_*`、`MAIL_FROM`、`MAIL_TEST_TO`
- AI 助手：`DEEPSEEK_API_KEY`、`DEEPSEEK_MODEL`、`DEEPSEEK_BASE_URL`
- 地图模拟中心点：`NEXT_PUBLIC_SCHOOL_*`、`MAP_*`

说明：

- 未配置 SMTP 时，系统会自动把邮件写入 `var/email-outbox.log`，适合本地联调和答辩演示。
- 当前仓库的历史迁移存在早期顺序问题，本地开发优先使用 `npm run prisma:sync` 同步 schema。

### 3. 初始化数据库与演示数据

```bash
npm run prisma:generate
npm run prisma:sync
npm run prisma:seed
npm run prisma:seed:demo
```

如果需要快速恢复演示环境：

```bash
npm run prisma:reset:demo
```

### 4. 启动项目

```bash
npm run dev
```

默认访问地址：`http://localhost:3000`

## 常用脚本

```bash
npm run lint
npm run test
npm run test:integration
npm run build
npm run test:api:smoke
npm run mail:test
```

补充说明：

- `npm run test:api:smoke` 需要项目服务已启动，可通过 `API_BASE_URL` 覆盖目标地址。
- `npm run mail:test` 需要在 `.env` 中配置 `MAIL_TEST_TO`；若未配置 SMTP，会写入本地邮件日志。

## 本地演示账号

- 学生账号 1：`student1@local.test / Pass@123456`
- 学生账号 2：`student2@local.test / Pass@123456`
- 管理员账号：`admin@local.test / Admin@123456`

管理员身份由 `ADMIN_EMAILS` 控制，请确保包含管理员邮箱。

## 文档索引

- 测试与验收清单：`docs/testing-checklist.md`
- QQ 邮箱配置：`docs/qq-mail-setup.md`
- DeepSeek 接入说明：`docs/deepseek-setup.md`

## 发布前建议

```bash
npm run lint
npm run test
npm run build
```

完成上述检查后，再根据答辩场景执行 `npm run prisma:reset:demo`，确保演示数据处于可控状态。
