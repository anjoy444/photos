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

describe('deploySite with the real gh-pages publisher', () => {
  let root;
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'deploy-real-'));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  const git = (cwd, ...args) => {
    const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
    return r.stdout;
  };

  // spectra-scenario: site-deployment / Clean build is published
  it('leaves only the build output on gh-pages, even when main has dotfiles', async () => {
    // A bare "GitHub" repository whose main branch holds source files, including dot folders.
    const remote = join(root, 'remote.git');
    git(root, 'init', '-q', '--bare', '-b', 'main', remote);
    const src = join(root, 'src');
    git(root, 'clone', '-q', remote, src);
    for (const f of ['.claude/settings.json', '.spectra.yaml', 'docs/specs/.gitkeep', 'README.md']) {
      mkdirSync(join(src, f, '..'), { recursive: true });
      writeFileSync(join(src, f), 'source');
    }
    git(src, 'add', '-A');
    git(src, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'source');
    git(src, 'push', '-q', 'origin', 'main');

    const dist = join(root, 'dist');
    mkdirSync(join(dist, '_astro'), { recursive: true });
    writeFileSync(join(dist, 'index.html'), '<h1>site</h1>');
    writeFileSync(join(dist, '.nojekyll'), '');
    writeFileSync(join(dist, '_astro', 'a.webp'), 'img');

    const { default: ghpages } = await import('gh-pages');
    ghpages.clean();
    const publish = (d, options) =>
      new Promise((resolve, reject) =>
        ghpages.publish(d, { ...options, repo: remote, user: { name: 't', email: 't@t' } }, (err) =>
          err ? reject(err) : resolve(),
        ),
      );
    await deploySite({ dir: dist, check: clean, publish });

    const files = git(remote, 'ls-tree', '-r', '--name-only', 'gh-pages').trim().split('\n').sort();
    expect(files).toEqual(['.nojekyll', '_astro/a.webp', 'index.html']);
    ghpages.clean();
  }, 60_000);
});
