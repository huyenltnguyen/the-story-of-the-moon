import { mkdir, mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { main, resolveRequestedFiles } from './optimize-images.mjs';

describe('resolveRequestedFiles', () => {
  it('should accept a file path with or without the public/ prefix', async () => {
    await expect(
      resolveRequestedFiles(['moon/erlanger-crater.jpg'])
    ).resolves.toEqual(['moon/erlanger-crater.jpg']);

    await expect(
      resolveRequestedFiles(['public/moon/erlanger-crater.jpg'])
    ).resolves.toEqual(['moon/erlanger-crater.jpg']);
  });

  it('should expand a public subdirectory into raster assets only', async () => {
    const files = await resolveRequestedFiles(['public/moon']);

    expect(files).toContain('moon/erlanger-crater.jpg');
    expect(files).toContain('moon/moon-2k.jpg');
    expect(files.every((file) => /\.(jpe?g|png)$/i.test(file))).toBe(true);
  });

  it('should reject paths outside public', async () => {
    await expect(resolveRequestedFiles(['../README.md'])).rejects.toThrow(
      /inside public/i
    );
  });

  it('should accept png raster assets', async () => {
    await expect(
      resolveRequestedFiles(['public/ch2/orientale-lro.png'])
    ).resolves.toEqual(['ch2/orientale-lro.png']);
  });

  it('should skip excluded assets during directory expansion', async () => {
    const files = await resolveRequestedFiles();

    expect(files).not.toContain('favicon-32x32.png');
  });

  it('should reject excluded assets when requested explicitly', async () => {
    await expect(
      resolveRequestedFiles(['public/favicon-32x32.png'])
    ).rejects.toThrow('Asset is excluded from optimization: favicon-32x32.png');
  });
});

describe('main', () => {
  const responsiveImages = new Map([
    ['wide.jpg', { widths: [20, 40], keepFullSizeAvif: true }],
    ['slider.jpg', { widths: [20], keepFullSizeAvif: false }],
  ]);
  let publicDir: string;

  async function createImage(file: string) {
    const filePath = path.join(publicDir, file);
    await mkdir(path.dirname(filePath), { recursive: true });
    await sharp({
      create: { width: 60, height: 40, channels: 3, background: '#335577' },
    })
      .jpeg()
      .toFile(filePath);
  }

  // Atomic writes replace a file, so a rewrite shows even if the bytes match.
  async function snapshotFiles() {
    const files = await readdir(publicDir);
    return Object.fromEntries(
      await Promise.all(
        files.map(async (file) => {
          const { ino, mtimeNs } = await stat(path.join(publicDir, file), {
            bigint: true,
          });
          return [file, `${ino}:${mtimeNs}`] as const;
        })
      )
    );
  }

  beforeEach(async () => {
    publicDir = await mkdtemp(path.join(tmpdir(), 'optimize-images-'));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'table').mockImplementation(() => {});
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(publicDir, { recursive: true, force: true });
  });

  it('should report configured responsive variants for selected raster assets', async () => {
    await createImage('ch2/hertzsprung.jpg');

    await main(['public/ch2/hertzsprung.jpg'], { publicDir });

    expect(console.table).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          file: 'ch2/hertzsprung.jpg',
          avif: '—',
          responsiveAvif: expect.stringContaining('ch2/hertzsprung-800.avif'),
        }),
      ])
    );
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('Responsive AVIF variants total:')
    );
  });

  it('should write nothing when no output is missing', async () => {
    await createImage('wide.jpg');
    await createImage('slider.jpg');
    await createImage('plain.jpg');
    await main([], { publicDir, responsiveImages });
    const before = await snapshotFiles();

    await main([], { publicDir, responsiveImages });

    expect(await snapshotFiles()).toEqual(before);
  });

  it('should write only the missing variant', async () => {
    await createImage('wide.jpg');
    await main([], { publicDir, responsiveImages });
    await rm(path.join(publicDir, 'wide-20.avif'));
    const before = await snapshotFiles();

    await main([], { publicDir, responsiveImages });

    const { 'wide-20.avif': restored, ...others } = await snapshotFiles();
    expect(restored).toBeDefined();
    expect(others).toEqual(before);
  });

  it('should keep the full-size AVIF of a named image with variants', async () => {
    await createImage('wide.jpg');

    await main(['wide.jpg'], { publicDir, responsiveImages });

    const avif = await readFile(path.join(publicDir, 'wide.avif'));
    expect((await sharp(avif).metadata()).width).toBe(60);
  });
});
