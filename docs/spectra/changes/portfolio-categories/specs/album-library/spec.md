## RENAMED Requirements

- FROM: `### Requirement: Optional album title and description file`
- TO: `### Requirement: Album file with title, description and category`

## MODIFIED Requirements

### Requirement: Optional album title and description file

The system SHALL require an `album.yaml` file in every album folder that contains photos. The file SHALL accept optional string keys `title` and `description` and a required string key `category`. The system SHALL use `title` as the album title, falling back to the slug when the key is missing. The system SHALL show `description` only when present. The `category` value, trimmed of surrounding whitespace, MUST equal one of `商業拍攝`, `活動紀錄`, `婚紗` or `人像`, and the album SHALL belong to the matching category. The build MUST fail with a message naming the file when `album.yaml` is not valid YAML. The build MUST fail with a message naming the folder or file, and listing the four accepted category values, when `album.yaml` is missing, has no `category`, or has a `category` outside the four values. Folders without photos SHALL keep being skipped with a warning and SHALL NOT be checked for `album.yaml`.

#### Scenario: Title fallback

- **WHEN** an album folder's `album.yaml` contains only `category: 婚紗`
- **THEN** the album title is the slug, no description is shown, and the album belongs to the wedding category

#### Scenario: Title and description given

- **WHEN** `album.yaml` contains `title: 京都の秋`, `description: 三天兩夜的紅葉` and `category: 活動紀錄`
- **THEN** the album title is `京都の秋`, its description is `三天兩夜的紅葉`, and it belongs to the events category

#### Scenario: Invalid album.yaml

- **WHEN** `album.yaml` contains text that is not valid YAML
- **THEN** the build fails with a message naming that file

#### Scenario: Missing or unknown category

- **WHEN** the build reads an album folder with photos
- **THEN** a missing file, missing category or unknown category fails the build

##### Example: category validation

| Folder content | Result |
| -------------- | ------ |
| photos, no `album.yaml` | build fails naming the folder and listing `商業拍攝`, `活動紀錄`, `婚紗`, `人像` |
| `album.yaml` with `title: 靜物` only | build fails naming the file and listing the four values |
| `album.yaml` with `category: 風景` | build fails naming the file and listing the four values |
| `album.yaml` with `category: " 商業拍攝 "` | album belongs to the commercial category |
| no photos, no `album.yaml` | folder skipped with a warning, build continues |

## ADDED Requirements

### Requirement: Fixed category list

The system SHALL define exactly four categories in this order, each with a category value written in `album.yaml`, a display label shown to visitors, and a URL slug: value `商業拍攝` with label `商業拍攝｜WORK` and slug `commercial`, value `活動紀錄` with label `活動紀錄｜EVENT` and slug `events`, value `婚紗` with label `婚紗｜WEDDING` and slug `wedding`, and value `人像` with label `人像｜PORTRAIT` and slug `portrait`. Within a category, albums SHALL keep the album order (newest first).

#### Scenario: Albums grouped by category

- **WHEN** albums `2026-10-kyoto` (活動紀錄), `2026-11-still-life` (商業拍攝) and `2025-06-street` (活動紀錄) are read
- **THEN** the events category holds `kyoto` then `street`, the commercial category holds `still-life`, and the wedding and portrait categories hold no albums

#### Scenario: Category labels

- **WHEN** the categories are listed in order
- **THEN** their labels are `商業拍攝｜WORK`, `活動紀錄｜EVENT`, `婚紗｜WEDDING` and `人像｜PORTRAIT`, and their slugs are `commercial`, `events`, `wedding` and `portrait`

### Requirement: Album slugs stay clear of site pages

The build MUST fail with a message naming the folder when an album slug equals a category slug (`commercial`, `events`, `wedding`, `portrait`) or `about`. The comparison SHALL ignore letter case and Unicode composition, as the duplicate-slug check does.

#### Scenario: Album slug collides with a page

- **WHEN** the build reads album folders
- **THEN** a slug equal to a site page slug fails the build

##### Example: reserved slugs

| Folder name | Result |
| ----------- | ------ |
| `2026-05-wedding` | build fails naming `2026-05-wedding` |
| `2026-05-About` | build fails naming `2026-05-About` |
| `2026-05-Portrait` | build fails naming `2026-05-Portrait` |
| `2026-05-wedding-lin` | slug `wedding-lin`, build continues |
