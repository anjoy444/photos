#!/usr/bin/env node
// Usage: node scripts/deploy.mjs [dir]  (default: dist)
// Publishes the checked build to the gh-pages branch of the `origin` repository.
// `npm run deploy` runs `npm run build` first, so the site is always freshly built.
import ghpages from 'gh-pages';
import { deploySite } from '../src/lib/deploy.js';

const dir = process.argv[2] ?? 'dist';

function publish(folder, options) {
  return new Promise((resolve, reject) => {
    ghpages.publish(folder, options, (error) => (error ? reject(error) : resolve()));
  });
}

try {
  await deploySite({ dir, publish });
  console.log('✓ 已發布到 gh-pages 分支。GitHub Pages 通常幾分鐘內會更新網站。');
} catch (error) {
  console.error(`✗ 發布失敗：${error.message}`);
  if (!/npm run build|輸出檢查/.test(error.message)) {
    console.error('  請確認已用 git remote add origin 連結 GitHub repository，而且這台電腦可以推送到 GitHub。');
  }
  process.exit(1);
}
