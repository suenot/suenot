# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-12-12

### Added

- Animated profile README in the look of suenot.com: the same palette (light by default, dark when GitHub is dark), Schibsted Grotesk and JetBrains Mono, and the site's motion. The name rises letter by letter under a HUD scan and Clawd lands on the title dot; stats roll like an odometer; the contribution calendar is drawn column by column behind one playhead; a reticle cycles through the project cards.
- Every tile is an SVG with embedded font subsets and CSS animation only, in four variants: light and dark, desktop and phone (under 600 px). With reduced motion the tiles show their final state.
- All facts and wording come from `https://www.suenot.com/profile.json`, the site's contributions API and the GitHub API, cached in `data/`. A daily GitHub Action re-renders and commits only when something changed.

### Removed

- The hand-written README with badges and highlights; its facts now come from the site.
