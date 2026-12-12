/** Longest edge, in pixels, of images shown in the full-screen viewer. */
export const VIEWER_EDGE = 2048;
/** Longest edge, in pixels, of grid and cover thumbnails. */
export const THUMB_EDGE = 800;

/**
 * Scales width × height so the longest edge is at most `max`, keeping the
 * aspect ratio. Images already within the limit are never enlarged.
 */
export function fitWithin(width, height, max) {
  const longest = Math.max(width, height);
  if (longest <= max) return { width, height };
  const scale = max / longest;
  return {
    width: width >= height ? max : Math.max(1, Math.round(width * scale)),
    height: height > width ? max : Math.max(1, Math.round(height * scale)),
  };
}
