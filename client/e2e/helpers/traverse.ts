import { expect, type Page } from '@playwright/test';

/**
 * Shared traversal checklist for reviewer-role pages.
 * Applies the per-page assertions from the reviewer e2e plan:
 * broken links, missing images, layout overflow, console errors.
 */

export interface PageHealthOptions {
  /** Text expected to be visible once the page settles (proves real render). */
  expectText?: RegExp | string;
  /** Response URL patterns whose 4xx/5xx are intentional (e.g. negative tests). */
  allowedFailures?: RegExp[];
  /** Skip the horizontal-overflow check (e.g. pages with intentional wide tables). */
  skipOverflow?: boolean;
}

export interface IssueCollectors {
  consoleErrors: string[];
  failedRequests: string[];
}

/** Attach console-error + failed-response collectors. Call the returned fn to detach and read findings. */
export function collectPageIssues(page: Page): () => IssueCollectors {
  const consoleErrors: string[] = [];
  const failedRequests: string[] = [];
  const onConsole = (msg: { type: () => string; text: () => string }) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 300));
  };
  const onResponse = (res: { status: () => number; url: () => string }) => {
    if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.url().slice(0, 200)}`);
  };
  page.on('console', onConsole);
  page.on('response', onResponse);
  return () => {
    page.off('console', onConsole);
    page.off('response', onResponse);
    return { consoleErrors, failedRequests };
  };
}

/** Every rendered <img> must have a src and decode to nonzero width. */
export async function assertImagesHealthy(page: Page): Promise<void> {
  const bad = await page.$$eval('img', (imgs) =>
    imgs
      .map((img) => {
        const el = img as HTMLImageElement;
        const src = el.getAttribute('src');
        if (!src) return '(img with missing src)';
        if (!el.complete || el.naturalWidth === 0) return src;
        return null;
      })
      .filter((s): s is string => s !== null),
  );
  expect(bad, `broken images on ${page.url()}: ${bad.join(', ')}`).toEqual([]);
}

/** No anchor may carry an empty or javascript: href. */
export async function assertLinksWellFormed(page: Page): Promise<void> {
  const bad = await page.$$eval('a[href]', (anchors) =>
    anchors
      .map((a) => a.getAttribute('href') ?? '')
      .filter((href) => href.trim() === '' || href.trim().toLowerCase().startsWith('javascript:')),
  );
  expect(bad, `malformed links on ${page.url()}`).toEqual([]);
}

/** No horizontal overflow at desktop and mobile widths. */
export async function assertNoOverflow(page: Page): Promise<void> {
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 });
    await page.waitForTimeout(300);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `horizontal overflow (${overflow}px) at ${width}px on ${page.url()}`).toBeLessThanOrEqual(1);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
}

/**
 * Full health assertion for one reviewer page: real render, clean console,
 * no failed requests, healthy images, well-formed links, no overflow.
 */
export async function assertPageHealthy(page: Page, finishCollect: () => IssueCollectors, options: PageHealthOptions = {}): Promise<void> {
  const { consoleErrors, failedRequests } = finishCollect();
  const unexpected = failedRequests.filter(
    (entry) => !(options.allowedFailures ?? []).some((re) => re.test(entry)),
  );
  const report =
    `--- console errors (${consoleErrors.length}) ---\n${consoleErrors.join('\n')}` +
    `\n--- failed requests (${unexpected.length}) ---\n${unexpected.join('\n')}`;
  expect(consoleErrors, `page issues on ${page.url()}:\n${report}`).toEqual([]);
  expect(unexpected, `page issues on ${page.url()}:\n${report}`).toEqual([]);
  await assertImagesHealthy(page);
  await assertLinksWellFormed(page);
  if (options.expectText !== undefined) {
    if (typeof options.expectText === 'string') {
      await expect(page.getByText(options.expectText, { exact: false }).first()).toBeVisible();
    } else {
      await expect(page.getByText(options.expectText).first()).toBeVisible();
    }
  }
  if (!options.skipOverflow) await assertNoOverflow(page);
}

/** Same-origin anchors with their targets: { path, target } (target may be null). */
export async function sameOriginAnchors(page: Page): Promise<{ path: string; target: string | null }[]> {
  const origin = new URL(page.url()).origin;
  return page.$$eval(
    'a[href]',
    (anchors, selfOrigin) => {
      const out: { path: string; target: string | null }[] = [];
      for (const a of anchors) {
        const href = a.getAttribute('href') ?? '';
        if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.toLowerCase().startsWith('javascript:')) continue;
        try {
          const url = new URL(href, selfOrigin);
          if (url.origin === selfOrigin) out.push({ path: url.pathname + url.search, target: a.getAttribute('target') });
        } catch {
          // Ignore unparseable hrefs; assertLinksWellFormed covers malformed ones.
        }
      }
      return out;
    },
    origin,
  );
}

/** Unique same-origin link targets currently rendered on the page. */
export async function internalLinkTargets(page: Page): Promise<string[]> {
  const hrefs = await page.$$eval('a[href]', (anchors) => anchors.map((a) => a.getAttribute('href') ?? ''));
  const origin = new URL(page.url()).origin;
  const out = new Set<string>();
  for (const href of hrefs) {
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.toLowerCase().startsWith('javascript:')) continue;
    try {
      const url = new URL(href, origin);
      if (url.origin === origin) out.add(url.pathname + url.search);
    } catch {
      // Ignore unparseable hrefs; assertLinksWellFormed covers malformed ones.
    }
  }
  return [...out];
}
