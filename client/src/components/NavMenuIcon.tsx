/**
 * Inline stroke-SVG glyphs for nav dropdown menus (Navbar, exam headers).
 * Menu `icon` props previously held text glyphs (checkboxes, chess pawns,
 * cross marks); render this component instead so menus share one icon language.
 */
export type NavMenuIconName =
  | 'grid' | 'user' | 'trophy' | 'book' | 'chart' | 'sliders' | 'help' | 'shield' | 'logout';

export default function NavMenuIcon({ name }: { name: NavMenuIconName }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    'aria-hidden': true,
    className: 'h-4 w-4',
  } as const;
  const paths: Record<NavMenuIconName, JSX.Element> = {
    grid: (<g><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></g>),
    user: (<g><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" strokeLinecap="round" /></g>),
    trophy: (<g><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" strokeLinecap="round" strokeLinejoin="round" /><path d="M7 6H4a1 1 0 0 0-1 1c0 2.5 2 4 4 4M17 6h3a1 1 0 0 1 1 1c0 2.5-2 4-4 4" strokeLinecap="round" strokeLinejoin="round" /></g>),
    book: (<path d="M12 6c-2-1.5-5-2-8-2v13c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zm0 0v13" strokeLinecap="round" strokeLinejoin="round" />),
    chart: (<g><path d="M3 20h18" strokeLinecap="round" /><path d="M6 20v-5M11 20V8M16 20v-8" strokeLinecap="round" /></g>),
    sliders: (<g><path d="M4 7h8M18 7h2M4 17h2M12 17h8" strokeLinecap="round" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></g>),
    help: (<g><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.4 2.3c-.8.3-.9 1-.9 1.7" strokeLinecap="round" /><path d="M12 17h.01" strokeLinecap="round" /></g>),
    shield: (<g><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" strokeLinejoin="round" /><path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" /></g>),
    logout: (<g><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" strokeLinecap="round" strokeLinejoin="round" /><path d="M16 17l5-5-5-5M21 12H9" strokeLinecap="round" strokeLinejoin="round" /></g>),
  };
  return <svg {...common}>{paths[name]}</svg>;
}
