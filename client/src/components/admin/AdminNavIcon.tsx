/**
 * Shared inline stroke-SVG glyph set for admin surfaces (sidebar nav and
 * StatCards). Replaces the text-glyph placeholders that used to sit in
 * `icon` props. The name union is the contract: a bad token fails `tsc`.
 */
export type AdminIconName =
  | 'grid' | 'chart' | 'layers' | 'layout' | 'swap' | 'image' | 'book' | 'help'
  | 'check' | 'chat' | 'play' | 'flag' | 'users' | 'clock' | 'mega' | 'pen'
  | 'mail' | 'search' | 'sliders' | 'activity' | 'target' | 'key' | 'trophy'
  | 'card' | 'inbox' | 'toggle' | 'ticket' | 'lock' | 'shield' | 'doc' | 'list'
  | 'calendar' | 'stop';

export default function AdminNavIcon({ name }: { name: AdminIconName }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    'aria-hidden': true,
    className: 'h-4 w-4',
  } as const;
  const paths: Record<AdminIconName, JSX.Element> = {
    grid: (<g><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></g>),
    chart: (<g><path d="M3 20h18" strokeLinecap="round" /><path d="M6 20v-5M11 20V8M16 20v-8" strokeLinecap="round" /></g>),
    layers: (<g><path d="M12 3l9 5-9 5-9-5 9-5z" strokeLinejoin="round" /><path d="M3 13l9 5 9-5" strokeLinejoin="round" /></g>),
    layout: (<g><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" strokeLinecap="round" /></g>),
    swap: (<g><path d="M7 4L3 8l4 4M3 8h13M17 12l4 4-4 4M21 16H8" strokeLinecap="round" strokeLinejoin="round" /></g>),
    image: (<g><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="M3 17l5-5 4 4 3-3 6 6" strokeLinecap="round" strokeLinejoin="round" /></g>),
    book: (<path d="M12 6c-2-1.5-5-2-8-2v13c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zm0 0v13" strokeLinecap="round" strokeLinejoin="round" />),
    help: (<g><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.4 2.3c-.8.3-.9 1-.9 1.7" strokeLinecap="round" /><path d="M12 17h.01" strokeLinecap="round" /></g>),
    check: (<path d="M4 12.5l5 5L20 6.5" strokeLinecap="round" strokeLinejoin="round" />),
    chat: (<path d="M4 6h16v9H9l-5 4V6z" strokeLinejoin="round" />),
    play: (<g><circle cx="12" cy="12" r="9" /><path d="M10 8.5l6 3.5-6 3.5v-7z" strokeLinejoin="round" /></g>),
    flag: (<g><path d="M5 21V4" strokeLinecap="round" /><path d="M5 4h12l-3 4 3 4H5" strokeLinejoin="round" /></g>),
    users: (<g><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" strokeLinecap="round" /><path d="M16 5.2a3.5 3.5 0 0 1 0 5.6M17.8 14.3a6.5 6.5 0 0 1 3.7 5.7" strokeLinecap="round" /></g>),
    clock: (<g><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" strokeLinecap="round" strokeLinejoin="round" /></g>),
    mega: (<g><path d="M3 10v4h4l7 4V6l-7 4H3z" strokeLinejoin="round" /><path d="M17 9a4 4 0 0 1 0 6" strokeLinecap="round" /></g>),
    pen: (<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z" strokeLinejoin="round" />),
    mail: (<g><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" strokeLinecap="round" strokeLinejoin="round" /></g>),
    search: (<g><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" strokeLinecap="round" /></g>),
    sliders: (<g><path d="M4 7h8M18 7h2M4 17h2M12 17h8" strokeLinecap="round" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></g>),
    activity: (<path d="M3 12h4l3 8 4-16 3 8h4" strokeLinecap="round" strokeLinejoin="round" />),
    target: (<g><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></g>),
    key: (<g><circle cx="8" cy="15" r="4" /><path d="M11 12L20 3M15 5l3 3" strokeLinecap="round" /></g>),
    trophy: (<g><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" strokeLinecap="round" strokeLinejoin="round" /><path d="M7 6H4a1 1 0 0 0-1 1c0 2.5 2 4 4 4M17 6h3a1 1 0 0 1 1 1c0 2.5-2 4-4 4" strokeLinecap="round" strokeLinejoin="round" /></g>),
    card: (<g><rect x="2.5" y="6" width="19" height="13" rx="2" /><path d="M2.5 10h19" strokeLinecap="round" /></g>),
    inbox: (<g><path d="M3 13l3-7h12l3 7v7H3v-7z" strokeLinejoin="round" /><path d="M3 13h5l2 3h4l2-3h5" strokeLinecap="round" strokeLinejoin="round" /></g>),
    toggle: (<g><rect x="2" y="7" width="20" height="10" rx="5" /><circle cx="16" cy="12" r="2.5" /></g>),
    ticket: (<g><path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1a3 3 0 0 0 0 6v1a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1a3 3 0 0 0 0-6V8z" strokeLinejoin="round" /><path d="M13 6v2M13 11v2M13 16v2" strokeLinecap="round" /></g>),
    lock: (<g><rect x="4" y="10" width="16" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" strokeLinecap="round" /></g>),
    shield: (<g><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" strokeLinejoin="round" /><path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" /></g>),
    doc: (<g><path d="M7 3h7l4 4v14H7V3z" strokeLinejoin="round" /><path d="M14 3v4h4" strokeLinecap="round" strokeLinejoin="round" /></g>),
    list: (<g><path d="M8 6h13M8 12h13M8 18h13" strokeLinecap="round" /><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" strokeLinecap="round" /></g>),
    calendar: (<g><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" /></g>),
    stop: (<rect x="6" y="6" width="12" height="12" rx="2" />),
  };
  return <svg {...common}>{paths[name]}</svg>;
}
