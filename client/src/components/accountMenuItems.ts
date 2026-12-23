import type { NavMenuIconName } from '@/components/NavMenuIcon';

/**
 * Single source of truth for the account menu (avatar dropdown + mobile
 * drawer, hub navbar + exam header). Every surface renders the same
 * role-filtered list so the menu is consistent on every page.
 *
 * Links that live under an exam use the `xp()` path builder so they resolve
 * against the current (or last-visited) exam from any page.
 */
export interface AccountMenuItemDef {
  key: string;
  label: string;
  to: (xp: (path?: string) => string) => string;
  icon: NavMenuIconName;
  roles: Array<'reviewee' | 'admin'>;
  /** Rendered with semibold primary styling (e.g. the Admin Panel entry). */
  emphasize?: boolean;
}

export const ACCOUNT_MENU_ITEMS: AccountMenuItemDef[] = [
  { key: 'dashboard', label: 'Dashboard', to: (xp) => xp('/dashboard'), icon: 'grid', roles: ['reviewee'] },
  { key: 'profile', label: 'Profile & XP', to: (xp) => xp('/profile'), icon: 'user', roles: ['reviewee'] },
  { key: 'leaderboard', label: 'Leaderboard', to: (xp) => xp('/leaderboard'), icon: 'trophy', roles: ['reviewee'] },
  { key: 'practice', label: 'Review', to: (xp) => xp('/practice'), icon: 'book', roles: ['reviewee'] },
  { key: 'practice-stats', label: 'Review Stats', to: (xp) => xp('/practice/stats'), icon: 'chart', roles: ['reviewee'] },
  { key: 'stats', label: 'My Statistics', to: (xp) => xp('/stats'), icon: 'chart', roles: ['reviewee'] },
  { key: 'settings', label: 'Settings', to: () => '/settings', icon: 'sliders', roles: ['reviewee'] },
  { key: 'admin', label: 'Admin Panel', to: () => '/admin', icon: 'shield', roles: ['admin'], emphasize: true },
  { key: 'admin-settings', label: 'Platform Settings', to: () => '/admin/settings', icon: 'sliders', roles: ['admin'] },
  { key: 'help', label: 'Help Center', to: (xp) => xp('/help'), icon: 'help', roles: ['reviewee', 'admin'] },
];

/** Canonical account menu items for a role, in display order. */
export function accountMenuItemsFor(role: 'reviewee' | 'admin'): AccountMenuItemDef[] {
  return ACCOUNT_MENU_ITEMS.filter((item) => item.roles.includes(role));
}
