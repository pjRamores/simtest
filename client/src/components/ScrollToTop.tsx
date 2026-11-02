import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Scrolls the window to the top whenever the route pathname changes.
 *
 * The app uses a React Router data router, which does not reset scroll on
 * navigation — so moving from a scrolled-down page (e.g. the hub) to a new
 * route would otherwise keep the previous scroll offset. Hash-only changes
 * (in-page anchors like `#features`) don't change the pathname, so anchor
 * scrolling still works.
 */
export default function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
