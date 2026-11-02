/**
 * Blog public surface smoke. Verifies the index loads, the API returns
 * a list payload, and 404 behaviour for unknown slugs.
 */
import { expect, test } from '@playwright/test';

test.describe('blog public surface', () => {
  test('/blog renders the index heading and search box', async ({ page }) => {
    await page.goto('/blog');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/blog/i);
    await expect(page.getByRole('searchbox', { name: /search/i })).toBeVisible();
    await expect(page).toHaveTitle(/UPCAT Reviewer Blog/i);
  });

  test("/blog/unknown-slug shows a 'not found' fallback", async ({ page }) => {
    await page.goto('/blog/this-slug-does-not-exist-zzz');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/not found/i);
  });
});

test.describe('/api/blog', () => {
  test('returns a paginated list payload', async ({ request }) => {
    const res = await request.get('/api/blog');
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body).toHaveProperty('posts');
    expect(Array.isArray(body.posts)).toBe(true);
    expect(body).toHaveProperty('total');
    expect(body).toHaveProperty('page');
    expect(body).toHaveProperty('pageSize');
  });

  test('GET /api/blog/:slug returns 404 for unknown slug', async ({ request }) => {
    const res = await request.get('/api/blog/this-slug-does-not-exist-zzz');
    expect(res.status()).toBe(404);
  });
});
