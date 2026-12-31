import { describe, it, expect } from 'vitest';
import {
  parseAlbumFolderName,
  assertUniqueSlugs,
  sortAlbums,
  parseAlbumMeta,
  AlbumError,
} from '../src/lib/albums.js';

describe('parseAlbumFolderName', () => {
  // spectra-scenario: album-library / Slug derived from folder name
  // spectra-scenario: album-library / Slug derived from folder name / folder names
  it.each([
    ['2026-10-kyoto', { slug: 'kyoto', date: '2026-10' }],
    ['2026-10-05-taitung-coast', { slug: 'taitung-coast', date: '2026-10-05' }],
  ])('derives slug and date from %s', (name, expected) => {
    expect(parseAlbumFolderName(name)).toEqual(expected);
  });

  // spectra-scenario: album-library / Slug derived from folder name
  // spectra-scenario: album-library / Slug derived from folder name / folder names
  it.each(['kyoto', '2026-13-kyoto'])('fails naming the folder for %s', (name) => {
    expect(() => parseAlbumFolderName(name)).toThrow(AlbumError);
    expect(() => parseAlbumFolderName(name)).toThrow(name);
  });

  it.each(['2026-02-30-snow', '2026-00-kyoto', '2026-10-', '2026-10'])(
    'rejects invalid date or empty name: %s',
    (name) => {
      expect(() => parseAlbumFolderName(name)).toThrow(AlbumError);
    },
  );
});

describe('reserved album slugs', () => {
  // spectra-scenario: album-library / Album slug collides with a page
  // spectra-scenario: album-library / Album slug collides with a page / reserved slugs
  it.each(['2026-05-wedding', '2026-05-About', '2026-05-commercial', '2026-05-EVENTS', '2026-05-Portrait'])(
    'fails naming the folder %s',
    (name) => {
      expect(() => parseAlbumFolderName(name)).toThrow(AlbumError);
      expect(() => parseAlbumFolderName(name)).toThrow(`albums/${name}`);
    },
  );

  // spectra-scenario: album-library / Album slug collides with a page / reserved slugs
  it('accepts a slug that only starts with a reserved word', () => {
    expect(parseAlbumFolderName('2026-05-wedding-lin')).toEqual({ slug: 'wedding-lin', date: '2026-05' });
  });
});

describe('assertUniqueSlugs', () => {
  // spectra-scenario: album-library / Duplicate slug
  it('fails naming both folders when two folders share a slug', () => {
    const albums = [
      { folder: '2025-03-kyoto', slug: 'kyoto' },
      { folder: '2026-10-kyoto', slug: 'kyoto' },
    ];
    expect(() => assertUniqueSlugs(albums)).toThrow(AlbumError);
    expect(() => assertUniqueSlugs(albums)).toThrow(/2025-03-kyoto.*2026-10-kyoto/);
  });

  // spectra-scenario: album-library / Slugs differing only in letter case
  it('treats slugs differing only in letter case as duplicates', () => {
    const albums = [
      { folder: '2025-04-kyoto', slug: 'kyoto' },
      { folder: '2026-10-Kyoto', slug: 'Kyoto' },
    ];
    expect(() => assertUniqueSlugs(albums)).toThrow(/2025-04-kyoto.*2026-10-Kyoto/);
  });

  it('treats composed and decomposed Unicode slugs as duplicates', () => {
    const albums = [
      { folder: '2025-04-caf\u00e9', slug: 'caf\u00e9' },
      { folder: '2026-10-cafe\u0301', slug: 'cafe\u0301' },
    ];
    expect(() => assertUniqueSlugs(albums)).toThrow(AlbumError);
  });

  it('accepts distinct slugs', () => {
    expect(() =>
      assertUniqueSlugs([
        { folder: '2025-03-kyoto', slug: 'kyoto' },
        { folder: '2026-10-street', slug: 'street' },
      ]),
    ).not.toThrow();
  });
});

describe('sortAlbums', () => {
  // spectra-scenario: album-library / Mixed date precisions
  // spectra-scenario: album-library / Mixed date precisions / ordering
  it('orders newest first, month-only as first day, ties by folder name', () => {
    const folders = ['2025-06-street', '2026-10-kyoto', '2026-10-01-autumn', '2026-02-14-snow'];
    const albums = folders.map((folder) => ({ folder, ...parseAlbumFolderName(folder) }));
    expect(sortAlbums(albums).map((a) => a.folder)).toEqual([
      '2026-10-01-autumn',
      '2026-10-kyoto',
      '2026-02-14-snow',
      '2025-06-street',
    ]);
  });

  it('does not mutate its input', () => {
    const albums = [
      { folder: '2025-01-a', date: '2025-01' },
      { folder: '2026-01-b', date: '2026-01' },
    ];
    sortAlbums(albums);
    expect(albums[0].folder).toBe('2025-01-a');
  });
});

describe('parseAlbumMeta', () => {
  const ctx = { slug: 'kyoto', file: 'albums/2026-10-kyoto/album.yaml', folder: '2026-10-kyoto' };
  const ACCEPTED = ['商業拍攝', '活動紀錄', '婚紗', '人像'];

  // spectra-scenario: album-library / Title fallback
  it('falls back to the slug with no description when only the category is given', () => {
    expect(parseAlbumMeta('category: 婚紗\n', ctx)).toEqual({ title: 'kyoto', category: 'wedding' });
  });

  // spectra-scenario: album-library / Title fallback
  it('falls back to the slug when the file has no title', () => {
    expect(parseAlbumMeta('description: 只有說明\ncategory: 商業拍攝\n', ctx)).toEqual({
      title: 'kyoto',
      description: '只有說明',
      category: 'commercial',
    });
  });

  // spectra-scenario: album-library / Title and description given
  it('uses title, description and category from the file', () => {
    expect(
      parseAlbumMeta('title: 京都の秋\ndescription: 三天兩夜的紅葉\ncategory: 活動紀錄\n', ctx),
    ).toEqual({ title: '京都の秋', description: '三天兩夜的紅葉', category: 'events' });
  });

  // spectra-scenario: album-library / Invalid album.yaml
  it('fails naming the file when the YAML is invalid', () => {
    const bad = 'title: [unclosed\n';
    expect(() => parseAlbumMeta(bad, ctx)).toThrow(AlbumError);
    expect(() => parseAlbumMeta(bad, ctx)).toThrow(ctx.file);
  });

  it('fails naming the file when the YAML is not a set of keys', () => {
    expect(() => parseAlbumMeta('- a\n- b\n', ctx)).toThrow(ctx.file);
  });

  it('fails naming the file when title is not text', () => {
    expect(() => parseAlbumMeta('title:\n  a: 1\ncategory: 婚紗\n', ctx)).toThrow(ctx.file);
  });

  it('fails naming the file when category is not text', () => {
    expect(() => parseAlbumMeta('category:\n  - 婚紗\n', ctx)).toThrow(ctx.file);
  });

  // spectra-scenario: album-library / Missing or unknown category
  // spectra-scenario: album-library / Missing or unknown category / category validation
  it.each([
    ['no album.yaml', null, 'albums/2026-10-kyoto'],
    ['title only', 'title: 靜物\n', ctx.file],
    ['unknown category', 'category: 風景\n', ctx.file],
    ['the old name 婚禮', 'category: 婚禮\n', ctx.file],
    ['empty file', '', ctx.file],
    ['comment-only file', '# 之後再寫\n', ctx.file],
  ])('fails with %s, naming the folder or file and listing the accepted values', (_label, text, named) => {
    let error;
    try {
      parseAlbumMeta(text, ctx);
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(AlbumError);
    expect(error.message).toContain(named);
    for (const value of ACCEPTED) expect(error.message).toContain(value);
  });

  // spectra-scenario: album-library / Missing or unknown category / category validation
  it('trims whitespace around the category value', () => {
    expect(parseAlbumMeta('category: " 商業拍攝 "\n', ctx).category).toBe('commercial');
  });
});
