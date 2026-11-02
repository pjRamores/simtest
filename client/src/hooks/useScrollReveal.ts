import { useEffect } from 'react';

/**
 * Reveals elements marked with `data-reveal` as they scroll into view by
 * adding the `reveal-in` class (styles + reduced-motion handling live in
 * index.css). Re-runs when `deps` change so dynamically rendered content
 * (e.g. exam cards loaded after a settings fetch) is observed too.
 */
export function useScrollReveal(deps: React.DependencyList = []): void {
  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>('[data-reveal]:not(.reveal-in)');
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal-in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
