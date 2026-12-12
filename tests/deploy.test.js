import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { deploySite } from '../src/lib/deploy.js';

const SCRIPT = join(import.meta.dirname, '..', 'scripts', 'deploy.mjs');
const clean = async () => ({ checked: 3, problems: [] });

describe('deploySite', () => {
  let dir;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'deploy-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  // spectra-scenario: site-deployment / Clean build is published
  it('publishes a clean build once, including dotfiles', async () => {
    writeFileSync(join(dir, 'index.html'), '<html></html>');
    writeFileSync(join(dir, '.nojekyll'), '');
    const publish = vi.fn(async () => {});
    await expect(deploySite({ dir, check: clean, publish })).resolves.toEqual({ published: true });
    expect(publish).toHaveBeenCalledTimes(1);
    expect(publish.mock.calls[0][0]).toBe(dir);
    expect(publish.mock.calls[0][1]).toMatchObject({ dotfiles: true });
  });

  // spectra-scenario: site-deployment / Missing build output
  it('fails without publishing when the folder does not exist', async () => {
    const publish = vi.fn();
    await expect(
      deploySite({ dir: join(dir, 'missing'), check: clean, publish }),
    ).rejects.toThrow('npm run build');
    expect(publish).not.toHaveBeenCalled();
  });

  // spectra-scenario: site-deployment / Missing build output
  it('fails without publishing when there is no index.html', async () => {
    mkdirSync(join(dir, '_astro'));
    const publish = vi.fn();
    await expect(deploySite({ dir, check: clean, publish })).rejects.toThrow('npm run build');
    expect(publish).not.toHaveBeenCalled();
  });

  // spectra-scenario: site-deployment / Output check fails before publishing
  it('fails naming the offending image without publishing when the check finds problems', async () => {
    writeFileSync(join(dir, 'index.html'), '<html></html>');
    const check = async () => ({
      checked: 2,
      problems: [{ file: '_astro/original.jpg', reasons: ['長邊 6000 像素，超過 2048 像素（6000 × 4000）'] }],
    });
    const publish = vi.fn();
    await expect(deploySite({ dir, check, publish })).rejects.toThrow('_astro/original.jpg');
    expect(publish).not.toHaveBeenCalled();
  });

  it('runs the check on the folder being published', async () => {
    writeFileSync(join(dir, 'index.html'), '<html></html>');
    const check = vi.fn(clean);
    await deploySite({ dir, check, publish: async () => {} });
    expect(check).toHaveBeenCalledWith(dir);
  });
});

describe('deploy command', () => {
  // spectra-scenario: site-deployment / Missing build output
  it('exits non-zero and asks for a build when the folder is missing', () => {
    const result = spawnSync(process.execPath, [SCRIPT, join(tmpdir(), 'no-such-dist-folder')], {
      encoding: 'utf8',
    });
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('npm run build');
  });
});
