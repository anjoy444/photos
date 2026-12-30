import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseSiteProfile, readSiteProfile, SiteProfileError } from '../src/lib/site.js';

describe('parseSiteProfile', () => {
  // spectra-scenario: site-profile / Name only
  it('reads the name and shows nothing optional when only the name is given', () => {
    expect(parseSiteProfile('name: 攝影作品集\n')).toEqual({ name: '攝影作品集' });
  });

  // spectra-scenario: site-profile / Invalid site profile
  // spectra-scenario: site-profile / Invalid site profile / profile validation
  it.each([
    ['not valid YAML', 'name: ['],
    ['no name', 'tagline: 台北攝影師\n'],
    ['name not text', 'name:\n  first: Hui\n'],
    ['not a set of keys', '- a\n- b\n'],
    ['empty file', ''],
    ['tagline not text', 'name: Hui\ntagline:\n  - a\n'],
  ])('fails naming site.yaml when %s', (_label, text) => {
    expect(() => parseSiteProfile(text)).toThrow(SiteProfileError);
    expect(() => parseSiteProfile(text)).toThrow('site.yaml');
  });

  // spectra-scenario: site-profile / Invalid site profile / profile validation
  it('reads a numeric-looking name as text', () => {
    expect(parseSiteProfile('name: 2026\n').name).toBe('2026');
  });

  it('trims values and treats blank optional values as absent', () => {
    expect(parseSiteProfile('name: "  Hui  "\ntagline: "   "\nabout: ""\n')).toEqual({ name: 'Hui' });
  });

  it('splits the about text into paragraphs at blank lines', () => {
    const profile = parseSiteProfile('name: Hui\nabout: "第一段\\n\\n第二段\\n第二段續\\n\\n\\n第三段"\n');
    expect(profile.about).toEqual(['第一段', '第二段\n第二段續', '第三段']);
  });

  it('keeps the tagline and the email', () => {
    const profile = parseSiteProfile('name: Hui\ntagline: 台北攝影師\nemail: me@example.com\n');
    expect(profile.tagline).toBe('台北攝影師');
    expect(profile.email).toBe('me@example.com');
  });

  it.each(['not-an-email', 'a b@example.com', 'me@example.com?subject=x"'])(
    'fails naming site.yaml for the email %s',
    (email) => {
      expect(() => parseSiteProfile(`name: Hui\nemail: '${email}'\n`)).toThrow('site.yaml');
    },
  );
});

describe('Instagram handle', () => {
  // spectra-scenario: site-profile / Handle with and without @
  // spectra-scenario: site-profile / Handle with and without @ / handle forms
  it.each([
    ['test.photo', 'https://www.instagram.com/test.photo/'],
    ['@test.photo', 'https://www.instagram.com/test.photo/'],
  ])('links %s to %s', (value, url) => {
    expect(parseSiteProfile(`name: Hui\ninstagram: "${value}"\n`).instagram).toEqual({
      handle: 'test.photo',
      url,
    });
  });

  it.each(['hui/../evil', 'hui visual', '@', 'https://instagram.com/hui'])(
    'fails naming site.yaml for the handle %s',
    (value) => {
      expect(() => parseSiteProfile(`name: Hui\ninstagram: "${value}"\n`)).toThrow('site.yaml');
    },
  );
});

describe('readSiteProfile', () => {
  let dir;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'site-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  // spectra-scenario: site-profile / Invalid site profile / profile validation
  it('fails naming site.yaml when the file is missing', () => {
    expect(() => readSiteProfile(join(dir, 'site.yaml'))).toThrow(SiteProfileError);
    expect(() => readSiteProfile(join(dir, 'site.yaml'))).toThrow('site.yaml');
  });

  it('reads the file at the given path', () => {
    writeFileSync(join(dir, 'site.yaml'), 'name: Hui\n');
    expect(readSiteProfile(join(dir, 'site.yaml'))).toEqual({ name: 'Hui' });
  });
});
