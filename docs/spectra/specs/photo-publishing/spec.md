# photo-publishing Specification

## Purpose

Controls what each photo becomes before it is published: a size-limited copy without location data, plus readable camera settings, so the portfolio never exposes originals or where photos were taken.

## Requirements

### Requirement: Published images are size-limited

The system SHALL publish viewer images with a longest edge of at most 2048 pixels and grid and cover thumbnails with a longest edge of at most 800 pixels. Images smaller than the target SHALL NOT be enlarged. Original photo files MUST NOT appear in the build output.

#### Scenario: Large photo resized

- **WHEN** the build processes photos of different sizes
- **THEN** each published copy keeps its aspect ratio and fits the size limit

##### Example: resize results

| Original | Viewer image | Thumbnail |
| -------- | ------------ | --------- |
| 6000 × 4000 | 2048 × 1365 | 800 × 533 |
| 4000 × 6000 | 1365 × 2048 | 533 × 800 |
| 1600 × 1200 | 1600 × 1200 | 800 × 600 |
| 640 × 480 | 640 × 480 | 640 × 480 |


<!-- @trace
source: photo-portfolio-site
updated: 2026-12-11
code:
  - .DS_Store
  - README.md
  - albums/.gitkeep
  - astro.config.mjs
  - docs/.DS_Store
  - package.json
  - scripts/check-output.mjs
  - src/layouts/Base.astro
  - src/lib/albums.js
  - src/lib/check-output.js
  - src/lib/exif.js
  - src/lib/gallery.js
  - src/lib/keys.js
  - src/lib/paths.js
  - src/lib/sizing.js
  - src/pages/[album]/[photo].astro
  - src/pages/[album]/index.astro
  - src/pages/index.astro
  - src/styles/global.css
  - tests/helpers/images.js
  - tests/helpers/site.js
  - vitest.config.mjs
tests:
  - tests/albums.test.js
  - tests/check-output.test.js
  - tests/exif.test.js
  - tests/keys.test.js
  - tests/paths.test.js
  - tests/scan.test.js
  - tests/site.test.js
  - tests/sizing.test.js
-->

---
### Requirement: Published images carry no location data

Every published image MUST contain no GPS metadata. Published images SHALL carry no EXIF, XMP or IPTC metadata at all. GPS fields MUST NOT be written into any page.

#### Scenario: Photo with GPS data

- **WHEN** an original photo contains GPS latitude and longitude
- **THEN** none of its published copies contain GPS metadata, and no page contains those coordinates


<!-- @trace
source: photo-portfolio-site
updated: 2026-12-11
code:
  - .DS_Store
  - README.md
  - albums/.gitkeep
  - astro.config.mjs
  - docs/.DS_Store
  - package.json
  - scripts/check-output.mjs
  - src/layouts/Base.astro
  - src/lib/albums.js
  - src/lib/check-output.js
  - src/lib/exif.js
  - src/lib/gallery.js
  - src/lib/keys.js
  - src/lib/paths.js
  - src/lib/sizing.js
  - src/pages/[album]/[photo].astro
  - src/pages/[album]/index.astro
  - src/pages/index.astro
  - src/styles/global.css
  - tests/helpers/images.js
  - tests/helpers/site.js
  - vitest.config.mjs
tests:
  - tests/albums.test.js
  - tests/check-output.test.js
  - tests/exif.test.js
  - tests/keys.test.js
  - tests/paths.test.js
  - tests/scan.test.js
  - tests/site.test.js
  - tests/sizing.test.js
-->

---
### Requirement: Camera settings shown in the viewer

The viewer page SHALL show camera model, lens, aperture, shutter speed and ISO read from the original photo, showing only the fields present. A photo with none of these fields, or with unreadable metadata, SHALL show no camera settings and no label, and the build SHALL continue.

#### Scenario: Formatting camera settings

- **WHEN** the viewer page shows camera settings
- **THEN** each value uses a fixed format

##### Example: value formats

| Original value | Shown as |
| -------------- | -------- |
| FNumber 2.8 | `f/2.8` |
| ExposureTime 0.004 | `1/250s` |
| ExposureTime 2 | `2s` |
| ISO 400 | `ISO 400` |
| no LensModel | lens omitted |

#### Scenario: No metadata

- **WHEN** an original photo has no EXIF data
- **THEN** its viewer page shows the photo without camera settings and the build succeeds


<!-- @trace
source: photo-portfolio-site
updated: 2026-12-11
code:
  - .DS_Store
  - README.md
  - albums/.gitkeep
  - astro.config.mjs
  - docs/.DS_Store
  - package.json
  - scripts/check-output.mjs
  - src/layouts/Base.astro
  - src/lib/albums.js
  - src/lib/check-output.js
  - src/lib/exif.js
  - src/lib/gallery.js
  - src/lib/keys.js
  - src/lib/paths.js
  - src/lib/sizing.js
  - src/pages/[album]/[photo].astro
  - src/pages/[album]/index.astro
  - src/pages/index.astro
  - src/styles/global.css
  - tests/helpers/images.js
  - tests/helpers/site.js
  - vitest.config.mjs
tests:
  - tests/albums.test.js
  - tests/check-output.test.js
  - tests/exif.test.js
  - tests/keys.test.js
  - tests/paths.test.js
  - tests/scan.test.js
  - tests/site.test.js
  - tests/sizing.test.js
-->

---
### Requirement: Build output is checked for leaks

After every build the system SHALL scan every image file in the build output. The check MUST exit with a non-zero code and list each offending file when any image has a longest edge over 2048 pixels or contains GPS metadata.

#### Scenario: Clean output

- **WHEN** the build output contains only processed images
- **THEN** the check exits with code 0

#### Scenario: Leaked original

- **WHEN** the build output contains a 6000 × 4000 image or an image with GPS metadata
- **THEN** the check exits with a non-zero code and names that file

<!-- @trace
source: photo-portfolio-site
updated: 2026-12-11
code:
  - .DS_Store
  - README.md
  - albums/.gitkeep
  - astro.config.mjs
  - docs/.DS_Store
  - package.json
  - scripts/check-output.mjs
  - src/layouts/Base.astro
  - src/lib/albums.js
  - src/lib/check-output.js
  - src/lib/exif.js
  - src/lib/gallery.js
  - src/lib/keys.js
  - src/lib/paths.js
  - src/lib/sizing.js
  - src/pages/[album]/[photo].astro
  - src/pages/[album]/index.astro
  - src/pages/index.astro
  - src/styles/global.css
  - tests/helpers/images.js
  - tests/helpers/site.js
  - vitest.config.mjs
tests:
  - tests/albums.test.js
  - tests/check-output.test.js
  - tests/exif.test.js
  - tests/keys.test.js
  - tests/paths.test.js
  - tests/scan.test.js
  - tests/site.test.js
  - tests/sizing.test.js
-->