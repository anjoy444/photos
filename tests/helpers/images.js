import sharp from 'sharp';

/** Location written into test photos; tests assert it never reaches output. */
export const TEST_GPS = {
  GPSLatitudeRef: 'N',
  GPSLatitude: '25/1 2/1 0/1',
  GPSLongitudeRef: 'E',
  GPSLongitude: '121/1 33/1 0/1',
};

/**
 * Creates a JPEG buffer of the given size. `camera` fills IFD0/Exif tags,
 * `gps: true` adds TEST_GPS.
 */
export function makeJpeg({ width = 40, height = 30, camera, gps = false } = {}) {
  let image = sharp({ create: { width, height, channels: 3, background: '#7a8b99' } }).jpeg();
  if (camera || gps) {
    const exif = {};
    if (camera?.ifd0) exif.IFD0 = camera.ifd0;
    if (camera?.exif) exif.IFD2 = camera.exif;
    if (gps) exif.IFD3 = TEST_GPS;
    image = image.withExif(exif);
  }
  return image.toBuffer();
}
