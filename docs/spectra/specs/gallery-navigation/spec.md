# gallery-navigation Specification

## Purpose

Defines the pages visitors see and how they move between them: a home page of album covers, an album page with a photo grid, and a full-screen viewer page per photo.

## Requirements

### Requirement: Home page lists album covers

The home page at `/` SHALL list every album in album order, each showing its cover thumbnail and title and linking to the album page.

#### Scenario: Visitor opens the home page

- **WHEN** a visitor opens `/`
- **THEN** every album appears newest first with its cover and title, and selecting one opens `/<album-slug>/`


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
### Requirement: Album page shows a photo grid

The album page at `/<album-slug>/` SHALL show the album title, the description when present, and a thumbnail of every photo in photo order. Each thumbnail SHALL link to that photo's viewer page.

#### Scenario: Visitor opens an album

- **WHEN** a visitor opens `/kyoto/` for an album with 12 photos
- **THEN** the page shows the title and 12 thumbnails, and the third thumbnail links to `/kyoto/3/`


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
### Requirement: Viewer page per photo

The system SHALL generate a viewer page at `/<album-slug>/<position>/` for every photo, with position starting at 1. The page SHALL show the photo fitted to the screen, a link back to the album page, a previous link except on the first photo, and a next link except on the last photo. These links MUST work without JavaScript.

#### Scenario: Previous and next links

- **WHEN** a visitor opens a viewer page
- **THEN** the previous and next links point to the neighboring positions in the same album

##### Example: link presence in a 3-photo album

| Page | Previous link | Next link |
| ---- | ------------- | --------- |
| `/kyoto/1/` | absent | `/kyoto/2/` |
| `/kyoto/2/` | `/kyoto/1/` | `/kyoto/3/` |
| `/kyoto/3/` | `/kyoto/2/` | absent |

#### Scenario: JavaScript disabled

- **WHEN** a visitor with JavaScript disabled selects the next link
- **THEN** the next photo's viewer page opens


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
### Requirement: Keyboard navigation in the viewer

On a viewer page, the Left Arrow key SHALL open the previous photo, the Right Arrow key SHALL open the next photo, and Escape SHALL open the album page. A key whose target link is absent SHALL do nothing.

#### Scenario: Arrow keys

- **WHEN** a visitor presses Right Arrow on `/kyoto/2/` of a 3-photo album
- **THEN** `/kyoto/3/` opens

#### Scenario: No next photo

- **WHEN** a visitor presses Right Arrow on the last photo's viewer page
- **THEN** the page stays on the same photo

#### Scenario: Escape

- **WHEN** a visitor presses Escape on any viewer page of `kyoto`
- **THEN** `/kyoto/` opens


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
### Requirement: Links respect the configured base path

All internal links SHALL be built from the configured site base path, so the site works when served from a sub-path.

#### Scenario: Sub-path deployment

- **WHEN** the site is built with base path `/portfolio`
- **THEN** the home page links to `/portfolio/kyoto/` and the viewer links to `/portfolio/kyoto/2/`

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