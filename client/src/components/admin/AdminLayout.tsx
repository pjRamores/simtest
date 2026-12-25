import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import { EXAM_CATEGORY_LABELS, listExamsByCategory } from '@simtest/shared';
import { useAuthStore } from '@/stores/authStore';
import { useAdminExamStore } from '@/stores/adminExamStore';
import AdminNavIcon, { type AdminIconName } from './AdminNavIcon';

interface NavSection {
  heading: string;
  items: { to: string; label: string; icon: AdminIconName; end?: boolean }[];
}

type SectionCollapseState = Record<string, boolean>;

const NAV: NavSection[] = [
  {
    heading: 'Overview',
    items: [
      { to: '/admin', label: 'Dashboard', icon: 'grid', end: true },
      { to: '/admin/analytics', label: 'Analytics', icon: 'chart' },
    ],
  },
  {
    heading: 'Content',
    items: [
      { to: '/admin/exam-catalog', label: 'Exam Catalog', icon: 'layers' },
      { to: '/admin/questions', label: 'Questions', icon: 'help' },
      { to: '/admin/questions/workflow', label: 'Question Workflow', icon: 'check' },
      { to: '/admin/questions/import-export', label: 'Import / Export', icon: 'swap' },
      { to: '/admin/questions/media', label: 'Media Library', icon: 'image' },
      { to: '/admin/question-sets', label: 'Question Sets', icon: 'layers' },
      { to: '/admin/passages', label: 'Passages', icon: 'book' },
      { to: '/admin/item-analysis', label: 'Item Analysis', icon: 'chart' },
      { to: '/admin/content-flags', label: 'Reported Issues', icon: 'flag' },
      { to: '/admin/help/articles', label: 'Help Articles', icon: 'book' },
      { to: '/admin/help/contextual', label: 'Contextual Help', icon: 'chat' },
      { to: '/admin/help/onboarding', label: 'Onboarding Flows', icon: 'play' },
      { to: '/admin/help/analytics', label: 'Help Analytics', icon: 'chart' },
    ],
  },
  {
    heading: 'People',
    items: [
      { to: '/admin/users', label: 'Users', icon: 'users' },
      { to: '/admin/exams', label: 'Exam Sessions', icon: 'clock' },
      { to: '/admin/practice-sessions', label: 'Practice Sessions', icon: 'clock' },
    ],
  },
  {
    heading: 'Platform',
    items: [
      { to: '/admin/settings', label: 'Settings', icon: 'sliders' },
      { to: '/admin/announcements', label: 'Announcements', icon: 'mega' },
      { to: '/admin/scoring', label: 'Scoring', icon: 'target' },
      { to: '/admin/auth-providers', label: 'Social Login', icon: 'key' },
      { to: '/admin/gamification', label: 'Gamification', icon: 'trophy' },
      { to: '/admin/payment/config', label: 'Subscription', icon: 'card' },
      { to: '/admin/payment/submissions', label: 'Submissions', icon: 'inbox' },
      { to: '/admin/features', label: 'Feature Limits', icon: 'toggle' },
      { to: '/admin/promo-codes', label: 'Promo Codes', icon: 'ticket' },
      { to: '/admin/security', label: 'Security', icon: 'lock' },
      { to: '/admin/monitoring', label: 'Monitoring', icon: 'activity' },
      { to: '/admin/audit-log', label: 'Audit Log', icon: 'list' },
    ],
  },
  {
    heading: 'Support',
    items: [
      { to: '/admin/support', label: 'Support Dashboard', icon: 'chat', end: true },
      { to: '/admin/support/tickets', label: 'Tickets', icon: 'inbox' },
      { to: '/admin/support/identity-disputes', label: 'Identity Disputes', icon: 'shield' },
      { to: '/admin/data-requests', label: 'Data Requests', icon: 'doc' },
    ],
  },
  {
    heading: 'Marketing',
    items: [
      { to: '/admin/blog', label: 'Blog Posts', icon: 'pen' },
      { to: '/admin/email-campaigns', label: 'Email Campaigns', icon: 'mail' },
      { to: '/admin/seo', label: 'SEO & Redirects', icon: 'search' },
      { to: '/admin/ads', label: 'Ads', icon: 'mega' },
    ],
  },
  {
    heading: 'Study Plan',
    items: [
      { to: '/admin/study-plans/templates', label: 'Templates', icon: 'layout' },
      { to: '/admin/study-plans/lessons', label: 'Lessons', icon: 'book' },
      { to: '/admin/study-plans/analytics', label: 'Analytics', icon: 'chart' },
    ],
  },
];

const TITLE_MAP: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/analytics': 'Analytics',
  '/admin/exam-catalog': 'Exam Catalog',
  '/admin/item-analysis': 'Item Analysis',
  '/admin/questions': 'Questions',
  '/admin/questions/new': 'New Question',
  '/admin/questions/workflow': 'Question Workflow',
  '/admin/questions/import-export': 'Import / Export',
  '/admin/question-sets': 'Question Sets',
  '/admin/questions/media': 'Media Library',
  '/admin/passages': 'Passages',
  '/admin/passages/new': 'New Passage',
  '/admin/help/articles': 'Help Articles',
  '/admin/help/contextual': 'Contextual Help',
  '/admin/help/onboarding': 'Onboarding Flows',
  '/admin/help/analytics': 'Help Analytics',
  '/admin/content-flags': 'Reported Issues',
  '/admin/users': 'Users',
  '/admin/users/new': 'New User',
  '/admin/exams': 'Exam Sessions',
  '/admin/practice-sessions': 'Practice Sessions',
  '/admin/announcements': 'Announcements',
  '/admin/settings': 'Platform Settings',
  '/admin/scoring': 'Exam Scoring',
  '/admin/auth-providers': 'Social Login Providers',
  '/admin/gamification': 'Gamification',
  '/admin/payment/config': 'Subscription Config',
  '/admin/payment/submissions': 'Payment Submissions',
  '/admin/features': 'Feature Limits',
  '/admin/promo-codes': 'Promo Codes',
  '/admin/security': 'Security Console',
  '/admin/monitoring': 'Monitoring',
  '/admin/audit-log': 'Audit Log',
  '/admin/support': 'Support Dashboard',
  '/admin/support/tickets': 'Support Tickets',
  '/admin/support/merge': 'Merge Accounts',
  '/admin/support/identity-disputes': 'Identity Disputes',
  '/admin/data-requests': 'Data Requests',
  '/admin/ads': 'Ad Settings',
  '/admin/seo': 'SEO & Redirects',
  '/admin/blog': 'Blog Posts',
  '/admin/blog/new': 'New Blog Post',
  '/admin/email-campaigns': 'Email Campaigns',
  '/admin/email-campaigns/new': 'New Campaign',
  '/admin/study-plans/templates': 'Study Plan Templates',
  '/admin/study-plans/lessons': 'Study Plan Lessons',
  '/admin/study-plans/analytics': 'Study Plan Analytics',
};

function getInitialCollapseState(pathname: string): SectionCollapseState {
  const activeSection = NAV.find((section) => section.items.some((item) => isNavItemActive(item, pathname)));
  return NAV.reduce<SectionCollapseState>((acc, section) => {
    acc[section.heading] = activeSection ? section.heading !== activeSection.heading : section.heading !== 'Overview';
    return acc;
  }, {});
}

export default function AdminLayout() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const adminExamSlug = useAdminExamStore((s) => s.slug);
  const setAdminExamSlug = useAdminExamStore((s) => s.setSlug);
  const examGroups = useMemo(() => listExamsByCategory(), []);
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [menuQuery, setMenuQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const [collapsedSections, setCollapsedSections] = useState<SectionCollapseState>(() =>
    getInitialCollapseState(location.pathname)
  );

  // Keep the active section expanded and close mobile drawer on navigation.
  useEffect(() => {
    setOpen(false);
    const activeSection = NAV.find((section) => section.items.some((item) => isNavItemActive(item, location.pathname)));
    if (activeSection) {
      setCollapsedSections((prev) => (prev[activeSection.heading] ? { ...prev, [activeSection.heading]: false } : prev));
    }
  }, [location.pathname]);

  // Keyboard shortcuts: Cmd/Ctrl+K or "/" focuses menu search; Escape closes drawer.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        setOpen(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      const isTyping =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
        requestAnimationFrame(() => searchRef.current?.focus());
      } else if (e.key === '/' && !isTyping) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const breadcrumbs = buildCrumbs(location.pathname);
  const currentTitle = breadcrumbs[breadcrumbs.length - 1]?.label ?? 'Admin';
  const normalizedMenuQuery = menuQuery.trim().toLowerCase();
  const hasMenuQuery = normalizedMenuQuery.length > 0;
  const filteredNav = hasMenuQuery
    ? NAV.map((section) => {
        const headingMatch = section.heading.toLowerCase().includes(normalizedMenuQuery);
        const matchedItems = headingMatch
          ? section.items
          : section.items.filter((item) => `${item.label} ${item.to}`.toLowerCase().includes(normalizedMenuQuery));
        return { ...section, items: matchedItems };
      }).filter((section) => section.items.length > 0)
    : NAV;

  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase() || 'A';

  return (
    <div className="flex min-h-screen bg-slate-50/70 text-slate-900">
      {/* Mobile drawer backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/35 backdrop-blur-[1px] transition-opacity lg:hidden"
          aria-hidden
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-slate-200/90 bg-white transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? 'translate-x-0 shadow-xl lg:shadow-none' : '-translate-x-full'
        }`}
      >
        {/* Sidebar brand */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5">
          <Link to="/admin" className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
              <ShieldIcon className="h-4 w-4" />
            </span>
            <span className="font-display text-[15px] font-bold tracking-tight">SimTest</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 lg:hidden"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="h-5 w-5" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Menu search */}
        <div className="shrink-0 px-3 pt-3 pb-2">
          <label htmlFor="admin-menu-search" className="sr-only">
            Search admin menu
          </label>
          <div className="relative">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden
            >
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16 16 4 4" strokeLinecap="round" />
            </svg>
            <input
              ref={searchRef}
              id="admin-menu-search"
              type="search"
              value={menuQuery}
              onChange={(e) => setMenuQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setMenuQuery('');
                  searchRef.current?.blur();
                }
              }}
              placeholder="Jump to page…"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-11 text-sm text-slate-800 placeholder:text-slate-400 transition-colors focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/15"
            />
            {menuQuery ? (
              <button
                type="button"
                onClick={() => setMenuQuery('')}
                aria-label="Clear menu search"
                className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3 w-3" aria-hidden>
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-400 sm:inline">
                /
              </kbd>
            )}
          </div>
        </div>

        {/* Scrollable navigation groups */}
        <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto px-3 py-2">
          <div className="space-y-3">
            {filteredNav.map((section) => {
              const isCollapsed = !hasMenuQuery && Boolean(collapsedSections[section.heading]);
              const sectionHasActive = section.items.some((item) => isNavItemActive(item, location.pathname));
              return (
                <div key={section.heading}>
                  {!hasMenuQuery ? (
                    <button
                      type="button"
                      className={`mb-1 flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs font-semibold transition-colors hover:bg-slate-100/80 ${
                        sectionHasActive ? 'text-slate-800' : 'text-slate-500'
                      }`}
                      onClick={() =>
                        setCollapsedSections((prev) => ({
                          ...prev,
                          [section.heading]: !prev[section.heading],
                        }))
                      }
                      aria-expanded={!isCollapsed}
                      aria-controls={`admin-nav-group-${slugify(section.heading)}`}
                    >
                      <span>{section.heading}</span>
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-150 ${isCollapsed ? '-rotate-90' : ''}`}
                        aria-hidden
                      >
                        <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  ) : (
                    <p className="mb-1 px-2.5 py-1 text-xs font-semibold text-slate-500">{section.heading}</p>
                  )}

                  {!isCollapsed && (
                    <ul id={`admin-nav-group-${slugify(section.heading)}`} className="space-y-0.5">
                      {section.items.map((item) => {
                        const active = isNavItemActive(item, location.pathname);
                        return (
                          <li key={item.to}>
                            <NavLink
                              to={item.to}
                              end={item.end}
                              className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-primary-50 font-semibold text-primary-700'
                                  : 'font-medium text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                              }`}
                            >
                              <span
                                aria-hidden
                                className={`shrink-0 transition-colors ${
                                  active ? 'text-primary-600' : 'text-slate-400 group-hover:text-slate-600'
                                }`}
                              >
                                <AdminNavIcon name={item.icon} className="h-4 w-4" />
                              </span>
                              <span className="truncate">{item.label}</span>
                            </NavLink>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
            {hasMenuQuery && filteredNav.length === 0 && (
              <div className="px-2.5 py-6 text-center">
                <p className="text-xs font-medium text-slate-500">No pages match “{menuQuery}”</p>
                <button
                  type="button"
                  onClick={() => setMenuQuery('')}
                  className="mt-2 text-xs font-medium text-primary-700 hover:underline"
                >
                  Clear search
                </button>
              </div>
            )}
          </div>
        </nav>

        {/* Sidebar footer */}
        <div className="shrink-0 border-t border-slate-100 p-3">
          <div className="mb-2 flex items-center gap-2.5 px-2 py-1">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-800">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="truncate text-[11px] text-slate-500">{user?.email ?? 'Administrator'}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Link
              to="/"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden>
                <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Back to app
            </Link>
            <button
              type="button"
              onClick={logout}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
            >
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Main workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/90 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden"
              aria-label="Open menu"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} aria-hidden className="h-5 w-5">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            </button>
            <div className="min-w-0">
              <nav aria-label="Breadcrumb" className="hidden truncate text-xs text-slate-500 sm:block">
                {breadcrumbs.map((c, i) => (
                  <span key={c.path}>
                    {i > 0 && (
                      <span className="mx-1.5 text-slate-300" aria-hidden>
                        /
                      </span>
                    )}
                    {i === breadcrumbs.length - 1 ? (
                      <span className="font-medium text-slate-700">{c.label}</span>
                    ) : (
                      <Link to={c.path} className="transition-colors hover:text-primary-700">
                        {c.label}
                      </Link>
                    )}
                  </span>
                ))}
              </nav>
              <h1 className="truncate font-display text-lg font-bold leading-tight tracking-tight text-slate-900">
                {currentTitle}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="admin-exam" className="hidden text-xs font-medium text-slate-500 md:inline whitespace-nowrap">
                Exam scope
              </label>
              <select
                id="admin-exam"
                value={adminExamSlug}
                onChange={(e) => setAdminExamSlug(e.target.value)}
                title="Choose which exam's content the admin pages read and write"
                className="max-w-[10rem] rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-white focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/15 sm:max-w-[17rem]"
              >
                {examGroups.map((group) => (
                  <optgroup key={group.category} label={EXAM_CATEGORY_LABELS[group.category]}>
                    {group.exams.map((exam) => (
                      <option key={exam.slug} value={exam.slug}>
                        {exam.shortName} — {exam.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {/* Remount the active page when the managed exam changes so content pages refetch against the newly selected DB. */}
          <div key={adminExamSlug} className="mx-auto min-w-0 max-w-[1440px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

function buildCrumbs(pathname: string) {
  const segs = pathname.split('/').filter(Boolean);
  const crumbs: { label: string; path: string }[] = [];
  let acc = '';
  for (const s of segs) {
    acc += `/${s}`;
    crumbs.push({ label: acc === '/admin' ? 'Admin' : (TITLE_MAP[acc] ?? prettify(s)), path: acc });
  }
  return crumbs.length ? crumbs : [{ label: 'Admin', path: '/admin' }];
}

const ALL_NAV_TOS = NAV.flatMap((section) => section.items.map((item) => item.to));

function matchesPath(to: string, pathname: string, end?: boolean) {
  if (end) return pathname === to;
  return pathname === to || pathname.startsWith(`${to}/`);
}

function isNavItemActive(item: { to: string; end?: boolean }, pathname: string) {
  if (!matchesPath(item.to, pathname, item.end)) return false;
  return !ALL_NAV_TOS.some((to) => to !== item.to && to.startsWith(`${item.to}/`) && matchesPath(to, pathname));
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function prettify(s: string) {
  if (/^[a-f0-9]{24}$/i.test(s)) return 'Detail';
  return s
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function ShieldIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
      <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" strokeLinejoin="round" />
      <path d="m9.5 12 1.75 1.75L15 10" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
