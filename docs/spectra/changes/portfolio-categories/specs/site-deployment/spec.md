## MODIFIED Requirements

### Requirement: Site is served under the photos path

The site SHALL be built for the GitHub Pages address `https://anjoy444.github.io/photos/`: every internal link and every image URL SHALL start with `/photos/`.

#### Scenario: Built with the project configuration

- **WHEN** the site is built with the project's own configuration
- **THEN** the home page links categories to `/photos/<category-slug>/`, category pages link albums to `/photos/<album-slug>/`, and every image URL starts with `/photos/`

##### Example: kyoto album links

- **GIVEN** an album folder `2026-10-kyoto` with `category: 活動紀錄`
- **WHEN** the site is built with the project's own configuration
- **THEN** the home page links to `/photos/events/`, the events category page links to `/photos/kyoto/`, and every image on the `kyoto` album page has a URL starting with `/photos/`
