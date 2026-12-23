import { describe, expect, it } from 'vitest';
import { accountMenuItemsFor, ACCOUNT_MENU_ITEMS } from './accountMenuItems';

const xp = (p = '') => `/upcat${p}`;

describe('account menu consistency', () => {
  it('reviewer and admin menus are fixed canonical lists', () => {
    expect(accountMenuItemsFor('reviewee').map((i) => i.label)).toEqual([
      'Dashboard',
      'Profile & XP',
      'Leaderboard',
      'Review',
      'Review Stats',
      'My Statistics',
      'Settings',
      'Help Center',
    ]);
    expect(accountMenuItemsFor('admin').map((i) => i.label)).toEqual([
      'Admin Panel',
      'Platform Settings',
      'Help Center',
    ]);
  });

  it('every item resolves to an in-app path', () => {
    for (const item of ACCOUNT_MENU_ITEMS) {
      const to = item.to(xp);
      expect(to.startsWith('/'), `${item.key} target`).toBe(true);
      expect(to, `${item.key} target`).not.toContain('//');
    }
  });

  it('help is reachable for both roles', () => {
    expect(accountMenuItemsFor('reviewee').some((i) => i.key === 'help')).toBe(true);
    expect(accountMenuItemsFor('admin').some((i) => i.key === 'help')).toBe(true);
  });
});
