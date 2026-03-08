# Campus Hub 测试与验收清单

## 1. 本地环境前置
- Node.js 20+
- PostgreSQL 本地实例已启动
- `.env` 已配置：
  - `DATABASE_URL="postgresql://postgres:postgres@localhost:5432/campus_hub?schema=public"`
  - `GITHUB_ID`
  - `GITHUB_SECRET`
  - `ADMIN_EMAILS`
- `.env` 中不建议写中文展示文案；`TEST_*_NAME` 与 `NEXT_PUBLIC_SCHOOL_NAME` 留空时会自动使用代码内默认中文，避免 Windows 编码导致乱码。

## 2. 初始化命令
```bash
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run prisma:seed:demo
npm run prisma:reset:demo
```

说明：`prisma:reset:demo` 会清空并重建本地数据库，再写入基础字典与演示数据，适合答辩前快速恢复环境。

## 3. 自动化检查命令
```bash
npm run lint
npm run build
npm run test
npm run test:integration
npm run test:api:smoke
```

说明：`npm run test:api:smoke` 依赖应用服务已启动（默认 `http://localhost:3000`），可先执行 `npm run dev` 或 `npm run start`。

## 3.1 本地测试登录账号
- 登录入口：`/login`
- Provider：`测试账号`
- 普通账号 1：
  - 邮箱：`student1@local.test`
  - 密码：`Pass@123456`
- 普通账号 2：
  - 邮箱：`student2@local.test`
  - 密码：`Pass@123456`
- 管理员账号：
  - 邮箱：`admin@local.test`
  - 密码：`Admin@123456`
  - 说明：管理员身份由 `ADMIN_EMAILS` 决定，需包含该邮箱。
- 如需修改账号，优先调整 `.env` 中邮箱与密码字段；名称字段建议留空，交由系统使用默认中文名称。

## 3.2 管理台页面拆分
- `/admin`：管理总览
- `/admin/questions`：问题管理
- `/admin/answers`：回答管理
- `/admin/activities`：活动可见性管理
- `/admin/logs`：管理员操作日志

## 4. 业务验收场景

### 4.1 认证与 RBAC
- GitHub 首次登录后可在数据库生成用户。
- `ADMIN_EMAILS` 命中邮箱应自动提升为 `ADMIN`。
- 非管理员访问 `/admin` 接口应返回 `403`。
- 前台导航中普通用户不显示“管理台”入口，仅管理员显示。

### 4.2 问答模块
- 普通用户可创建问题与回答。
- 作者或管理员可编辑问题/回答。
- 管理员软删除后前台列表不可见，管理台仍可见。

### 4.3 活动模块
- 登录用户可报名与取消报名。
- 结束活动不可再次报名。
- 管理员可切换活动隐藏/恢复状态。

### 4.4 搭子模块
- 支持按类型筛选与“只看我发布”。
- 同一用户不可重复申请同一需求。
- 需求发布者可将申请从 `PENDING` 处理为 `ACCEPTED/REJECTED`。

### 4.5 地图模块
- 支持地图点位与食堂窗口两种定位方式。
- 支持地图点选、地址解析、地点新增。
- 同一用户对同一地点提交评价时执行更新而非重复新增。
- 演示数据应包含“`一食堂二楼 8 号窗口·招牌牛肉面`”用于美食推荐验收。

### 4.6 站内通知
- 问题收到回答时，提问者可收到通知。
- 搭子申请提交后，发布者可收到通知。
- 搭子申请审核后，申请者可收到通知。
- 地点评价新增/更新时，地点创建者可收到通知。
- 支持通知分页、仅未读筛选、单条已读、全部已读。

## 5. 统一接口结构检查
- 成功响应：`{ ok: true, data }`
- 失败响应：`{ ok: false, error: { code, message } }`
- 使用 `scripts/api-smoke.ts` 对公共 GET 接口做结构冒烟验证。
