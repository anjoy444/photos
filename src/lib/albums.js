import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load, FAILSAFE_SCHEMA } from 'js-yaml';
import { CATEGORIES, categoryByName, categoryNamesText } from './categories.js';

/**
 * Album scanning: turns folders under albums/ into ordered album data.
 * Every problem the owner must fix is raised as an AlbumError whose message
 * names the offending folder or file.
 */

export class AlbumError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AlbumError';
  }
}

const FOLDER_PATTERN = /^(\d{4})-(\d{2})(?:-(\d{2}))?-(.+)$/;

/** Compares slugs the way the output folders do: ignoring case and Unicode composition. */
function slugKey(slug) {
  return slug.normalize('NFC').toLowerCase();
}

/** Slugs of site pages that live next to album pages: the category pages and the about page. */
const RESERVED_SLUGS = new Set([...CATEGORIES.map((category) => category.slug), 'about']);

function isValidDate(year, month, day) {
  if (month < 1 || month > 12) return false;
  if (day === undefined) return true;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * Parses `YYYY-MM-<name>` or `YYYY-MM-DD-<name>` into { slug, date }.
 * Throws AlbumError naming the folder when the prefix is missing or invalid.
 */
export function parseAlbumFolderName(folder) {
  const match = FOLDER_PATTERN.exec(folder);
  if (match) {
    const [, y, m, d, slug] = match;
    const day = d === undefined ? undefined : Number(d);
    if (isValidDate(Number(y), Number(m), day)) {
      if (RESERVED_SLUGS.has(slugKey(slug))) {
        throw new AlbumError(
          `相簿的網址名稱「${slug}」和網站的分類頁或關於頁相同，請改掉資料夾名稱：albums/${folder}`,
        );
      }
      return { slug, date: d === undefined ? `${y}-${m}` : `${y}-${m}-${d}` };
    }
  }
  throw new AlbumError(
    `相簿資料夾名稱需要以日期開頭（YYYY-MM-名稱 或 YYYY-MM-DD-名稱）：albums/${folder}`,
  );
}

/**
 * Throws AlbumError naming both folders when two albums share a slug.
 * Slugs are compared ignoring letter case and Unicode composition, because
 * macOS treats `Kyoto`/`kyoto` (and composed/decomposed accents) as the same
 * folder, so their pages would silently overwrite each other in the output.
 */
export function assertUniqueSlugs(albums) {
  const seen = new Map();
  for (const album of albums) {
    const key = slugKey(album.slug);
    const other = seen.get(key);
    if (other) {
      throw new AlbumError(
        `兩本相簿的網址名稱都是「${album.slug}」，請改掉其中一個資料夾名稱：albums/${other.folder}、albums/${album.folder}`,
      );
    }
    seen.set(key, album);
  }
}

function sortKey(date) {
  return date.length === 7 ? `${date}-01` : date;
}

/**
 * Returns a new array of albums ordered newest first. A month-only date sorts
 * as the first day of that month; equal dates fall back to folder name ascending.
 */
export function sortAlbums(albums) {
  return [...albums].sort((a, b) => {
    const ka = sortKey(a.date);
    const kb = sortKey(b.date);
    if (ka !== kb) return ka < kb ? 1 : -1;
    return a.folder < b.folder ? -1 : a.folder > b.folder ? 1 : 0;
  });
}

function readTextField(data, key, file) {
  const value = data[key];
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') {
    throw new AlbumError(`album.yaml 的 ${key} 必須是一段文字：${file}`);
  }
  return value.trim() || undefined;
}

/**
 * Reads album.yaml text (null when the file is absent) into
 * { title, description?, category }, where category is the category slug.
 * The title falls back to the slug. album.yaml and its `category` are required.
 * All scalars are read as text, so `title: 2026` stays the text "2026".
 */
export function parseAlbumMeta(text, { slug, file, folder }) {
  if (text === null || text === undefined) {
    throw new AlbumError(
      `相簿資料夾裡需要 album.yaml，並寫上 category（可以用：${categoryNamesText()}）：albums/${folder}`,
    );
  }
  let data;
  // An empty or comment-only file has no keys (js-yaml rejects an empty document).
  const hasContent = text.replace(/#.*$/gm, '').trim() !== '';
  if (hasContent) {
    try {
      data = load(text, { schema: FAILSAFE_SCHEMA });
    } catch (error) {
      throw new AlbumError(`album.yaml 格式錯誤，不是合法的 YAML：${file}\n${error.message}`);
    }
  }
  if (data === undefined || data === null) data = {};
  if (typeof data !== 'object' || Array.isArray(data)) {
    throw new AlbumError(`album.yaml 必須是「title: …」「category: …」這樣的設定：${file}`);
  }
  const title = readTextField(data, 'title', file) ?? slug;
  const description = readTextField(data, 'description', file);
  const categoryName = readTextField(data, 'category', file);
  const category = categoryName === undefined ? undefined : categoryByName(categoryName);
  if (!category) {
    const problem = categoryName === undefined ? '沒有寫 category' : `category「${categoryName}」不是可用的分類`;
    throw new AlbumError(`album.yaml ${problem}，可以用：${categoryNamesText()}：${file}`);
  }
  const meta = { title };
  if (description !== undefined) meta.description = description;
  meta.category = category.slug;
  return meta;
}

const PHOTO_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const naturalOrder = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

function extensionOf(name) {
  const dot = name.lastIndexOf('.');
  return dot <= 0 ? '' : name.slice(dot).toLowerCase();
}

/**
 * Keeps photo files (.jpg/.jpeg/.png/.webp, any case) and orders them by
 * natural filename order. Hidden files such as macOS `._` copies are skipped.
 */
export function listPhotos(names) {
  return names
    .filter((name) => !name.startsWith('.') && PHOTO_EXTENSIONS.has(extensionOf(name)))
    .sort((a, b) => naturalOrder.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0));
}

/** The cover is `cover.jpg` (any case) when present, else the first photo. */
export function pickCover(photoNames) {
  return photoNames.find((name) => name.toLowerCase() === 'cover.jpg') ?? photoNames[0];
}

/**
 * Reads every album folder under `root` into ordered album data:
 * { folder, slug, title, description?, category, date, cover, photos }, where cover and
 * each photo are { name, file } with `file` an absolute path.
 * Folders with no photos are skipped with a warning; naming problems throw AlbumError.
 */
export function scanAlbums(root, { warn = console.warn } = {}) {
  if (!existsSync(root)) return [];
  const albums = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const folder = entry.name;
    const { slug, date } = parseAlbumFolderName(folder);
    const dir = join(root, folder);
    const names = readdirSync(dir);
    const photoNames = listPhotos(names);
    if (photoNames.length === 0) {
      warn(`相簿資料夾裡沒有照片，已略過：albums/${folder}`);
      continue;
    }
    const metaName = names.find((name) => name === 'album.yaml');
    const metaFile = join(dir, 'album.yaml');
    const meta = parseAlbumMeta(metaName ? readFileSync(metaFile, 'utf8') : null, {
      slug,
      file: `albums/${folder}/album.yaml`,
      folder,
    });
    const photos = photoNames.map((name) => ({ name, file: join(dir, name) }));
    const coverName = pickCover(photoNames);
    albums.push({
      folder,
      slug,
      date,
      ...meta,
      cover: photos.find((photo) => photo.name === coverName),
      photos,
    });
  }
  assertUniqueSlugs(albums);
  return sortAlbums(albums);
}
