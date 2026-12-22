// Dual-season system. Each season is plain data: palette tokens, copy and
// which motifs / ambient particles it uses. Add a season by adding an entry.

export const SEASONS = {
  xmas: {
    id: 'xmas',
    label: 'Christmas & New Year',
    shortLabel: 'Xmas & New Year',
    greeting: 'Merry Christmas',
    subline: '& Happy New Year 2027',
    palette: {
      page: '#F3EDE1',
      paper: '#FBF7EE',
      ink: '#1B3426',
      primary: '#1F5A3A', // evergreen
      primaryDark: '#163F29',
      secondary: '#F1E4CB', // cream
      accent: '#B3263A', // berry
      soft: '#E6D6B6',
      gold: '#C9A24B',
      particle: '#FFFFFF',
    },
    motifs: ['pine', 'tree', 'holly', 'snowflake', 'twinkle'],
    particles: 'snow',
  },
  tet: {
    id: 'tet',
    label: 'Tết',
    shortLabel: 'Tết',
    greeting: 'Happy Lunar New Year',
    subline: 'Year of the Goat · 2027',
    palette: {
      page: '#FFF6E6',
      paper: '#FFFCF4',
      ink: '#6E2618',
      primary: '#D99A12', // apricot gold
      primaryDark: '#A8700A',
      secondary: '#F7CBD3', // blush
      accent: '#C8312B', // lantern red
      soft: '#FBE6B0',
      gold: '#D4A017',
      particle: '#F49AB2',
    },
    motifs: ['mai', 'dao', 'lantern', 'twinkle', 'maiBranch', 'daoBranch'],
    particles: 'petals',
  },
};

export function defaultSeasonFor(date = new Date()) {
  const m = date.getMonth(); // 0 = Jan
  return m === 0 || m === 1 ? 'tet' : 'xmas';
}

export function applySeasonToDocument(seasonId) {
  const s = SEASONS[seasonId] || SEASONS.xmas;
  const root = document.documentElement;
  root.dataset.season = s.id;
  for (const [k, v] of Object.entries(s.palette)) {
    root.style.setProperty(`--s-${k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())}`, v);
  }
}
