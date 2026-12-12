/**
 * Publishes the built site, but only after checking it once more:
 * the folder must exist, contain index.html, and pass the output check
 * (no image over 2048 px, no GPS). Any failure throws before `publish` runs.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { checkOutput } from './check-output.js';

export async function deploySite({ dir, check = checkOutput, publish }) {
  if (!existsSync(dir) || !existsSync(join(dir, 'index.html'))) {
    throw new Error(`找不到建置好的網站（${dir}/index.html），請先執行 npm run build`);
  }
  const { problems } = await check(dir);
  if (problems.length > 0) {
    const list = problems.map(({ file, reasons }) => `  - ${file}：${reasons.join('；')}`).join('\n');
    throw new Error(`網站輸出檢查沒有通過，已取消發布：\n${list}`);
  }
  // dotfiles: gh-pages skips files starting with "." by default, which would drop .nojekyll.
  await publish(dir, { dotfiles: true, message: `Deploy portfolio ${new Date().toISOString()}` });
  return { published: true };
}
