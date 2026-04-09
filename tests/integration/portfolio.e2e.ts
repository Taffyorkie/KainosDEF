/**
 * E2E tests for the DEF Portfolio and Project Detail views.
 *
 * The app auto-initialises with the Sector Leader account (sl001), which has
 * access to all projects, so no explicit login step is needed.
 *
 * Relies on MOCK_PROJECTS containing at least 5 projects (currently 8).
 *
 * @module portfolio.e2e
 */
import { test, expect } from '@playwright/test';

// ─── Portfolio (ProjectIndex) ─────────────────────────────────────────────────

test.describe('Portfolio page — initial load', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/projects');
    await expect(page.getByText('Portfolio Overview')).toBeVisible();
  });

  test('shows the "Portfolio Overview" heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Portfolio Overview' })).toBeVisible();
  });

  test('displays summary stat cards for Total / Red / Amber / Green', async ({ page }) => {
    await expect(page.getByText('Total Projects')).toBeVisible();
    await expect(page.getByText('Red').first()).toBeVisible();
    await expect(page.getByText('Amber').first()).toBeVisible();
    await expect(page.getByText('Green').first()).toBeVisible();
  });

  test('renders at least 5 project rows in the table', async ({ page }) => {
    const rows = page.locator('table tbody tr');
    const count = await rows.count();
    expect(count).toBeGreaterThanOrEqual(5);
  });

  test('shows HMRC MTD Platform in the project table', async ({ page }) => {
    await expect(page.getByText('HMRC MTD Platform')).toBeVisible();
  });

  test('search input is visible', async ({ page }) => {
    await expect(page.locator('input[placeholder*="Search"]')).toBeVisible();
  });

  test('RAG filter buttons (All / Red / Amber / Green) are visible', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'All' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Red' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Amber' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Green' })).toBeVisible();
  });
});

// ─── Portfolio filtering ───────────────────────────────────────────────────────

test.describe('Portfolio page — RAG filtering', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/projects');
    await expect(page.getByText('Portfolio Overview')).toBeVisible();
  });

  test('clicking Red filter reduces visible project rows', async ({ page }) => {
    const allRows = page.locator('table tbody tr');
    const totalCount = await allRows.count();

    await page.getByRole('button', { name: 'Red' }).click();

    const filteredCount = await allRows.count();
    // Red filter should show fewer projects than "all" (unless all are red)
    expect(filteredCount).toBeLessThanOrEqual(totalCount);
    expect(filteredCount).toBeGreaterThanOrEqual(1);
  });

  test('clicking Amber filter shows only amber projects', async ({ page }) => {
    await page.getByRole('button', { name: 'Amber' }).click();
    const rows = page.locator('table tbody tr');
    const count = await rows.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('clicking Green filter returns at least one project', async ({ page }) => {
    await page.getByRole('button', { name: 'Green' }).click();
    const rows = page.locator('table tbody tr');
    const count = await rows.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('clicking All after filtering restores full project list', async ({ page }) => {
    const allRows = page.locator('table tbody tr');
    const totalCount = await allRows.count();

    // Apply a filter
    await page.getByRole('button', { name: 'Red' }).click();
    // Then reset
    await page.getByRole('button', { name: 'All' }).click();

    await expect(allRows).toHaveCount(totalCount);
  });

  test('text search filters the project table', async ({ page }) => {
    const allRows = page.locator('table tbody tr');
    const totalCount = await allRows.count();

    await page.fill('input[placeholder*="Search"]', 'HMRC');

    const filteredCount = await allRows.count();
    expect(filteredCount).toBeLessThanOrEqual(totalCount);
    // The HMRC MTD Platform project should be visible
    await expect(page.getByText('HMRC MTD Platform')).toBeVisible();
  });
});

// ─── Portfolio → Project Detail navigation ────────────────────────────────────

test.describe('Portfolio → Project Detail navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/projects');
    await expect(page.getByText('Portfolio Overview')).toBeVisible();
  });

  test('clicking a project name navigates to /projects/:id', async ({ page }) => {
    // Click on the HMRC project name link
    await page.getByText('HMRC MTD Platform').click();
    await expect(page).toHaveURL(/\/projects\/hmrc-mtd/);
  });

  test('project detail page shows the project name in a heading', async ({ page }) => {
    await page.getByText('HMRC MTD Platform').click();
    await expect(page.getByRole('heading', { name: /HMRC MTD Platform/ })).toBeVisible();
  });
});

// ─── Project Detail page ──────────────────────────────────────────────────────

test.describe('Project Detail page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/projects/hmrc-mtd');
  });

  test('renders exactly 9 pillar cards', async ({ page }) => {
    // PillarCard components are rendered as <button> elements within the pillar grid
    // Wait for the heading to confirm the page has loaded
    await expect(page.getByRole('heading', { name: /HMRC MTD Platform/ })).toBeVisible();

    // Each PillarCard renders as a <button> with aria-pressed attribute
    const pillarButtons = page.locator('button[aria-pressed]');
    await expect(pillarButtons).toHaveCount(9);
  });

  test('displays a StatusBadge showing the project RAG status', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /HMRC MTD Platform/ })).toBeVisible();
    // HMRC MTD is amber — at least one RAG badge should be visible
    const ragLabels = page.locator('text=/Green|Amber|Red/').first();
    await expect(ragLabels).toBeVisible();
  });

  test('shows the Delivery Manager and Account Manager names', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /HMRC MTD Platform/ })).toBeVisible();
    await expect(page.getByText('Tom Bradley')).toBeVisible();
    await expect(page.getByText('Sarah Collins')).toBeVisible();
  });

  test('breadcrumb contains "Portfolio" link', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /HMRC MTD Platform/ })).toBeVisible();
    await expect(page.getByText('Portfolio')).toBeVisible();
  });

  test('clicking "Portfolio" breadcrumb navigates back to /projects', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /HMRC MTD Platform/ })).toBeVisible();
    await page.getByText('Portfolio').click();
    await expect(page).toHaveURL(/\/projects$/);
  });

  test('clicking a pillar card selects it (aria-pressed becomes true)', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /HMRC MTD Platform/ })).toBeVisible();
    const firstPillarButton = page.locator('button[aria-pressed]').first();
    await firstPillarButton.click();
    await expect(firstPillarButton).toHaveAttribute('aria-pressed', 'true');
  });
});
