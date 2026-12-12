/**
 * Keyboard navigation in the viewer. Given a key event and the page's links
 * ({ prev, next, album }, each a URL or null), returns the URL to open or null.
 * Keys combined with a modifier are left to the browser (e.g. Cmd+Left = back).
 */
export function targetForKey(event, links) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null;
  switch (event.key) {
    case 'ArrowLeft':
      return links.prev ?? null;
    case 'ArrowRight':
      return links.next ?? null;
    case 'Escape':
      return links.album ?? null;
    default:
      return null;
  }
}
