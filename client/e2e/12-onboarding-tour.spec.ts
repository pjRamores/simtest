/**
 * Onboarding tour tests.
 *
 * Mocks the onboarding API endpoints to inject a deterministic tour flow,
 * then verifies: tour renders, step progression, skip, keyboard nav,
 * localStorage state persistence, and that an unauthenticated user
 * never sees the tour.
 *
 * API routes involved (relative to /api):
 *   GET  /help/onboarding/check          -> { data: { items: [...] } }
 *   GET  /help/onboarding/:flowId        -> { data: { flow: OnboardingFlow } }
 *   POST /help/onboarding/:flowId/skip   -> { data: { skipped: true } }
 *   POST /help/onboarding/:flowId/complete -> { data: { recorded: true } }
 */
import { expect, type Page, test } from '@playwright/test';
import { createTestUser, teardownTestUser, type TestUser } from './helpers/user';
import { injectAuthToken, waitForPageReady } from './helpers/ui';
import { isApiAvailable } from './helpers/api';

// ---------------------------------------------------------------------------
// Mock data
// ---------------------------------------------------------------------------

const FLOW_ID = 'new_user_tour';

/** Minimal 3-step tour flow matching the OnboardingFlow shape. */
function makeMockFlow(stepCount = 3) {
  const steps = Array.from({ length: stepCount }, (_, i) => ({
    id: `step_${i + 1}`,
    order: i,
    target: {
      type: 'full_screen' as const,
      selector: null,
      page: '/dashboard',
    },
    title: `Tour step ${i + 1}`,
    content: `This is the content of step ${i + 1}.`,
    image: null,
    position: 'center' as const,
    primaryAction: {
      label: i === stepCount - 1 ? 'Finish Tour' : 'Next',
      action: (i === stepCount - 1 ? 'dismiss' : 'next') as 'dismiss' | 'next',
      navigateTo: null,
    },
    secondaryAction: i > 0 ? { label: 'Back', action: 'back' as const } : null,
    waitForInteraction: false,
    highlightTarget: false,
    allowBackdropClick: false,
  }));

  return {
    _id: FLOW_ID,
    name: 'Welcome to UPCAT Simulator',
    description: 'A quick walkthrough of the platform.',
    triggerCondition: 'first_login',
    steps,
    completionMessage: null,
    completionAction: null,
    isActive: true,
    canBeReplayed: false,
    maxDisplayCount: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

/** Wraps a value in the envelope format the client's unwrap() helper expects. */
function apiEnvelope<T>(payload: T): { data: T } {
  return { data: payload };
}

// ---------------------------------------------------------------------------
// Route-mock helper
// ---------------------------------------------------------------------------
async function mockOnboardingRoutes(page: Page, stepCount = 3) {
  const flow = makeMockFlow(stepCount);

  // Clear any cached onboarding check from previous runs
  await page.addInitScript(() => {
    try {
      localStorage.removeItem('upcat.help.onboarding.check.v1');
      localStorage.removeItem('upcat.onboarding.state.v1');
    } catch {
      // ignore
    }
  });

  // GET /api/help/onboarding/check — tells the client a tour is available
  await page.route('**/api/help/onboarding/check**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(
        apiEnvelope({
          items: [{ flowId: FLOW_ID, triggerCondition: 'first_login', reason: 'test' }],
        }),
      ),
    });
  });

  // GET /api/help/onboarding/:flowId — returns the full flow (not /complete or /skip)
  await page.route(new RegExp(`/api/help/onboarding/${FLOW_ID}(?!/(complete|skip))`), async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(apiEnvelope({ flow })),
    });
  });

  // POST /api/help/onboarding/:flowId/skip
  await page.route(`**/api/help/onboarding/${FLOW_ID}/skip`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(apiEnvelope({ skipped: true })),
    });
  });

  // POST /api/help/onboarding/:flowId/complete
  await page.route(`**/api/help/onboarding/${FLOW_ID}/complete`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(apiEnvelope({ recorded: true })),
    });
  });
}

async function injectOnboardingAuth(page: Page, testUser: TestUser) {
  await injectAuthToken(page, testUser.token);
  await page.addInitScript(
    (persistedUser) => {
      localStorage.setItem('upcat.auth.user', JSON.stringify(persistedUser));
    },
    {
      _id: testUser.email,
      email: testUser.email,
      firstName: testUser.firstName,
      lastName: testUser.lastName,
      role: 'reviewee',
    },
  );
}

async function gotoDashboardAndWaitForTour(page: Page) {
  const onboardingCheck = page.waitForResponse((response) => response.request().method() === 'GET' && response.url().includes('/api/help/onboarding/check'));
  const onboardingFlow = page.waitForResponse((response) => {
    if (response.request().method() !== 'GET') return false;
    const url = response.url();
    return url.includes(`/api/help/onboarding/${FLOW_ID}`) && !url.endsWith(`/api/help/onboarding/${FLOW_ID}/complete`) && !url.endsWith(`/api/help/onboarding/${FLOW_ID}/skip`);
  });

  await page.goto('/dashboard');
  await waitForPageReady(page);
  await Promise.all([onboardingCheck, onboardingFlow]);

  const dialog = page.getByRole('dialog', { name: /welcome|upcat|tour/i });
  await expect(dialog).toBeVisible({ timeout: 10_000 });
  await expect(dialog).toContainText('Tour step 1', { timeout: 10_000 });
  return dialog;
}
// ---------------------------------------------------------
// Test user lifecycle
// ---------------------------------------------------------

let user: TestUser;

test.beforeAll(async () => {
  const apiUp = await isApiAvailable();
  if (!apiUp) test.skip();
  user = await createTestUser();
});

test.afterAll(async () => {
  await teardownTestUser(user.email);
});

// ---------------------------------------------------------
// Tests
// ---------------------------------------------------------

test('tour: modal appears for authenticated user on dashboard', async ({ page }) => {
  await mockOnboardingRoutes(page);
  await injectOnboardingAuth(page, user);
  const dialog = await gotoDashboardAndWaitForTour(page);

  // Step counter is visible
  await expect(dialog).toContainText(/step 1 of/i);

  // Title and content from step 1 are rendered
  await expect(dialog).toContainText('Tour step 1');
  await expect(dialog).toContainText('content of step 1');
});

test('tour: Skip Tour button dismisses the modal', async ({ page }) => {
  await mockOnboardingRoutes(page);
  await injectOnboardingAuth(page, user);
  const dialog = await gotoDashboardAndWaitForTour(page);

  await page.getByRole('button', { name: /skip tour/i }).click();

  // Dialog should disappear
  await expect(dialog).toHaveCount(0, { timeout: 5_000 });
});

test('tour: Escape key dismisses the modal', async ({ page }) => {
  await mockOnboardingRoutes(page);
  await injectOnboardingAuth(page, user);
  const dialog = await gotoDashboardAndWaitForTour(page);

  await page.keyboard.press('Escape');

  await expect(dialog).toHaveCount(0, { timeout: 5_000 });
});

test('tour: Next button advances to step 2', async ({ page }) => {
  await mockOnboardingRoutes(page, 3);
  await injectOnboardingAuth(page, user);
  const dialog = await gotoDashboardAndWaitForTour(page);

  // Confirm we're on step 1
  await expect(dialog).toContainText(/step 1 of 3/i);

  // Click Next
  await dialog.getByRole('button', { name: /next/i }).click();

  // Now on step 2
  await expect(dialog).toContainText(/step 2 of 3/i);
  await expect(dialog).toContainText('Tour step 2');
});

test('tour: ArrowRight key advances step', async ({ page }) => {
  await mockOnboardingRoutes(page, 3);
  await injectOnboardingAuth(page, user);
  const dialog = await gotoDashboardAndWaitForTour(page);
  await expect(dialog).toContainText(/step 1 of 3/i);

  await page.keyboard.press('ArrowRight');

  await expect(dialog).toContainText(/step 2 of 3/i);
});

test('tour: Back button returns to previous step', async ({ page }) => {
  await mockOnboardingRoutes(page, 3);
  await injectOnboardingAuth(page, user);
  const dialog = await gotoDashboardAndWaitForTour(page);

  // Go to step 2
  await dialog.getByRole('button', { name: /next/i }).click();
  await expect(dialog).toContainText(/step 2 of 3/i);

  // Go back to step 1
  await dialog.getByRole('button', { name: /back/i }).click();
  await expect(dialog).toContainText(/step 1 of 3/i);
  await expect(dialog).toContainText('Tour step 1');
});
test('tour: ArrowLeft key goes back a step', async ({ page }) => {
  await mockOnboardingRoutes(page, 3);
  await injectOnboardingAuth(page, user);
  const dialog = await gotoDashboardAndWaitForTour(page);

  // Advance to step 2
  await page.keyboard.press('ArrowRight');
  await expect(dialog).toContainText(/step 2 of 3/i);

  // Go back
  await page.keyboard.press('ArrowLeft');
  await expect(dialog).toContainText(/step 1 of 3/i);
});
test('tour: progress bar advances with each step', async ({ page }) => {
  await mockOnboardingRoutes(page, 3);
  await injectOnboardingAuth(page, user);
  const dialog = await gotoDashboardAndWaitForTour(page);

  // Step 1 progress bar width = 1/3 ≈ 33%
  const progressBar = dialog.locator("[style*='width']").first();
  const style1 = await progressBar.getAttribute('style');
  expect(style1).toMatch(/width.*33|width.*34/i);

  // Advance to step 2 - 2/3 ≈ 66%
  await dialog.getByRole('button', { name: /next/i }).click();
  const style2 = await progressBar.getAttribute('style');
  expect(style2).toMatch(/width.*66|width.*67/i);
});
test('tour: last step shows Finish Tour and dismisses on click', async ({ page }) => {
  await mockOnboardingRoutes(page, 2);
  await injectOnboardingAuth(page, user);
  const dialog = await gotoDashboardAndWaitForTour(page);

  // Step 1 → step 2 (last)
  await dialog.getByRole('button', { name: /next/i }).click();
  await expect(dialog).toContainText(/step 2 of 2/i);

  // Last step should show "Finish Tour"
  const finishBtn = dialog.getByRole('button', { name: /finish tour/i });
  await expect(finishBtn).toBeVisible();

  await finishBtn.click();

  // Dialog closes after completion
  await expect(dialog).toHaveCount(0, { timeout: 5_000 });
});
test('tour: Enter key advances step', async ({ page }) => {
  await mockOnboardingRoutes(page, 3);
  await injectOnboardingAuth(page, user);
  const dialog = await gotoDashboardAndWaitForTour(page);
  await expect(dialog).toContainText(/step 1 of 3/i);

  await page.keyboard.press('Enter');

  await expect(dialog).toContainText(/step 2 of 3/i);
});
test('tour: does not appear for unauthenticated users', async ({ page }) => {
  // Don't inject auth token - user is unauthenticated
  await page.route('**/api/help/onboarding/check**', async (route) => {
    // Should never be reached for unauthenticated users, but mock it anyway
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(apiEnvelope({ items: [{ flowId: FLOW_ID }] })),
    });
  });

  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(2000);

  // No tour dialog should appear
  const dialog = page.getByRole('dialog', { name: /welcome|upcat|tour/i });
  await expect(dialog).toHaveCount(0);
});
test('tour: does not reappear after skip (localStorage cleared)', async ({ page }) => {
  await mockOnboardingRoutes(page);
  await injectOnboardingAuth(page, user);
  const dialog = await gotoDashboardAndWaitForTour(page);

  // Skip the tour
  await page.getByRole('button', { name: /skip tour/i }).click();
  await expect(dialog).toHaveCount(0, { timeout: 5_000 });

  // Verify localStorage key was removed
  const stored = await page.evaluate(() => localStorage.getItem('upcat.onboarding.state.v1'));
  expect(stored).toBeNull();
});
test('tour: step title and content update on Next', async ({ page }) => {
  await mockOnboardingRoutes(page, 3);
  await injectOnboardingAuth(page, user);
  const dialog = await gotoDashboardAndWaitForTour(page);

  // Step 1 content
  await expect(dialog).toContainText('Tour step 1');
  await expect(dialog).toContainText('content of step 1');

  // Advance to step 2
  await dialog.getByRole('button', { name: /next/i }).click();

  // Step 2 content
  await expect(dialog).toContainText('Tour step 2');
  await expect(dialog).toContainText('content of step 2');
});

test('tour: first step has no Back button', async ({ page }) => {
  await mockOnboardingRoutes(page, 3);
  await injectOnboardingAuth(page, user);
  const dialog = await gotoDashboardAndWaitForTour(page);

  // Step 1 – secondaryAction is null, so no Back button
  const backBtn = dialog.getByRole('button', { name: /^back$/i });
  await expect(backBtn).toHaveCount(0);
});

test('tour: complete all steps via keyboard only', async ({ page }) => {
  await mockOnboardingRoutes(page, 3);
  await injectOnboardingAuth(page, user);
  const dialog = await gotoDashboardAndWaitForTour(page);

  // Advance through all steps
  await page.keyboard.press('Enter'); // step 1 → 2
  await expect(dialog).toContainText(/step 2 of 3/i);

  await page.keyboard.press('Enter'); // step 2 → 3
  await expect(dialog).toContainText(/step 3 of 3/i);

  await page.keyboard.press('Enter'); // step 3 → complete (dismiss)
  await expect(dialog).toHaveCount(0, { timeout: 5_000 });
});
