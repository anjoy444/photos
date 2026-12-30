import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';
import { listPhotos, pickCover, scanAlbums, AlbumError } from '../src/lib/albums.js';

describe('listPhotos', () => {
  // spectra-scenario: album-library / Natural filename order
  // spectra-scenario: album-library / Natural filename order / natural order and filtering
  it('keeps photo extensions case-insensitively and orders by natural filename', () => {
    expect(listPhotos(['10.jpg', '2.JPG', '1.png', 'notes.txt', 'album.yaml'])).toEqual([
      '1.png',
      '2.JPG',
      '10.jpg',
    ]);
  });

  it('accepts .jpeg and .webp and skips hidden files', () => {
    expect(listPhotos(['b.webp', 'a.JPEG', '._a.jpg', '.DS_Store'])).toEqual(['a.JPEG', 'b.webp']);
  });
});

describe('pickCover', () => {
  // spectra-scenario: album-library / Explicit cover
  it('uses cover.jpg case-insensitively', () => {
    expect(pickCover(['01.jpg', '02.jpg', 'Cover.JPG'])).toBe('Cover.JPG');
  });

  // spectra-scenario: album-library / Default cover
  it('falls back to the first photo', () => {
    expect(pickCover(['01.jpg', '02.jpg'])).toBe('01.jpg');
  });
});

describe('scanAlbums', () => {
  let root;
  const warnings = [];
  const warn = (message) => warnings.push(message);

  function album(folder, files) {
    mkdirSync(join(root, folder));
    for (const [name, content] of Object.entries(files)) {
      writeFileSync(join(root, folder, name), content);
    }
  }

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'albums-'));
    warnings.length = 0;
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  // spectra-scenario: album-library / Explicit cover
  it('builds ordered albums with cover, title and photos', () => {
    album('2025-06-street', { 'a.jpg': '', 'album.yaml': 'category: 婚禮\n' });
    album('2026-10-kyoto', {
      '02.jpg': '',
      '01.jpg': '',
      'Cover.JPG': '',
      'album.yaml': 'title: 京都の秋\ncategory: 活動紀錄\n',
    });
    writeFileSync(join(root, '.gitkeep'), '');

    const albums = scanAlbums(root, { warn });
    expect(albums.map((a) => a.slug)).toEqual(['kyoto', 'street']);
    const kyoto = albums[0];
    expect(kyoto.title).toBe('京都の秋');
    expect(kyoto.date).toBe('2026-10');
    expect(kyoto.photos.map((p) => basename(p.file))).toEqual(['01.jpg', '02.jpg', 'Cover.JPG']);
    expect(basename(kyoto.cover.file)).toBe('Cover.JPG');
    expect(kyoto.category).toBe('events');
    expect(albums[1].title).toBe('street');
    expect(albums[1].category).toBe('wedding');
    expect(warnings).toEqual([]);
  });

  // spectra-scenario: album-library / Missing or unknown category
  // spectra-scenario: album-library / Missing or unknown category / category validation
  it('fails naming the folder when an album with photos has no album.yaml', () => {
    album('2026-11-still-life', { '1.jpg': '' });
    expect(() => scanAlbums(root, { warn })).toThrow(AlbumError);
    expect(() => scanAlbums(root, { warn })).toThrow('albums/2026-11-still-life');
  });

  // spectra-scenario: album-library / Missing or unknown category / category validation
  it('skips a folder with no photos and no album.yaml with only a warning', () => {
    album('2026-01-empty', { 'notes.txt': 'x' });
    expect(scanAlbums(root, { warn })).toEqual([]);
    expect(warnings).toHaveLength(1);
  });

  // spectra-scenario: album-library / Empty album folder
  it('skips an album folder with no photos and warns naming it', () => {
    album('2026-01-empty', { 'notes.txt': 'x' });
    album('2026-02-full', { '1.jpg': '', 'album.yaml': 'category: 婚禮\n' });
    const albums = scanAlbums(root, { warn });
    expect(albums.map((a) => a.slug)).toEqual(['full']);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('2026-01-empty');
  });

  // spectra-scenario: album-library / Duplicate slug
  it('fails on duplicate slugs across folders', () => {
    album('2025-03-kyoto', { '1.jpg': '', 'album.yaml': 'category: 婚禮\n' });
    album('2026-10-kyoto', { '1.jpg': '', 'album.yaml': 'category: 婚禮\n' });
    expect(() => scanAlbums(root, { warn })).toThrow(AlbumError);
  });

  it('fails naming a folder without a date prefix', () => {
    album('kyoto', { '1.jpg': '' });
    expect(() => scanAlbums(root, { warn })).toThrow('kyoto');
  });

  it('returns no albums when the albums folder does not exist', () => {
    expect(scanAlbums(join(root, 'missing'), { warn })).toEqual([]);
  });
});
