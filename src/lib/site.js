import { existsSync, readFileSync } from 'node:fs';
import { load, FAILSAFE_SCHEMA } from 'js-yaml';

/**
 * Site profile: the public name, tagline, about text and contact details the
 * owner writes in site.yaml at the project root. Every problem is raised as a
 * SiteProfileError whose message names site.yaml.
 */

export class SiteProfileError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SiteProfileError';
  }
}

const FILE = 'site.yaml';
// Instagram usernames: letters, digits, periods and underscores, at most 30 characters.
const INSTAGRAM_HANDLE = /^[A-Za-z0-9._]{1,30}$/;
// A plain address: no spaces, quotes, angle brackets or URL parameters that could change the mailto link.
const EMAIL = /^[^\s@<>"'?&#/\\]+@[^\s@<>"'?&#/\\]+\.[^\s@<>"'?&#/\\]+$/;

function readText(data, key) {
  const value = data[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') {
    throw new SiteProfileError(`${FILE} 的 ${key} 必須是一段文字`);
  }
  return value.trim() || undefined;
}

/**
 * Parses site.yaml text into { name, tagline?, about?, instagram?, email? },
 * where about is a list of paragraphs and instagram is { handle, url }.
 * All scalars are read as text, so `name: 2026` stays the text "2026".
 */
export function parseSiteProfile(text) {
  let data;
  try {
    data = load(text, { schema: FAILSAFE_SCHEMA });
  } catch (error) {
    throw new SiteProfileError(`${FILE} 格式錯誤，不是合法的 YAML\n${error.message}`);
  }
  if (data === undefined || data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new SiteProfileError(`${FILE} 必須是「name: …」這樣的設定，而且一定要寫 name`);
  }
  const name = readText(data, 'name');
  if (name === undefined) {
    throw new SiteProfileError(`${FILE} 一定要寫 name（網站上顯示的名稱）`);
  }
  const profile = { name };

  const tagline = readText(data, 'tagline');
  if (tagline !== undefined) profile.tagline = tagline;

  const about = readText(data, 'about');
  if (about !== undefined) {
    profile.about = about
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);
  }

  const instagram = readText(data, 'instagram');
  if (instagram !== undefined) {
    const handle = instagram.replace(/^@/, '');
    if (!INSTAGRAM_HANDLE.test(handle)) {
      throw new SiteProfileError(`${FILE} 的 instagram 請只寫帳號名稱，例如 @yourname：${instagram}`);
    }
    profile.instagram = { handle, url: `https://www.instagram.com/${handle}/` };
  }

  const email = readText(data, 'email');
  if (email !== undefined) {
    if (!EMAIL.test(email)) {
      throw new SiteProfileError(`${FILE} 的 email 不是有效的 email 地址：${email}`);
    }
    profile.email = email;
  }
  return profile;
}

/** Reads and parses the site profile at `file`; a missing file fails naming site.yaml. */
export function readSiteProfile(file) {
  if (!existsSync(file)) {
    throw new SiteProfileError(`找不到 ${FILE}，請在專案根目錄建立它，至少寫上 name：${file}`);
  }
  return parseSiteProfile(readFileSync(file, 'utf8'));
}

/**
 * The site profile for the pages, read from the configured site.yaml
 * (SITE_FILE in tests). Re-read on every call, so `npm run dev` shows edits on refresh.
 */
export function loadSiteProfile() {
  return readSiteProfile(import.meta.env.SITE_FILE);
}
