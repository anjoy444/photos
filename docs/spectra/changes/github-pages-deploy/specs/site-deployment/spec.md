## Purpose

Publishes the portfolio to GitHub Pages from the owner's computer, so that only checked build output becomes public and the original photos never enter version control.

## ADDED Requirements

### Requirement: Original photos stay out of version control

The repository SHALL ignore every file and folder under `albums/` except `albums/.gitkeep`, so original photos, album folders and `album.yaml` files are never committed or pushed.

#### Scenario: Album contents are ignored

- **WHEN** git checks whether paths under `albums/` are ignored
- **THEN** album photos and album files are ignored and `albums/.gitkeep` is not

##### Example: ignore results

| Path | Ignored |
| ---- | ------- |
| `albums/2026-10-kyoto/01.jpg` | yes |
| `albums/2026-10-kyoto/album.yaml` | yes |
| `albums/2026-10-kyoto/cover.JPG` | yes |
| `albums/.gitkeep` | no |

### Requirement: Deploy publishes only checked build output

The deploy command SHALL publish the build output folder to the `gh-pages` branch only after confirming that the folder exists, contains `index.html`, and passes the output check. When any of these fails, the deploy command MUST exit with a non-zero code, explain the reason, and MUST NOT publish anything.

#### Scenario: Clean build is published

- **WHEN** the build output exists, contains `index.html`, and every image passes the output check
- **THEN** the folder is published to the `gh-pages` branch once, including dotfiles

#### Scenario: Missing build output

- **WHEN** the build output folder does not exist or has no `index.html`
- **THEN** the deploy command fails with a message telling the owner to run the build, and nothing is published

#### Scenario: Output check fails before publishing

- **WHEN** the build output contains an image over 2048 pixels or with GPS metadata
- **THEN** the deploy command fails naming that image, and nothing is published

### Requirement: Build output disables Jekyll processing

The build output SHALL contain a `.nojekyll` file so GitHub Pages serves folders whose names start with an underscore, such as `_astro/`.

#### Scenario: Built site contains .nojekyll

- **WHEN** the site is built
- **THEN** the build output contains `.nojekyll` next to `index.html`

### Requirement: Site is served under the photos path

The site SHALL be built for the GitHub Pages address `https://anjoy444.github.io/photos/`: every internal link and every image URL SHALL start with `/photos/`.

#### Scenario: Built with the project configuration

- **WHEN** the site is built with the project's own configuration
- **THEN** the home page links albums to `/photos/<album-slug>/` and every image URL starts with `/photos/`

##### Example: kyoto album links

- **GIVEN** an album folder `2026-10-kyoto`
- **WHEN** the site is built with the project's own configuration
- **THEN** the home page links to `/photos/kyoto/` and the viewer page of the second photo links back to `/photos/kyoto/`
