import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { formatCameraSettings, cameraSettingsText, readCameraSettings } from '../src/lib/exif.js';
import { makeJpeg } from './helpers/images.js';

describe('formatCameraSettings', () => {
  // spectra-scenario: photo-publishing / Formatting camera settings
  // spectra-scenario: photo-publishing / Formatting camera settings / value formats
  it.each([
    [{ FNumber: 2.8 }, { aperture: 'f/2.8' }],
    [{ FNumber: 8 }, { aperture: 'f/8' }],
    [{ ExposureTime: 0.004 }, { shutter: '1/250s' }],
    [{ ExposureTime: 2 }, { shutter: '2s' }],
    [{ ExposureTime: 1 / 3 }, { shutter: '1/3s' }],
    [{ ExposureTime: 0.4 }, { shutter: '0.4s' }],
    [{ ExposureTime: 0.8 }, { shutter: '0.8s' }],
    [{ ExposureTime: 1 / 8000 }, { shutter: '1/8000s' }],
    [{ ISO: 400 }, { iso: 400 }],
    [{ Make: 'SONY', Model: 'ILCE-7M4', FNumber: 2.8 }, { camera: 'SONY ILCE-7M4', aperture: 'f/2.8' }],
  ])('formats %o', (raw, expected) => {
    expect(formatCameraSettings(raw)).toEqual(expected);
  });

  it('does not repeat the maker when the model already names it', () => {
    expect(formatCameraSettings({ Make: 'Canon', Model: 'Canon EOS R5' })).toEqual({
      camera: 'Canon EOS R5',
    });
  });

  it('does not repeat a multi-word maker name such as NIKON CORPORATION', () => {
    expect(formatCameraSettings({ Make: 'NIKON CORPORATION', Model: 'NIKON Z 6' })).toEqual({
      camera: 'NIKON Z 6',
    });
  });

  // spectra-scenario: photo-publishing / Formatting camera settings
  // spectra-scenario: photo-publishing / Formatting camera settings / value formats
  it('omits the lens when there is no LensModel', () => {
    const settings = formatCameraSettings({ Model: 'X100V', FNumber: 2 });
    expect(settings).not.toHaveProperty('lens');
  });

  it('ignores GPS fields even when they are passed in', () => {
    expect(formatCameraSettings({ latitude: 25.03, longitude: 121.55, GPSLatitude: [25, 2, 0] })).toEqual({});
  });
});

describe('cameraSettingsText', () => {
  // spectra-scenario: photo-publishing / Formatting camera settings
  // spectra-scenario: photo-publishing / Formatting camera settings / value formats
  it('lists present values in a fixed order with ISO shown as ISO 400', () => {
    expect(
      cameraSettingsText({ iso: 400, shutter: '1/250s', aperture: 'f/2.8', lens: 'FE 35mm F1.8', camera: 'SONY ILCE-7M4' }),
    ).toEqual(['SONY ILCE-7M4', 'FE 35mm F1.8', 'f/2.8', '1/250s', 'ISO 400']);
  });

  // spectra-scenario: photo-publishing / No metadata
  it('is empty when there are no settings', () => {
    expect(cameraSettingsText({})).toEqual([]);
  });
});

describe('readCameraSettings', () => {
  let dir;
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'exif-'));
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('reads camera settings from a photo file and leaves out GPS', async () => {
    const file = join(dir, 'with-exif.jpg');
    writeFileSync(
      file,
      await makeJpeg({
        camera: {
          ifd0: { Make: 'SONY', Model: 'ILCE-7M4' },
          exif: { FNumber: '28/10', ExposureTime: '1/250', ISOSpeedRatings: '400', LensModel: 'FE 35mm F1.8' },
        },
        gps: true,
      }),
    );
    expect(await readCameraSettings(file)).toEqual({
      camera: 'SONY ILCE-7M4',
      lens: 'FE 35mm F1.8',
      aperture: 'f/2.8',
      shutter: '1/250s',
      iso: 400,
    });
  });

  // spectra-scenario: photo-publishing / No metadata
  it('returns no settings for a photo without EXIF', async () => {
    const file = join(dir, 'plain.jpg');
    writeFileSync(file, await makeJpeg());
    expect(await readCameraSettings(file)).toEqual({});
  });

  it('returns no settings instead of failing for an unreadable file', async () => {
    const file = join(dir, 'broken.jpg');
    writeFileSync(file, 'not an image');
    expect(await readCameraSettings(file)).toEqual({});
  });
});
