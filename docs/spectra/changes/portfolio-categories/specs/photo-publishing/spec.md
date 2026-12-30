## MODIFIED Requirements

### Requirement: Published images are size-limited

The system SHALL publish large copies, used for the stacked photos on album pages and for the home page entrances, with a longest edge of at most 2048 pixels, and thumbnails, used for category page covers and the other-albums list, with a longest edge of at most 800 pixels. Images smaller than the target SHALL NOT be enlarged. Original photo files MUST NOT appear in the build output.

#### Scenario: Large photo resized

- **WHEN** the build processes photos of different sizes
- **THEN** each published copy keeps its aspect ratio and fits the size limit

##### Example: resize results

| Original | Large copy | Thumbnail |
| -------- | ---------- | --------- |
| 6000 × 4000 | 2048 × 1365 | 800 × 533 |
| 4000 × 6000 | 1365 × 2048 | 533 × 800 |
| 1600 × 1200 | 1600 × 1200 | 800 × 600 |
| 640 × 480 | 640 × 480 | 640 × 480 |

## REMOVED Requirements

### Requirement: Camera settings shown in the viewer

**Reason**: The viewer page that showed camera settings is removed, and the owner accepted that the site no longer shows camera model, lens, aperture, shutter speed or ISO.
**Migration**: None; the settings stay in the original files on the owner's computer.
