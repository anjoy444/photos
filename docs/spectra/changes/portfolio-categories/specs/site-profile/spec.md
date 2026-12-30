## Purpose

Reads the site profile file `site.yaml` at the project root, which holds the site name, a one-line introduction, the about text and contact details, so the owner edits public profile text without touching code.

## ADDED Requirements

### Requirement: Site profile file

The system SHALL read `site.yaml` at the project root. The file MUST exist and MUST contain a text key `name`. The optional text keys `tagline`, `about`, `instagram` and `email` SHALL be shown only when present and non-empty after trimming surrounding whitespace. The build MUST fail with a message naming `site.yaml` when the file is missing, is not valid YAML, is not a set of keys, has no `name`, or has a key whose value is not text.

#### Scenario: Name only

- **WHEN** `site.yaml` contains only `name: 攝影作品集`
- **THEN** the site name is `攝影作品集` and no tagline, about text, Instagram link or email link is shown

#### Scenario: Invalid site profile

- **WHEN** `site.yaml` is checked by the build
- **THEN** each invalid file fails the build with a message naming `site.yaml`

##### Example: profile validation

| `site.yaml` content | Result |
| ------------------- | ------ |
| file missing | build fails naming `site.yaml` |
| `name: [` | build fails naming `site.yaml` |
| `tagline: 台北攝影師` | build fails naming `site.yaml` (no `name`) |
| `name:\n  first: Hui` | build fails naming `site.yaml` (`name` is not text) |
| `name: 2026` | site name is the text `2026` |

### Requirement: Instagram handle normalization

The system SHALL accept the `instagram` value with or without a leading `@` and SHALL link to `https://www.instagram.com/<handle>/` with the `@` removed.

#### Scenario: Handle with and without @

- **WHEN** `site.yaml` sets `instagram`
- **THEN** the link target drops a leading `@`

##### Example: handle forms

| `instagram` value | Link target |
| ----------------- | ----------- |
| `test.photo` | `https://www.instagram.com/test.photo/` |
| `@test.photo` | `https://www.instagram.com/test.photo/` |
