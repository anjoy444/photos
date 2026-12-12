import { describe, it, expect } from 'vitest';
import { targetForKey } from '../src/lib/keys.js';

const middle = { prev: '/kyoto/1/', next: '/kyoto/3/', album: '/kyoto/' };
const last = { prev: '/kyoto/2/', next: null, album: '/kyoto/' };

describe('targetForKey', () => {
  // spectra-scenario: gallery-navigation / Arrow keys
  it('opens the next photo with Right Arrow and the previous with Left Arrow', () => {
    expect(targetForKey({ key: 'ArrowRight' }, middle)).toBe('/kyoto/3/');
    expect(targetForKey({ key: 'ArrowLeft' }, middle)).toBe('/kyoto/1/');
  });

  // spectra-scenario: gallery-navigation / No next photo
  it('does nothing for Right Arrow on the last photo', () => {
    expect(targetForKey({ key: 'ArrowRight' }, last)).toBeNull();
  });

  it('does nothing for Left Arrow on the first photo', () => {
    expect(targetForKey({ key: 'ArrowLeft' }, { prev: null, next: '/kyoto/2/', album: '/kyoto/' })).toBeNull();
  });

  // spectra-scenario: gallery-navigation / Escape
  it('opens the album page with Escape', () => {
    expect(targetForKey({ key: 'Escape' }, middle)).toBe('/kyoto/');
  });

  it('leaves browser shortcuts with modifier keys alone', () => {
    for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) {
      expect(targetForKey({ key: 'ArrowLeft', [modifier]: true }, middle)).toBeNull();
    }
  });

  it('ignores other keys', () => {
    expect(targetForKey({ key: 'a' }, middle)).toBeNull();
  });
});
