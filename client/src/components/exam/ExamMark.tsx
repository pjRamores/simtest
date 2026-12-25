/**
 * Original stroke-SVG marks for every exam, evocative of each institution's
 * official branding and cultural landmarks without copying trademarks
 * (SimTest is independent and not affiliated with any examination body).
 * Rendered in `currentColor` so hub tiles and exam headers tint them with
 * the exam theme.
 *
 * Lookup is by exam slug; unknown slugs return null so callers can fall back
 * to the two-letter monogram.
 */
const GLYPHS: Record<string, JSX.Element> = {
  /* Philippine college admission */
  // UP Oblation — outstretched arms in selfless offering on a pedestal
  oblation: (
    <g>
      <circle cx="12" cy="5.5" r="2.1" />
      <path d="M3.5 7.5c2.6 1.7 5.2 2.5 8.5 2.5s5.9-.8 8.5-2.5" strokeLinecap="round" />
      <path d="M12 10v6.5" strokeLinecap="round" />
      <path d="M9.6 18.5 12 15.2l2.4 3.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.5 21h11" strokeLinecap="round" />
      <path d="M8 18.5h8" strokeLinecap="round" />
    </g>
  ),
  // Ateneo Blue Eagle — soaring eagle with swept wings
  eagle: (
    <g>
      <path
        d="M12 13.5c1.8-3 4.8-5.2 9.5-6.5-1.4 2.8-3.6 5.2-6.5 6.8l3.5 2.7c-2.6.2-4.6-.4-6.5-1.7-1.9 1.3-3.9 1.9-6.5 1.7l3.5-2.7C6.1 12.2 3.9 9.8 2.5 7c4.7 1.3 7.7 3.5 9.5 6.5Z"
        strokeLinejoin="round"
      />
      <path d="M12 7.5v6M10.4 18l1.6-3.2 1.6 3.2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  // DLSU Green Archer — drawn bow and arrow aimed up-right
  archerbow: (
    <g>
      <path d="M6.5 5.5c5.5 0 11 4.5 11 11" strokeLinecap="round" />
      <path d="M6.5 5.5 17.5 16.5" strokeLinecap="round" />
      <path d="M4.5 19.5 19 5M14.5 5H19v4.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  // UST Main Building — stepped central tower crowned by its cross spire
  usttower: (
    <g>
      <path d="M12 2.5v3.5M10.5 4h3" strokeLinecap="round" />
      <path d="M8.5 10V7.5L12 6l3.5 1.5V10" strokeLinejoin="round" />
      <path d="M6 14v-4h12v4" strokeLinejoin="round" />
      <path d="M4 21v-7h16v7M2.5 21h19" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10.5 21v-3.5a1.5 1.5 0 0 1 3 0V21" strokeLinecap="round" />
      <path d="M9.5 11.8v0M12 11.8v0M14.5 11.8v0" strokeLinecap="round" strokeWidth={2} />
    </g>
  ),
  // PUP Pylon — Sta. Mesa obelisk rising beside radiating star beams
  pylon: (
    <g>
      <path d="M12 3 9 19h6L12 3Z" strokeLinejoin="round" />
      <path d="M6 21h12M7.5 19h9" strokeLinecap="round" />
      <path d="M4.5 7.5 7 9M19.5 7.5 17 9M12 1.8v.6" strokeLinecap="round" />
      <path d="M5 13h2.2M16.8 13H19" strokeLinecap="round" />
    </g>
  ),
  // DOST-SEI — four interlocking rings representing science & technology
  dostrings: (
    <g>
      <circle cx="9.2" cy="9.2" r="3.6" />
      <circle cx="14.8" cy="9.2" r="3.6" />
      <circle cx="9.2" cy="14.8" r="3.6" />
      <circle cx="14.8" cy="14.8" r="3.6" />
    </g>
  ),

  /* Secondary science high schools */
  // PSHS (Pisay) — classic 3-orbit atomic mark
  orbits: (
    <g>
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <ellipse cx="12" cy="12" rx="9" ry="3.4" />
      <ellipse cx="12" cy="12" rx="9" ry="3.4" transform="rotate(60 12 12)" />
      <ellipse cx="12" cy="12" rx="9" ry="3.4" transform="rotate(120 12 12)" />
    </g>
  ),
  // Manila Science HS — scholarly microscope silhouette
  microscope: (
    <g>
      <path d="M11 4.5 14 3l2 4-3 1.5Z" strokeLinejoin="round" />
      <path d="M12.5 8.5 10.5 13" strokeLinecap="round" />
      <path d="M14 7.5a5.5 5.5 0 0 1 1.5 10" strokeLinecap="round" />
      <path d="M6.5 16h7M5.5 21h13M9 21v-2.5" strokeLinecap="round" />
    </g>
  ),
  // QC Science HS — Quezon Memorial Shrine 3-pylon silhouette
  qcpylon: (
    <g>
      <path d="M7.5 21 10.5 4h3l3 17" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 4v17" strokeLinecap="round" />
      <path d="M4.5 21h15" strokeLinecap="round" />
      <path d="M10.2 8.5h3.6" strokeLinecap="round" />
      <circle cx="12" cy="2.6" r="0.9" fill="currentColor" stroke="none" />
    </g>
  ),

  /* Boards & licensure */
  // NMAT — medical stethoscope
  stethoscope: (
    <g>
      <path d="M6 3.5v4.8a4 4 0 0 0 8 0V3.5" strokeLinecap="round" />
      <path d="M4.5 3.5h3M12.5 3.5h3" strokeLinecap="round" />
      <path d="M10 12.3v2.7a4.5 4.5 0 0 0 9 0v-2.5" strokeLinecap="round" />
      <circle cx="19" cy="10.2" r="2.1" />
    </g>
  ),
  // NLE — Florence Nightingale oil lamp
  lamp: (
    <g>
      <path d="M3.5 16.5h12.5l-2-5.5H6.5l-3 5.5Z" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M16 12.8l4-1.3M6.5 11H4.8a1.8 1.8 0 0 0-1.5 2.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12.5 3.8c1.1 1.4 1.5 2.4 1.5 3.2a1.5 1.5 0 0 1-3 0c0-.8.4-1.8 1.5-3.2Z" strokeLinejoin="round" />
      <path d="M4 20.5h13" strokeLinecap="round" />
    </g>
  ),
  // LAE (Law Aptitude) — judge's gavel
  gavel: (
    <g>
      <path d="m14 5 5 5-2.5 2.5-5-5L14 5Z" strokeLinejoin="round" />
      <path d="m8.5 10.5 5 5-2 2-5-5 2-2Z" strokeLinejoin="round" />
      <path d="m9.5 14.5-5.5 5.5" strokeLinecap="round" />
      <path d="M13 20.5h8" strokeLinecap="round" />
    </g>
  ),
  // LET — open book and pencil
  bookpencil: (
    <g>
      <path
        d="M12 7C10.5 5.8 8 5.5 4.5 5.5v11c3.5 0 6 .3 7.5 1.5 1.5-1.2 4-1.5 7.5-1.5v-11c-3.5 0-6 .3-7.5 1.5Zm0 0v11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="m15.5 20.5 4.2-4.2-2-2-4.2 4.2 2 2ZM18.5 14l1.5-1.5 2 2L20.5 16" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  // Philippine Bar — scales of justice
  scales: (
    <g>
      <path d="M12 3.5v17M7.5 20.5h9M12 6H5m7 0h7" strokeLinecap="round" />
      <path d="M5 6 2.5 12a2.8 2.8 0 0 0 5 0L5 6ZM19 6l-2.5 6a2.8 2.8 0 0 0 5 0L19 6Z" strokeLinejoin="round" />
    </g>
  ),
  // CPALE — calculator / accounting pad
  calculator: (
    <g>
      <rect x="5.5" y="3" width="13" height="18" rx="2" />
      <rect x="8.5" y="6" width="7" height="3" rx="0.6" />
      <circle cx="9.2" cy="12.6" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12.6" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="14.8" cy="12.6" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="9.2" cy="16.2" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="12" cy="16.2" r="0.8" fill="currentColor" stroke="none" />
      <path d="M14.8 14.8v2.8" strokeLinecap="round" />
    </g>
  ),
  // GRE — graduate mortarboard cap
  mortarboard: (
    <g>
      <path d="M2 9.5 12 4.5l10 5-10 5-10-5Z" strokeLinejoin="round" />
      <path d="M6.5 11.8V16c0 1.4 2.5 2.8 5.5 2.8s5.5-1.4 5.5-2.8v-4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21 10v5.5" strokeLinecap="round" />
    </g>
  ),

  /* Uniformed & civil service */
  // NAPOLCOM — badge shield with star
  shieldstar: (
    <g>
      <path d="M12 2.5 19.5 5.5v6c0 4.8-3.2 7.9-7.5 9.5-4.3-1.6-7.5-4.7-7.5-9.5v-6L12 2.5Z" strokeLinejoin="round" />
      <path d="m12 8 1.1 2.2 2.4.4-1.8 1.7.5 2.4-2.2-1.1-2.2 1.1.5-2.4-1.8-1.7 2.4-.4L12 8Z" strokeLinejoin="round" />
    </g>
  ),
  // PMA — crossed cadet sabers with star crest
  crossedsabers: (
    <g>
      <path d="m4.5 19.5 14-14M19.5 19.5l-14-14" strokeLinecap="round" />
      <path d="m7.5 12.5 4 4M16.5 12.5l-4 4" strokeLinecap="round" />
      <path d="M12 2.5l.6 1.4 1.4.2-1 .9.3 1.4-1.3-.7-1.3.7.3-1.4-1-.9 1.4-.2L12 2.5Z" strokeLinejoin="round" />
    </g>
  ),
  // BFP Fire Officer — fire shield enclosing flame
  firebadge: (
    <g>
      <path d="M12 2.5 19.5 5.5v6c0 4.8-3.2 7.9-7.5 9.5-4.3-1.6-7.5-4.7-7.5-9.5v-6L12 2.5Z" strokeLinejoin="round" />
      <path
        d="M12 16.5c-1.9 0-3-1.3-3-2.9 0-1.7 1.4-2.7 2-4.6.7.8 1 1.6 1.1 2.3.5-.5.8-1.1.9-1.9 1.1 1 2 2.4 2 4.2 0 1.6-1.1 2.9-3 2.9Z"
        strokeLinejoin="round"
      />
    </g>
  ),
  // BJMP Jail Officer — shield with key (custody & safekeeping)
  shieldkey: (
    <g>
      <path d="M12 2.5 19.5 5.5v6c0 4.8-3.2 7.9-7.5 9.5-4.3-1.6-7.5-4.7-7.5-9.5v-6L12 2.5Z" strokeLinejoin="round" />
      <circle cx="12" cy="9.5" r="2" />
      <path d="M12 11.5v5.5M12 14.5h2M12 16.5h1.5" strokeLinecap="round" />
    </g>
  ),
  // CSC Professional — official double-ring seal with star
  sealstar: (
    <g>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="5" />
      <path d="m12 9 .9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3L12 9Z" strokeLinejoin="round" />
    </g>
  ),
  // CSE Subprofessional — official document check
  doccheck: (
    <g>
      <path d="M6 3.5h8L19 8.5V20.5H6V3.5Z" strokeLinejoin="round" />
      <path d="M13.5 3.5V9H19" strokeLinejoin="round" />
      <path d="m9.5 14 2 2 3.5-4" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  // FSOE (Foreign Service Officer) — diplomatic globe with laurel arc
  diplomatglobe: (
    <g>
      <circle cx="12" cy="10.5" r="6" />
      <path d="M6 10.5h12M12 4.5c-2.5 2.2-2.5 9.8 0 12M12 4.5c2.5 2.2 2.5 9.8 0 12" strokeLinecap="round" />
      <path d="M4.5 13.5a8.5 8.5 0 0 0 15 0" strokeLinecap="round" />
      <path d="M12 19v2M9 21h6" strokeLinecap="round" />
    </g>
  ),

  /* Business & management */
  trend: (
    <g>
      <path d="M3.5 3.5v17h17" strokeLinecap="round" />
      <path d="m7 15 3.5-3.5 2.5 2.5 5-5.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14.5 8.5H18V12" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  checklist: (
    <g>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V2.8h6V4" strokeLinecap="round" />
      <path d="m9 12 1.8 1.8L14.5 10" strokeLinecap="round" strokeLinejoin="round" />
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
      <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" strokeLinejoin="round" />
      <path d="M4.5 12.5 12 16.2l7.5-3.7M4.5 16.5 12 20.2l7.5-3.7" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),

  /* Languages */
  // JLPT — Japanese Torii gate
  torii: (
    <g>
      <path d="M2.5 6.5c5.5-2 13.5-2 19 0" strokeLinecap="round" />
      <path d="M4 10.5c4.5-1.5 11.5-1.5 16 0" strokeLinecap="round" />
      <path d="M6.5 6v15M17.5 6v15M12 8.5V21" strokeLinecap="round" />
    </g>
  ),
  // IELTS — global academic conversation
  globechat: (
    <g>
      <circle cx="10.5" cy="10.5" r="7" />
      <path d="M3.5 10.5h14M10.5 3.5c-3.5 4.2-3.5 9.8 0 14M10.5 3.5c3.5 4.2 3.5 9.8 0 14" strokeLinecap="round" />
      <path d="m15.5 16.5 4.5 3.5-.8-4.8" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  // TOEFL — speech / listening waves
  chatwaves: (
    <g>
      <path d="M4 5.5h16v10H9l-5 4v-14Z" strokeLinejoin="round" />
      <path d="M9 11.5a3.5 3.5 0 0 1 6 0M9 11.5a3.5 3.5 0 0 0-2 0" strokeLinecap="round" />
    </g>
  ),
  // TOEIC — workplace briefcase
  briefcase: (
    <g>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8.5 7V5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2" strokeLinecap="round" />
      <path d="M3 12.5h18" strokeLinecap="round" />
      <path d="M10.5 12.5v2h3v-2" strokeLinejoin="round" />
    </g>
  ),
  // HSK — tiered Chinese pagoda with upturned eaves
  pagoda: (
    <g>
      <path d="M12 2.5 12 4.5" strokeLinecap="round" />
      <path d="M7.5 8.5c2-.5 3.5-2 4.5-4 1 2 2.5 3.5 4.5 4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4.5 14c2.5-.5 4.5-2 7.5-2s5 1.5 7.5 2" strokeLinecap="round" />
      <path d="M8.5 8.5V12M15.5 8.5V12M6.5 14v6M17.5 14v6M4.5 20h15" strokeLinecap="round" />
    </g>
  ),
  // TOPIK — Korean Taegeuk swirl
  swirl: (
    <g>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a4.25 4.25 0 0 1 0 8.5 4.25 4.25 0 0 0 0 8.5" strokeLinecap="round" />
      <circle cx="12" cy="7.75" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="16.25" r="1" fill="currentColor" stroke="none" />
    </g>
  ),

  /* Cloud families */
  cloud: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5Z" strokeLinejoin="round" />
    </g>
  ),
  cloudblocks: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5Z" strokeLinejoin="round" />
      <rect x="9.5" y="12.5" width="3" height="3" />
      <rect x="13.5" y="12.5" width="3" height="3" />
    </g>
  ),
  cloudcode: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5Z" strokeLinejoin="round" />
      <path d="m10.5 13.5-1.5 1.5 1.5 1.5M13.5 13.5l1.5 1.5-1.5 1.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  cloudgear: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5Z" strokeLinejoin="round" />
      <circle cx="12.5" cy="14.5" r="2" />
      <path d="M12.5 11.5v1M12.5 16.5v1M9.5 14.5h1M14.5 14.5h1" strokeLinecap="round" />
    </g>
  ),
  cloudlayers: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5Z" strokeLinejoin="round" />
      <path d="m12 12.5 4 2-4 2-4-2 4-2ZM8.5 16.5l3.5 1.7 3.5-1.7" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  cloudspark: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5Z" strokeLinejoin="round" />
      <path d="m13 11 .7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z" strokeLinejoin="round" />
    </g>
  ),
  cloudnodes: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5Z" strokeLinejoin="round" />
      <circle cx="10" cy="15" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="15" r="1" fill="currentColor" stroke="none" />
      <path d="M10 15h4.5" strokeLinecap="round" />
    </g>
  ),
  cloudcheck: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5Z" strokeLinejoin="round" />
      <path d="m10 15 1.5 1.5 3-3.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  cloudcompass: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5Z" strokeLinejoin="round" />
      <circle cx="12.5" cy="14.5" r="2.2" />
      <path d="m13.5 13.5-1 2-1.5.5 1 1 1.5-3.5Z" strokeLinejoin="round" />
    </g>
  ),
  cloudstripes: (
    <g>
      <path d="M7 19.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 10 4.5 4.5 0 0 0 7 19.5Z" strokeLinejoin="round" />
      <path d="M9 15h6M9.5 17.5h5" strokeLinecap="round" />
    </g>
  ),
  aframe: (
    <g>
      <path d="M12 3.5 4 20.5M12 3.5l8 17" strokeLinecap="round" />
      <path d="M7.5 14.5h9" strokeLinecap="round" />
    </g>
  ),
  aframegear: (
    <g>
      <path d="M12 3.5 4 20.5M12 3.5l8 17" strokeLinecap="round" />
      <circle cx="12" cy="15" r="2.2" />
      <path d="M12 12v.8M12 17v.8M9 15h.8M14.2 15h.8" strokeLinecap="round" />
    </g>
  ),
  aframespark: (
    <g>
      <path d="M12 3.5 4 20.5M12 3.5l8 17" strokeLinecap="round" />
      <path d="m12 11.5.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" strokeLinejoin="round" />
    </g>
  ),
  aframenodes: (
    <g>
      <path d="M12 3.5 4 20.5M12 3.5l8 17" strokeLinecap="round" />
      <circle cx="9.5" cy="15.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="15.5" r="1" fill="currentColor" stroke="none" />
      <path d="M9.5 15.5h5" strokeLinecap="round" />
    </g>
  ),
  hexcloud: (
    <g>
      <path d="m12 2.5 7.8 4.5v9L12 20.5 4.2 16V7L12 2.5Z" strokeLinejoin="round" />
      <path d="M8.5 14.5H15a2.3 2.3 0 0 0 .5-4.5 3.2 3.2 0 0 0-6.2-.8 2.6 2.6 0 0 0-.8 5.3Z" strokeLinejoin="round" />
    </g>
  ),
  hexcheck: (
    <g>
      <path d="m12 2.5 7.8 4.5v9L12 20.5 4.2 16V7L12 2.5Z" strokeLinejoin="round" />
      <path d="m9 12.2 2.2 2.2 3.8-4.2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  hexlayers: (
    <g>
      <path d="m12 2.5 7.8 4.5v9L12 20.5 4.2 16V7L12 2.5Z" strokeLinejoin="round" />
      <path d="m12 8.5 4 2-4 2-4-2 4-2ZM8.5 13.5l3.5 1.7 3.5-1.7" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  hexcyl: (
    <g>
      <path d="m12 2.5 7.8 4.5v9L12 20.5 4.2 16V7L12 2.5Z" strokeLinejoin="round" />
      <ellipse cx="12" cy="10" rx="3" ry="1.2" />
      <path d="M9 10v5c0 .7 1.3 1.2 3 1.2s3-.5 3-1.2v-5" strokeLinecap="round" />
    </g>
  ),
  hexlock: (
    <g>
      <path d="m12 2.5 7.8 4.5v9L12 20.5 4.2 16V7L12 2.5Z" strokeLinejoin="round" />
      <rect x="9.3" y="11.5" width="5.4" height="4" rx="1" />
      <path d="M10.3 11.5V10a1.7 1.7 0 0 1 3.4 0v1.5" strokeLinecap="round" />
    </g>
  ),
  hexnodes: (
    <g>
      <path d="m12 2.5 7.8 4.5v9L12 20.5 4.2 16V7L12 2.5Z" strokeLinejoin="round" />
      <circle cx="10" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="12" r="1" fill="currentColor" stroke="none" />
      <path d="M10 12h4.5M12 8.5v2M12 13.5V16" strokeLinecap="round" />
    </g>
  ),

  /* Tech vendors */
  signalbars: (
    <g>
      <path d="M3.5 17v3.5M7 13.5v7M10.5 9.5v11M14 6v14.5M17.5 9.5v11M21 13.5v7" strokeLinecap="round" />
    </g>
  ),
  nodes: (
    <g>
      <circle cx="5" cy="12" r="2" />
      <circle cx="19" cy="6" r="2" />
      <circle cx="19" cy="18" r="2" />
      <path d="m6.8 10.8 10.4-3.6M6.8 13.2l10.4 3.6" strokeLinecap="round" />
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
      <path d="M5 9h11v7.5A3.5 3.5 0 0 1 12.5 20h-4A3.5 3.5 0 0 1 5 16.5V9Z" strokeLinejoin="round" />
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
      <path d="m17.5 4.5.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" strokeLinejoin="round" />
    </g>
  ),
  delta: (
    <g>
      <path d="m12 4 8 16H4l8-16Z" strokeLinejoin="round" />
      <path d="m12 12 4 8H8l4-8Z" strokeLinejoin="round" />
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
      <path d="m5 12.5-1.5 3M5 12.5l2.5 2M19 12.5l1.5 3M19 12.5l-2.5 2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  codeangle: (
    <g>
      <path d="m9 8-5 4 5 4M15 8l5 4-5 4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m13.5 4-3 16" strokeLinecap="round" />
    </g>
  ),
  shieldcheck: (
    <g>
      <path d="M12 2.5 19.5 5.5v6c0 4.8-3.2 7.9-7.5 9.5-4.3-1.6-7.5-4.7-7.5-9.5v-6L12 2.5Z" strokeLinejoin="round" />
      <path d="m9 12 2 2 3.5-4" strokeLinecap="round" strokeLinejoin="round" />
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
      <path d="m12 10 .9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1Z" strokeLinejoin="round" />
    </g>
  ),
  bolt: (
    <g>
      <path d="M13 2.5 5.5 13.5H11L10 21.5l7.5-11H12l1-8Z" strokeLinejoin="round" />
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
      <path d="M14 3.5 8.5 13" strokeLinecap="round" />
      <path d="m8.5 13-4 7.5h9L11 13" strokeLinejoin="round" />
      <path d="M7.5 16.5h6" strokeLinecap="round" />
    </g>
  ),
  ledger: (
    <g>
      <path d="M6 3.5h12v17H6v-17Z" strokeLinejoin="round" />
      <path d="M6 3.5 4.5 5v15.5H6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9.5 8h5M9.5 12h5M9.5 16h3" strokeLinecap="round" />
    </g>
  ),
  monitorbolt: (
    <g>
      <rect x="3" y="4.5" width="18" height="12" rx="1.5" />
      <path d="M9 20.5h6M12 16.5v4" strokeLinecap="round" />
      <path d="M12.8 8 10.5 11.5H13l-1 3 3.5-4.5H13l-.2-2Z" strokeLinejoin="round" />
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
  /* Philippine college admission */
  upcat: 'oblation',
  acet: 'eagle',
  dlsucet: 'archerbow',
  ustet: 'usttower',
  pupcet: 'pylon',
  'dost-sei': 'dostrings',

  /* Secondary science high schools */
  'pshs-nce': 'orbits',
  masci: 'microscope',
  qcs: 'qcpylon',

  /* Graduate admission */
  nmat: 'stethoscope',
  lae: 'gavel',
  gre: 'mortarboard',
  gmat: 'trend',

  /* Licensure */
  let: 'bookpencil',
  nle: 'lamp',
  cpale: 'calculator',
  bar: 'scales',

  /* Civil & uniformed service */
  csc: 'sealstar',
  'cse-subprofessional': 'doccheck',
  napolcom: 'shieldstar',
  pma: 'crossedsabers',
  fsoe: 'diplomatglobe',
  'bfp-fire-officer': 'firebadge',
  'bjmp-jail-officer': 'shieldkey',

  /* Cloud, DevOps & IT */
  'aws-ccp': 'cloud',
  'aws-saa': 'cloudblocks',
  'aws-dva': 'cloudcode',
  'aws-sysops': 'cloudgear',
  'aws-sap': 'cloudlayers',
  'aws-ai-practitioner': 'cloudspark',
  'aws-ml-engineer': 'cloudnodes',
  'azure-az900': 'aframe',
  'azure-az104': 'aframegear',
  'azure-ai900': 'aframespark',
  'azure-ai102': 'aframenodes',
  'gcp-digital-leader': 'hexcloud',
  'gcp-ace': 'hexcheck',
  'gcp-architect': 'hexlayers',
  'gcp-data-engineer': 'hexcyl',
  'gcp-security-engineer': 'hexlock',
  'gcp-ml-engineer': 'hexnodes',
  'oci-foundations': 'cloudcheck',
  'oci-architect': 'cloudcompass',
  'oracle-sql': 'cylinder',
  'oracle-java': 'mug',
  'cisco-ccna': 'signalbars',
  'compia-network': 'nodes',
  'compia-security': 'padlock',
  'ibm-cloud-advocate': 'cloudstripes',
  'ibm-data-science': 'barchart',
  'ibm-ai-engineering': 'chipspark',
  'nvidia-genai-llm': 'chip',
  'databricks-genai': 'delta',
  'hashicorp-terraform': 'blocks',
  'cncf-kcna': 'wheel',
  'cncf-cka': 'anchor',
  'cncf-ckad': 'codeangle',
  'cncf-cks': 'shieldcheck',
  pmp: 'checklist',
  'scrum-psm': 'cycle',
  'itil4-foundation': 'layers',

  /* TESDA trades */
  'tesda-bookkeeping': 'ledger',
  'tesda-css': 'monitorbolt',
  'tesda-smaw': 'spark',
  'tesda-eim': 'bolt',
  'tesda-cookery': 'cloche',
  'tesda-housekeeping': 'broom',

  /* Languages */
  jlpt: 'torii',
  ielts: 'globechat',
  toefl: 'chatwaves',
  toeic: 'briefcase',
  hsk: 'pagoda',
  topik: 'swirl',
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
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} aria-hidden className={className}>
      {GLYPHS[key]}
    </svg>
  );
}
