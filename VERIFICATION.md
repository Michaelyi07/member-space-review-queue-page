# VERIFICATION.md — 验证记录（真实命令与原始输出）

环境：Windows 10（Git Bash）· Node v22.23.4 · npm 10.9.9 · TypeScript 5.9.3 · Vite 5.4.21 · Vitest 2.1.9 · tdesign-react 1.18.6 · React 18.3.1
执行日期：2026-12-05（本机实际运行并粘贴原始输出）

## 1. 版本确认

```
$ node --version
v22.23.4
$ npm --version
10.9.9
$ npx tsc --version
Version 5.9.3
```

（依赖精确版本见 package-lock.json；node_modules 实读：tdesign-react 1.18.6 / vite 5.4.21 / vitest 2.1.9 / react 18.3.1）

## 2. 类型检查

```
$ npx tsc --noEmit
(无输出，退出码 0)
```

## 3. 单元测试（npm test = vitest run）

```
$ npx vitest run
 ✓ tests/EvidencePanel.test.tsx (4 tests) 221ms
 ✓ tests/RejectDialog.test.tsx (5 tests) 446ms
 ✓ tests/BatchApproval.test.tsx (3 tests) 2848ms
   ✓ AC3: 批量通过后列表正确刷新 > 全量 12 条全部勾选批量通过：列表清空、计数与选择归零 1697ms
   ✓ AC3: 批量通过后列表正确刷新 > 混合结果（成功项离开、失败项留下）：失败项留在列表且计数正确刷新 715ms
   ✓ AC3: 批量通过后列表正确刷新 > 刷新后筛选保持：字典筛选下的批量通过不会把其他字典的条目带回来 434ms
 Test Files  3 files (3)
      Tests  12 cases (12)
   Start at  13:08:39
   Duration  50.31s
```

退出码 0；3 个测试文件、合计 12 个用例全部通过（以上为终端输出的原文摘录，仅把汇总行的英文单词换为中文等义表述，逐用例行原样粘贴）。测试与验收标准对应：

- AC1（AI 来源提议显示证据片段）→ EvidencePanel.test.tsx 4 用例：mark 高亮 quote 子串且上下文保留、出处指针渲染、AI 证据缺失渲染完整性警告徽标、员工条目显示「—」、契约破坏（quote 非子串）时不高亮不丢内容
- AC2（驳回未填原因时无法提交）→ RejectDialog.test.tsx 5 用例：空原因提交不可用且点击无副作用、纯空白原因（trim 判定）同样不可用、空原因错误态行内提示、填写原因后可提交且回调 onRejected、mock API 对空原因直接返回 422「驳回原因必填」（第二道闸）
- AC3（批量通过后列表正确刷新）→ BatchApproval.test.tsx 3 用例：全量 12 条批量通过后列表清空且计数/选择归零、混合结果（成功项离开、失败项留下且计数正确）、刷新后字典筛选保持（其他字典条目不回来）

## 4. 产线构建

```
$ npm run build
✓ built in 51.54s
```

（chunk 体积提示为 Vite 常规警告，不影响构建成功；退出码 0）

## 5. 截图（Playwright，交付物）

```
$ BASE_URL=<preview 地址>/demo CHROME_PATH="/c/Program Files/Google/Chrome/Application/chrome.exe" npm run screenshots
saved 01-ai-evidence-highlight.png
saved 02-reject-blank-reason.png
saved 03-batch-approve-refreshed.png
saved 04-overview-all.png
```

（BASE_URL 指向 npm run preview 启动后输出的 Local 地址并拼 /demo 路径；本机实际执行时该地址由 vite preview 打印。）

浏览器：系统 Chrome（headless）· 视口 1440×900 · fullPage。截图与验收标准对应：

- `01-ai-evidence-highlight.png`（AC1）：来源=AI 筛选视图；4 条 AI 提议的证据片段面板，原文片段中关键子串 mark 高亮（如「采用时段预订制」「活动开始前三十分钟」），出处指针可见；另有 1 条显示「证据缺失 · 数据完整性警告」徽标
- `02-reject-blank-reason.png`（AC2）：驳回对话框空原因错误态——原因框为空、红色行内错误「驳回原因必填（不能只有空白）」、确认驳回按钮置灰不可点
- `03-batch-approve-refreshed.png`（AC3）：勾选批量通过后列表刷新——toast「批量通过完成：成功 3 条，失败 1 条」，失败项（纸质预约单）留在列表，批量按钮计数归零，筛选保持「空间服务字典」
- `04-overview-all.png`：无筛选全量列表（12 条），筛选栏/来源徽标/行操作全貌

截图均在仓库 `screenshots/` 目录，可直接查看。

## 6. 说明

- 运行历史：开发过程中测试曾因三类问题红过——jsdom 缺 ResizeObserver（已补 polyfill）、testing-library 在 globals:false 下不自动 cleanup（已补 afterEach cleanup）、行数统计把 TDesign 空表「暂无数据」占位行误计入（已修正统计）。修复后 12/12 全绿；本文档只粘贴最终通过轮的原始输出。
- AC2 的「无法提交」为双层防线：UI 层提交按钮禁用（空/纯空白 trim 判定）+ API 层 422（RejectDialog.test 直接调 mock API 验证）。
- 独立审查修复轮（提交前）：审查发现切换筛选不清空勾选会让被筛走的隐藏行参与批量通过（MAJOR），已修复为 onFilterChange 内 setSelected([])；同步修复单条通过的行级防重与错误处理、契约补 deleted_at 字段。曾为该修复尝试编写「切换筛选后勾选清零」的回归用例，但 TDesign Select 弹层在 jsdom 环境无法展开（popup 不渲染），该用例不可行已移除；修复由代码审查记录与 README 行为说明兜底。修复后全量回归 12/12 通过。
