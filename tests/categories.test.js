import { describe, it, expect } from 'vitest';
import { CATEGORIES, groupByCategory, otherAlbums } from '../src/lib/categories.js';

describe('CATEGORIES', () => {
  // spectra-scenario: album-library / Category labels
  it('defines the four categories in menu order with value, label and slug', () => {
    expect(CATEGORIES.map((c) => [c.name, c.label, c.slug])).toEqual([
      ['商業拍攝', '商業拍攝｜WORK', 'commercial'],
      ['活動紀錄', '活動紀錄｜EVENT', 'events'],
      ['婚紗', '婚紗｜WEDDING', 'wedding'],
      ['人像', '人像｜PORTRAIT', 'portrait'],
    ]);
  });
});

describe('groupByCategory', () => {
  // spectra-scenario: album-library / Albums grouped by category
  it('groups albums by category in category order, keeping album order', () => {
    const albums = [
      { slug: 'still-life', category: 'commercial' },
      { slug: 'kyoto', category: 'events' },
      { slug: 'street', category: 'events' },
    ];
    // The albums come already ordered newest first: 2026-11-still-life, 2026-10-kyoto, 2025-06-street.
    const groups = groupByCategory(albums);
    expect(groups.map((g) => [g.slug, g.albums.map((a) => a.slug)])).toEqual([
      ['commercial', ['still-life']],
      ['events', ['kyoto', 'street']],
      ['wedding', []],
      ['portrait', []],
    ]);
  });
});

describe('otherAlbums', () => {
  const albumsOf = (count) =>
    Array.from({ length: count }, (_, i) => ({ slug: `a${i + 1}`, category: 'events' }));

  // spectra-scenario: gallery-navigation / Only album in its category / other albums list size
  it.each([
    [1, []],
    [3, ['a2', 'a3']],
    [10, ['a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9']],
  ])('with %i albums in the category lists %j', (count, expected) => {
    // The albums are ordered newest first and the current album is the newest (a1).
    const albums = albumsOf(count);
    expect(otherAlbums(albums, albums[0]).map((a) => a.slug)).toEqual(expected);
  });

  it('leaves out the current album wherever it sits', () => {
    const albums = albumsOf(3);
    expect(otherAlbums(albums, albums[1]).map((a) => a.slug)).toEqual(['a1', 'a3']);
  });
});
