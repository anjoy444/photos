## RENAMED Requirements

- FROM: `### Requirement: Home page lists album covers`
- TO: `### Requirement: Home page shows category entrances`

- FROM: `### Requirement: Album page shows a photo grid`
- TO: `### Requirement: Album page stacks every photo`

## MODIFIED Requirements

### Requirement: Home page lists album covers

The home page at `/` SHALL show the site name, the tagline when present, and one entrance per category that has at least one album, in category order. Each entrance SHALL show the category label and the large copy of the cover of that category's newest album, and SHALL link to the category page. A category with no albums SHALL NOT appear on the home page.

#### Scenario: Visitor opens the home page

- **WHEN** a visitor opens `/` while the commercial and events categories have albums and the wedding category has none
- **THEN** the page shows the site name and two entrances, `商業拍攝｜WORK` linking to `/commercial/` and then `活動紀錄｜EVENT` linking to `/events/`, and no wedding entrance

#### Scenario: Entrance image

- **WHEN** the events category holds `2026-10-kyoto` and `2025-06-street`
- **THEN** the events entrance shows the large copy of the `kyoto` album cover

### Requirement: Album page shows a photo grid

The album page at `/<album-slug>/` SHALL show the album title, the description when present, and the large copy of every photo in photo order, stacked one after another, each with the alt text `<title> 第 N 張` where N starts at 1. Below the photos the page SHALL list the other albums of the same category, newest first, at most 8, excluding the current album, each with its cover thumbnail and title linking to its album page; this list SHALL be absent when the category has no other album. The page SHALL end with a `回到頂端` link to the top of the page. The page SHALL NOT link to any per-photo page.

#### Scenario: Visitor opens an album

- **WHEN** a visitor opens `/kyoto/` for a 3-photo album whose category also holds `street`
- **THEN** the page shows the title, then 3 large photos in photo order with alt texts `京都の秋 第 1 張` to `京都の秋 第 3 張`, then a link to `/street/`, then a `回到頂端` link

#### Scenario: Only album in its category

- **WHEN** a visitor opens the album page of the only album in the commercial category
- **THEN** the page shows no list of other albums

##### Example: other albums list size

| Albums in the category | Other albums listed |
| ---------------------- | ------------------- |
| 1 | none, list absent |
| 3 | the other 2, newest first |
| 10 | the 8 newest of the other 9 |

### Requirement: Links respect the configured base path

All internal links SHALL be built from the configured site base path, so the site works when served from a sub-path.

#### Scenario: Sub-path deployment

- **WHEN** the site is built with base path `/portfolio`
- **THEN** the home page links to `/portfolio/events/`, the events category page links to `/portfolio/kyoto/`, and the menu links to `/portfolio/about/`

## ADDED Requirements

### Requirement: Site menu on inner pages

Every page except the home page SHALL show a menu with the site name linking to `/`, then a link labelled with the category label to each category page for categories that have at least one album, in category order, then `關於｜ABOUT` linking to `/about/` when the site profile has about text. The home page SHALL show only the site name linking to `/` at the top and SHALL show no `關於｜ABOUT` link anywhere; visitors reach the about page from the menu on the other pages.

#### Scenario: Menu contents

- **WHEN** the commercial and wedding categories have albums and `site.yaml` has `about`
- **THEN** the menu on a category page shows the site name, `商業拍攝｜WORK`, `婚紗｜WEDDING` and `關於｜ABOUT`, in that order

#### Scenario: Home page has no menu

- **WHEN** a visitor opens the home page and `site.yaml` has `about`
- **THEN** the top of the page shows only the site name, and no link on the page goes to `/about/`

#### Scenario: No about text

- **WHEN** `site.yaml` has no `about`
- **THEN** no page shows a `關於｜ABOUT` link

### Requirement: Follow block on home, category and album pages

When the site profile has an Instagram handle or an email, the home page SHALL show a follow block below the category entrances, every category page SHALL show the same follow block below its album covers, and every album page SHALL show it below its photos and its other albums section; on the home and category pages it SHALL be the last part of the page content, and on an album page only the back-to-top link SHALL follow it. When the profile has an Instagram handle, the block SHALL show the text `FOLLOW ME ON INSTAGRAM` and then the handle without `@` in uppercase, linking to the Instagram profile URL. Below that the block SHALL show an icon link to the Instagram profile URL when the handle is present and an icon link to `mailto:<email>` when the email is present, Instagram first. Each icon link SHALL have an accessible name: `Instagram` and `Email`. When the profile has neither, no page SHALL show a follow block. The about page SHALL NOT show the follow block.

#### Scenario: Follow block with Instagram and email

- **WHEN** `site.yaml` has `instagram: "@test.photo"` and `email: me@example.com`
- **THEN** the home page, the `/events/` category page and the `/kyoto/` album page each show `FOLLOW ME ON INSTAGRAM`, then `TEST.PHOTO` linking to `https://www.instagram.com/test.photo/`, then an icon link named `Instagram` to `https://www.instagram.com/test.photo/` and an icon link named `Email` to `mailto:me@example.com`, in that order

#### Scenario: No contact details

- **WHEN** `site.yaml` has neither `instagram` nor `email`
- **THEN** no home, category or album page shows a follow block

### Requirement: Menu marks the current page

The menu link for the current page SHALL carry `aria-current="page"`, and no other menu link SHALL carry it. On a category page the current link SHALL be that category; on an album page it SHALL be the album's category; on the about page it SHALL be `關於｜ABOUT`. The home page has no menu, so no link on it SHALL be marked.

#### Scenario: Current page on each kind of page

- **WHEN** a visitor opens a page of the site
- **THEN** exactly the menu link for that page's section carries `aria-current="page"`

##### Example: current page examples

| Page | Marked menu link |
| ---- | ---------------- |
| `/events/` | `活動紀錄｜EVENT` |
| `/kyoto/` (album in 活動紀錄) | `活動紀錄｜EVENT` |
| `/about/` | `關於｜ABOUT` |
| `/` | none |

### Requirement: Category page lists its albums

The system SHALL generate a page at `/<category-slug>/` for every category with at least one album. The page SHALL show the category label and, for each album of the category in album order, the cover thumbnail, the title and the year, linking to the album page. The year SHALL be the first four digits of the album date. A category with no albums SHALL have no page.

#### Scenario: Visitor opens a category

- **WHEN** a visitor opens `/events/` while the events category holds `2026-10-kyoto` (title `京都の秋`) and `2025-06-street`
- **THEN** the page shows `活動紀錄｜EVENT`, then `京都の秋` with year `2026` linking to `/kyoto/`, then `street` with year `2025` linking to `/street/`

#### Scenario: Empty category

- **WHEN** the wedding category holds no albums
- **THEN** the build produces no `/wedding/` page

### Requirement: About page

The system SHALL generate a page at `/about/` only when the site profile has about text. The page SHALL show the about text split into paragraphs at blank lines, an Instagram link when the profile has `instagram`, and an email link with a `mailto:` target when the profile has `email`.

#### Scenario: Full profile

- **WHEN** `site.yaml` has `about: "第一段\n\n第二段"`, `instagram: "@test.photo"` and `email: me@example.com`
- **THEN** `/about/` shows two paragraphs, a link to `https://www.instagram.com/test.photo/` and a link to `mailto:me@example.com`

#### Scenario: No about text

- **WHEN** `site.yaml` has no `about`
- **THEN** the build produces no `/about/` page

## REMOVED Requirements

### Requirement: Viewer page per photo

**Reason**: The album page now stacks every photo at the large size, so a separate full-screen page per photo duplicates it. The owner chose the stacked album page.
**Migration**: Links to `/<album-slug>/<position>/` stop working; share the album page `/<album-slug>/` instead.

### Requirement: Keyboard navigation in the viewer

**Reason**: The viewer page it navigated is removed.
**Migration**: Visitors scroll the album page; no replacement key bindings.
