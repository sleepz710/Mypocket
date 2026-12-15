const paths = {
  grip: 'M5 9h14M5 15h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  warning: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 7.5v6M12 16.5h.01',
  food: 'M7 3v6.5M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2 1.2-3 3.5-3 6.5V13h3',
  drink: 'M6 8h12l-1.3 11.1A2 2 0 0 1 14.7 21H9.3a2 2 0 0 1-2-1.9L6 8zM5 8h14M12 8l1.5-5H17',
  transport: 'M8 3h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM5 10h14M8.5 13.5h.01M15.5 13.5h.01M8.5 17L6.5 21M15.5 17l2 4',
  shopping: 'M5 8h14l-1 12.2a1 1 0 0 1-1 .8H7a1 1 0 0 1-1-.8L5 8zM9 10V7a3 3 0 0 1 6 0v3',
  daily: 'M3 4h2.2l2.3 10.5h10l2-7.5H6.2M8 19.5a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0zM15.5 19.5a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0z',
  fun: 'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.5a2.5 2.5 0 0 0 0 5V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.5a2.5 2.5 0 0 0 0-5V7zM14.5 5v2M14.5 11v2M14.5 17v2',
  home: 'M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5',
  phone: 'M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 18h2',
  health: 'M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z',
  study: 'M12 6.5C10.5 5 8 4.5 4 4.5v13c4 0 6.5.5 8 2c1.5-1.5 4-2 8-2v-13c-4 0-6.5.5-8 2zM12 6.5v13',
  sport: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM3 12h18M12 3v18M5.6 5.6c3.5 3.5 3.5 9.3 0 12.8M18.4 5.6c-3.5 3.5-3.5 9.3 0 12.8',
  gift: 'M4 9h16v4H4zM5.5 13h13v7h-13zM12 9v11M12 9c-1.5-3-5.5-4-5.5-1.5S10 9 12 9zM12 9c1.5-3 5.5-4 5.5-1.5S14 9 12 9z',
  travel: 'M5 8h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8M8 8v12M16 8v12',
  other: 'M4.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0zM10.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0zM16.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0z',
  salary: 'M4 8h16v11H4zM9 8V5.5h6V8M4 13h16',
  bonus: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z',
  parttime: 'M5 6h14v9H5zM3 18.5h18',
  invest: 'M4 17l5-5 4 4 7-7M15 9h5v5',
  redpacket: 'M6 3.5h12a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1zM5 8.5c2 2 4.5 3 7 3s5-1 7-3M12 14v3',
  details: 'M9.5 6.5h10M9.5 12h10M9.5 17.5h10M4.8 6.5h.01M4.8 12h.01M4.8 17.5h.01',
  stats: 'M5.5 19.5v-6M12 19.5V5M18.5 19.5v-9.5',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13zM15.5 15.5L20 20',
  previous: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  chevron: 'M9 5l7 7-7 7',
  eye: 'M2.5 12S6 5.5 12 5.5S21.5 12 21.5 12S18 18.5 12 18.5S2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
  hidden: 'M3 3l18 18M10.6 6.1A9.6 9.6 0 0 1 12 6c6 0 9.5 6 9.5 6a16 16 0 0 1-2.6 3.3M6.6 6.6C3.9 8.3 2.5 12 2.5 12S6 18 12 18c1.7 0 3.2-.5 4.4-1.2M9.9 9.9a3 3 0 0 0 4.2 4.2',
  calendar: 'M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 10.5h16M8 4v4M16 4v4',
  backspace: 'M9 5.5h10a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H9L3.5 12zM11.5 9.5l5 5M16.5 9.5l-5 5',
  down: 'M12 5v14M6 13l6 6 6-6',
  edit: 'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4',
  export: 'M12 14V3M8 7l4-4 4 4M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7',
  import: 'M12 3v11M8 10l4 4 4-4M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5',
  table: 'M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14',
  reminder: 'M12 3a6 6 0 0 0-6 6c0 5-2 6.5-2 6.5h16S18 14 18 9a6 6 0 0 0-6-6zM10 19.5a2 2 0 0 0 4 0',
  budget: 'M4 7.5A2.5 2.5 0 0 1 6.5 5H17v3.5M4 7.5V17a2 2 0 0 0 2 2h14V8.5H6.5A2.5 2.5 0 0 1 4 7.5zM16 13.8h.01',
  category: 'M4 4h7l9 9-7 7-9-9zM8 8h.01',
  template: 'M13 3L5 14h6l-1 7 8-11h-6z',
  recurring: 'M20 10a8 8 0 0 0-14-3L3 10m0-5v5h5M4 14a8 8 0 0 0 14 3l3-3m0 5v-5h-5',
  theme: 'M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.6c0-1.2-1-1.4-1-2.4c0-.8.7-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.2-4-7.5-9-7.5zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  trash: 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
};

const settings = `
  <circle cx="12" cy="12" r="7.6" stroke-width="3.4" stroke-dasharray="3 2.97"/>
  <circle cx="12" cy="12" r="5.4" stroke-width="2"/>
  <circle cx="12" cy="12" r="1.8" stroke-width="1.6"/>`;

export function icon(name, size = 24, stroke = 1.8) {
  const shape = name === 'settings' ? settings : `<path d="${paths[name]}"/>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shape}</svg>`;
}
