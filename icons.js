/* Fluent-Style Inline-SVG-Icons für Nimbus OS – eigenständig, ohne fremde Assets. */

const svg = (body, extra = "") =>
  `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${body}</svg>`;

const filled = (body) =>
  `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">${body}</svg>`;

window.NimbusIcons = {
  web: svg(`<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.6 2.4 4 5.6 4 9s-1.4 6.6-4 9c-2.6-2.4-4-5.6-4-9s1.4-6.6 4-9z"/>`),
  link: svg(`<path d="M10 13a5 5 0 0 0 7.1.1l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1-.1l-2 2A5 5 0 0 0 12 20.1l1.1-1.1"/>`),
  files: svg(`<path d="M3 6.5h6l2 2h10V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 6.5V5a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1.5"/>`),
  folder: svg(`<path d="M3 6.5h6l2 2h10V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>`),
  folderOpen: svg(`<path d="M3 7h6l2 2h9a2 2 0 0 1 2 2v1H4l-1 6V7z"/><path d="M4 18l-1-6h19l-1.5 6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/>`),
  notes: svg(`<path d="M5 3h11l3 3v15H5z"/><path d="M16 3v3h3"/><path d="M8 11h8M8 15h6"/>`),
  docs: svg(`<path d="M5 3h14v18H5z"/><path d="M8 8h8M8 12h8M8 16h5"/><path d="M16 3v4h4" opacity=".6"/>`),
  sheets: svg(`<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 9h16M4 14h16M9 4v16M14 4v16"/>`),
  slides: svg(`<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M12 17v3M8 20h8M12 5v4"/>`),
  photos: svg(`<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.4"/><path d="M21 16l-5.5-5L8 18"/><path d="M11 15l-3-3-5 5"/>`),
  image: svg(`<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.4"/><path d="M21 16l-5.5-5L8 18"/>`),
  media: svg(`<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z" fill="currentColor" stroke="none"/>`),
  video: svg(`<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z" fill="currentColor" stroke="none"/>`),
  music: svg(`<path d="M9 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM19 15a2 2 0 1 1-4 0 2 2 0 0 1 4 0z"/><path d="M9 18V6l10-2v11"/><path d="M9 9l10-2"/>`),
  capture: svg(`<path d="M4 7h4l2-2h4l2 2h4v12H4z"/><circle cx="12" cy="13" r="4"/>`),
  calendar: svg(`<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="M8 14h2M12 14h2M16 14h2M8 18h2M12 18h2"/>`),
  clock: svg(`<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>`),
  calc: svg(`<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11h2M8 15h2M12 15h2M16 15h2M8 18h2M12 18h2M16 18h2"/>`),
  terminal: svg(`<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M6 9l3 3-3 3M11 15h6"/>`),
  tasks: svg(`<rect x="3" y="4" width="18" height="4" rx="1"/><rect x="3" y="10" width="18" height="4" rx="1"/><rect x="3" y="16" width="12" height="4" rx="1"/>`),
  settings: svg(`<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>`),
  download: svg(`<path d="M12 4v12"/><path d="M8 12l4 4 4-4"/><path d="M4 20h16"/>`),
  upload: svg(`<path d="M12 16V4"/><path d="M8 8l4-4 4 4"/><path d="M4 20h16"/>`),
  trash: svg(`<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>`),
  home: svg(`<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>`),
  user: svg(`<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4-6 8-6s6.5 2 8 6"/>`),
  search: svg(`<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>`),
  app: svg(`<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>`),
  custom: svg(`<path d="M4 12a8 8 0 1 0 16 0 8 8 0 0 0-16 0z"/><path d="M12 8v8M8 12h8"/>`),
  power: svg(`<path d="M12 4v8"/><path d="M6.3 7.3a8 8 0 1 0 11.4 0"/>`),
  wifi: svg(`<path d="M5 12.5a10 10 0 0 1 14 0M8 16a5 5 0 0 1 8 0"/><circle cx="12" cy="20" r="1" fill="currentColor" stroke="none"/>`),
  sound: svg(`<path d="M4 10h4l5-4v12l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>`),
  notifications: svg(`<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>`),
  battery: svg(`<rect x="3" y="7" width="16" height="10" rx="1.5"/><path d="M21 10v4"/><rect x="5" y="9" width="11" height="6" rx=".5" fill="currentColor" stroke="none"/>`),
  chevron: svg(`<path d="M6 15l6-6 6 6"/>`),
  grid: svg(`<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>`),
  desktop: svg(`<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>`),
  lock: svg(`<rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>`),
  cloud: svg(`<path d="M17.5 19a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.5 2A3.5 3.5 0 0 0 6 19z"/>`),
  pdf: svg(`<path d="M5 3h11l3 3v15H5z"/><path d="M8 12h8M8 16h5"/><text x="7" y="10" font-size="4" fill="currentColor" stroke="none">PDF</text>`),
  file: svg(`<path d="M5 3h11l3 3v15H5z"/><path d="M16 3v3h3"/>`),
  pin: svg(`<path d="M12 4v9"/><path d="M8 13h8"/><path d="M12 13l5 7M12 13l-5 7"/>`),

  filledStart: filled(`<path d="M12 2l2.6 7.4H22l-6.3 4.6 2.4 7.4L12 16.8l-6.1 4.6 2.4-7.4L2 9.4h7.4z"/>`),
};
