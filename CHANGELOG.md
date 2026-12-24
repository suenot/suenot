# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.1.1] - 2026-12-24

### Fixed

- The activity city is up to date every day. It read a slow live API that timed out on most runs, so the calendar stayed at an old date while the rest of the README moved on. It now reads the site's daily snapshot (`/api/activity`) and asks the live API only when the snapshot is missing, partial or older than two days.
- When GitHub or GitLab is unavailable, its earlier days stay in the calendar instead of disappearing from the totals.

### Changed

- Data that could not be refreshed shows as a warning on the Actions run page.

## [1.1.0] - 2026-12-12

### Added

- Code activity as an isometric city: a block per day of the last year, as tall as that day's commits (GitHub and GitLab). The city rises week by week behind one playhead, and a beacon blinks on the busiest day. Under it: active days, longest and current streak.
- "Last 30 days": the public repos with the most commits this month, with a tick per day. Private repos are dropped at fetch time, so their names never reach `data/` or the README.
- "Code on GitHub": the languages of the public repos as one bar with shares, on top of the tech stack.

### Changed

- The README loads faster: about 166 KB gzipped for a desktop view instead of 203 KB, 23 images instead of 26.
  - Images are linked straight from raw.githubusercontent.com; `github.com/.../raw/` answered every image with a redirect first.
  - Font subsets carry only kerning: no ligature, alternate or hinting tables (about a third smaller).
  - Odometer digits are one strip per tile, placed with `<use>` (the stats band went from 37 KB to 10 KB).
  - Blocks that always sit together are one image: the hero with the stats, each section head with its content.
- Project icons follow the site: vector icons (Marketmaker, Profitmaker, Reforms.ai, gaia) are drawn inline as SVG, a few hundred bytes each; raster ones are 72 px WebP instead of PNG. The new Profitmaker logo (no background) and Marketmaker in white on dark come with this.

## [1.0.0] - 2026-12-12

### Added

- Animated profile README in the look of suenot.com: the same palette (light by default, dark when GitHub is dark), Schibsted Grotesk and JetBrains Mono, and the site's motion. The name rises letter by letter under a HUD scan and Clawd lands on the title dot; stats roll like an odometer; the contribution calendar is drawn column by column behind one playhead; a reticle cycles through the project cards.
- Every tile is an SVG with embedded font subsets and CSS animation only, in four variants: light and dark, desktop and phone (under 600 px). With reduced motion the tiles show their final state.
- All facts and wording come from `https://www.suenot.com/profile.json`, the site's contributions API and the GitHub API, cached in `data/`. A daily GitHub Action re-renders and commits only when something changed.

### Removed

- The hand-written README with badges and highlights; its facts now come from the site.
