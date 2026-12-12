/**
 * The suenot.com palette (src/styles/global.css on the site), light and dark.
 * The README shows the light tiles by default and the dark ones when GitHub
 * is in a dark theme, the same pairing as the site's theme toggle.
 */
export interface Theme {
  id: 'light' | 'dark';
  bg: string;
  panel: string;
  strong: string;
  ink: string;
  ink2: string;
  muted: string;
  line: string;
  lineStrong: string;
  accent: string;
  /** The brightest green, for live things (status dots, the playhead). */
  signal: string;
  /** Activity calendar scale, none to most. */
  cal: [string, string, string, string, string];
}

export const LIGHT: Theme = {
  id: 'light',
  bg: '#ecedef',
  panel: '#f7f7f8',
  strong: '#e2e4e7',
  ink: '#111315',
  ink2: '#41464c',
  muted: '#585e65',
  line: 'rgba(10,12,14,.12)',
  lineStrong: 'rgba(10,12,14,.26)',
  accent: '#0b7a47',
  signal: '#0b7a47',
  cal: ['#d9dbde', '#a9cdb5', '#6fae85', '#2f8a55', '#0b7a47'],
};

export const DARK: Theme = {
  id: 'dark',
  bg: '#0e0f10',
  panel: '#17191b',
  strong: '#202326',
  ink: '#ecedee',
  ink2: '#b0b4b9',
  muted: '#9a9fa5',
  line: 'rgba(255,255,255,.1)',
  lineStrong: 'rgba(255,255,255,.22)',
  accent: '#2fb866',
  signal: '#3bf686',
  cal: ['#1d2023', '#1d4a30', '#237a47', '#2fb866', '#3bf686'],
};

export const THEMES = [LIGHT, DARK] as const;

/** Clawd, the site's pixel critter. Claude orange appears only on him. */
export const CLAWD = { body: '#d97757', eye: '#141413' };

/** Motion curves from docs/motion.md on the site. */
export const EASE_OUT = 'cubic-bezier(.23,1,.32,1)';
export const EASE_IN_OUT = 'cubic-bezier(.77,0,.175,1)';
