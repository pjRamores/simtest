import { create } from 'zustand';

/**
 * Lightweight cross-tree UI chrome coordination. Lets root-level overlays
 * (e.g. the cookie consent banner rendered outside the router) signal
 * in-router chrome (e.g. the floating Help button) so they don't overlap.
 */
interface UiChromeState {
  /** True while the site-wide cookie consent banner is visible. */
  cookieBannerOpen: boolean;
  setCookieBannerOpen: (open: boolean) => void;
}

export const useUiChromeStore = create<UiChromeState>((set) => ({
  cookieBannerOpen: false,
  setCookieBannerOpen: (open) => set({ cookieBannerOpen: open }),
}));
