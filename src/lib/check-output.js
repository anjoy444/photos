/**
 * Post-build leak check: every image in the build output must have a longest
 * edge of at most MAX_EDGE pixels and carry no GPS metadata. An image that
 * cannot be read is reported too, so the check never passes by accident.
 */
import { existsSync, readdirSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import sharp from 'sharp';
import exifr from 'exifr';

export const MAX_EDGE = 2048;

const IMAGE_EXTENSIONS = new Set([
  '.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.tif', '.tiff', '.heic', '.heif',
]);

function listImages(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && IMAGE_EXTENSIONS.has(extname(entry.name).toLowerCase()))
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
}

async function exifHasGps(exif) {
  // sharp returns EXIF with an "Exif\0\0" header for most formats; exifr reads the TIFF data after it.
  const tiff = exif.subarray(0, 6).toString('latin1') === 'Exif\0\0' ? exif.subarray(6) : exif;
  try {
    const gps = await exifr.gps(tiff);
    if (gps && (gps.latitude !== undefined || gps.longitude !== undefined)) return true;
    const tags = await exifr.parse(tiff, { gps: true });
    return Object.keys(tags ?? {}).some((key) => key.startsWith('GPS'));
  } catch {
    // EXIF that cannot be parsed might hide a location; treat it as a leak.
    return true;
  }
}

async function inspect(file) {
  const reasons = [];
  let meta;
  try {
    meta = await sharp(file).metadata();
  } catch (error) {
    return [`無法讀取圖片（${error.message}）`];
  }
  const longest = Math.max(meta.width ?? 0, meta.height ?? 0);
  if (longest > MAX_EDGE) {
    reasons.push(`長邊 ${longest} 像素，超過 ${MAX_EDGE} 像素（${meta.width} × ${meta.height}）`);
  }
  const xmpGps = meta.xmp && /GPS(Latitude|Longitude)/.test(meta.xmp.toString('utf8'));
  if ((meta.exif && (await exifHasGps(meta.exif))) || xmpGps) {
    reasons.push('含有 GPS 位置資訊');
  }
  return reasons;
}

/**
 * Checks every image under `dir`. Returns { checked, problems }, where each
 * problem is { file (relative to dir), reasons: string[] }.
 * Throws when `dir` does not exist.
 */
export async function checkOutput(dir) {
  if (!existsSync(dir)) {
    throw new Error(`找不到網站輸出資料夾：${dir}`);
  }
  const files = listImages(dir);
  const problems = [];
  for (const file of files) {
    const reasons = await inspect(file);
    if (reasons.length > 0) problems.push({ file: relative(dir, file), reasons });
  }
  return { checked: files.length, problems };
}
