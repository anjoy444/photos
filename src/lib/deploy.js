/**
 * Publishes the built site, but only after checking it once more:
 * the folder must exist, contain index.html, and pass the output check
 * (no image over 2048 px, no GPS). Any failure throws before `publish` runs.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { checkOutput } from './check-output.js';

const CLEAR_BRANCH = ['**', '**/.*', '**/.*/**', '!.git', '!.git/**'];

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
  // remove: gh-pages clears the branch with a glob that skips dotfiles and dot folders, so on
  // the first deploy (when gh-pages starts as a copy of main) source files such as .claude/
  // stayed on the site. These patterns clear them too, but never touch .git.
  await publish(dir, {
    dotfiles: true,
    remove: CLEAR_BRANCH,
    message: `Deploy portfolio ${new Date().toISOString()}`,
  });
  return { published: true };
}
