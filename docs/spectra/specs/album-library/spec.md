# album-library Specification

## Purpose

Turns photo folders under `albums/` into an ordered list of albums with titles, descriptions, covers and ordered photos, so that adding an album only requires adding a folder.

## Requirements

### Requirement: Album folders with a date prefix

The system SHALL treat each direct subfolder of `albums/` as one album. The folder name MUST match `YYYY-MM-<name>` or `YYYY-MM-DD-<name>`. The album slug SHALL be the folder name with the date prefix removed. The build MUST fail with a message naming the folder when a folder name has no valid date prefix, and MUST fail with a message naming both folders when two folders produce the same slug. Slugs SHALL be compared ignoring letter case and Unicode composition, because case-insensitive file systems store such slugs in the same output folder.

#### Scenario: Slug derived from folder name

- **WHEN** the build reads an album folder with a valid date prefix
- **THEN** the album slug is the folder name without the date prefix

##### Example: folder names

| Folder name | Result | Notes |
| ----------- | ------ | ----- |
| `2026-10-kyoto` | slug `kyoto`, date `2026-10` | month prefix |
| `2026-10-05-taitung-coast` | slug `taitung-coast`, date `2026-10-05` | day prefix |
| `kyoto` | build fails naming `kyoto` | no date prefix |
| `2026-13-kyoto` | build fails naming `2026-13-kyoto` | month out of range |

#### Scenario: Duplicate slug

- **WHEN** folders `2025-03-kyoto` and `2026-10-kyoto` both exist
- **THEN** the build fails with a message naming both folders

#### Scenario: Slugs differing only in letter case

- **WHEN** folders `2025-04-kyoto` and `2026-10-Kyoto` both exist
- **THEN** the build fails with a message naming both folders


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
### Requirement: Albums ordered newest first

The system SHALL order albums by their date prefix, newest first. Albums with equal dates SHALL be ordered by folder name ascending. A month-only date SHALL sort as the first day of that month.

#### Scenario: Mixed date precisions

- **WHEN** the build orders albums
- **THEN** newer dates come first and equal dates fall back to folder name

##### Example: ordering

- **GIVEN** folders `2025-06-street`, `2026-10-kyoto`, `2026-10-01-autumn`, `2026-02-14-snow`
- **WHEN** the build orders the albums
- **THEN** the order is `2026-10-01-autumn`, `2026-10-kyoto`, `2026-02-14-snow`, `2025-06-street`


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
### Requirement: Optional album title and description file

The system SHALL accept an optional `album.yaml` file in an album folder, with optional string keys `title` and `description`. The system SHALL use `title` as the album title, falling back to the slug when the file or the key is missing. The system SHALL show `description` only when present. The build MUST fail with a message naming the file when `album.yaml` is not valid YAML.

#### Scenario: Title fallback

- **WHEN** an album folder has no `album.yaml`, or its `album.yaml` has no `title`
- **THEN** the album title is the slug and no description is shown

#### Scenario: Title and description given

- **WHEN** `album.yaml` contains `title: 京都の秋` and `description: 三天兩夜的紅葉`
- **THEN** the album title is `京都の秋` and its description is `三天兩夜的紅葉`

#### Scenario: Invalid album.yaml

- **WHEN** `album.yaml` contains text that is not valid YAML
- **THEN** the build fails with a message naming that file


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
### Requirement: Photos ordered by filename

The system SHALL treat files with extensions `.jpg`, `.jpeg`, `.png` and `.webp`, matched case-insensitively, as photos and SHALL ignore other files. Photos SHALL be ordered by filename in natural order. An album folder with no photos SHALL be skipped, and the build SHALL print a warning naming the folder and continue.

#### Scenario: Natural filename order

- **WHEN** the build lists photos in an album
- **THEN** numbers inside filenames are compared by value

##### Example: natural order and filtering

- **GIVEN** files `10.jpg`, `2.JPG`, `1.png`, `notes.txt`, `album.yaml`
- **WHEN** the build lists photos
- **THEN** the photos are `1.png`, `2.JPG`, `10.jpg`

#### Scenario: Empty album folder

- **WHEN** an album folder contains no photo files
- **THEN** the album does not appear on the site and the build prints a warning naming the folder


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
### Requirement: Album cover selection

The system SHALL use a photo named `cover.jpg`, matched case-insensitively, as the album cover when present, and otherwise the first photo in filename order. `cover.jpg` SHALL also appear as a normal photo in the album.

#### Scenario: Explicit cover

- **WHEN** an album folder contains `01.jpg`, `02.jpg` and `Cover.JPG`
- **THEN** the cover is `Cover.JPG` and the album shows all three photos

#### Scenario: Default cover

- **WHEN** an album folder contains `01.jpg` and `02.jpg` and no `cover.jpg`
- **THEN** the cover is `01.jpg`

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