# DeepSeek 接入说明

## 环境变量
在 `.env` 中补充以下配置：

```env
DEEPSEEK_API_KEY="你的 DeepSeek API Key"
DEEPSEEK_MODEL="deepseek-chat"
DEEPSEEK_BASE_URL="https://api.deepseek.com"
```

## 当前已接入的功能
1. `/ai`
   - 独立 AI 社区助手页面
   - 可基于站内问答、活动、搭子、地图和通知概况做问答
2. `/questions/new`
   - AI 帮写问题标题、正文、标签
3. `/activities/new`
   - AI 帮写活动标题、正文、地点建议
4. `/partners/new`
   - AI 帮写搭子招募标题、正文、集合点、时间安排、联系说明
5. `/`
   - 可按需生成 AI 社区摘要
6. `/admin`
   - 可按需生成 AI 治理周报
7. `/map`
   - 可按需生成单个地点的 AI 点评摘要
8. `/questions/[id]`
   - 可生成 AI 问题洞察
   - 可根据问题上下文生成回答草稿
9. `/partners/[id]`
   - 可根据搭子需求上下文生成申请备注草稿
10. `/notifications`
   - 可生成 AI 通知速览

## 设计约束
1. 所有 AI 请求统一走 API Route：
   - `POST /api/ai/chat`
   - `POST /api/ai/draft`
   - `GET /api/ai/status`
2. 涉及站内数据读取的逻辑统一在 `src/lib/services/ai.ts`
3. 未配置 `DEEPSEEK_API_KEY` 时：
   - 页面仍可正常访问
   - 调用 AI 会返回明确的未配置错误

## 联调建议
1. 先访问 `/ai`，确认右侧状态卡显示真实模型名。
2. 再到三个发布页测试 `AI 帮写`。
3. 如果需要更强推理，可把模型切换为 DeepSeek 提供的其他模型，但当前默认值以稳定和成本可控为优先。
