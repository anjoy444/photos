/**
 * Camera settings shown in the viewer. Only the tags listed in CAMERA_TAGS are
 * ever read from a photo; GPS tags are never requested, so location data cannot
 * reach page data.
 */
import exifr from 'exifr';

const CAMERA_TAGS = ['Make', 'Model', 'LensModel', 'FNumber', 'ExposureTime', 'ISO'];

function text(value) {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}

function positive(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
}

/**
 * Camera-style shutter speed: `1/250s` when 1/seconds is (nearly) a whole
 * number, otherwise decimal seconds for slow speeds (`0.4s`, `2s`) and one
 * decimal place for fast ones (`1/2.5s`).
 */
function formatShutter(seconds) {
  if (seconds >= 1) return `${Number(seconds.toFixed(1))}s`;
  const reciprocal = 1 / seconds;
  const whole = Math.round(reciprocal);
  if (Math.abs(reciprocal - whole) <= reciprocal * 0.02) return `1/${whole}s`;
  if (seconds >= 0.3) return `${Number(seconds.toFixed(1))}s`;
  return `1/${Number(reciprocal.toFixed(1))}s`;
}

/**
 * Turns raw EXIF tags into display-ready settings:
 * { camera?, lens?, aperture?: "f/2.8", shutter?: "1/250s" | "2s", iso?: number }.
 * Missing or malformed tags are left out. Any other key, including GPS, is ignored.
 */
export function formatCameraSettings(raw = {}) {
  const settings = {};
  const make = text(raw.Make);
  const model = text(raw.Model);
  if (model) {
    settings.camera =
      make && !model.toLowerCase().startsWith(make.split(/\s+/)[0].toLowerCase())
        ? `${make} ${model}`
        : model;
  } else if (make) {
    settings.camera = make;
  }
  const lens = text(raw.LensModel);
  if (lens) settings.lens = lens;
  const fNumber = positive(raw.FNumber);
  if (fNumber) settings.aperture = `f/${Number(fNumber.toFixed(1))}`;
  const exposure = positive(raw.ExposureTime);
  if (exposure) settings.shutter = formatShutter(exposure);
  const iso = positive(raw.ISO);
  if (iso) settings.iso = Math.round(iso);
  return settings;
}

/** The settings as display lines in a fixed order: camera, lens, aperture, shutter, ISO. */
export function cameraSettingsText(settings = {}) {
  const lines = [settings.camera, settings.lens, settings.aperture, settings.shutter];
  if (settings.iso !== undefined) lines.push(`ISO ${settings.iso}`);
  return lines.filter((line) => line !== undefined);
}

/**
 * Reads camera settings from a photo file. A photo without EXIF, or one that
 * cannot be read, yields {} so the build continues.
 */
export async function readCameraSettings(file) {
  try {
    const raw = await exifr.parse(file, { pick: CAMERA_TAGS, gps: false });
    return formatCameraSettings(raw ?? {});
  } catch {
    return {};
  }
}
