import { mkdirSync, writeFileSync, rmSync, readdirSync, readFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { makeJpeg } from './images.js';

const ROOT = join(import.meta.dirname, '..', '..');

/** Camera tags written into the large fixture photo. */
export const FIXTURE_CAMERA = {
  ifd0: { Make: 'SONY', Model: 'ILCE-7M4' },
  exif: { FNumber: '28/10', ExposureTime: '1/250', ISOSpeedRatings: '400', LensModel: 'FE 35mm F1.8' },
};

/**
 * Writes the fixture albums used by the site build tests:
 * - 2026-10-kyoto: 01.jpg 6000×4000 with camera tags and GPS, 02.jpg 4000×6000, 03.jpg 640×480 without EXIF
 * - 2025-06-street: a.jpg 1600×1200, album.yaml with only a category
 * - 2026-11-products: p.jpg 1200×800, 商業拍攝
 * - 2026-01-empty: no photos (skipped with a warning)
 * So 商業拍攝 holds products, 活動紀錄 holds kyoto then street, and 婚紗 holds nothing.
 */
async function writeFixtureAlbums(albumsDir) {
  const kyoto = join(albumsDir, '2026-10-kyoto');
  const street = join(albumsDir, '2025-06-street');
  const products = join(albumsDir, '2026-11-products');
  const empty = join(albumsDir, '2026-01-empty');
  for (const dir of [kyoto, street, products, empty]) mkdirSync(dir, { recursive: true });
  writeFileSync(join(kyoto, '01.jpg'), await makeJpeg({ width: 6000, height: 4000, camera: FIXTURE_CAMERA, gps: true }));
  writeFileSync(join(kyoto, '02.jpg'), await makeJpeg({ width: 4000, height: 6000 }));
  writeFileSync(join(kyoto, '03.jpg'), await makeJpeg({ width: 640, height: 480 }));
  writeFileSync(join(kyoto, 'album.yaml'), 'title: 京都の秋\ndescription: 三天兩夜的紅葉\ncategory: 活動紀錄\n');
  writeFileSync(join(street, 'a.jpg'), await makeJpeg({ width: 1600, height: 1200 }));
  writeFileSync(join(street, 'album.yaml'), 'category: 活動紀錄\n');
  writeFileSync(join(products, 'p.jpg'), await makeJpeg({ width: 1200, height: 800 }));
  writeFileSync(join(products, 'album.yaml'), 'title: 商品\ncategory: 商業拍攝\n');
  writeFileSync(join(empty, 'notes.txt'), 'no photos here');
}

/** Fixture site.yaml contents: a full profile, and one with only a name. */
export const FIXTURE_SITE = {
  full: [
    'name: 測試攝影',
    'tagline: 台北攝影師',
    'about: "第一段\\n\\n第二段"',
    'instagram: "@test.photo"',
    'email: me@example.com',
    '',
  ].join('\n'),
  nameOnly: 'name: 測試攝影\n',
};

/**
 * Vitest mirrors import.meta.env into process.env (BASE_URL=/, MODE=test, ...).
 * Passed to the Astro build, BASE_URL overrides --base, so those keys are removed.
 */
const VITEST_ENV_KEYS = ['BASE_URL', 'MODE', 'DEV', 'PROD', 'SSR', 'TEST', 'NODE_ENV'];

function buildEnv() {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (VITEST_ENV_KEYS.includes(key) || key.startsWith('VITEST')) delete env[key];
  }
  return env;
}

/**
 * Builds the site from fixture albums into a temporary folder inside the project.
 * `base` defaults to '/', so URL tests do not depend on the project's configured
 * base; pass `base: null` to build with the project's own configuration.
 * `site` picks the fixture site.yaml (FIXTURE_SITE key), the full profile by default.
 * Returns { dist, albumsDir, output, status, cleanup }.
 */
export async function buildFixtureSite({ base = '/', site = 'full' } = {}) {
  const work = join(ROOT, 'tests', '.tmp', randomUUID());
  const albumsDir = join(work, 'albums');
  const dist = join(work, 'dist');
  await writeFixtureAlbums(albumsDir);
  const siteFile = join(work, 'site.yaml');
  writeFileSync(siteFile, FIXTURE_SITE[site]);
  const args = [join(ROOT, 'node_modules', 'astro', 'bin', 'astro.mjs'), 'build', '--outDir', dist];
  if (base) args.push('--base', base);
  const result = spawnSync(process.execPath, args, {
    cwd: ROOT,
    env: { ...buildEnv(), ALBUMS_DIR: albumsDir, SITE_FILE: siteFile },
    encoding: 'utf8',
  });
  return {
    dist,
    albumsDir,
    status: result.status,
    output: `${result.stdout}\n${result.stderr}`,
    cleanup: () => rmSync(work, { recursive: true, force: true }),
  };
}

export function listFiles(dir, extensions) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && extensions.includes(extname(e.name).toLowerCase()))
    .map((e) => join(e.parentPath, e.name));
}

export function readPage(dist, path) {
  return readFileSync(join(dist, path, 'index.html'), 'utf8');
}
