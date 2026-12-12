import { describe, it, expect } from 'vitest';
import { joinBase } from '../src/lib/paths.js';

describe('joinBase', () => {
  // spectra-scenario: gallery-navigation / Sub-path deployment
  it.each([
    ['/', [], '/'],
    ['/', ['kyoto'], '/kyoto/'],
    ['/', ['kyoto', 2], '/kyoto/2/'],
    ['/portfolio', ['kyoto'], '/portfolio/kyoto/'],
    ['/portfolio/', ['kyoto', 2], '/portfolio/kyoto/2/'],
    ['/portfolio/', [], '/portfolio/'],
  ])('base %s + %o → %s', (base, segments, expected) => {
    expect(joinBase(base, ...segments)).toBe(expected);
  });

  it('URL-encodes album names with spaces or CJK characters', () => {
    expect(joinBase('/', '京都 秋')).toBe('/%E4%BA%AC%E9%83%BD%20%E7%A7%8B/');
  });
});
