/**
 * SubjectIcon renders a small inline-SVG glyph for a subject name.
 *
 * Subject icons stored in exam data are emoji strings; rendered raw they vary
 * by platform and break the site's icon language, so surfaces should render
 * this component (keyed on the subject label) instead of `{meta.icon}`.
 * Labels resolve through an exact map then keyword rules; anything unknown
 * falls back to a neutral list glyph.
 */
const GLYPHS: Record<string, JSX.Element> = {
  book: (
    <g>
      <path d="M12 6c-2-1.5-5-2-8-2v13c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zm0 0v13" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  chat: (
    <g>
      <path d="M4 5.5h16v10H9l-5 4v-14z" strokeLinejoin="round" />
      <path d="M9 12h6" strokeLinecap="round" />
    </g>
  ),
  pen: (
    <g>
      <path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z" strokeLinejoin="round" />
      <path d="M14.5 6.5l3 3" strokeLinecap="round" />
    </g>
  ),
  mic: (
    <g>
      <rect x="9" y="3" width="6" height="10" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" strokeLinecap="round" />
    </g>
  ),
  ear: (
    <g>
      <path d="M8 9.5a4 4 0 0 1 8 .5c0 3-2 4-2 6.5a4.5 4.5 0 0 1-9-.5" strokeLinecap="round" />
      <path d="M12 12.5c0 1.5-1 2-1 3.5" strokeLinecap="round" />
    </g>
  ),
  text: (
    <g>
      <path d="M5 6V4h14v2M12 4v16M9 20h6" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  sigma: (
    <g>
      <path d="M18 4H6l6 8-6 8h12" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  numbers: (
    <g>
      <path d="M6 4v16M6 12h9M15 8v12" strokeLinecap="round" />
      <circle cx="18" cy="17" r="2.4" />
    </g>
  ),
  chart: (
    <g>
      <path d="M4 4v16h16" strokeLinecap="round" />
      <path d="M8.5 16v-5M12.5 16V8M16.5 16v-3" strokeLinecap="round" />
    </g>
  ),
  puzzle: (
    <g>
      <path d="M10 4h3v3a1.5 1.5 0 0 0 3 0V4h4v4h-3a1.5 1.5 0 0 0 0 3h3v5h-5v-2a1.5 1.5 0 0 0-3 0v2H6v-6h4V4z" strokeLinejoin="round" />
    </g>
  ),
  shapes: (
    <g>
      <circle cx="8" cy="8" r="3.5" />
      <path d="M16.5 4.5L20 11H13l3.5-6.5z" strokeLinejoin="round" />
      <rect x="13" y="14" width="6" height="6" />
    </g>
  ),
  brain: (
    <g>
      <path d="M12 4a3 3 0 0 0-3-1C6 3 4 5 4 8c-1.5.5-2 2-1.5 3.5C1.5 13 3 14.5 4.5 14c.5 2.5 2.5 4 5 4 1 1.5 3 2 4.5 2s3.5-.5 4.5-2c2.5 0 4.5-1.5 5-4 1.5.5 3-1 2-2.5.5-1.5 0-3-1.5-3.5C23 5 21 3 18 3c-1.5 0-2.5.5-3 1A3 3 0 0 0 12 4z" strokeLinejoin="round" />
      <path d="M12 4v16" strokeLinecap="round" />
    </g>
  ),
  flask: (
    <g>
      <path d="M9 3h6M10 3v5l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-3.5L14 8V3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7.5 15h9" strokeLinecap="round" />
    </g>
  ),
  atom: (
    <g>
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <ellipse cx="12" cy="12" rx="9" ry="3.6" />
      <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" />
    </g>
  ),
  column: (
    <g>
      <path d="M5 4h14M6.5 4v2.5M17.5 4v2.5M7 20h10M9 6.5v11M12 6.5v11M15 6.5v11" strokeLinecap="round" />
      <path d="M7 17.5h10M9 6.5h6" strokeLinecap="round" />
    </g>
  ),
  globe: (
    <g>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c-4.5 5-4.5 12 0 17M12 3.5c4.5 5 4.5 12 0 17" strokeLinecap="round" />
    </g>
  ),
  flag: (
    <g>
      <path d="M6 3.5V21" strokeLinecap="round" />
      <path d="M6 4.5h11l-2.5 3.5L17 11.5H6" strokeLinejoin="round" />
    </g>
  ),
  compass: (
    <g>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M15.5 8.5l-2 5-5 2 2-5 5-2z" strokeLinejoin="round" />
    </g>
  ),
  cross: (
    <g>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8.5v7M8.5 12h7" strokeLinecap="round" />
    </g>
  ),
  heart: (
    <g>
      <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 3c0 5.4-7.5 10-7.5 10z" strokeLinejoin="round" />
    </g>
  ),
  stethoscope: (
    <g>
      <path d="M6 3.5v5a4 4 0 0 0 8 0v-5" strokeLinecap="round" />
      <path d="M10 12.5V15a4.5 4.5 0 0 0 9 0v-1.5" strokeLinecap="round" />
      <circle cx="19" cy="11" r="1.6" />
    </g>
  ),
  scales: (
    <g>
      <path d="M12 4v16M8 20h8M12 6H5m7 0h7" strokeLinecap="round" />
      <path d="M5 6l-2.5 6a2.8 2.8 0 0 0 5 0L5 6zM19 6l-2.5 6a2.8 2.8 0 0 0 5 0L19 6z" strokeLinejoin="round" />
    </g>
  ),
  shieldcheck: (
    <g>
      <path d="M12 2.5l7.5 3v6c0 4.8-3.2 7.9-7.5 9.5C7.7 19.4 4.5 16.3 4.5 11.5v-6L12 2.5z" strokeLinejoin="round" />
      <path d="M9 11.8l2 2 3.5-4" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  cap: (
    <g>
      <path d="M12 4L2.5 9 12 14l7.5-3.9V15" strokeLinejoin="round" />
      <path d="M6.5 11.5V16c0 1.2 2.5 2.5 5.5 2.5s5.5-1.3 5.5-2.5v-4.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  doc: (
    <g>
      <path d="M6 3.5h8L19 8.5V20.5H6V3.5z" strokeLinejoin="round" />
      <path d="M13.5 3.5v5.5H19" strokeLinejoin="round" />
      <path d="M9 13.5h6M9 17h6" strokeLinecap="round" />
    </g>
  ),
  ledger: (
    <g>
      <path d="M6 3.5h12V20.5H6V3.5z" strokeLinejoin="round" />
      <path d="M6 3.5L4.5 5v15.5H6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9.5 8h5M9.5 12h5M9.5 16h3" strokeLinecap="round" />
    </g>
  ),
  calculator: (
    <g>
      <rect x="6" y="3" width="12" height="18" rx="2" />
      <path d="M9 7h6" strokeLinecap="round" />
      <circle cx="9.5" cy="12" r="0.9" />
      <circle cx="14.5" cy="12" r="0.9" />
      <circle cx="9.5" cy="16" r="0.9" />
      <circle cx="14.5" cy="16" r="0.9" />
    </g>
  ),
  receipt: (
    <g>
      <path d="M6 3.5h12V20.5l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 20.5V3.5z" strokeLinejoin="round" />
      <path d="M9.5 8.5h5M9.5 12.5h5" strokeLinecap="round" />
    </g>
  ),
  search: (
    <g>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15l5.5 5.5" strokeLinecap="round" />
      <path d="M8 10.5l1.8 1.8 3.2-3.6" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  briefcase: (
    <g>
      <rect x="3.5" y="7.5" width="17" height="12" rx="2" />
      <path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 12.5h17" strokeLinecap="round" />
    </g>
  ),
  list: (
    <g>
      <path d="M4 5h16M4 12h16M4 19h10" strokeLinecap="round" />
    </g>
  ),
  cloud: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5z" strokeLinejoin="round" />
    </g>
  ),
  cylinder: (
    <g>
      <ellipse cx="12" cy="6" rx="7" ry="2.8" />
      <path d="M5 6v12c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8V6" strokeLinecap="round" />
      <path d="M5 12c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8" strokeLinecap="round" />
    </g>
  ),
  nodes: (
    <g>
      <circle cx="5" cy="12" r="2" />
      <circle cx="19" cy="6" r="2" />
      <circle cx="19" cy="18" r="2" />
      <path d="M6.8 10.8l10.4-3.6M6.8 13.2l10.4 3.6" strokeLinecap="round" />
    </g>
  ),
  shield: (
    <g>
      <path d="M12 2.5l7.5 3v6c0 4.8-3.2 7.9-7.5 9.5C7.7 19.4 4.5 16.3 4.5 11.5v-6L12 2.5z" strokeLinejoin="round" />
    </g>
  ),
  lock: (
    <g>
      <rect x="5.5" y="10.5" width="13" height="10" rx="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" strokeLinecap="round" />
      <circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none" />
    </g>
  ),
  key: (
    <g>
      <circle cx="8.5" cy="12" r="4" />
      <path d="M12.5 12H21M18 12v3M21 12v2.2" strokeLinecap="round" />
    </g>
  ),
  bolt: (
    <g>
      <path d="M13 2.5L5.5 13.5H11L10 21.5l7.5-11H12l1-8z" strokeLinejoin="round" />
    </g>
  ),
  coin: (
    <g>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5v9M9.5 9.5c0-1.2 1.1-2 2.5-2s2.5.8 2.5 2-1 1.8-2.5 2.2-2.5 1-2.5 2.2 1.1 2 2.5 2 2.5-.8 2.5-2" strokeLinecap="round" />
    </g>
  ),
  wrench: (
    <g>
      <path d="M14.5 6.5a4 4 0 0 0-5.6 4.9L3 17.3V21h3.7l5.9-5.9a4 4 0 0 0 4.9-5.6l-2.8 2.8-2.5-.7-.7-2.5 3-2.6z" strokeLinejoin="round" />
    </g>
  ),
  monitor: (
    <g>
      <rect x="3" y="4.5" width="18" height="12" rx="1.5" />
      <path d="M9 20.5h6M12 16.5v4" strokeLinecap="round" />
      <path d="M9.5 12.5l1.8 1.8 3.2-3.6" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  box: (
    <g>
      <path d="M12 2.8l7.5 4v8.4L12 19.2l-7.5-4V6.8L12 2.8z" strokeLinejoin="round" />
      <path d="M4.5 6.8L12 11l7.5-4.2M12 11v8.2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  code: (
    <g>
      <path d="M9 9l-5 3 5 3M15 9l5 3-5 3" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  terminal: (
    <g>
      <rect x="3" y="4.5" width="18" height="15" rx="2" />
      <path d="M7 9.5l3 3-3 3M12.5 15.5H17" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  rocket: (
    <g>
      <path d="M12 15c5-4 7-8.5 7-13-4.5 0-9 2-13 7l6 6z" strokeLinejoin="round" />
      <circle cx="15" cy="9" r="1.6" />
      <path d="M6 15c-1.5 1-2.5 3-3 5 .5-.5 4-1.5 5-3M9 12l-4 4M12 9l4-4" strokeLinecap="round" />
    </g>
  ),
  gear: (
    <g>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8" strokeLinecap="round" />
    </g>
  ),
  gauge: (
    <g>
      <path d="M4 16a8 8 0 1 1 16 0" strokeLinecap="round" />
      <path d="M12 16l4-5" strokeLinecap="round" />
      <circle cx="12" cy="16" r="1.4" fill="currentColor" stroke="none" />
    </g>
  ),
  link: (
    <g>
      <path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.6-5.6L12 7.2M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.6 5.6l1.4-1.4" strokeLinecap="round" />
    </g>
  ),
  eye: (
    <g>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.5" />
    </g>
  ),
  plug: (
    <g>
      <path d="M9 3.5V8M15 3.5V8M6.5 8h11v5.5a5.5 5.5 0 0 1-11 0V8zM12 19v2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  wifi: (
    <g>
      <circle cx="12" cy="17.5" r="1.2" fill="currentColor" stroke="none" />
      <path d="M7.5 13.5a6.5 6.5 0 0 1 9 0M4.8 10.8a10.3 10.3 0 0 1 14.4 0M2.5 8a13.5 13.5 0 0 1 19 0" strokeLinecap="round" />
    </g>
  ),
  table: (
    <g>
      <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" />
      <path d="M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10" strokeLinecap="round" />
    </g>
  ),
  filter: (
    <g>
      <path d="M3.5 4.5h17l-6.5 7.5v6l-4 2v-8L3.5 4.5z" strokeLinejoin="round" />
    </g>
  ),
  board: (
    <g>
      <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" />
      <path d="M9.2 4.5v15M14.8 4.5v15" strokeLinecap="round" />
      <rect x="5" y="7" width="2.7" height="3" rx="0.8" />
      <rect x="10.7" y="7" width="2.7" height="5" rx="0.8" />
      <rect x="16.4" y="7" width="2.7" height="2" rx="0.8" />
    </g>
  ),
  calendar: (
    <g>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 9.5h17M8 3v3.5M16 3v3.5" strokeLinecap="round" />
      <path d="M7.5 13.5h3M7.5 17h6" strokeLinecap="round" />
    </g>
  ),
  users: (
    <g>
      <circle cx="9" cy="8.5" r="3" />
      <path d="M3.5 19.5c.5-3 2.8-4.5 5.5-4.5s5 1.5 5.5 4.5" strokeLinecap="round" />
      <path d="M15 5.7a3 3 0 0 1 0 5.6M17.5 15.3c1.7.7 2.7 2 3 4.2" strokeLinecap="round" />
    </g>
  ),
  cycle: (
    <g>
      <path d="M19 12a7 7 0 0 0-12-4.9M5 12a7 7 0 0 0 12 4.9" strokeLinecap="round" />
      <path d="M7 3.5v3.6h3.6M17 20.5v-3.6h-3.6" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  layers: (
    <g>
      <path d="M12 3l9 4.5-9 4.5-9-4.5L12 3z" strokeLinejoin="round" />
      <path d="M4.5 12.5L12 16.2l7.5-3.7M4.5 16.5L12 20.2l7.5-3.7" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  chip: (
    <g>
      <rect x="7" y="7" width="10" height="10" rx="1.5" />
      <rect x="10" y="10" width="4" height="4" />
      <path d="M9 4v3M15 4v3M9 17v3M15 17v3M4 9h3M4 15h3M17 9h3M17 15h3" strokeLinecap="round" />
    </g>
  ),
  spark: (
    <g>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4" strokeLinecap="round" />
      <path d="M12 10l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" strokeLinejoin="round" />
    </g>
  ),
  lamp: (
    <g>
      <path d="M4 17h12l-3-6H7l-3 6zM16 13l3-1" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M9 11c0-2 1-3.5 3-4.5" strokeLinecap="round" />
      <circle cx="12.5" cy="4.5" r="1.2" />
      <path d="M3 21h13" strokeLinecap="round" />
    </g>
  ),
  cloche: (
    <g>
      <path d="M4 17.5h16" strokeLinecap="round" />
      <path d="M5.5 17.5a6.5 6.5 0 0 1 13 0" strokeLinecap="round" />
      <circle cx="12" cy="8.5" r="1" fill="currentColor" stroke="none" />
      <path d="M12 7.5V6" strokeLinecap="round" />
    </g>
  ),
  flame: (
    <g>
      <path d="M12 21.5c-4 0-6.5-2.6-6.5-6 0-4 3.5-6.5 4.5-10 .1 2 1 3 2 3.5C11.5 6 13 4 13 2.5c3 2.5 5.5 5.5 5.5 10 0 5.4-2.5 9-6.5 9z" strokeLinejoin="round" />
    </g>
  ),
  broom: (
    <g>
      <path d="M14 3.5L8.5 13" strokeLinecap="round" />
      <path d="M8.5 13l-4 7.5h9L11 13" strokeLinejoin="round" />
      <path d="M7.5 16.5h6" strokeLinecap="round" />
    </g>
  ),
  mug: (
    <g>
      <path d="M5 9h11v7.5A3.5 3.5 0 0 1 12.5 20h-4A3.5 3.5 0 0 1 5 16.5V9z" strokeLinejoin="round" />
      <path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16" strokeLinecap="round" />
      <path d="M9 5.5c0-1 .8-1 .8-2M12.5 5.5c0-1 .8-1 .8-2" strokeLinecap="round" />
    </g>
  ),
  checklist: (
    <g>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V2.8h6V4" strokeLinecap="round" />
      <path d="M9 12l1.8 1.8L14.5 10" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 17.5h6" strokeLinecap="round" />
    </g>
  ),
  scroll: (
    <g>
      <path d="M7 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7" strokeLinecap="round" />
      <path d="M7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2" strokeLinecap="round" />
      <path d="M7 4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2" strokeLinecap="round" />
      <path d="M13 12h5" strokeLinecap="round" />
    </g>
  ),
  trend: (
    <g>
      <path d="M3.5 3.5v17h17" strokeLinecap="round" />
      <path d="M7 15l3.5-3.5 2.5 2.5 5-5.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14.5 8.5H18V12" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
};

/** Exact subject label (lowercased, trimmed) -> glyph key. */
const BY_LABEL: Record<string, string> = {
  mathematics: 'sigma',
  math: 'sigma',
  science: 'flask',
  'reading comprehension': 'book',
  reading: 'book',
  english: 'book',
  'english language': 'book',
  filipino: 'chat',
  'language proficiency': 'chat',
  'verbal ability': 'chat',
  'verbal aptitude': 'chat',
  'verbal reasoning': 'chat',
  writing: 'pen',
  'analytical writing': 'pen',
  speaking: 'mic',
  listening: 'ear',
  grammar: 'text',
  vocabulary: 'text',
  'quantitative ability': 'numbers',
  'quantitative reasoning': 'numbers',
  'numerical ability': 'numbers',
  'mathematical ability': 'numbers',
  'data insights': 'chart',
  'analytical ability': 'puzzle',
  'reasoning ability': 'puzzle',
  'logical reasoning': 'puzzle',
  'inductive reasoning': 'puzzle',
  'abstract reasoning': 'shapes',
  'perceptual acuity': 'shapes',
  'general ability': 'brain',
  'mental ability': 'brain',
  aptitude: 'shapes',
  'general information': 'compass',
  'general knowledge': 'compass',
  'scientific ability': 'atom',
  'foundations of nursing': 'cross',
  'maternal & child nursing': 'heart',
  'maternal and child nursing': 'heart',
  'medical-surgical nursing': 'stethoscope',
  'psychiatric nursing': 'brain',
  'civil law': 'scales',
  'criminal law': 'scales',
  'labor law and social legislation': 'scales',
  'political and international law': 'scales',
  'mercantile and commercial law': 'scales',
  'remedial law': 'scales',
  'legal and judicial ethics': 'scales',
  'regulatory framework for business transactions': 'scales',
  'taxation law': 'receipt',
  taxation: 'receipt',
  'financial accounting and reporting': 'ledger',
  'advanced financial accounting and reporting': 'ledger',
  journalizing: 'ledger',
  'journalizing transactions': 'ledger',
  'posting transactions': 'ledger',
  'trial balance': 'ledger',
  'financial statements': 'ledger',
  auditing: 'search',
  'management advisory services': 'briefcase',
  'professional education': 'cap',
  'general education': 'cap',
  'clerical ability': 'doc',
  'philippine and world history': 'column',
  'foreign affairs and international relations': 'flag',
  'network fundamentals': 'nodes',
  'network access': 'nodes',
  'ip connectivity': 'plug',
  'ip services': 'plug',
  'networking concepts': 'nodes',
  'networking and connectivity': 'nodes',
  'cloud concepts': 'cloud',
  'cloud concepts and benefits': 'cloud',
  'digital transformation with google cloud': 'rocket',
  'network security': 'shield',
  'security fundamentals': 'shield',
  'security and compliance': 'shield',
  'configuring access and security': 'key',
  'identity and security': 'key',
  'monitoring, logging, and remediation': 'monitor',
  'monitoring and responsible ai': 'gauge',
  'billing, pricing and support': 'coin',
  'pricing, billing, and support': 'coin',
  'cost and performance optimization': 'trend',
  'networking and content delivery': 'wifi',
  'deployment, provisioning, and automation': 'wrench',
  'deployment and orchestration': 'wrench',
  'maintaining and repairing': 'wrench',
  'setting up networks': 'plug',
  'configuring computer systems': 'gear',
  'installing computer systems': 'box',
  programming: 'code',
  'object-oriented programming': 'code',
  'concurrency and modules': 'code',
  'iac concepts and terraform workflow': 'code',
  'implement and manage storage': 'cylinder',
  storage: 'cylinder',
  'storing and modeling data': 'cylinder',
  databases: 'cylinder',
  'retrieving and restricting data': 'table',
  'joins and subqueries': 'table',
  'data preparation and retrieval': 'filter',
  'machine learning and reliability': 'gauge',
  evaluation: 'gauge',
  'monitoring and evaluation': 'gauge',
  'computer vision solutions': 'eye',
  'computer vision and nlp': 'eye',
  'natural language and knowledge mining': 'chat',
  'large language models': 'chat',
  'machine learning': 'chip',
  'deep learning frameworks': 'layers',
  'deep learning and neural networks': 'layers',
  'generative ai workloads': 'spark',
  'generative ai and agentic solutions': 'spark',
  'fundamentals of ai and ml': 'book',
  'fundamentals of generative ai': 'book',
  'data science methodology': 'flask',
  'data analysis and visualization': 'chart',
  'data preparation for ml': 'filter',
  'data and model pipelines': 'link',
  'python and databases for data science': 'terminal',
  'scrum theory and principles': 'cycle',
  'scrum framework': 'cycle',
  'roles, events, and artifacts': 'users',
  'definition of done and value': 'flag',
  'service value system': 'heart',
  'service management concepts': 'gear',
  'the four dimensions': 'layers',
  'guiding principles': 'scroll',
  'project management professional': 'checklist',
  'managing and provisioning infrastructure': 'wrench',
  'managing operations and incidents': 'gauge',
  'general security concepts': 'shield',
  'threats, vulnerabilities, and mitigations': 'shield',
  'securing networks and data': 'lock',
  'identity and access': 'key',
  'security architecture': 'shield',
  'security operations': 'eye',
  'network operations': 'monitor',
  'network troubleshooting': 'wrench',
  'network implementation': 'nodes',
  'troubleshooting': 'wrench',
  'troubleshooting and optimization': 'wrench',
  'ip addressing': 'plug',
  'food safety and sanitation': 'shieldcheck',
  'prepare appetizers and salads': 'cloche',
  'prepare desserts': 'cloche',
  'prepare poultry and meat dishes': 'cloche',
  'prepare soups and stocks': 'cloche',
  'provide housekeeping services to guests': 'broom',
  'provide valet and laundry services': 'broom',
  'clean and prepare rooms': 'spark',
  'perform fillet and groove welds': 'spark',
  'weld carbon steel pipes': 'spark',
  'weld carbon steel plates': 'spark',
  'install electrical protective devices': 'bolt',
  'install wiring devices': 'bolt',
  'install electrical wiring': 'plug',
  'occupational safety and health': 'shieldcheck',
  'process': 'gear',
  'people': 'users',
  'business environment': 'briefcase',
  'azure architecture & services': 'cloud',
  'infrastructure and application modernization': 'rocket',
  'design resilient architectures': 'layers',
  'design high-performing architectures': 'layers',
  'development with aws services': 'code',
  'design solutions for organizational complexity': 'layers',
  'design for new solutions': 'layers',
  'continuous improvement for existing solutions': 'cycle',
  'accelerate migration and modernization': 'rocket',
  'itil practices': 'layers',
  'oci core services': 'cloud',
  'single-row and group functions': 'code',
  'java language fundamentals': 'mug',
  'collections, streams, and generics': 'code',
  'designing and planning solutions': 'layers',
  'ingesting and processing data': 'filter',
  'applications of foundation models': 'chip',
  'modules and providers': 'code',
  'application design and build': 'layers',
  'minimize microservice vulnerabilities': 'shield',
};

/**
 * Keyword fallback rules, most specific first. Labels not matched here (or
 * above) render the neutral list glyph.
 */
const KEYWORDS: Array<[string, string]> = [
  ['mathematic', 'sigma'],
  ['quantitative', 'numbers'],
  ['numerical', 'numbers'],
  ['data insight', 'chart'],
  ['analy', 'puzzle'],
  ['reasoning', 'puzzle'],
  ['logical', 'puzzle'],
  ['abstract', 'shapes'],
  ['perceptual', 'shapes'],
  ['reading', 'book'],
  ['english', 'book'],
  ['language proficiency', 'chat'],
  ['filipino', 'chat'],
  ['verbal', 'chat'],
  ['writ', 'pen'],
  ['speak', 'mic'],
  ['listen', 'ear'],
  ['grammar', 'text'],
  ['vocab', 'text'],
  ['nurs', 'cross'],
  ['maternal', 'heart'],
  ['psychiatr', 'brain'],
  ['mental ability', 'brain'],
  ['science', 'flask'],
  ['history', 'column'],
  ['law', 'scales'],
  ['ethic', 'shieldcheck'],
  ['tax', 'receipt'],
  ['ledger', 'ledger'],
  ['journal', 'ledger'],
  ['accounting', 'ledger'],
  ['audit', 'search'],
  ['advisory', 'briefcase'],
  ['manag', 'briefcase'],
  ['educat', 'cap'],
  ['teach', 'cap'],
  ['clerical', 'doc'],
  ['cloud', 'cloud'],
  ['server', 'cylinder'],
  ['storage', 'cylinder'],
  ['database', 'cylinder'],
  ['data ', 'cylinder'],
  ['network', 'nodes'],
  ['secur', 'shield'],
  ['identity', 'key'],
  ['access', 'key'],
  ['monitor', 'monitor'],
  ['observability', 'eye'],
  ['vision', 'eye'],
  ['bill', 'coin'],
  ['pric', 'coin'],
  ['cost', 'coin'],
  ['deploy', 'wrench'],
  ['provision', 'wrench'],
  ['operation', 'wrench'],
  ['maint', 'wrench'],
  ['troubleshoot', 'wrench'],
  ['terraform', 'code'],
  ['code', 'code'],
  ['program', 'code'],
  ['python', 'terminal'],
  ['automat', 'gear'],
  ['config', 'gear'],
  ['setup', 'gear'],
  ['orchestrat', 'layers'],
  ['kubernetes', 'wheel'],
  ['container', 'box'],
  ['docker', 'box'],
  ['ai', 'chip'],
  ['machine learning', 'chip'],
  ['ml ', 'chip'],
  ['neural', 'layers'],
  ['deep learning', 'layers'],
  ['generative', 'spark'],
  ['genai', 'spark'],
  ['llm', 'chat'],
  ['nlp', 'chat'],
  ['prompt', 'chat'],
  ['chat', 'chat'],
  ['rag', 'link'],
  ['pipeline', 'link'],
  ['evaluat', 'gauge'],
  ['reliab', 'gauge'],
  ['governance', 'shieldcheck'],
  ['compliance', 'shieldcheck'],
  ['audit', 'search'],
  ['scrum', 'cycle'],
  ['sprint', 'cycle'],
  ['kanban', 'board'],
  ['calendar', 'calendar'],
  ['schedul', 'calendar'],
  ['people', 'users'],
  ['roles', 'users'],
  ['governance', 'shieldcheck'],
  ['cook', 'cloche'],
  ['food', 'cloche'],
  ['housekeep', 'broom'],
  ['clean', 'spark'],
  ['weld', 'spark'],
  ['electr', 'bolt'],
  ['wir', 'plug'],
  ['plumb', 'wrench'],
  ['flag', 'flag'],
  ['globe', 'globe'],
  ['international', 'globe'],
  ['foreign', 'flag'],
  ['ethic', 'shieldcheck'],
  ['history', 'column'],
  ['book', 'book'],
  ['scroll', 'scroll'],
  ['trend', 'trend'],
  ['statistic', 'chart'],
  ['chart', 'chart'],
  ['graph', 'chart'],
  ['table', 'table'],
  ['filter', 'filter'],
  ['wifi', 'wifi'],
  ['plug', 'plug'],
  ['box', 'box'],
  ['monitor', 'monitor'],
  ['rocket', 'rocket'],
  ['gauge', 'gauge'],
  ['link', 'link'],
  ['doc', 'doc'],
  ['search', 'search'],
  ['receipt', 'receipt'],
  ['users', 'users'],
  ['board', 'board'],
  ['compass', 'compass'],
];

/** Resolve a subject label to a glyph key, or null when unknown. */
export function subjectGlyphKey(name: string | null | undefined): string | null {
  const label = (name ?? '').trim().toLowerCase();
  if (!label) return null;
  if (BY_LABEL[label]) return BY_LABEL[label]!;
  for (const [fragment, key] of KEYWORDS) {
    if (label.includes(fragment)) return key;
  }
  return null;
}

export default function SubjectIcon({ name, className = 'h-4 w-4' }: { name: string; className?: string }) {
  const key = subjectGlyphKey(name);
  const glyph = (key && GLYPHS[key]) || GLYPHS.list;
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      aria-hidden
      className={className}
    >
      {glyph}
    </svg>
  );
}
