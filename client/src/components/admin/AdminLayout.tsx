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
      { to: '/admin/questions/import-export', label: 'Import / Export', icon: 'swap' },
      { to: '/admin/questions/media', label: 'Media Library', icon: 'image' },
      { to: '/admin/passages', label: 'Passages', icon: 'book' },
      { to: '/admin/questions', label: 'Questions', icon: 'help' },
      { to: '/admin/questions/workflow', label: 'Question Workflow', icon: 'check' },
      { to: '/admin/item-analysis', label: 'Item Analysis', icon: 'chart' },
      { to: '/admin/question-sets', label: 'Question Sets', icon: 'layers' },
      { to: '/admin/help/articles', label: 'Help Articles', icon: 'book' },
      { to: '/admin/help/contextual', label: 'Contextual Help', icon: 'chat' },
      { to: '/admin/help/onboarding', label: 'Onboarding Flows', icon: 'play' },
      { to: '/admin/help/analytics', label: 'Help Analytics', icon: 'chart' },
      { to: '/admin/content-flags', label: 'Reported Issues', icon: 'flag' },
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
      { to: '/admin/announcements', label: 'Announcements', icon: 'mega' },
      { to: '/admin/settings', label: 'Settings', icon: 'sliders' },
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
    '/admin/item-analysis': 'Item Analysis',
    '/admin/questions': 'Questions',
    '/admin/questions/new': 'New Question',
    '/admin/questions/workflow': 'Question Workflow',
    '/admin/questions/import-export': 'Question Import / Export',
    '/admin/question-sets': 'Question Sets',
    '/admin/questions/media': 'Question Media Library',
    '/admin/passages': 'Passages',
    '/admin/help/articles': 'Help Articles',
    '/admin/help/contextual': 'Contextual Help',
    '/admin/help/onboarding': 'Onboarding Flows',
    '/admin/help/analytics': 'Help Analytics',
    '/admin/passages/new': 'New Passage',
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
    '/admin/payment/config': 'Subscription Configuration',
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
export default function AdminLayout() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const adminExamSlug = useAdminExamStore((s) => s.slug);
  const setAdminExamSlug = useAdminExamStore((s) => s.setSlug);
  const examGroups = useMemo(() => listExamsByCategory(), []);
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [menuQuery, setMenuQuery] = useState('');
  const hasMounted = useRef(false);
  const [collapsedSections, setCollapsedSections] = useState<SectionCollapseState>(() =>
    NAV.reduce<SectionCollapseState>((acc, section) => {
      acc[section.heading] = true;
      return acc;
    }, {})
  );
  useEffect(() => {
    setOpen(false);
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }
    setCollapsedSections(() => {
      const next = NAV.reduce<SectionCollapseState>((acc, section) => {
        acc[section.heading] = true;
        return acc;
      }, {});
      const activeSection = NAV.find((section) => section.items.some((item) => isNavItemActive(item, location.pathname)));
      if (activeSection) next[activeSection.heading] = false;
      return next;
    });
  }, [location.pathname]);

  const breadcrumbs = buildCrumbs(location.pathname);
  const normalizedMenuQuery = menuQuery.trim().toLowerCase();
  const hasMenuQuery = normalizedMenuQuery.length > 0;
  const filteredNav = hasMenuQuery
    ? NAV.map((section) => {
        const headingMatch = section.heading.toLowerCase().includes(normalizedMenuQuery);
        const matchedItems = headingMatch ? section.items : section.items.filter((item) => `${item.label} ${item.to}`.toLowerCase().includes(normalizedMenuQuery));
        return { ...section, items: matchedItems };
      }).filter((section) => section.items.length > 0)
    : NAV;
  return (
    <div className="flex min-h-screen bg-slate-50">
{/* Sidebar */}
<aside
  className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
>
 <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
  <Link to="/admin" className="flex items-center gap-2 text-primary-700">
    <ShieldIcon className="h-6 w-6" />
    <span className="font-bold">Admin</span>
  </Link>
  <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden">
    ×
  </button>
 </div>
 <div className="border-b border-slate-200 px-3 py-3">
  <label htmlFor="admin-menu-search" className="sr-only">
    Search admin menu
  </label>
  <div className="relative">
    <input
      id="admin-menu-search"
      type="search"
      value={menuQuery}
      onChange={(e) => setMenuQuery(e.target.value)}
      placeholder="Search menu..."
      className="w-full rounded-md border border-slate-300 px-3 py-2 pr-8 text-sm text-slate-700 placeholder:text-slate-400 focus:border-primary-400 focus:outline-none
        focus:ring-2 focus:ring-primary-100"
    />
    {menuQuery && (
      <button
        type="button"
        onClick={() => setMenuQuery('')}
        aria-label="Clear menu search"
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
      >
        ×
      </button>
    )}
  </div>
 </div>
 <nav className="space-y-6 px-3 py-5">
  {filteredNav.map((section) => (
    <div key={section.heading}>
      {!hasMenuQuery && (
        <button
          type="button"
          className="mb-2 flex w-full items-center justify-between rounded-md px-2 py-1 text-left text-xs font-semibold uppercase tracking-wide text-slate-400
            hover:bg-slate-100"
          onClick={() => {
            setCollapsedSections((prev) => {
              const isCurrentlyOpen = !prev[section.heading];
              const next = NAV.reduce<SectionCollapseState>((acc, navSection) => {
                acc[navSection.heading] = true;
                return acc;
              }, {});
              if (!isCurrentlyOpen) next[section.heading] = false;
              return next;
            });
          }}
          aria-expanded={!collapsedSections[section.heading]}
          aria-controls={`admin-nav-group-${slugify(section.heading)}`}
        >
          <span>{section.heading}</span>
          <span aria-hidden className="text-slate-500">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={`h-3 w-3 transition-transform ${collapsedSections[section.heading] ? '' : 'rotate-180'}`}>
              <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </button>
      )}
      {hasMenuQuery && <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{section.heading}</p>}
      {(hasMenuQuery || !collapsedSections[section.heading]) && (
        <ul id={`admin-nav-group-${slugify(section.heading)}`} className="space-y-1">
          {section.items.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={[
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                  isNavItemActive(item, location.pathname) ? 'bg-primary-50 font-semibold text-primary-700' : 'text-slate-700 hover:bg-slate-100',
                ].join(' ')}
              >
                <span aria-hidden className="shrink-0"><AdminNavIcon name={item.icon} /></span>
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  ))}
  {hasMenuQuery && filteredNav.length === 0 && <p className="px-2 text-sm text-slate-500">No menu items found.</p>}
</nav>
</aside>
{/* Main */}
<div className="flex min-w-0 flex-1 flex-col">
  <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 shadow-sm lg:px-8">
    <button type="button" onClick={() => setOpen(true)} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Open menu">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-5 w-5">
        <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
      </svg>
    </button>
    <div className="min-w-0 flex-1">
      <p className="truncate text-xs text-slate-500">
        {breadcrumbs.map((c, i) => (
          <span key={c.path}>
            {i > 0 && <span className="mx-1"></span>}
            {i === breadcrumbs.length - 1 ? (
              <span className="font-medium text-slate-700">{c.label}</span>
            ) : (
              <Link to={c.path} className="hover:text-primary-700">
                {c.label}
              </Link>
            )}
          </span>
        ))}
      </p>
      <h1 className="truncate text-lg font-bold text-slate-900">{breadcrumbs[breadcrumbs.length - 1]?.label ?? 'Admin'}</h1>
    </div>
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1.5">
        <label htmlFor="admin-exam" className="hidden text-xs font-medium text-slate-500 lg:inline">
          Managing
        </label>
        <select
          id="admin-exam"
          value={adminExamSlug}
          onChange={(e) => setAdminExamSlug(e.target.value)}
          title="Content exam – which exam's data the admin content pages read and write"
          className="max-w-[9rem] rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 sm:max-w-[20rem]"
        >
          {examGroups.map((group) => (
            <optgroup key={group.category} label={EXAM_CATEGORY_LABELS[group.category]}>
              {group.exams.map((exam) => (
                <option key={exam.slug} value={exam.slug}>
                  {exam.shortName} - {exam.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      <span className="hidden text-sm text-slate-600 md:inline">
        {user?.firstName} {user?.lastName}
      </span>
      <span className="rounded-full bg-primary-100 px-2 py-0.5 text-xs font-semibold text-primary-700">ADMIN</span>
      <button type="button" onClick={logout} className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
        Logout
      </button>
    </div>
  </header>
  <main className="min-w-0 flex-1 px-4 py-6 lg:px-8">
    {/* Remount the active page when the managed exam changes so
        content pages refetch against the newly selected DB. */}
    <div key={adminExamSlug} className="min-w-0">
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
    crumbs.push({ label: TITLE_MAP[acc] ?? prettify(s), path: acc });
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
  // A more specific sibling route (e.g. /admin/questions/media) should win over
  // its parent (/admin/questions), so the parent isn't highlighted too.
  return !ALL_NAV_TOS.some((to) => to !== item.to && to.startsWith(`${item.to}/`) && matchesPath(to, pathname));
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function prettify(s: string) {
  if (!/^[a-f0-9]{24}$/i.test(s)) return 'Detail';
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, ' ');
}

function ShieldIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3z" />
    </svg>
  );
}
