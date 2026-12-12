/**
 * Builds an internal link under the site's base path, e.g.
 * joinBase('/portfolio/', 'kyoto', 2) → '/portfolio/kyoto/2/'.
 * Each segment is URL-encoded, so album names with spaces or CJK characters work.
 */
export function joinBase(base, ...segments) {
  const prefix = `/${String(base ?? '/').replace(/^\/+|\/+$/g, '')}`.replace(/^\/$/, '');
  const path = segments.map((s) => encodeURIComponent(String(s))).join('/');
  return path ? `${prefix}/${path}/` : `${prefix}/`;
}

/** Internal link under the configured Astro base path. */
export function link(...segments) {
  return joinBase(import.meta.env.BASE_URL, ...segments);
}
