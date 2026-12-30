/**
 * The site menu: the site name linking home, each category that has albums in
 * category order, then 關於｜ABOUT when the site profile has about text.
 * Each item is { label, segments, current }, where segments are passed to
 * link() and current marks the item for `section`: a category slug (category
 * and album pages) or 'about'. The home item is never marked.
 */
export function menuItems(groups, profile, section) {
  const items = [{ label: profile.name, segments: [], current: false }];
  for (const group of groups) {
    if (group.albums.length > 0) {
      items.push({ label: group.label, segments: [group.slug], current: group.slug === section });
    }
  }
  if (profile.about) items.push({ label: '關於｜ABOUT', segments: ['about'], current: section === 'about' });
  return items;
}
