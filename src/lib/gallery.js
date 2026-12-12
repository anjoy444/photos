/**
 * Build-time gallery data for the pages: scans the album folders, reads camera
 * settings from the originals, and produces resized, metadata-free copies.
 *
 * Never read `.src` of an original's ImageMetadata (and never spread or
 * serialize it): Astro copies an original into the build output once its raw
 * src is accessed. Only getImage() results are handed to pages.
 */
import { getImage } from 'astro:assets';
import { scanAlbums } from './albums.js';
import { readCameraSettings } from './exif.js';
import { fitWithin, VIEWER_EDGE, THUMB_EDGE } from './sizing.js';

const originals = import.meta.glob(
  '@albums/*/*.{[jJ][pP][gG],[jJ][pP][eE][gG],[pP][nN][gG],[wW][eE][bB][pP]}',
  { eager: true, import: 'default' },
);

function findOriginal(folder, name) {
  const suffix = `/${folder}/${name}`;
  const key = Object.keys(originals).find((k) => k.endsWith(suffix));
  if (!key) {
    throw new Error(`找不到照片檔案，無法處理：albums/${folder}/${name}`);
  }
  return originals[key];
}

async function resized(image, edge) {
  const size = fitWithin(image.width, image.height, edge);
  const result = await getImage({ src: image, width: size.width, height: size.height, format: 'webp' });
  return { src: result.src, width: size.width, height: size.height };
}

async function loadPhoto(folder, photo) {
  const image = findOriginal(folder, photo.name);
  const [viewer, thumb, settings] = await Promise.all([
    resized(image, VIEWER_EDGE),
    resized(image, THUMB_EDGE),
    readCameraSettings(photo.file),
  ]);
  return { name: photo.name, viewer, thumb, settings };
}

async function loadAlbum(album) {
  const photos = [];
  for (const photo of album.photos) photos.push(await loadPhoto(album.folder, photo));
  return {
    slug: album.slug,
    title: album.title,
    description: album.description,
    date: album.date,
    cover: photos.find((p) => p.name === album.cover.name),
    photos,
  };
}

async function scanAndLoad() {
  const albums = scanAlbums(import.meta.env.ALBUMS_DIR);
  const loaded = [];
  for (const album of albums) loaded.push(await loadAlbum(album));
  return loaded;
}

let gallery;

/**
 * Ordered albums with processed photos. A build loads them once; `npm run dev`
 * rescans on every request so edits to album.yaml show up on refresh.
 */
export function loadGallery() {
  if (import.meta.env.DEV) return scanAndLoad();
  gallery ??= scanAndLoad();
  return gallery;
}
