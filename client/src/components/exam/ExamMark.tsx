/**
 * Original stroke-SVG marks for every exam, evocative of each institution's
 * official branding without copying it (SimTest is independent and not
 * affiliated with any examination body). Rendered in `currentColor` so hub
 * tiles and exam headers tint them with the exam theme.
 *
 * Lookup is by exam slug; unknown slugs return null so callers can fall back
 * to the two-letter monogram.
 */
const GLYPHS: Record<string, JSX.Element> = {
  /* Philippine college admission */
  sun: (
    <g>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" strokeLinecap="round" />
    </g>
  ),
  wing: (
    <g>
      <path d="M4 20C4 12 9 5 20 4c-1 8-6 14-14 16" strokeLinejoin="round" />
      <path d="M4 20c3-5 7-8 11-9M7.5 20c2-3.5 5-5.5 8-6.5" strokeLinecap="round" />
    </g>
  ),
  arrow: (
    <g>
      <path d="M5 19L17 7M13 7h4v4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 19l2.5-.5M5 19l.5-2.5" strokeLinecap="round" />
    </g>
  ),
  torch: (
    <g>
      <path d="M9 10h6l-1 5H10l-1-5z" strokeLinejoin="round" />
      <path d="M12 15v6M9 21h6" strokeLinecap="round" />
      <path d="M12 2.5c1.8 2 2.6 3.6 2.6 5.2A2.6 2.6 0 0 1 12 10.3a2.6 2.6 0 0 1-2.6-2.6C9.4 6.1 10.2 4.5 12 2.5z" strokeLinejoin="round" />
    </g>
  ),
  starburst: (
    <g>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" strokeLinejoin="round" />
      <path d="M18.5 16.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" strokeLinejoin="round" />
    </g>
  ),
  /* Sciences */
  atom: (
    <g>
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <ellipse cx="12" cy="12" rx="9" ry="3.6" />
      <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" />
    </g>
  ),
  orbits: (
    <g>
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <ellipse cx="12" cy="12" rx="9" ry="3.4" />
      <ellipse cx="12" cy="12" rx="9" ry="3.4" transform="rotate(60 12 12)" />
      <ellipse cx="12" cy="12" rx="9" ry="3.4" transform="rotate(120 12 12)" />
    </g>
  ),
  magnet: (
    <g>
      <path d="M6 4v7a6 6 0 0 0 12 0V4" strokeLinecap="round" />
      <path d="M6 4H3.5v7M18 4h2.5v7M3.5 8H6M18 8h-2.5" strokeLinecap="round" />
      <path d="M6 4h12" strokeLinecap="round" />
    </g>
  ),
  flask: (
    <g>
      <path d="M10 3h4M10 3v5l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-3.5L14 8V3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8.5 14.5h7" strokeLinecap="round" />
      <circle cx="11" cy="17.5" r="0.9" />
    </g>
  ),
  /* Boards & licensure */
  medcross: (
    <g>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8.5v7M8.5 12h7" strokeLinecap="round" />
    </g>
  ),
  lamp: (
    <g>
      <path d="M4 17h12l-2-6H7l-3 6zM16 13l3-1" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M9 11c0-2 1-3.5 3-4.5" strokeLinecap="round" />
      <circle cx="12.5" cy="4.5" r="1.2" />
      <path d="M3 21h13" strokeLinecap="round" />
    </g>
  ),
  column: (
    <g>
      <path d="M5 4h14M6.5 4v2.5M17.5 4v2.5M7 20h10M9 6.5v11M12 6.5v11M15 6.5v11" strokeLinecap="round" />
      <path d="M7 17.5h10M9 6.5h6" strokeLinecap="round" />
    </g>
  ),
  bookpencil: (
    <g>
      <path d="M12 7C10.5 5.8 8 5.5 4.5 5.5v11c3.5 0 6 .3 7.5 1.5 1.5-1.2 4-1.5 7.5-1.5v-11c-3.5 0-6 .3-7.5 1.5zm0 0v11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15.5 20.5l4.2-4.2-2-2-4.2 4.2 2 2zM18.5 14l1.5-1.5 2 2L20.5 16" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  scales: (
    <g>
      <path d="M12 4v16M8 20h8M12 6H5m7 0h7" strokeLinecap="round" />
      <path d="M5 6l-2.5 6a2.8 2.8 0 0 0 5 0L5 6zM19 6l-2.5 6a2.8 2.8 0 0 0 5 0L19 6z" strokeLinejoin="round" />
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
  scroll: (
    <g>
      <path d="M7 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7" strokeLinecap="round" />
      <path d="M7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2" strokeLinecap="round" />
      <path d="M7 4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2" strokeLinecap="round" />
      <path d="M13 12h5" strokeLinecap="round" />
    </g>
  ),
  /* Uniformed & civil service */
  shieldstar: (
    <g>
      <path d="M12 2.5l7.5 3v6c0 4.8-3.2 7.9-7.5 9.5C7.7 19.4 4.5 16.3 4.5 11.5v-6L12 2.5z" strokeLinejoin="round" />
      <path d="M12 8l1.1 2.2 2.4.4-1.8 1.7.5 2.4-2.2-1.1-2.2 1.1.5-2.4-1.8-1.7 2.4-.4L12 8z" strokeLinejoin="round" />
    </g>
  ),
  medal: (
    <g>
      <circle cx="12" cy="14" r="5" />
      <path d="M12 11.5l.9 1.8 2 .3-1.5 1.4.4 2-1.8-.9-1.8.9.4-2-1.5-1.4 2-.3.9-1.8z" strokeLinejoin="round" />
      <path d="M9 9.5L6.5 3.5h3L12 8l2.5-4.5h3L15 9.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  flame: (
    <g>
      <path d="M12 21.5c-4 0-6.5-2.6-6.5-6 0-4 3.5-6.5 4.5-10 .1 2 1 3 2 3.5C11.5 6 13 4 13 2.5c3 2.5 5.5 5.5 5.5 10 0 5.4-2.5 9-6.5 9z" strokeLinejoin="round" />
      <path d="M12 21.5c-1.8 0-3-1.2-3-2.8 0-1.9 1.6-3 2.2-4.7.3 1 .9 1.5 1.4 1.7-.2-1.5.4-2.7 1.4-3.7 1.3 1.3 2 2.9 2 4.7 0 2.6-1.5 4.8-4 4.8z" strokeLinejoin="round" />
    </g>
  ),
  cellbars: (
    <g>
      <rect x="4" y="3.5" width="16" height="17" rx="1.5" />
      <path d="M9 3.5v17M12 3.5v17M15 3.5v17" strokeLinecap="round" />
    </g>
  ),
  sealstar: (
    <g>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="5" />
      <path d="M12 9l.9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3L12 9z" strokeLinejoin="round" />
    </g>
  ),
  doccheck: (
    <g>
      <path d="M6 3.5h8L19 8.5V20.5H6V3.5z" strokeLinejoin="round" />
      <path d="M13.5 3.5v5.5H19" strokeLinejoin="round" />
      <path d="M9.5 14l2 2 3.5-4" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  trend: (
    <g>
      <path d="M3.5 3.5v17h17" strokeLinecap="round" />
      <path d="M7 15l3.5-3.5 2.5 2.5 5-5.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14.5 8.5H18V12" strokeLinecap="round" strokeLinejoin="round" />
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
  /* Languages */
  torii: (
    <g>
      <path d="M2.5 6.5c5.5-2 13.5-2 19 0" strokeLinecap="round" />
      <path d="M4 10.5c4.5-1.5 11.5-1.5 16 0" strokeLinecap="round" />
      <path d="M6.5 6v15M17.5 6v15M12 8.5V21" strokeLinecap="round" />
    </g>
  ),
  globechat: (
    <g>
      <circle cx="10" cy="10" r="7" />
      <path d="M3 10h14M10 3c-4 4.5-4 9.5 0 14M10 3c4 4.5 4 9.5 0 14" strokeLinecap="round" />
      <path d="M14.5 17.5l4 3.5-.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  chatwaves: (
    <g>
      <path d="M4 5.5h16v10H9l-5 4v-14z" strokeLinejoin="round" />
      <path d="M9 11.5a3.5 3.5 0 0 1 6 0M9 11.5a3.5 3.5 0 0 0-2 0" strokeLinecap="round" />
    </g>
  ),
  chatcheck: (
    <g>
      <path d="M4 5.5h16v10H9l-5 4v-14z" strokeLinejoin="round" />
      <path d="M9.5 11l1.8 1.8 3.2-3.6" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  pagoda: (
    <g>
      <path d="M12 3.5L4 8h16l-8-4.5zM7 8v10M17 8v10M7 13h10" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4.5 18h15M12 3.5V2" strokeLinecap="round" />
    </g>
  ),
  swirl: (
    <g>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a4.25 4.25 0 0 1 0 8.5 4.25 4.25 0 0 0 0 8.5" strokeLinecap="round" />
      <circle cx="12" cy="7.75" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="16.25" r="1" fill="currentColor" stroke="none" />
    </g>
  ),
  globestar: (
    <g>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c-4.5 5-4.5 12 0 17M12 3.5c4.5 5 4.5 12 0 17" strokeLinecap="round" />
      <path d="M12 8.5l.9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3.9-1.9z" strokeLinejoin="round" />
    </g>
  ),
  /* Cloud families */
  cloud: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5z" strokeLinejoin="round" />
    </g>
  ),
  cloudblocks: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5z" strokeLinejoin="round" />
      <rect x="9.5" y="12.5" width="3" height="3" />
      <rect x="13.5" y="12.5" width="3" height="3" />
    </g>
  ),
  cloudcode: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5z" strokeLinejoin="round" />
      <path d="M10.5 13.5l-1.5 1.5 1.5 1.5M13.5 13.5l1.5 1.5-1.5 1.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  cloudgear: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5z" strokeLinejoin="round" />
      <circle cx="12.5" cy="14.5" r="2" />
      <path d="M12.5 11.5v1M12.5 16.5v1M9.5 14.5h1M14.5 14.5h1" strokeLinecap="round" />
    </g>
  ),
  cloudlayers: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5z" strokeLinejoin="round" />
      <path d="M12 12.5l4 2-4 2-4-2 4-2zM8.5 16.5l3.5 1.7 3.5-1.7" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  cloudspark: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5z" strokeLinejoin="round" />
      <path d="M13 11l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8z" strokeLinejoin="round" />
    </g>
  ),
  cloudnodes: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5z" strokeLinejoin="round" />
      <circle cx="10" cy="15" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="15" r="1" fill="currentColor" stroke="none" />
      <path d="M10 15h4.5" strokeLinecap="round" />
    </g>
  ),
  cloudcheck: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5z" strokeLinejoin="round" />
      <path d="M10 15l1.5 1.5 3-3.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  cloudcompass: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5z" strokeLinejoin="round" />
      <circle cx="12.5" cy="14.5" r="2.2" />
      <path d="M13.5 13.5l-1 2-1.5.5 1 1 1.5-3.5z" strokeLinejoin="round" />
    </g>
  ),
  cloudstripes: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5z" strokeLinejoin="round" />
      <path d="M9 15h6M9.5 17.5h5" strokeLinecap="round" />
    </g>
  ),
  aframe: (
    <g>
      <path d="M12 3.5L4 20.5M12 3.5l8 17" strokeLinecap="round" />
      <path d="M7.5 14.5h9" strokeLinecap="round" />
    </g>
  ),
  aframegear: (
    <g>
      <path d="M12 3.5L4 20.5M12 3.5l8 17" strokeLinecap="round" />
      <circle cx="12" cy="15" r="2.2" />
      <path d="M12 12v.8M12 17v.8M9 15h.8M14.2 15h.8" strokeLinecap="round" />
    </g>
  ),
  aframespark: (
    <g>
      <path d="M12 3.5L4 20.5M12 3.5l8 17" strokeLinecap="round" />
      <path d="M12 11.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" strokeLinejoin="round" />
    </g>
  ),
  aframenodes: (
    <g>
      <path d="M12 3.5L4 20.5M12 3.5l8 17" strokeLinecap="round" />
      <circle cx="9.5" cy="15.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="15.5" r="1" fill="currentColor" stroke="none" />
      <path d="M9.5 15.5h5" strokeLinecap="round" />
    </g>
  ),
  hexcloud: (
    <g>
      <path d="M12 2.5l7.8 4.5v9L12 20.5l-7.8-4.5v-9L12 2.5z" strokeLinejoin="round" />
      <path d="M8.5 14.5h6.5a2.3 2.3 0 0 0 .5-4.5 3.2 3.2 0 0 0-6.2-.8 2.6 2.6 0 0 0-.8 5.3z" strokeLinejoin="round" />
    </g>
  ),
  hexcheck: (
    <g>
      <path d="M12 2.5l7.8 4.5v9L12 20.5l-7.8-4.5v-9L12 2.5z" strokeLinejoin="round" />
      <path d="M9 12.2l2.2 2.2 3.8-4.2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  hexlayers: (
    <g>
      <path d="M12 2.5l7.8 4.5v9L12 20.5l-7.8-4.5v-9L12 2.5z" strokeLinejoin="round" />
      <path d="M12 8.5l4 2-4 2-4-2 4-2zM8.5 13.5l3.5 1.7 3.5-1.7" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  hexcyl: (
    <g>
      <path d="M12 2.5l7.8 4.5v9L12 20.5l-7.8-4.5v-9L12 2.5z" strokeLinejoin="round" />
      <ellipse cx="12" cy="10" rx="3" ry="1.2" />
      <path d="M9 10v5c0 .7 1.3 1.2 3 1.2s3-.5 3-1.2v-5" strokeLinecap="round" />
    </g>
  ),
  hexlock: (
    <g>
      <path d="M12 2.5l7.8 4.5v9L12 20.5l-7.8-4.5v-9L12 2.5z" strokeLinejoin="round" />
      <rect x="9.3" y="11.5" width="5.4" height="4" rx="1" />
      <path d="M10.3 11.5V10a1.7 1.7 0 0 1 3.4 0v1.5" strokeLinecap="round" />
    </g>
  ),
  hexnodes: (
    <g>
      <path d="M12 2.5l7.8 4.5v9L12 20.5l-7.8-4.5v-9L12 2.5z" strokeLinejoin="round" />
      <circle cx="10" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="12" r="1" fill="currentColor" stroke="none" />
      <path d="M10 12h4.5M12 8.5v2M12 13.5V16" strokeLinecap="round" />
    </g>
  ),
  /* Tech vendors */
  signalbars: (
    <g>
      <path d="M3.5 17v3.5M7 13.5V20.5M10.5 9.5v11M14 6v14.5M17.5 9.5v11M21 13.5v7" strokeLinecap="round" />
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
  padlock: (
    <g>
      <rect x="5.5" y="10.5" width="13" height="10" rx="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" strokeLinecap="round" />
      <circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none" />
    </g>
  ),
  mug: (
    <g>
      <path d="M5 9h11v7.5A3.5 3.5 0 0 1 12.5 20h-4A3.5 3.5 0 0 1 5 16.5V9z" strokeLinejoin="round" />
      <path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16" strokeLinecap="round" />
      <path d="M9 5.5c0-1 .8-1 .8-2M12.5 5.5c0-1 .8-1 .8-2" strokeLinecap="round" />
    </g>
  ),
  cylinder: (
    <g>
      <ellipse cx="12" cy="6" rx="7" ry="2.8" />
      <path d="M5 6v12c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8V6" strokeLinecap="round" />
      <path d="M5 12c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8" strokeLinecap="round" />
    </g>
  ),
  chip: (
    <g>
      <rect x="7" y="7" width="10" height="10" rx="1.5" />
      <rect x="10" y="10" width="4" height="4" />
      <path d="M9 4v3M15 4v3M9 17v3M15 17v3M4 9h3M4 15h3M17 9h3M17 15h3" strokeLinecap="round" />
    </g>
  ),
  chipspark: (
    <g>
      <rect x="6" y="8" width="9" height="9" rx="1.5" />
      <path d="M8 5v3M13 5v3M8 17v3M13 17v3M3 10h3M3 15h3M15 12.5h1" strokeLinecap="round" />
      <path d="M17.5 4.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" strokeLinejoin="round" />
    </g>
  ),
  delta: (
    <g>
      <path d="M12 4l8 16H4l8-16z" strokeLinejoin="round" />
      <path d="M12 12l4 8H8l4-8z" strokeLinejoin="round" />
    </g>
  ),
  blocks: (
    <g>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
      <rect x="8.5" y="13.5" width="7" height="7" rx="1" />
      <path d="M12 10.5v3M7 7h10" strokeLinecap="round" />
    </g>
  ),
  wheel: (
    <g>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="1.6" />
      <path d="M12 4v6.4M12 13.6V20M4.2 8l5.5 3.2M14.3 12.8l5.5 3.2M19.8 8l-5.5 3.2M9.7 12.8l-5.5 3.2" strokeLinecap="round" />
    </g>
  ),
  anchor: (
    <g>
      <circle cx="12" cy="5" r="2" />
      <path d="M12 7v13M5 12.5a7 7 0 0 0 14 0" strokeLinecap="round" />
      <path d="M5 12.5l-1.5 3M5 12.5l2.5 2M19 12.5l1.5 3M19 12.5l-2.5 2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  codeangle: (
    <g>
      <path d="M9 8l-5 4 5 4M15 8l5 4-5 4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13.5 4l-3 16" strokeLinecap="round" />
    </g>
  ),
  shieldcheck: (
    <g>
      <path d="M12 2.5l7.5 3v6c0 4.8-3.2 7.9-7.5 9.5C7.7 19.4 4.5 16.3 4.5 11.5v-6L12 2.5z" strokeLinejoin="round" />
      <path d="M9 12l2 2 3.5-4" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  barchart: (
    <g>
      <path d="M4 4v16h16" strokeLinecap="round" />
      <path d="M8.5 16v-5M12.5 16V8M16.5 16v-8" strokeLinecap="round" />
      <circle cx="16.5" cy="5.5" r="1.2" />
    </g>
  ),
  /* Trades */
  spark: (
    <g>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4" strokeLinecap="round" />
      <path d="M12 10l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" strokeLinejoin="round" />
    </g>
  ),
  bolt: (
    <g>
      <path d="M13 2.5L5.5 13.5H11L10 21.5l7.5-11H12l1-8z" strokeLinejoin="round" />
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
  broom: (
    <g>
      <path d="M14 3.5L8.5 13" strokeLinecap="round" />
      <path d="M8.5 13l-4 7.5h9L11 13" strokeLinejoin="round" />
      <path d="M7.5 16.5h6" strokeLinecap="round" />
    </g>
  ),
  ledger: (
    <g>
      <path d="M6 3.5h12V20.5H6V3.5z" strokeLinejoin="round" />
      <path d="M6 3.5L4.5 5v15.5H6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9.5 8h5M9.5 12h5M9.5 16h3" strokeLinecap="round" />
    </g>
  ),
  monitorbolt: (
    <g>
      <rect x="3" y="4.5" width="18" height="12" rx="1.5" />
      <path d="M9 20.5h6M12 16.5v4" strokeLinecap="round" />
      <path d="M12.8 8l-2.3 3.5H13l-1 3 3.5-4.5H13l-.2-2z" strokeLinejoin="round" />
    </g>
  ),
  gear: (
    <g>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8" strokeLinecap="round" />
    </g>
  ),
};

/** Exact exam slug -> glyph key. */
const BY_SLUG: Record<string, string> = {
  upcat: 'sun',
  acet: 'wing',
  'pshs-nce': 'atom',
  nmat: 'medcross',
  lae: 'column',
  let: 'bookpencil',
  nle: 'lamp',
  csc: 'sealstar',
  'cse-subprofessional': 'doccheck',
  napolcom: 'shieldstar',
  pma: 'medal',
  'aws-ccp': 'cloud',
  'azure-az900': 'aframe',
  'tesda-bookkeeping': 'ledger',
  'tesda-css': 'monitorbolt',
  jlpt: 'torii',
  ielts: 'globechat',
  dlsucet: 'arrow',
  ustet: 'torch',
  pupcet: 'starburst',
  masci: 'magnet',
  qcs: 'orbits',
  gre: 'scroll',
  gmat: 'trend',
  cpale: 'calculator',
  bar: 'scales',
  fsoe: 'globestar',
  'bfp-fire-officer': 'flame',
  'bjmp-jail-officer': 'cellbars',
  'cisco-ccna': 'signalbars',
  'gcp-digital-leader': 'hexcloud',
  pmp: 'checklist',
  'aws-saa': 'cloudblocks',
  'aws-dva': 'cloudcode',
  'aws-sysops': 'cloudgear',
  'aws-sap': 'cloudlayers',
  'azure-az104': 'aframegear',
  'compia-network': 'nodes',
  'compia-security': 'padlock',
  'gcp-ace': 'hexcheck',
  'scrum-psm': 'cycle',
  'itil4-foundation': 'layers',
  'oci-foundations': 'cloudcheck',
  'oracle-sql': 'cylinder',
  'oracle-java': 'mug',
  'oci-architect': 'cloudcompass',
  'gcp-architect': 'hexlayers',
  'gcp-data-engineer': 'hexcyl',
  'gcp-security-engineer': 'hexlock',
  'ibm-cloud-advocate': 'cloudstripes',
  'ibm-data-science': 'barchart',
  'ibm-ai-engineering': 'chipspark',
  'aws-ai-practitioner': 'cloudspark',
  'aws-ml-engineer': 'cloudnodes',
  'azure-ai900': 'aframespark',
  'azure-ai102': 'aframenodes',
  'gcp-ml-engineer': 'hexnodes',
  'nvidia-genai-llm': 'chip',
  'databricks-genai': 'delta',
  'hashicorp-terraform': 'blocks',
  'cncf-kcna': 'wheel',
  'cncf-cka': 'anchor',
  'cncf-ckad': 'codeangle',
  'cncf-cks': 'shieldcheck',
  'tesda-smaw': 'spark',
  'tesda-eim': 'bolt',
  'tesda-cookery': 'cloche',
  'tesda-housekeeping': 'broom',
  toefl: 'chatwaves',
  toeic: 'chatcheck',
  hsk: 'pagoda',
  topik: 'swirl',
  'dost-sei': 'flask',
};

/** Vendor-prefix fallback so future exams in a known family still get a mark. */
const BY_FAMILY: Array<[string, string]> = [
  ['aws-', 'cloud'],
  ['azure-', 'aframe'],
  ['gcp-', 'hexcloud'],
  ['tesda-', 'gear'],
  ['cncf-', 'wheel'],
  ['ibm-', 'barchart'],
  ['oracle-', 'cylinder'],
  ['oci-', 'cloudcheck'],
  ['compia-', 'nodes'],
];

/** Resolve an exam slug to a glyph key, or null when unknown. */
export function examMarkKey(slug: string | null | undefined): string | null {
  if (!slug) return null;
  if (BY_SLUG[slug]) return BY_SLUG[slug]!;
  for (const [prefix, key] of BY_FAMILY) {
    if (slug.startsWith(prefix)) return key;
  }
  return null;
}

export default function ExamMark({ slug, className = 'h-5 w-5' }: { slug: string | null | undefined; className?: string }) {
  const key = examMarkKey(slug);
  if (!key || !GLYPHS[key]) return null;
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden className={className}>
      {GLYPHS[key]}
    </svg>
  );
}
