import { describe, it, expect } from 'vitest';
import { fitWithin, VIEWER_EDGE, THUMB_EDGE } from '../src/lib/sizing.js';

describe('fitWithin', () => {
  // spectra-scenario: photo-publishing / Large photo resized
  // spectra-scenario: photo-publishing / Large photo resized / resize results
  it.each([
    [6000, 4000, { width: 2048, height: 1365 }, { width: 800, height: 533 }],
    [4000, 6000, { width: 1365, height: 2048 }, { width: 533, height: 800 }],
    [1600, 1200, { width: 1600, height: 1200 }, { width: 800, height: 600 }],
    [640, 480, { width: 640, height: 480 }, { width: 640, height: 480 }],
  ])('%i × %i', (width, height, viewer, thumb) => {
    expect(fitWithin(width, height, VIEWER_EDGE)).toEqual(viewer);
    expect(fitWithin(width, height, THUMB_EDGE)).toEqual(thumb);
  });

  it('uses the published limits 2048 and 800', () => {
    expect([VIEWER_EDGE, THUMB_EDGE]).toEqual([2048, 800]);
  });

  it('keeps a square image square', () => {
    expect(fitWithin(3000, 3000, 2048)).toEqual({ width: 2048, height: 2048 });
  });

  it('never rounds the short edge down to zero', () => {
    expect(fitWithin(10000, 2, 800)).toEqual({ width: 800, height: 1 });
  });
});
