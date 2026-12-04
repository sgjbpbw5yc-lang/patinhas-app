// Ícones de traço (currentColor, 2px, cantos arredondados) no lugar dos emojis coloridos de navegação e controles.
// Decorativos (aria-hidden): o texto ao lado dá o nome. A pata vive só no emblema; nenhum ícone de pata aqui.
const PATHS = {
  user:     <><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c.6-3.7 3.6-5.6 7.5-5.6s6.9 1.9 7.5 5.6"/></>,
  pin:      <><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></>,
  heart:    <path d="M12 20s-7.5-4.7-7.5-10.4A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.4C19.5 15.3 12 20 12 20z"/>,
  support:  <path d="M12 20s-7.5-4.7-7.5-10.4A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.4C19.5 15.3 12 20 12 20z"/>,
  chat:     <path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 16h-8l-4.5 3.5V16H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 5z"/>,
  search:   <><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></>,
  bars:     <path d="M5 20V11M12 20V5M19 20v-6"/>,
  card:     <rect x="6" y="3.5" width="12" height="17" rx="2.5"/>,
  grid:     <><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></>,
  alert:    <><path d="M12 4l9 15.5H3z"/><path d="M12 10v4.2M12 17h.01"/></>,
  check:    <path d="M5 12.5l4.5 4.5L19 7.5"/>,
  info:     <><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/></>,
  chevron:  <path d="M6 9l6 6 6-6"/>,
  back:     <path d="M15 5l-7 7 7 7"/>,
  camera:   <><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.2-2h5.6L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.2"/></>,
  book:     <path d="M12 6.5C10 5 7 4.6 4 5v13c3-.4 6 0 8 1.5 2-1.5 5-1.9 8-1.5V5c-3-.4-6 0-8 1.5zM12 6.5v13"/>,
  hourglass:<path d="M7 4h10M7 20h10M8 4v3.5c0 1.6 1.2 2.6 4 4.5-2.8 1.9-4 2.9-4 4.5V20M16 4v3.5c0 1.6-1.2 2.6-4 4.5 2.8 1.9 4 2.9 4 4.5V20"/>,
  eye:      <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></>,
  house:    <><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></>,
  mail:     <><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/></>,
  logout:   <><path d="M10 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20H10"/><path d="M15 8l4 4-4 4M19 12H9.5"/></>,
};

export const Icon = ({ name, size = 18, strokeWidth = 2, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
    aria-hidden="true" focusable="false" style={{display:"inline-block",verticalAlign:"-3px",flexShrink:0,...style}}>
    {PATHS[name]}
  </svg>
);
