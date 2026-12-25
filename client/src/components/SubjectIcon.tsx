export interface SubjectIconProps {
  name: string;
  className?: string;
}

type IconKey =
  | 'math'
  | 'science'
  | 'reading'
  | 'language'
  | 'writing'
  | 'listening'
  | 'speaking'
  | 'grammar'
  | 'vocabulary'
  | 'logic'
  | 'abstract'
  | 'inductive'
  | 'perceptual'
  | 'clerical'
  | 'history'
  | 'gavel'
  | 'scales'
  | 'scroll'
  | 'ethics'
  | 'tax'
  | 'ledger'
  | 'journal'
  | 'posting'
  | 'audit'
  | 'advisory'
  | 'dollar'
  | 'stethoscope'
  | 'heart'
  | 'mind'
  | 'hospital'
  | 'cloud'
  | 'server'
  | 'database'
  | 'network'
  | 'wifi'
  | 'route'
  | 'lock'
  | 'shield'
  | 'key'
  | 'alert'
  | 'code'
  | 'rocket'
  | 'activity'
  | 'wrench'
  | 'cpu'
  | 'spark'
  | 'vision'
  | 'gauge'
  | 'layers'
  | 'blocks'
  | 'cycle'
  | 'target'
  | 'users'
  | 'compass'
  | 'globe'
  | 'chart'
  | 'flame'
  | 'bolt'
  | 'plug'
  | 'utensils'
  | 'soup'
  | 'salad'
  | 'cake'
  | 'bed'
  | 'shirt'
  | 'safety'
  | 'book_open'
  | 'award'
  | 'calendar'
  | 'check_square'
  | 'settings';

const ICON_PATHS: Record<IconKey, JSX.Element> = {
  math: <path d="M5 7h6M8 4v6M14 7h5M5 17l4-4m0 4-4-4M14 15.5h5M14 18.5h5" />,
  science: (
    <>
      <path d="M9 4h6M10 4v5.5L5.5 18a1.5 1.5 0 0 0 1.35 2.15h10.3A1.5 1.5 0 0 0 18.5 18L14 9.5V4" />
      <path d="M7.5 15h9" />
    </>
  ),
  reading: (
    <>
      <path d="M12 6.5c-2.2-1.4-5.2-1.5-8-.5v12c2.8-1 5.8-.9 8 .5 2.2-1.4 5.2-1.5 8-.5V6c-2.8-1-5.8-.9-8 .5Z" />
      <path d="M12 6.5v12" />
    </>
  ),
  language: <path d="M5 6h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-8l-4 3v-3H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" />,
  writing: (
    <>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </>
  ),
  listening: (
    <>
      <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
      <rect x="3" y="13.5" width="4" height="6.5" rx="1.5" />
      <rect x="17" y="13.5" width="4" height="6.5" rx="1.5" />
    </>
  ),
  speaking: (
    <>
      <rect x="9" y="3.5" width="6" height="10" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
    </>
  ),
  grammar: (
    <>
      <path d="m4 18 4.5-12L13 18M5.8 14h5.4M16 11h4.5M18.25 11v7M15.5 18h5" />
    </>
  ),
  vocabulary: (
    <>
      <path d="M6 4h11a1.5 1.5 0 0 1 1.5 1.5V20l-6.5-3.5L5.5 20V5.5A1.5 1.5 0 0 1 7 4Z" />
      <path d="M9.5 9h5" />
    </>
  ),
  logic: (
    <>
      <circle cx="6" cy="6" r="2.2" />
      <circle cx="18" cy="6" r="2.2" />
      <circle cx="12" cy="18" r="2.2" />
      <path d="M8.2 6h7.6M7.2 7.9 10.8 16M16.8 7.9 13.2 16" />
    </>
  ),
  abstract: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1" />
      <circle cx="16.75" cy="7.25" r="3.25" />
      <path d="m7.25 13.5 3.5 6.5h-7l3.5-6.5ZM13.5 20l6.5-6.5M13.5 13.5 20 20" />
    </>
  ),
  inductive: (
    <>
      <circle cx="6" cy="17" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="18" cy="7" r="2" />
      <path d="M7.5 15.5 10.5 13.5M13.5 10.5 16.5 8.5" />
    </>
  ),
  perceptual: (
    <>
      <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  clerical: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V2.8h6V4M9 11h6M9 15h4" />
    </>
  ),
  history: (
    <>
      <path d="M4 20h16M6 20V9M10 20V9M14 20V9M18 20V9M3 9l9-5 9 5H3Z" />
    </>
  ),
  gavel: (
    <>
      <path d="m14 5 5 5-2.5 2.5-5-5L14 5Z" />
      <path d="m8.5 10.5 5 5-2 2-5-5 2-2Z" />
      <path d="m9.5 14.5-5.5 5.5M13 20.5h8" />
    </>
  ),
  scales: (
    <>
      <path d="M12 3.5v17M7.5 20.5h9M12 6H5m7 0h7" />
      <path d="M5 6 2.5 12a2.8 2.8 0 0 0 5 0L5 6ZM19 6l-2.5 6a2.8 2.8 0 0 0 5 0L19 6Z" />
    </>
  ),
  scroll: (
    <>
      <path d="M7 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7" />
      <path d="M7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2M7 4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2M13 10h4M13 14h4" />
    </>
  ),
  ethics: (
    <>
      <path d="M12 3 5 6v5.5c0 4.5 3 7.8 7 9.5 4-1.7 7-5 7-9.5V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  tax: (
    <>
      <path d="M5 3.5h14v17l-2.5-1.5L14 20.5l-2-1.5-2 1.5-2.5-1.5L5 20.5v-17Z" />
      <path d="m9 14 6-6" />
      <circle cx="9.5" cy="8.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="13.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  ledger: (
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="1.5" />
      <path d="M8.5 8h7M8.5 12h7M8.5 16h4" />
    </>
  ),
  journal: (
    <>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H12v16H5.5A1.5 1.5 0 0 1 4 18.5v-13ZM12 4h6.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H12" />
      <path d="M7.5 9h2M7.5 13h2M14.5 9h2" />
    </>
  ),
  posting: (
    <>
      <path d="M4 7h11M12 4l3 3-3 3M20 17H9M12 14l-3 3 3 3" />
    </>
  ),
  audit: (
    <>
      <path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h4" />
      <circle cx="15.5" cy="15.5" r="3.5" />
      <path d="m18 18 2.5 2.5M9 8h6M9 12h3" />
    </>
  ),
  advisory: (
    <>
      <rect x="3.5" y="7" width="17" height="12.5" rx="2" />
      <path d="M8.5 7V5a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 5v2M3.5 12h17" />
    </>
  ),
  dollar: (
    <>
      <path d="M12 3.5v17M16.5 7.5c0-1.6-2-2.7-4.5-2.7S7.5 5.9 7.5 7.5s1.8 2.4 4.5 3 4.5 1.4 4.5 3-2 2.8-4.5 2.8-4.5-1.2-4.5-2.8" />
    </>
  ),
  stethoscope: (
    <>
      <path d="M6 3.5v4.8a4 4 0 0 0 8 0V3.5M4.5 3.5h3M12.5 3.5h3" />
      <path d="M10 12.3v2.7a4.5 4.5 0 0 0 9 0v-2.5" />
      <circle cx="19" cy="10.2" r="2.1" />
    </>
  ),
  heart: (
    <path d="M12 20s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 6.8 4.5 4.5 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />
  ),
  mind: (
    <>
      <path d="M9.5 4.5A3 3 0 0 0 6.5 7.5a3 3 0 0 0-2 2.8 3 3 0 0 0 1.4 2.5A3 3 0 0 0 7 16.5a3 3 0 0 0 4.5 2.4V5a2 2 0 0 0-2-.5Z" />
      <path d="M14.5 4.5a3 3 0 0 1 3 3 3 3 0 0 1 2 2.8 3 3 0 0 1-1.4 2.5 3 3 0 0 1-1.1 3.7 3 3 0 0 1-4.5 2.4V5a2 2 0 0 1 2-.5Z" />
    </>
  ),
  hospital: (
    <>
      <rect x="4.5" y="4.5" width="15" height="15" rx="2" />
      <path d="M12 8.5v7M8.5 12h7" />
    </>
  ),
  cloud: <path d="M7 18.5h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 9.5 4 4 0 0 0 7 18.5Z" />,
  server: (
    <>
      <rect x="4" y="4.5" width="16" height="6" rx="1.5" />
      <rect x="4" y="13.5" width="16" height="6" rx="1.5" />
      <path d="M8 7.5h.01M8 16.5h.01M12 7.5h4M12 16.5h4" />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="6" rx="7" ry="2.6" />
      <path d="M5 6v12c0 1.5 3.1 2.6 7 2.6s7-1.1 7-2.6V6M5 12c0 1.5 3.1 2.6 7 2.6s7-1.1 7-2.6" />
    </>
  ),
  network: (
    <>
      <circle cx="12" cy="5.5" r="2.2" />
      <circle cx="5.5" cy="18" r="2.2" />
      <circle cx="18.5" cy="18" r="2.2" />
      <path d="M10.7 7.4 6.8 16M13.3 7.4l3.9 8.6M7.7 18h8.6" />
    </>
  ),
  wifi: (
    <>
      <path d="M3 9.5a13 13 0 0 1 18 0M6.2 13a8.5 8.5 0 0 1 11.6 0M9.4 16.3a4 4 0 0 1 5.2 0" />
      <circle cx="12" cy="19" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  route: (
    <>
      <circle cx="6" cy="18" r="2.2" />
      <circle cx="18" cy="6" r="2.2" />
      <path d="M8.2 18h3.8a3 3 0 0 0 3-3V9a3 3 0 0 0-3-3h-1M14.5 6h1.3" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  shield: <path d="M12 3 5 6v5.5c0 4.5 3 7.8 7 9.5 4-1.7 7-5 7-9.5V6l-7-3Z" />,
  key: (
    <>
      <circle cx="8.5" cy="12" r="3.5" />
      <path d="M12 12h8.5M17.5 12v3M20.5 12v2.5" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4 3 19.5h18L12 4Z" />
      <path d="M12 10v4.5M12 17.2h.01" />
    </>
  ),
  code: <path d="m9 7.5-5 4.5 5 4.5M15 7.5l5 4.5-5 4.5M13.2 4.5l-2.4 15" />,
  rocket: (
    <>
      <path d="M4.5 16.5c-1.2 1-1.7 4-1.7 4s3-.4 4-1.7c.6-.7.6-1.8-.1-2.4a1.8 1.8 0 0 0-2.2.1Z" />
      <path d="m12 15-3-3a20 20 0 0 1 2-3.8A12 12 0 0 1 21 3c0 2.5-.7 7-5.2 10a20 20 0 0 1-3.8 2Z" />
    </>
  ),
  activity: <path d="M3 12h4l3-7 4 14 3-7h4" />,
  wrench: (
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.2-3.2a5.5 5.5 0 0 1-7.2 7.2L7 20a2 2 0 0 1-2.8-2.8l6.7-6.7a5.5 5.5 0 0 1 7.2-7.2l-3.4 3Z" />
  ),
  cpu: (
    <>
      <rect x="7" y="7" width="10" height="10" rx="1.5" />
      <path d="M9.5 3.5V7M14.5 3.5V7M9.5 17v3.5M14.5 17v3.5M3.5 9.5H7M3.5 14.5H7M17 9.5h3.5M17 14.5h3.5" />
    </>
  ),
  spark: (
    <>
      <path d="m12 3 1.9 5.3L19.5 10l-5.6 1.7L12 17l-1.9-5.3L4.5 10l5.6-1.7L12 3Z" />
      <path d="m18.5 16 .7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z" />
    </>
  ),
  vision: (
    <>
      <path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M4 16v2.5A1.5 1.5 0 0 0 5.5 20H8M16 20h2.5a1.5 1.5 0 0 0 1.5-1.5V16" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  gauge: (
    <>
      <path d="M4.5 17.5a8.5 8.5 0 1 1 15 0" />
      <path d="m12 14 4-4.5" />
      <circle cx="12" cy="14" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3.5 8.5 4.5L12 12.5 3.5 8 12 3.5Z" />
      <path d="m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5" />
    </>
  ),
  blocks: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1" />
      <rect x="13" y="4" width="7" height="7" rx="1" />
      <rect x="4" y="13" width="7" height="7" rx="1" />
      <rect x="13" y="13" width="7" height="7" rx="1" />
    </>
  ),
  cycle: (
    <>
      <path d="M19 12a7 7 0 0 0-12-4.9M5 12a7 7 0 0 0 12 4.9" />
      <path d="M7 3.5v3.6h3.6M17 20.5v-3.6h-3.6" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  users: (
    <>
      <circle cx="9.5" cy="8.5" r="3" />
      <path d="M4 19c0-2.8 2.5-4.5 5.5-4.5s5.5 1.7 5.5 4.5M16.5 6.5a2.5 2.5 0 0 1 0 5M20 19c0-2.2-1.4-3.7-3.5-4.2" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15.8 8.2-2.2 5.4-5.4 2.2 2.2-5.4 5.4-2.2Z" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c-3.5 4.5-3.5 12.5 0 17M12 3.5c3.5 4.5 3.5 12.5 0 17" />
    </>
  ),
  chart: (
    <>
      <path d="M4 19.5h16M7 16v-4M12 16V7M17 16v-6" />
    </>
  ),
  flame: (
    <path d="M12 20.5c-3.6 0-6-2.4-6-5.6 0-3.5 3-5.8 4-9.1.4 1.6 1 2.5 1.8 3-.2-2 1-3.8 1.5-5.3 2.5 2.3 4.7 5 4.7 9.2 0 4.6-2.4 7.8-6 7.8Z" />
  ),
  bolt: <path d="M13 2.5 5.5 13.5H11L10 21.5l7.5-11H12l1-8Z" />,
  plug: (
    <>
      <path d="M9 4v4M15 4v4M7 8h10v3.5a5 5 0 0 1-10 0V8Z" />
      <path d="M12 16.5V21" />
    </>
  ),
  utensils: (
    <>
      <path d="M5 3.5v6a2.5 2.5 0 0 0 5 0v-6M7.5 3.5V20.5M17 3.5v17M17 3.5c-2.2 0-3.5 2-3.5 4.5s1.3 4 3.5 4" />
    </>
  ),
  soup: (
    <>
      <path d="M4 11h16M5.5 11a6.5 6.5 0 0 0 13 0M8 20h8M12 17.5V20" />
      <path d="M9 6.5c0-.8.6-1.2.6-2M12 6.5c0-.8.6-1.2.6-2M15 6.5c0-.8.6-1.2.6-2" />
    </>
  ),
  salad: (
    <>
      <path d="M4 12.5h16a8 8 0 0 1-16 0Z" />
      <path d="M8 12.5c0-2.5 1.5-4.5 3.5-4.5 1.2 0 2 .6 2.5 1.5.5-.9 1.5-1.5 2.5-1.5 1.2 0 2 .8 2 2" />
    </>
  ),
  cake: (
    <>
      <path d="M5 12h14v7.5H5V12ZM4 19.5h16" />
      <path d="M5 15.5c1.5 1 2.5-1 4 0s2.5-1 4 0 2.5-1 4 0 2-1 2 0M12 12V8" />
      <circle cx="12" cy="6.2" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  bed: (
    <>
      <path d="M3 18.5V7M3 14.5h18v4M21 14.5V12a2.5 2.5 0 0 0-2.5-2.5h-7v5" />
      <circle cx="7.5" cy="11.5" r="1.8" />
    </>
  ),
  shirt: (
    <path d="m8.5 4.5 3.5 2 3.5-2 4.5 3-2 4-2.5-1.2V20H8.5v-9.7L6 11.5l-2-4 4.5-3Z" />
  ),
  safety: (
    <>
      <path d="M4.5 15a7.5 7.5 0 0 1 15 0M3 15h18v2.5H3V15ZM12 7.5V12" />
    </>
  ),
  book_open: (
    <>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H19v16H5.5A1.5 1.5 0 0 1 4 18.5v-13Z" />
      <path d="M8 8h7M8 12h5" />
    </>
  ),
  award: (
    <>
      <circle cx="12" cy="9" r="5" />
      <path d="M8.5 13 7 20.5l5-2.5 5 2.5-1.5-7.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  check_square: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" />
    </>
  ),
};

/** Exact normalized label overrides for subjects where keywords collide within the same exam. */
const EXACT: Record<string, IconKey> = {
  // AWS / Azure / GCP / OCI / IBM / CNCF
  'cloud concepts': 'cloud',
  'cloud concepts and benefits': 'cloud',
  'cloud technology & services': 'server',
  'billing, pricing & support': 'dollar',
  'pricing, billing, and support': 'dollar',
  'support, pricing, and slas': 'dollar',
  'security & compliance': 'shield',
  'security and compliance': 'shield',
  'security and governance': 'shield',
  'security and operations': 'activity',
  'security architecture': 'lock',
  'security fundamentals': 'key',
  'security operations': 'activity',
  'security program management and oversight': 'ethics',
  'general security concepts': 'shield',
  'threats, vulnerabilities, and mitigations': 'alert',
  'configuring access and identity': 'key',
  'configuring access and security': 'lock',
  'identity and security': 'key',
  'manage identities and governance': 'key',
  'design secure architectures': 'lock',
  'design resilient architectures': 'shield',
  'design high-performing architectures': 'bolt',
  'design cost-optimized architectures': 'dollar',
  'design solutions for organizational complexity': 'layers',
  'design for new solutions': 'compass',
  'continuous improvement for existing solutions': 'cycle',
  'accelerate migration and modernization': 'rocket',
  'development with aws services': 'code',
  deployment: 'rocket',
  'deployment and governance': 'shield',
  'deployment and orchestration': 'layers',
  'deployment, provisioning, and automation': 'rocket',
  'application deployment': 'rocket',
  'application design and build': 'code',
  'application environment, config, and security': 'lock',
  'application observability and maintenance': 'activity',
  'monitoring, logging, and remediation': 'activity',
  'monitoring, logging, and runtime security': 'activity',
  'monitoring, security, and mlops': 'activity',
  'monitoring and responsible ai': 'ethics',
  'monitor and maintain azure resources': 'activity',
  'reliability and business continuity': 'check_square',
  'networking and content delivery': 'network',
  'networking and connectivity': 'network',
  'cost and performance optimization': 'gauge',
  'compute and storage': 'server',
  'deploy and manage compute resources': 'server',
  'implement and manage storage': 'database',
  storage: 'database',
  'configure and manage virtual networking': 'network',
  'setting up a cloud environment': 'settings',
  'setting up networks': 'route',
  'planning and configuring a solution': 'compass',
  'designing and planning solutions': 'compass',
  'deploying and implementing a solution': 'rocket',
  'ensuring successful operation': 'check_square',
  'ensuring compliance': 'ethics',
  'managing and provisioning infrastructure': 'blocks',
  'managing operations and incidents': 'alert',
  'analyzing and optimizing processes': 'gauge',
  'digital transformation with google cloud': 'globe',
  'infrastructure and application modernization': 'layers',
  'google cloud products and services': 'server',
  'ibm cloud platform and services': 'server',
  'oci core services': 'server',
  'cloud native architecture': 'layers',
  'cloud native observability and delivery': 'activity',
  'data and ai in the cloud': 'database',
  'data analysis and visualization': 'chart',
  'data insights': 'gauge',
  'data preparation and retrieval': 'database',
  'data preparation for ml': 'database',
  'data science methodology': 'compass',
  'designing data processing systems': 'route',
  'ingesting and processing data': 'posting',
  'storing and modeling data': 'database',
  'databases and observability': 'activity',
  'fundamentals of ai and ml': 'cpu',
  'fundamentals of generative ai': 'spark',
  'generative ai workloads': 'spark',
  'generative ai and agentic solutions': 'spark',
  'designing generative ai applications': 'spark',
  'applications of foundation models': 'blocks',
  'building rag applications': 'logic',
  'prompt engineering and rag': 'writing',
  'large language models': 'cpu',
  'machine learning': 'cpu',
  'machine learning fundamentals': 'cpu',
  'machine learning with python': 'code',
  'machine learning and nlp fundamentals': 'language',
  'machine learning and reliability': 'shield',
  'ml model development': 'code',
  'ml problem framing': 'target',
  'ml solution architecture': 'layers',
  'data and model pipelines': 'route',
  'deep learning and neural networks': 'logic',
  'deep learning frameworks': 'blocks',
  'computer vision and nlp': 'vision',
  'computer vision solutions': 'vision',
  'natural language and knowledge mining': 'language',
  'ai workloads and considerations': 'layers',
  'guidelines for responsible ai': 'ethics',
  'security, compliance, and governance for ai solutions': 'shield',
  'model deployment': 'rocket',
  'model deployment and serving': 'rocket',
  'evaluation and monitoring': 'activity',
  'experimentation and deployment': 'science',
  'plan and manage an azure ai solution': 'compass',
  'automation and programmability': 'code',
  'ip connectivity': 'route',
  'ip services': 'server',
  'network access': 'wifi',
  'network fundamentals': 'network',
  'network implementation': 'blocks',
  'network operations': 'activity',
  'network security': 'lock',
  'network troubleshooting': 'wrench',
  'networking concepts': 'network',
  'troubleshooting and optimization': 'wrench',
  troubleshooting: 'wrench',
  'cluster architecture, installation, and configuration': 'layers',
  'cluster setup and hardening': 'shield',
  'container orchestration': 'blocks',
  'kubernetes fundamentals': 'compass',
  'services and networking': 'network',
  'workloads and scheduling': 'calendar',
  'system and supply chain hardening': 'lock',
  'minimize microservice vulnerabilities': 'alert',
  'iac concepts and terraform workflow': 'cycle',
  'modules and providers': 'blocks',
  'terraform cloud and workflows': 'cloud',
  'terraform configuration and state': 'code',
  'ddl, dml, and data dictionary': 'blocks',
  'joins and subqueries': 'logic',
  'retrieving and restricting data': 'database',
  'single-row and group functions': 'math',
  'java language fundamentals': 'code',
  'object-oriented programming': 'blocks',
  'collections, streams, and generics': 'layers',
  'concurrency and modules': 'cycle',
  'python and databases for data science': 'database',

  // Project management / Agile / ITIL
  people: 'users',
  process: 'cycle',
  'business environment': 'globe',
  'definition of done and value': 'check_square',
  'roles, events, and artifacts': 'users',
  'scrum framework': 'layers',
  'scrum theory and principles': 'compass',
  'guiding principles': 'compass',
  'itil practices': 'wrench',
  'service management concepts': 'layers',
  'service value system': 'cycle',
  'the four dimensions': 'blocks',

  // Academics & admissions
  english: 'grammar',
  'english language': 'grammar',
  filipino: 'language',
  'language proficiency': 'language',
  reading: 'reading',
  'reading comprehension': 'reading',
  writing: 'writing',
  'analytical writing': 'writing',
  listening: 'listening',
  speaking: 'speaking',
  grammar: 'grammar',
  vocabulary: 'vocabulary',
  'verbal ability': 'language',
  'verbal aptitude': 'language',
  'verbal reasoning': 'language',
  mathematics: 'math',
  'mathematical ability': 'math',
  'numerical ability': 'math',
  'quantitative ability': 'chart',
  'quantitative reasoning': 'chart',
  security: 'lock',
  'azure architecture & services': 'layers',
  'azure management & governance': 'ethics',
  'science': 'science',
  'scientific ability': 'science',
  'analytical ability': 'logic',
  'logical reasoning': 'logic',
  'reasoning ability': 'logic',
  'inductive reasoning': 'inductive',
  'abstract reasoning': 'abstract',
  'perceptual acuity': 'perceptual',
  'mental ability': 'mind',
  'aptitude': 'target',
  'general ability': 'compass',
  'general education': 'book_open',
  'general information': 'globe',
  'general knowledge': 'globe',
  'professional education': 'award',
  'clerical ability': 'clerical',
  'philippine and world history': 'history',
  'foreign affairs and international relations': 'globe',

  // Law (Bar)
  'political and international law': 'scroll',
  'labor law and social legislation': 'users',
  'civil law': 'scales',
  'taxation law': 'tax',
  'mercantile and commercial law': 'advisory',
  'criminal law': 'alert',
  'remedial law': 'gavel',
  'legal and judicial ethics': 'ethics',

  // Accounting (CPALE & TESDA Bookkeeping)
  'financial accounting and reporting': 'ledger',
  'advanced financial accounting and reporting': 'chart',
  'management advisory services': 'advisory',
  auditing: 'audit',
  taxation: 'tax',
  'regulatory framework for business transactions': 'scales',
  'journalizing transactions': 'journal',
  'posting transactions': 'posting',
  'trial balance': 'scales',
  'financial statements': 'chart',

  // Nursing (NLE)
  'foundations of nursing': 'hospital',
  'medical-surgical nursing': 'stethoscope',
  'maternal & child nursing': 'heart',
  'psychiatric nursing': 'mind',

  // Trades (TESDA)
  'installing computer systems': 'server',
  'configuring computer systems': 'settings',
  'maintaining & repairing': 'wrench',
  'securing networks and data': 'lock',
  'install electrical wiring': 'bolt',
  'install wiring devices': 'plug',
  'install electrical protective devices': 'shield',
  'occupational safety and health': 'safety',
  'weld carbon steel plates': 'flame',
  'weld carbon steel pipes': 'layers',
  'perform fillet and groove welds': 'spark',
  'prepare appetizers and salads': 'salad',
  'prepare soups and stocks': 'soup',
  'prepare poultry and meat dishes': 'utensils',
  'prepare desserts': 'cake',
  'food safety and sanitation': 'safety',
  'clean and prepare rooms': 'bed',
  'provide housekeeping services to guests': 'users',
  'provide valet and laundry services': 'shirt',
};

function resolveIcon(name: string): IconKey {
  const exactKey = name.trim().toLowerCase();
  const exactMatch = EXACT[exactKey];
  if (exactMatch && exactMatch in ICON_PATHS) return exactMatch;

  const n = exactKey;
  if (n.includes('weld') || n.includes('fire') || n.includes('smaw')) return 'flame';
  if (n.includes('electric') || n.includes('wiring')) return 'bolt';
  if (n.includes('safety') || n.includes('sanitation') || n.includes('osh')) return 'safety';
  if (n.includes('soup') || n.includes('stock')) return 'soup';
  if (n.includes('salad') || n.includes('appetizer')) return 'salad';
  if (n.includes('dessert') || n.includes('pastry') || n.includes('bak')) return 'cake';
  if (n.includes('cook') || n.includes('dish') || n.includes('poultry') || n.includes('meat')) return 'utensils';
  if (n.includes('room') || n.includes('bed')) return 'bed';
  if (n.includes('laundry') || n.includes('valet')) return 'shirt';
  if (n.includes('maternal') || n.includes('child') || n.includes('cardio')) return 'heart';
  if (n.includes('psych') || n.includes('mental')) return 'mind';
  if (n.includes('nurs') || n.includes('med')) return 'stethoscope';
  if (n.includes('tax')) return 'tax';
  if (n.includes('audit')) return 'audit';
  if (n.includes('journal')) return 'journal';
  if (n.includes('trial balance')) return 'scales';
  if (n.includes('account') || n.includes('ledger')) return 'ledger';
  if (n.includes('cost') || n.includes('pric') || n.includes('bill')) return 'dollar';
  if (n.includes('optim')) return 'gauge';
  if (n.includes('ethic') || n.includes('responsible') || n.includes('compliance') || n.includes('govern')) return 'ethics';
  if (n.includes('law') || n.includes('legal') || n.includes('regulat')) return 'gavel';
  if (n.includes('vision')) return 'vision';
  if (n.includes('gen') && n.includes('ai')) return 'spark';
  if (n.includes('prompt') || n.includes('writ') || n.includes('essay')) return 'writing';
  if (n.includes('listen') || n.includes('audio')) return 'listening';
  if (n.includes('speak') || n.includes('oral')) return 'speaking';
  if (n.includes('grammar')) return 'grammar';
  if (n.includes('vocab')) return 'vocabulary';
  if (n.includes('read') || n.includes('lit')) return 'reading';
  if (n.includes('lang') || n.includes('eng') || n.includes('verb') || n.includes('fil') || n.includes('nlp')) return 'language';
  if (n.includes('math') || n.includes('quant') || n.includes('num') || n.includes('stat')) return 'math';
  if (n.includes('sci') || n.includes('bio') || n.includes('chem') || n.includes('phys') || n.includes('exp')) return 'science';
  if (n.includes('abstract')) return 'abstract';
  if (n.includes('induct')) return 'inductive';
  if (n.includes('percept')) return 'perceptual';
  if (n.includes('logic') || n.includes('reason') || n.includes('analyt')) return 'logic';
  if (n.includes('clerk') || n.includes('clerical')) return 'clerical';
  if (n.includes('hist')) return 'history';
  if (n.includes('ident') || n.includes('access') || n.includes('iam')) return 'key';
  if (n.includes('hard') || n.includes('resilien') || n.includes('reliab')) return 'shield';
  if (n.includes('secur') || n.includes('encrypt')) return 'lock';
  if (n.includes('threat') || n.includes('vuln') || n.includes('incident')) return 'alert';
  if (n.includes('monitor') || n.includes('observ') || n.includes('log')) return 'activity';
  if (n.includes('troubleshoot') || n.includes('repair') || n.includes('maint')) return 'wrench';
  if (n.includes('deploy') || n.includes('migrat') || n.includes('deliver')) return 'rocket';
  if (n.includes('wifi') || n.includes('wireless')) return 'wifi';
  if (n.includes('route') || n.includes('connect') || n.includes('pipeline')) return 'route';
  if (n.includes('net')) return 'network';
  if (n.includes('data') || n.includes('sql') || n.includes('stor')) return 'database';
  if (n.includes('ml') || n.includes('machine') || n.includes('ai') || n.includes('llm') || n.includes('neural')) return 'cpu';
  if (n.includes('code') || n.includes('dev') || n.includes('program') || n.includes('java') || n.includes('python')) return 'code';
  if (n.includes('comput') || n.includes('server') || n.includes('resource')) return 'server';
  if (n.includes('cloud')) return 'cloud';
  if (n.includes('arch') || n.includes('layer') || n.includes('orchestr')) return 'layers';
  if (n.includes('module') || n.includes('component') || n.includes('infra') || n.includes('config')) return 'blocks';
  if (n.includes('plan') || n.includes('design') || n.includes('princ')) return 'compass';
  if (n.includes('process') || n.includes('cycle') || n.includes('agil') || n.includes('scrum')) return 'cycle';
  if (n.includes('people') || n.includes('role') || n.includes('guest') || n.includes('team')) return 'users';
  if (n.includes('chart') || n.includes('insight') || n.includes('visual')) return 'chart';
  if (n.includes('world') || n.includes('global') || n.includes('foreign') || n.includes('general info')) return 'globe';
  if (n.includes('educ') || n.includes('teach')) return 'award';
  return 'book_open';
}

export default function SubjectIcon({ name, className = 'h-5 w-5' }: SubjectIconProps) {
  const key = resolveIcon(name);
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICON_PATHS[key]}
    </svg>
  );
}
