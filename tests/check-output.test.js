import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { checkOutput } from '../src/lib/check-output.js';
import { makeJpeg, TEST_GPS } from './helpers/images.js';

const SCRIPT = join(import.meta.dirname, '..', 'scripts', 'check-output.mjs');

function runCli(dir) {
  return spawnSync(process.execPath, [SCRIPT, dir], { encoding: 'utf8' });
}

describe('checkOutput', () => {
  let dir;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'dist-'));
    mkdirSync(join(dir, '_astro'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  // spectra-scenario: photo-publishing / Clean output
  it('passes processed images within the size limit and without GPS', async () => {
    writeFileSync(join(dir, '_astro', 'a.jpg'), await makeJpeg({ width: 2048, height: 1365 }));
    writeFileSync(
      join(dir, '_astro', 'b.webp'),
      await sharp({ create: { width: 800, height: 533, channels: 3, background: '#000' } }).webp().toBuffer(),
    );
    writeFileSync(join(dir, 'index.html'), '<html></html>');
    const result = await checkOutput(dir);
    expect(result.checked).toBe(2);
    expect(result.problems).toEqual([]);
  });

  // spectra-scenario: photo-publishing / Leaked original
  it('reports an image whose longest edge is over 2048 pixels', async () => {
    writeFileSync(join(dir, '_astro', 'original.jpg'), await makeJpeg({ width: 6000, height: 4000 }));
    const { problems } = await checkOutput(dir);
    expect(problems).toHaveLength(1);
    expect(problems[0].file).toBe(join('_astro', 'original.jpg'));
    expect(problems[0].reasons.join()).toContain('6000');
  });

  it('reports a portrait image over 2048 pixels on its long edge', async () => {
    writeFileSync(join(dir, 'tall.jpg'), await makeJpeg({ width: 1000, height: 2049 }));
    expect((await checkOutput(dir)).problems).toHaveLength(1);
  });

  // spectra-scenario: photo-publishing / Leaked original
  it.each(['jpeg', 'webp', 'png', 'avif'])('reports GPS metadata in a %s image', async (format) => {
    const buffer = await sharp({ create: { width: 20, height: 10, channels: 3, background: '#888' } })
      [format]()
      .withExif({ IFD3: TEST_GPS })
      .toBuffer();
    writeFileSync(join(dir, `gps.${format === 'jpeg' ? 'jpg' : format}`), buffer);
    const { problems } = await checkOutput(dir);
    expect(problems).toHaveLength(1);
    expect(problems[0].reasons.join()).toContain('GPS');
  });

  it('reports an image file it cannot read instead of passing it', async () => {
    writeFileSync(join(dir, 'broken.webp'), 'not an image');
    expect((await checkOutput(dir)).problems).toHaveLength(1);
  });

  it('fails when the output folder does not exist', async () => {
    await expect(checkOutput(join(dir, 'missing'))).rejects.toThrow('missing');
  });
});

describe('check-output command', () => {
  let dir;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'dist-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  // spectra-scenario: photo-publishing / Clean output
  it('exits with code 0 for clean output', async () => {
    writeFileSync(join(dir, 'a.jpg'), await makeJpeg({ width: 100, height: 80 }));
    expect(runCli(dir).status).toBe(0);
  });

  // spectra-scenario: photo-publishing / Leaked original
  it('exits non-zero and names each offending file', async () => {
    writeFileSync(join(dir, 'big.jpg'), await makeJpeg({ width: 6000, height: 4000 }));
    writeFileSync(join(dir, 'located.jpg'), await makeJpeg({ gps: true }));
    const result = runCli(dir);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('big.jpg');
    expect(result.stderr).toContain('located.jpg');
  });
});
