# Taxonomy Review Queue Page (/admin/taxonomy/review)

管理后台「复核队列」页面：字典与标签中心的提议复核工作台。React 18 + TypeScript + TDesign，接口当前为 mock（契约与真实后端一致，联调只需配置一个环境变量）。全部演示数据为虚构。

## 功能

- **筛选列表**：按字典、类型（新增词条 / 修改释义 / 建议废弃）、来源（员工 / AI）筛选；列表展示提议内容、来源徽标、证据片段、提议人、时间
- **证据片段**：AI 来源条目渲染证据面板，原文片段中的关键子串以 `<mark>` 高亮，附出处指针；AI 条目证据缺失时显示数据完整性警告徽标（不静默留空）；员工来源显示「—」
- **单条通过 / 驳回**：驳回原因必填——原因为空或纯空白时提交按钮不可用并显示行内错误；mock API 对空原因返回 422 作为第二道闸
- **勾选批量通过**：表头全选或逐行勾选；逐条返回处理结果——成功项离开列表，失败项留在列表并以 toast 报告原因；刷新由服务端数据驱动（非本地乐观改），筛选保持、选择清空

## 运行

```bash
npm install
npm run dev        # 开发服务（入口 /demo/）
npm test           # Vitest 单测（12 个用例，覆盖三条验收标准）
npm run build      # 产线构建
npm run preview    # 预览构建产物（入口 /demo/）
npm run screenshots  # Playwright 截图（需先 build+preview，见下）
```

截图脚本前置：`npm run build` + `npm run preview`，然后（BASE_URL 指向 preview 启动后输出的 Local 地址并拼上 /demo 路径）：

```bash
BASE_URL=<preview 输出的 Local 地址>/demo CHROME_PATH="/path/to/chrome" npm run screenshots
```

演示模式（URL 参数，用于确定性截图）：`/?mode=ai-evidence`（来源=AI 筛选视图）、`/?mode=reject-blank`（驳回框空原因错误态）、`/?mode=batch-result`（勾选全部→批量通过→混合结果刷新）。

## 目录

| 路径 | 说明 |
|---|---|
| `src/components/ReviewQueuePage.tsx` | 页面主体：筛选栏、表格（勾选）、行操作、批量通过 |
| `src/components/EvidencePanel.tsx` | 证据片段面板（高亮 / 缺失警告 / 员工占位） |
| `src/components/RejectDialog.tsx` | 驳回对话框（原因必填验证） |
| `src/api/types.ts` | 数据契约（ReviewItem / 筛选 / 批量结果） |
| `src/api/mockStore.ts` | 虚构种子数据（12 条）与内存态存储 |
| `src/api/client.ts` | API 客户端（mock 适配器 / 真实 fetch 双模） |
| `tests/` | Vitest + Testing Library 用例 |
| `scripts/screenshot.mjs` | Playwright 截图脚本 |
| `screenshots/` | 交付截图（4 张，与验收标准对应） |
| `VERIFICATION.md` | 验证记录（真实命令与原始输出） |

## 后端对接点（当前 mock，联调时无需改页面代码）

设置 `VITE_API_BASE`（如 `https://internal.example.com`）后，`src/api/client.ts` 从内置 mock 切换为真实 fetch，端点契约如下：

| 方法与路径 | 请求体 | 响应 |
|---|---|---|
| `GET /api/v1/admin/taxonomy/review-queue?dict_code=&type=&source=` | — | `{ items: ReviewItem[], total: number }` |
| `POST /api/v1/admin/taxonomy/review-queue/{id}/approve` | `{}` | `{ ok: true }` |
| `POST /api/v1/admin/taxonomy/review-queue/{id}/reject` | `{ reason: string }` | `{ ok: true }`；`reason` 为空/纯空白返回 HTTP 422 `{ message: "驳回原因必填" }` |
| `POST /api/v1/admin/taxonomy/review-queue/batch-approve` | `{ ids: string[] }` | `{ results: [{ id, ok, error? }] }`（逐条结果，失败项附原因） |

字段约定遵循统一技术约定：`id`(UUID)、`org_id`、`site_id`、`created_at`、`created_by`、`updated_at`（软删除由列表天然排除）。字典下拉选项当前由前端常量提供（`DICT_OPTIONS`），联调时可替换为字典中心接口。

## 验证

见 `VERIFICATION.md`：npm test（3 个文件 12 个用例全绿）、tsc --noEmit（0 错误）、vite build（成功）、Playwright 截图 4 张，均为真实运行粘贴原始输出。
