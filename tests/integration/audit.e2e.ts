/**
 * E2E tests for the DEF monthly self-audit capture flow.
 *
 * Uses the HMRC MTD Platform project (id: hmrc-mtd) as the test fixture.
 * The audit form has 9 steps — one per DEF pillar — followed by a Review page.
 *
 * Key UI facts derived from AuditCapture.tsx:
 *   - Step indicator text: "Step N of 9 — <PillarName>"
 *   - "← Previous" button is disabled on step 1 (currentStep === 0)
 *   - Progress bar is a <div> with inline style `width: N%`
 *   - First pillar (Staff Engagement) has a 1–5 rating question rendered as radio inputs
 *
 * @module audit.e2e
 */
import { test, expect } from '@playwright/test';

const AUDIT_URL = '/projects/hmrc-mtd/audit';

// ─── Page load ────────────────────────────────────────────────────────────────

test.describe('Audit page — initial load', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(AUDIT_URL);
    await expect(page.getByRole('heading', { name: 'Monthly Self-Audit' })).toBeVisible();
  });

  test('renders the "Monthly Self-Audit" heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Monthly Self-Audit' })).toBeVisible();
  });

  test('shows the project name in the sub-heading', async ({ page }) => {
    await expect(page.getByText(/HMRC MTD Platform/)).toBeVisible();
  });

  test('shows "Step 1 of 9" step indicator', async ({ page }) => {
    await expect(page.getByText(/Step 1 of 9/)).toBeVisible();
  });

  test('shows the first pillar name in the step indicator', async ({ page }) => {
    // Step 1 is "Staff Engagement & Morale"
    await expect(page.getByText(/Staff Engagement/)).toBeVisible();
  });

  test('displays a previous audit history section when one exists', async ({ page }) => {
    // HMRC MTD has at least one audit in its history
    await expect(page.getByText('Previous Audits')).toBeVisible();
  });

  test('breadcrumb contains "Portfolio" and the project name', async ({ page }) => {
    await expect(page.getByText('Portfolio')).toBeVisible();
    await expect(page.getByText('HMRC MTD Platform').first()).toBeVisible();
  });
});

// ─── Rating questions ─────────────────────────────────────────────────────────

test.describe('Audit page — rating question rendering', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(AUDIT_URL);
    await expect(page.getByRole('heading', { name: 'Monthly Self-Audit' })).toBeVisible();
  });

  test('renders a 1–5 radio scale for the first rating question', async ({ page }) => {
    // Step 1 (Staff Engagement) starts with a 'rating' type question
    // Rating renders 5 radio inputs labelled 1, 2, 3, 4, 5
    const radios = page.locator('input[type="radio"]');
    const count = await radios.count();
    // There should be at least 5 radios (one per rating option)
    expect(count).toBeGreaterThanOrEqual(5);
  });

  test('the 1–5 scale labels 1 through 5 are visible', async ({ page }) => {
    // The rating renders numeric span labels alongside the radio inputs
    await expect(page.getByText('1')).toBeVisible();
    await expect(page.getByText('5')).toBeVisible();
  });

  test('scale guidance text is shown (1 = Very Poor … 5 = Excellent)', async ({ page }) => {
    await expect(page.getByText(/1 = Very Poor/)).toBeVisible();
    await expect(page.getByText(/5 = Excellent/)).toBeVisible();
  });

  test('selecting a rating value checks the corresponding radio input', async ({ page }) => {
    const radioForFour = page.locator('input[type="radio"][value="4"]').first();
    await radioForFour.click();
    await expect(radioForFour).toBeChecked();
  });
});

// ─── Navigation controls ──────────────────────────────────────────────────────

test.describe('Audit page — navigation controls', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(AUDIT_URL);
    await expect(page.getByRole('heading', { name: 'Monthly Self-Audit' })).toBeVisible();
  });

  test('"← Previous" button is disabled on step 1', async ({ page }) => {
    const prevButton = page.getByRole('button', { name: /← Previous/ });
    await expect(prevButton).toBeDisabled();
  });

  test('"Next →" button is visible and enabled on step 1', async ({ page }) => {
    const nextButton = page.getByRole('button', { name: /Next →/ });
    await expect(nextButton).toBeEnabled();
  });

  test('clicking "Next →" advances to step 2', async ({ page }) => {
    await page.getByRole('button', { name: /Next →/ }).click();
    await expect(page.getByText(/Step 2 of 9/)).toBeVisible();
  });

  test('step 2 shows the "Delivery to Plan" pillar', async ({ page }) => {
    await page.getByRole('button', { name: /Next →/ }).click();
    await expect(page.getByText(/Delivery to Plan/)).toBeVisible();
  });

  test('"← Previous" button is enabled on step 2', async ({ page }) => {
    await page.getByRole('button', { name: /Next →/ }).click();
    await expect(page.getByText(/Step 2 of 9/)).toBeVisible();
    const prevButton = page.getByRole('button', { name: /← Previous/ });
    await expect(prevButton).toBeEnabled();
  });

  test('clicking "← Previous" on step 2 returns to step 1', async ({ page }) => {
    await page.getByRole('button', { name: /Next →/ }).click();
    await expect(page.getByText(/Step 2 of 9/)).toBeVisible();
    await page.getByRole('button', { name: /← Previous/ }).click();
    await expect(page.getByText(/Step 1 of 9/)).toBeVisible();
  });
});

// ─── Progress bar ─────────────────────────────────────────────────────────────

test.describe('Audit page — progress bar', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(AUDIT_URL);
    await expect(page.getByRole('heading', { name: 'Monthly Self-Audit' })).toBeVisible();
  });

  test('progress bar is visible on step 1', async ({ page }) => {
    // The progress bar is a div inside a gray container
    const progressBar = page.locator('.bg-\\[\\#E63946\\].h-2');
    await expect(progressBar).toBeVisible();
  });

  test('progress bar width increases after clicking Next', async ({ page }) => {
    // Step 1: progressPct = round((1/9)*100) = 11%
    const progressBar = page.locator('.bg-\\[\\#E63946\\].h-2');
    const widthBefore = await progressBar.evaluate((el) =>
      (el as HTMLElement).style.width,
    );

    await page.getByRole('button', { name: /Next →/ }).click();
    await expect(page.getByText(/Step 2 of 9/)).toBeVisible();

    // Step 2: progressPct = round((2/9)*100) = 22%
    const widthAfter = await progressBar.evaluate((el) =>
      (el as HTMLElement).style.width,
    );

    // Parse percentages and assert the bar grew
    const before = parseFloat(widthBefore);
    const after  = parseFloat(widthAfter);
    expect(after).toBeGreaterThan(before);
  });
});

// ─── Draft saving ─────────────────────────────────────────────────────────────

test.describe('Audit page — Save Draft', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(AUDIT_URL);
    await expect(page.getByRole('heading', { name: 'Monthly Self-Audit' })).toBeVisible();
  });

  test('"Save Draft" button is visible', async ({ page }) => {
    const saveDraftBtn = page.getByRole('button', { name: 'Save Draft' }).first();
    await expect(saveDraftBtn).toBeVisible();
  });

  test('clicking "Save Draft" shows the "Draft saved" confirmation', async ({ page }) => {
    const saveDraftBtn = page.getByRole('button', { name: 'Save Draft' }).first();
    await saveDraftBtn.click();
    await expect(page.getByText('Draft saved')).toBeVisible();
  });
});
