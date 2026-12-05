// Playwright 截图脚本（交付物：截图）。
// 前置：npm run build && npm run preview（或设 BASE_URL 指向已启动的预览服务）。
// 浏览器：默认系统 Chrome（CHROME_PATH 环境变量可覆盖）。
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

// BASE_URL 必填（指向 npm run preview 输出的地址 + /demo 路径）；不内置本机地址默认值
const BASE_URL = process.env.BASE_URL;
if (!BASE_URL) {
  console.error('BASE_URL is required, e.g. BASE_URL=<preview server address>/demo npm run screenshots');
  process.exit(1);
}
const OUT_DIR = resolve('screenshots');

// 与三条验收标准一一对应；settle 时间给足演示模式的自动交互
const SHOTS = [
  // AC1：AI 来源提议的证据片段（高亮原文片段 + 出处指针 + 缺失证据警告徽标）
  { file: '01-ai-evidence-highlight.png', url: '/?mode=ai-evidence', settle: 2500 },
  // AC2：驳回对话框空原因错误态（提交不可用 + 行内错误「驳回原因必填」）
  { file: '02-reject-blank-reason.png', url: '/?mode=reject-blank', settle: 3000 },
  // AC3：勾选批量通过后列表刷新（成功项离开、失败项留下、toast 报告逐条结果）
  { file: '03-batch-approve-refreshed.png', url: '/?mode=batch-result', settle: 3500 },
  // 附：无筛选全量列表（筛选栏、来源徽标、行操作）
  { file: '04-overview-all.png', url: '/', settle: 2500 },
];

mkdirSync(OUT_DIR, { recursive: true });

const executablePath = process.env.CHROME_PATH;
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

for (const shot of SHOTS) {
  await page.goto(`${BASE_URL}${shot.url}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(shot.settle);
  await page.screenshot({ path: `${OUT_DIR}/${shot.file}`, fullPage: true });
  console.log(`saved ${shot.file}`);
}

await browser.close();
