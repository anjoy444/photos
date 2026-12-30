import { describe, it, expect } from 'vitest';
import { menuItems } from '../src/lib/menu.js';
import { groupByCategory } from '../src/lib/categories.js';

const profile = (extra = {}) => ({ name: '攝影作品集', ...extra });

describe('menuItems', () => {
  // spectra-scenario: gallery-navigation / Menu contents
  it('lists the name, categories with albums in category order, then 關於', () => {
    const groups = groupByCategory([
      { slug: 'lin-wedding', category: 'wedding' },
      { slug: 'still-life', category: 'commercial' },
    ]);
    const items = menuItems(groups, profile({ about: ['第一段'] }));
    expect(items.map((item) => [item.label, item.segments])).toEqual([
      ['攝影作品集', []],
      ['商業拍攝｜WORK', ['commercial']],
      ['婚紗｜WEDDING', ['wedding']],
      ['關於｜ABOUT', ['about']],
    ]);
  });

  // spectra-scenario: gallery-navigation / No about text
  it('has no 關於 link when the profile has no about text', () => {
    const groups = groupByCategory([{ slug: 'still-life', category: 'commercial' }]);
    expect(menuItems(groups, profile()).map((item) => item.label)).toEqual(['攝影作品集', '商業拍攝｜WORK']);
  });

  // spectra-scenario: gallery-navigation / Current page on each kind of page
  // spectra-scenario: gallery-navigation / Current page on each kind of page / current page examples
  it.each([
    ['events', '活動紀錄｜EVENT'],
    ['about', '關於｜ABOUT'],
    [undefined, null],
  ])('with current section %s marks %s', (section, marked) => {
    const groups = groupByCategory([
      { slug: 'still-life', category: 'commercial' },
      { slug: 'kyoto', category: 'events' },
    ]);
    const items = menuItems(groups, profile({ about: ['第一段'] }), section);
    expect(items.filter((item) => item.current).map((item) => item.label)).toEqual(marked ? [marked] : []);
  });
});
