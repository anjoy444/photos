/**
 * The site's fixed categories, in home page and menu order. An album picks one
 * with `category: <name>` in its album.yaml; visitors see the label, and pages
 * use the slug in URLs.
 */
export const CATEGORIES = Object.freeze([
  Object.freeze({ name: '商業拍攝', label: '商業拍攝｜WORK', slug: 'commercial' }),
  Object.freeze({ name: '活動紀錄', label: '活動紀錄｜EVENT', slug: 'events' }),
  Object.freeze({ name: '婚紗', label: '婚紗｜WEDDING', slug: 'wedding' }),
  Object.freeze({ name: '人像', label: '人像｜PORTRAIT', slug: 'portrait' }),
]);

/** The category whose display name is `name`, or undefined. */
export function categoryByName(name) {
  return CATEGORIES.find((category) => category.name === name);
}

/** Accepted `category` values, for error messages. */
export function categoryNamesText() {
  return CATEGORIES.map((category) => `「${category.name}」`).join('、');
}

/**
 * Groups ordered albums (each with a `category` slug) into every category in
 * category order: [{ name, label, slug, albums }]. Album order is kept, so each
 * group's first album is its newest.
 */
export function groupByCategory(albums) {
  return CATEGORIES.map((category) => ({
    ...category,
    albums: albums.filter((album) => album.category === category.slug),
  }));
}

/** Most albums listed under 其他作品 on an album page. */
export const OTHER_ALBUMS_LIMIT = 8;

/**
 * The other albums of the current album's category, keeping album order
 * (newest first), without the current album, at most OTHER_ALBUMS_LIMIT.
 * `albums` are the albums of that category.
 */
export function otherAlbums(albums, current) {
  return albums.filter((album) => album !== current).slice(0, OTHER_ALBUMS_LIMIT);
}
