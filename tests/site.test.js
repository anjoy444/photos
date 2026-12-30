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
  it('publishes large copies within 2048 px and thumbnails within 800 px', async () => {
    const sizes = new Set((await dimensions()).map((d) => d.size));
    for (const expected of ['2048x1365', '1365x2048', '800x533', '533x800', '640x480', '1600x1200', '800x600']) {
      expect(sizes, `missing ${expected}`).toContain(expected);
    }
  });

  // spectra-scenario: photo-publishing / Large photo resized
  // spectra-scenario: photo-publishing / Large photo resized / resize results
  it('uses large copies on album pages and thumbnails on category pages and the other-albums list', () => {
    const size = (img) => `${img.getAttribute('width')}x${img.getAttribute('height')}`;
    const page = (path) => parse(readPage(site.dist, path));
    // Originals: kyoto 6000×4000, 4000×6000, 640×480; street 1600×1200.
    expect(page('kyoto').querySelectorAll('.album-photos img').map(size)).toEqual(['2048x1365', '1365x2048', '640x480']);
    expect(page('street').querySelectorAll('.album-photos img').map(size)).toEqual(['1600x1200']);
    expect(page('events').querySelectorAll('a.album-card img').map(size)).toEqual(['800x533', '800x600']);
    expect(page('kyoto').querySelectorAll('.other-albums img').map(size)).toEqual(['800x600']);
    expect(page('street').querySelectorAll('.other-albums img').map(size)).toEqual(['800x533']);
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

describe('site menu', () => {
  const menu = (dist, path) =>
    parse(readPage(dist, path))
      .querySelectorAll('.site-header a')
      .map((a) => [a.text.trim(), a.getAttribute('href')]);

  // spectra-scenario: gallery-navigation / Menu contents
  it('shows the name, the categories with albums and 關於 on every page but the home page', () => {
    const expected = [
      ['測試攝影', '/'],
      ['商業拍攝｜WORK', '/commercial/'],
      ['活動紀錄｜EVENT', '/events/'],
      ['關於｜ABOUT', '/about/'],
    ];
    for (const path of ['events', 'kyoto', 'about']) expect(menu(site.dist, path)).toEqual(expected);
  });

  // spectra-scenario: gallery-navigation / Home page has no menu
  it('shows only the name at the top of the home page and no link to the about page', () => {
    expect(menu(site.dist, '')).toEqual([['測試攝影', '/']]);
    const home = parse(readPage(site.dist, ''));
    expect(home.querySelectorAll('a').map((a) => a.getAttribute('href'))).not.toContain('/about/');
    const main = home.querySelector('main');
    expect(main.childNodes.filter((n) => n.nodeType === 1).pop().classList.contains('follow-block')).toBe(true);
  });

  // spectra-scenario: gallery-navigation / Current page on each kind of page
  // spectra-scenario: gallery-navigation / Current page on each kind of page / current page examples
  it.each([
    ['events', ['活動紀錄｜EVENT']],
    ['kyoto', ['活動紀錄｜EVENT']],
    ['about', ['關於｜ABOUT']],
    ['', []],
  ])('marks the current page on /%s/', (path, marked) => {
    const current = parse(readPage(site.dist, path))
      .querySelectorAll('.site-header a[aria-current="page"]')
      .map((a) => a.text.trim());
    expect(current).toEqual(marked);
  });

  // spectra-scenario: gallery-navigation / Follow block with Instagram and email
  it.each([[''], ['events'], ['kyoto']])('shows the follow block with the handle and icon links at the bottom of /%s/', (path) => {
    const page = parse(readPage(site.dist, path));
    const children = page.querySelector('main').childNodes.filter((n) => n.nodeType === 1);
    // On album pages only the back-to-top link follows the block.
    if (children.at(-1).classList.contains('back-to-top-wrap')) children.pop();
    const block = children.at(-1);
    expect(block.classList.contains('follow-block')).toBe(true);
    expect(block.querySelector('.follow-label').text.trim()).toBe('FOLLOW ME ON INSTAGRAM');
    const links = block.querySelectorAll('a').map((a) => [
      a.text.trim(),
      a.getAttribute('aria-label') ?? null,
      a.getAttribute('href'),
    ]);
    expect(links).toEqual([
      ['TEST.PHOTO', null, 'https://www.instagram.com/test.photo/'],
      ['', 'Instagram', 'https://www.instagram.com/test.photo/'],
      ['', 'Email', 'mailto:me@example.com'],
    ]);
    expect(block.querySelectorAll('a svg')).toHaveLength(2);
  });

  it('puts the follow block after the other albums on an album page', () => {
    const classes = parse(readPage(site.dist, 'kyoto')).querySelector('main').childNodes
      .filter((n) => n.nodeType === 1)
      .map((n) => n.classList.value[0]);
    expect(classes.slice(-3)).toEqual(['other-albums', 'follow-block', 'back-to-top-wrap']);
  });

  it('shows no follow block on the about page', () => {
    expect(parse(readPage(site.dist, 'about')).querySelector('.follow-block')).toBeNull();
  });

  it('labels the about page 關於｜ABOUT in its heading and browser title', () => {
    const page = parse(readPage(site.dist, 'about'));
    expect(page.querySelector('.about-heading').text.trim()).toBe('關於｜ABOUT');
    expect(page.querySelector('title').text).toBe('關於｜ABOUT｜測試攝影');
  });

  it.each([
    ['events', true],
    ['kyoto', true],
    ['', false],
    ['about', true],
  ])('uses the left sidebar layout on /%s/: %s', (path, sidebar) => {
    const body = parse(readPage(site.dist, path)).querySelector('body');
    expect(body.classList.contains('layout-sidebar')).toBe(sidebar);
  });

  it('uses the site name in the browser title', () => {
    expect(parse(readPage(site.dist, 'kyoto')).querySelector('title').text).toBe('京都の秋｜測試攝影');
  });

  it('uses only the category name as the browser title of a category page', () => {
    expect(parse(readPage(site.dist, 'events')).querySelector('title').text).toBe('活動紀錄｜EVENT');
  });
});

describe('home page', () => {
  const home = () => parse(readPage(site.dist, ''));

  // spectra-scenario: gallery-navigation / Visitor opens the home page
  it('shows the name, the tagline and one entrance per category with albums', () => {
    const page = home();
    expect(page.querySelector('.site-header .site-title').text.trim()).toBe('測試攝影');
    expect(page.querySelector('.home-tagline').text.trim()).toBe('台北攝影師');
    const entrances = page.querySelectorAll('a.category-entrance');
    expect(entrances.map((a) => [a.querySelector('.category-name').text.trim(), a.getAttribute('href')])).toEqual([
      ['商業拍攝｜WORK', '/commercial/'],
      ['活動紀錄｜EVENT', '/events/'],
    ]);
  });

  // spectra-scenario: gallery-navigation / Entrance image
  it("shows the large copy of each category's newest album cover", () => {
    const sizes = home()
      .querySelectorAll('a.category-entrance img')
      .map((img) => `${img.getAttribute('width')}x${img.getAttribute('height')}`);
    // products/p.jpg is 1200×800 (kept as is); kyoto/01.jpg is 6000×4000 (large copy 2048×1365).
    expect(sizes).toEqual(['1200x800', '2048x1365']);
  });
});

describe('category pages', () => {
  // spectra-scenario: gallery-navigation / Visitor opens a category
  it('lists the albums of the category newest first with title and year', () => {
    const page = parse(readPage(site.dist, 'events'));
    expect(page.querySelector('.category-heading').text.trim()).toBe('活動紀錄｜EVENT');
    const cards = page.querySelectorAll('a.album-card');
    expect(
      cards.map((a) => [a.querySelector('.album-title').text.trim(), a.querySelector('.album-year').text.trim(), a.getAttribute('href')]),
    ).toEqual([
      ['京都の秋', '2026', '/kyoto/'],
      ['street', '2025', '/street/'],
    ]);
  });

  // spectra-scenario: gallery-navigation / Visitor opens a category
  it('shows each album cover as a thumbnail', () => {
    const sizes = parse(readPage(site.dist, 'events'))
      .querySelectorAll('a.album-card img')
      .map((img) => `${img.getAttribute('width')}x${img.getAttribute('height')}`);
    expect(sizes).toEqual(['800x533', '800x600']);
  });

  // spectra-scenario: gallery-navigation / Empty category
  it('builds no page for a category without albums', () => {
    expect(existsSync(join(site.dist, 'wedding'))).toBe(false);
    expect(existsSync(join(site.dist, 'commercial', 'index.html'))).toBe(true);
  });
});

describe('album page', () => {
  const album = (path) => parse(readPage(site.dist, path));

  // spectra-scenario: gallery-navigation / Visitor opens an album
  it('stacks the large copy of every photo in order after the title and description', () => {
    const page = album('kyoto');
    expect(page.querySelector('.album-heading').text.trim()).toBe('京都の秋');
    expect(page.querySelector('.album-description').text.trim()).toBe('三天兩夜的紅葉');
    const photos = page.querySelectorAll('.album-photos img');
    expect(photos.map((img) => img.getAttribute('alt'))).toEqual([
      '京都の秋 第 1 張',
      '京都の秋 第 2 張',
      '京都の秋 第 3 張',
    ]);
    expect(photos.map((img) => `${img.getAttribute('width')}x${img.getAttribute('height')}`)).toEqual([
      '2048x1365',
      '1365x2048',
      '640x480',
    ]);
  });

  // spectra-scenario: gallery-navigation / Visitor opens an album
  it('lists the other albums of the category, then a 回到頂端 link', () => {
    const page = album('kyoto');
    expect(page.querySelectorAll('.other-albums a.album-card').map((a) => a.getAttribute('href'))).toEqual(['/street/']);
    const top = page.querySelector('a.back-to-top');
    expect(top.getAttribute('href')).toBe('#top');
    expect(page.querySelector('#top')).not.toBeNull();
  });

  // spectra-scenario: gallery-navigation / Visitor opens an album
  it('links to no per-photo page, and none is built', () => {
    const hrefs = album('kyoto').querySelectorAll('a').map((a) => a.getAttribute('href'));
    expect(hrefs.filter((href) => /\/kyoto\/\d+\/$/.test(href))).toEqual([]);
    expect(existsSync(join(site.dist, 'kyoto', '1'))).toBe(false);
  });

  // spectra-scenario: gallery-navigation / Only album in its category
  it('shows no list of other albums for the only album in its category', () => {
    expect(album('products').querySelector('.other-albums')).toBeNull();
  });

  // spectra-scenario: album-library / Title fallback
  it('shows no description when the album has none', () => {
    const page = album('street');
    expect(page.querySelector('.album-heading').text.trim()).toBe('street');
    expect(page.querySelector('.album-description')).toBeNull();
    expect(page.querySelectorAll('.album-photos img')).toHaveLength(1);
  });
});

describe('about page', () => {
  // spectra-scenario: gallery-navigation / Full profile
  it('shows the about paragraphs, the Instagram link and the email link', () => {
    const page = parse(readPage(site.dist, 'about'));
    expect(page.querySelectorAll('.about-text p').map((p) => p.text.trim())).toEqual(['第一段', '第二段']);
    expect(page.querySelector('a.contact-instagram').getAttribute('href')).toBe('https://www.instagram.com/test.photo/');
    expect(page.querySelector('a.contact-email').getAttribute('href')).toBe('mailto:me@example.com');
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
    expect(home.querySelectorAll('a.category-entrance').map((a) => a.getAttribute('href'))).toEqual([
      '/portfolio/commercial/',
      '/portfolio/events/',
    ]);
    expect(home.querySelector('.site-header a').getAttribute('href')).toBe('/portfolio/');
    const events = parse(readPage(sub.dist, 'events'));
    expect(events.querySelectorAll('a.album-card').map((a) => a.getAttribute('href'))[0]).toBe('/portfolio/kyoto/');
    expect(events.querySelectorAll('.site-menu a').map((a) => a.getAttribute('href'))).toEqual([
      '/portfolio/commercial/',
      '/portfolio/events/',
      '/portfolio/about/',
    ]);
    const kyoto = parse(readPage(sub.dist, 'kyoto'));
    expect(kyoto.querySelectorAll('.other-albums a.album-card').map((a) => a.getAttribute('href'))).toEqual([
      '/portfolio/street/',
    ]);
  });

  it('serves images from under the base path', () => {
    for (const path of ['', 'events', 'kyoto']) {
      for (const img of parse(readPage(sub.dist, path)).querySelectorAll('img')) {
        expect(img.getAttribute('src')).toMatch(/^\/portfolio\//);
      }
    }
  });
});

// Built with FIXTURE_SITE.nameOnly, so it also covers a site.yaml with only a name.
describe('site built with the project configuration', () => {
  let own;
  beforeAll(async () => {
    own = await buildFixtureSite({ base: null, site: 'nameOnly' });
  }, 180_000);
  afterAll(() => own?.cleanup());

  // spectra-scenario: site-deployment / Built with the project configuration
  // spectra-scenario: site-deployment / Built with the project configuration / kyoto album links
  it('serves every link and image under /photos/', () => {
    expect(own.status, own.output).toBe(0);
    const home = parse(readPage(own.dist, ''));
    expect(home.querySelectorAll('a.category-entrance').map((a) => a.getAttribute('href'))).toEqual([
      '/photos/commercial/',
      '/photos/events/',
    ]);
    for (const img of home.querySelectorAll('img')) {
      expect(img.getAttribute('src')).toMatch(/^\/photos\//);
    }
    const events = parse(readPage(own.dist, 'events'));
    expect(events.querySelectorAll('a.album-card').map((a) => a.getAttribute('href'))[0]).toBe('/photos/kyoto/');
    const kyoto = parse(readPage(own.dist, 'kyoto'));
    const images = kyoto.querySelectorAll('img');
    expect(images.length).toBeGreaterThan(0);
    for (const img of images) expect(img.getAttribute('src')).toMatch(/^\/photos\//);
    for (const a of kyoto.querySelectorAll('a')) {
      const href = a.getAttribute('href');
      if (href !== '#top') expect(href).toMatch(/^\/photos\//);
    }
  });

  // spectra-scenario: gallery-navigation / No about text
  it('builds no about page and shows no 關於 link', () => {
    expect(own.status, own.output).toBe(0);
    expect(existsSync(join(own.dist, 'about'))).toBe(false);
    const labels = parse(readPage(own.dist, 'events')).querySelectorAll('.site-header a').map((a) => a.text.trim());
    expect(labels).toEqual(['測試攝影', '商業拍攝｜WORK', '活動紀錄｜EVENT']);
  });

  // spectra-scenario: gallery-navigation / No contact details
  it('shows no follow block on the home page or a category page', () => {
    expect(parse(readPage(own.dist, '')).querySelector('.follow-block')).toBeNull();
    expect(parse(readPage(own.dist, 'events')).querySelector('.follow-block')).toBeNull();
    expect(parse(readPage(own.dist, 'kyoto')).querySelector('.follow-block')).toBeNull();
  });

  // spectra-scenario: site-profile / Name only
  it('shows no tagline on the home page', () => {
    expect(parse(readPage(own.dist, '')).querySelector('.home-tagline')).toBeNull();
  });
});
