#!/usr/bin/env node
// Usage: node scripts/check-output.mjs [dir]  (default: dist)
// Exits 1 and lists offending files when any image is over 2048 px or has GPS data.
import { checkOutput, MAX_EDGE } from '../src/lib/check-output.js';

const dir = process.argv[2] ?? 'dist';

try {
  const { checked, problems } = await checkOutput(dir);
  if (problems.length > 0) {
    console.error(`✗ 網站輸出檢查失敗：${problems.length} 張圖片有問題（上限 ${MAX_EDGE} 像素、不得含 GPS）`);
    for (const { file, reasons } of problems) {
      console.error(`  - ${file}：${reasons.join('；')}`);
    }
    process.exit(1);
  }
  console.log(`✓ 網站輸出檢查通過：${checked} 張圖片都在 ${MAX_EDGE} 像素以內，也沒有 GPS 資訊`);
} catch (error) {
  console.error(`✗ 網站輸出檢查無法執行：${error.message}`);
  process.exit(1);
}
