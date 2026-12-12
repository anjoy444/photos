import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { checkOutput } from '../src/lib/check-output.js';
import { parse } from 'node-html-parser';
import { buildFixtureSite, listFiles, readPage } from './helpers/site.js';
import { createHash } from 'node:crypto';

const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.avif'];

let site;
beforeAll(async () => {
  site = await buildFixtureSite();
}, 180_000);
afterAll(() => site?.cleanup());

describe('site build from fixture albums', () => {
  it('builds successfully', () => {
    expect(site.status, site.output).toBe(0);
  });

  it('warns about the album folder with no photos', () => {
    expect(site.output).toContain('2026-01-empty');
  });
});

describe('GitHub Pages output', () => {
  // spectra-scenario: site-deployment / Built site contains .nojekyll
  it('contains .nojekyll next to index.html', () => {
    expect(existsSync(join(site.dist, 'index.html'))).toBe(true);
    expect(existsSync(join(site.dist, '.nojekyll'))).toBe(true);
  });
});

describe('published images', () => {
  async function dimensions() {
    const files = listFiles(site.dist, IMAGE_EXTENSIONS);
    return Promise.all(
      files.map(async (file) => {
        const meta = await sharp(file).metadata();
        return { file, size: `${meta.width}x${meta.height}`, meta };
      }),
    );
  }

  // spectra-scenario: photo-publishing / Large photo resized
  // spectra-scenario: photo-publishing / Large photo resized / resize results
  it('publishes viewer copies within 2048 px and thumbnails within 800 px', async () => {
    const sizes = new Set((await dimensions()).map((d) => d.size));
    for (const expected of ['2048x1365', '1365x2048', '800x533', '533x800', '640x480', '1600x1200', '800x600']) {
      expect(sizes, `missing ${expected}`).toContain(expected);
    }
  });

  // spectra-scenario: photo-publishing / Photo with GPS data
  it('publishes no image with EXIF, XMP or IPTC metadata', async () => {
    for (const { file, meta } of await dimensions()) {
      expect({ file, exif: !!meta.exif, xmp: !!meta.xmp, iptc: !!meta.iptc }).toEqual({
        file,
        exif: false,
        xmp: false,
        iptc: false,
      });
    }
  });

  // spectra-scenario: photo-publishing / Photo with GPS data
  it('writes no GPS coordinates into any page', () => {
    for (const page of listFiles(site.dist, ['.html'])) {
      const html = readFileSync(page, 'utf8');
      expect(html).not.toMatch(/25\.03|121\.55|GPSLatitude/);
    }
  });

  // spectra-scenario: photo-publishing / Large photo resized
  it('publishes only converted webp images, never an original file', () => {
    const images = listFiles(site.dist, IMAGE_EXTENSIONS);
    expect(images.length).toBeGreaterThan(0);
    for (const file of images) expect(file).toMatch(/\.webp$/);

    const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
    const originals = new Set(
      readdirSync(site.albumsDir, { recursive: true })
        .filter((name) => /\.(jpe?g|png|webp)$/i.test(name))
        .map((name) => hash(join(site.albumsDir, name))),
    );
    for (const file of listFiles(site.dist, IMAGE_EXTENSIONS)) {
      expect(originals.has(hash(file)), `${file} is a copy of an original`).toBe(false);
    }
  });

  // spectra-scenario: photo-publishing / Clean output
  it('passes the output check, so no original photo was copied', async () => {
    const { checked, problems } = await checkOutput(site.dist);
    expect(problems).toEqual([]);
    expect(checked).toBeGreaterThanOrEqual(7);
  });
});

describe('home page', () => {
  // spectra-scenario: gallery-navigation / Visitor opens the home page
  it('lists every album newest first, each linking to its album page', () => {
    const page = parse(readPage(site.dist, ''));
    const cards = page.querySelectorAll('a.album-card');
    expect(cards.map((a) => a.getAttribute('href'))).toEqual(['/kyoto/', '/street/']);
    expect(cards.map((a) => a.querySelector('.album-title').text.trim())).toEqual(['京都の秋', 'street']);
  });

  // spectra-scenario: gallery-navigation / Visitor opens the home page
  it('shows each album cover as a thumbnail', () => {
    const page = parse(readPage(site.dist, ''));
    const covers = page.querySelectorAll('a.album-card img');
    expect(covers.map((img) => `${img.getAttribute('width')}x${img.getAttribute('height')}`)).toEqual([
      '800x533',
      '800x600',
    ]);
    for (const img of covers) expect(img.getAttribute('src')).toMatch(/\.webp$/);
  });
});

describe('album page', () => {
  // spectra-scenario: gallery-navigation / Visitor opens an album
  it('shows the title, description and one thumbnail per photo in order', () => {
    const page = parse(readPage(site.dist, 'kyoto'));
    expect(page.querySelector('.album-heading').text.trim()).toBe('京都の秋');
    expect(page.querySelector('.album-description').text.trim()).toBe('三天兩夜的紅葉');
    const links = page.querySelectorAll('a.photo-link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/kyoto/1/', '/kyoto/2/', '/kyoto/3/']);
    expect(
      links.map((a) => {
        const img = a.querySelector('img');
        return `${img.getAttribute('width')}x${img.getAttribute('height')}`;
      }),
    ).toEqual(['800x533', '533x800', '640x480']);
  });

  // spectra-scenario: album-library / Title fallback
  it('shows no description when the album has none', () => {
    const page = parse(readPage(site.dist, 'street'));
    expect(page.querySelector('.album-heading').text.trim()).toBe('street');
    expect(page.querySelector('.album-description')).toBeNull();
    expect(page.querySelectorAll('a.photo-link')).toHaveLength(1);
  });
});

describe('viewer pages', () => {
  function viewer(path) {
    const page = parse(readPage(site.dist, path));
    const href = (selector) => page.querySelector(selector)?.getAttribute('href') ?? null;
    return {
      page,
      prev: href('a.viewer-prev'),
      next: href('a.viewer-next'),
      album: href('a.viewer-back'),
    };
  }

  // spectra-scenario: gallery-navigation / Previous and next links
  // spectra-scenario: gallery-navigation / Previous and next links / link presence in a 3-photo album
  it.each([
    ['kyoto/1', null, '/kyoto/2/'],
    ['kyoto/2', '/kyoto/1/', '/kyoto/3/'],
    ['kyoto/3', '/kyoto/2/', null],
  ])('%s has previous %s and next %s', (path, prev, next) => {
    const v = viewer(path);
    expect({ prev: v.prev, next: v.next, album: v.album }).toEqual({ prev, next, album: '/kyoto/' });
  });

  // spectra-scenario: gallery-navigation / JavaScript disabled
  it('uses plain links, so navigation works without JavaScript', () => {
    const { page } = viewer('kyoto/2');
    const next = page.querySelector('a.viewer-next');
    expect(next.tagName).toBe('A');
    expect(next.getAttribute('onclick')).toBeUndefined();
  });

  it('gives the keyboard script the same targets as the links', () => {
    const data = (path) => {
      const el = viewer(path).page.querySelector('.viewer');
      return {
        prev: el.getAttribute('data-prev') ?? null,
        next: el.getAttribute('data-next') ?? null,
        album: el.getAttribute('data-album') ?? null,
      };
    };
    expect(data('kyoto/2')).toEqual({ prev: '/kyoto/1/', next: '/kyoto/3/', album: '/kyoto/' });
    expect(data('kyoto/3')).toEqual({ prev: '/kyoto/2/', next: null, album: '/kyoto/' });
    expect(data('kyoto/1')).toEqual({ prev: null, next: '/kyoto/2/', album: '/kyoto/' });
  });

  it('shows the viewer copy of the photo', () => {
    const img = viewer('kyoto/1').page.querySelector('.viewer-photo img');
    expect(`${img.getAttribute('width')}x${img.getAttribute('height')}`).toBe('2048x1365');
  });

  // spectra-scenario: photo-publishing / Formatting camera settings
  // spectra-scenario: photo-publishing / Formatting camera settings / value formats
  it('shows the camera settings read from the original', () => {
    const items = viewer('kyoto/1').page.querySelectorAll('.camera-settings li');
    expect(items.map((li) => li.text.trim())).toEqual([
      'SONY ILCE-7M4',
      'FE 35mm F1.8',
      'f/2.8',
      '1/250s',
      'ISO 400',
    ]);
  });

  // spectra-scenario: photo-publishing / No metadata
  it('shows no camera settings and no label for a photo without EXIF', () => {
    expect(viewer('kyoto/3').page.querySelector('.camera-settings')).toBeNull();
  });
});

describe('site built under a sub-path', () => {
  let sub;
  beforeAll(async () => {
    sub = await buildFixtureSite({ base: '/portfolio' });
  }, 180_000);
  afterAll(() => sub?.cleanup());

  // spectra-scenario: gallery-navigation / Sub-path deployment
  it('prefixes every internal link with the base path', () => {
    expect(sub.status, sub.output).toBe(0);
    const home = parse(readPage(sub.dist, ''));
    expect(home.querySelectorAll('a.album-card').map((a) => a.getAttribute('href'))).toEqual([
      '/portfolio/kyoto/',
      '/portfolio/street/',
    ]);
    expect(home.querySelector('.site-header a').getAttribute('href')).toBe('/portfolio/');
    const album = parse(readPage(sub.dist, 'kyoto'));
    expect(album.querySelectorAll('a.photo-link')[1].getAttribute('href')).toBe('/portfolio/kyoto/2/');
    const v = parse(readPage(sub.dist, 'kyoto/1'));
    expect(v.querySelector('a.viewer-next').getAttribute('href')).toBe('/portfolio/kyoto/2/');
    expect(v.querySelector('a.viewer-back').getAttribute('href')).toBe('/portfolio/kyoto/');
  });

  it('serves images from under the base path', () => {
    const home = parse(readPage(sub.dist, ''));
    for (const img of home.querySelectorAll('img')) {
      expect(img.getAttribute('src')).toMatch(/^\/portfolio\//);
    }
  });
});

describe('site built with the project configuration', () => {
  let own;
  beforeAll(async () => {
    own = await buildFixtureSite({ base: null });
  }, 180_000);
  afterAll(() => own?.cleanup());

  // spectra-scenario: site-deployment / Built with the project configuration
  // spectra-scenario: site-deployment / Built with the project configuration / kyoto album links
  it('serves every link and image under /photos/', () => {
    expect(own.status, own.output).toBe(0);
    const home = parse(readPage(own.dist, ''));
    expect(home.querySelectorAll('a.album-card').map((a) => a.getAttribute('href'))).toEqual([
      '/photos/kyoto/',
      '/photos/street/',
    ]);
    for (const img of home.querySelectorAll('img')) {
      expect(img.getAttribute('src')).toMatch(/^\/photos\//);
    }
    const v = parse(readPage(own.dist, 'kyoto/2'));
    expect(v.querySelector('a.viewer-back').getAttribute('href')).toBe('/photos/kyoto/');
  });
});
