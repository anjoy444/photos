import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');

function isIgnored(path) {
  // Exit code 0: ignored, 1: not ignored. --no-index also checks paths git already tracks.
  const result = spawnSync('git', ['check-ignore', '--quiet', '--no-index', path], { cwd: ROOT });
  if (result.status !== 0 && result.status !== 1) {
    throw new Error(`git check-ignore failed: ${result.stderr}`);
  }
  return result.status === 0;
}

describe('.gitignore', () => {
  // spectra-scenario: site-deployment / Album contents are ignored
  // spectra-scenario: site-deployment / Album contents are ignored / ignore results
  it.each([
    ['albums/2026-10-kyoto/01.jpg', true],
    ['albums/2026-10-kyoto/album.yaml', true],
    ['albums/2026-10-kyoto/cover.JPG', true],
    ['albums/.gitkeep', false],
  ])('%s ignored: %s', (path, ignored) => {
    expect(isIgnored(path)).toBe(ignored);
  });
});
