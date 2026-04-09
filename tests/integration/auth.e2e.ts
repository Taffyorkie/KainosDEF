/**
 * E2E tests for the DEF authentication flow.
 *
 * Key behavioural notes:
 *   - AuthContext auto-initialises with the Sector Leader (sl001) on mount, so
 *     all routes are reachable without an explicit login step.
 *   - The Login left-panel "quick sign-in" buttons are visible only on desktop
 *     (Playwright runs with Desktop Chrome, so the md: breakpoint is active).
 *   - Successful sign-in always redirects to /projects.
 *
 * @module auth.e2e
 */
import { test, expect } from '@playwright/test';

test.describe('Login page — branding and layout', () => {
  test('renders the Kainos logo and brand name', async ({ page }) => {
    await page.goto('/login');
    // The "K" logo lettermark is rendered in the left panel
    await expect(page.locator('text=K').first()).toBeVisible();
    await expect(page.getByText('Kainos')).toBeVisible();
  });

  test('renders the product heading "Delivery Excellence Framework"', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText('Delivery Excellence Framework')).toBeVisible();
  });

  test('shows the sign-in form with email and password inputs', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  });

  test('quick sign-in buttons are visible on the left panel', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('button', { name: 'Delivery Manager' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sector Leader' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Admin' })).toBeVisible();
  });

  test('shows the demo password hint in the sign-in form', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText(/Password1/)).toBeVisible();
  });
});

test.describe('Quick sign-in flow', () => {
  test('clicking "Delivery Manager" quick-login redirects to /projects', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Delivery Manager' }).click();
    await expect(page).toHaveURL(/\/projects/);
  });

  test('clicking "Sector Leader" quick-login redirects to /projects', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Sector Leader' }).click();
    await expect(page).toHaveURL(/\/projects/);
  });

  test('clicking "Admin" quick-login redirects to /projects', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Admin' }).click();
    await expect(page).toHaveURL(/\/projects/);
  });
});

test.describe('Email / password form flow', () => {
  test('valid credentials redirect to /projects', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'tom.bradley@kainos.com');
    await page.fill('input[type="password"]', 'Password1');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/projects/);
  });

  test('wrong password shows an error message', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'tom.bradley@kainos.com');
    await page.fill('input[type="password"]', 'WrongPassword');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText(/Incorrect password/)).toBeVisible();
    // Should stay on login page
    await expect(page).toHaveURL(/\/login/);
  });

  test('unknown email shows an error message', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'nobody@kainos.com');
    await page.fill('input[type="password"]', 'Password1');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText(/not found/i)).toBeVisible();
  });
});

test.describe('Root and default routing', () => {
  test('navigating to / redirects to /projects', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/projects/);
  });

  test('/projects is accessible (AuthContext auto-initialises with Sector Leader)', async ({ page }) => {
    await page.goto('/projects');
    await expect(page.getByText('Portfolio Overview')).toBeVisible();
  });
});

test.describe('Role-restricted Admin page', () => {
  test('Admin user can reach the admin page after quick-login', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Admin' }).click();
    await expect(page).toHaveURL(/\/projects/);
    await page.goto('/admin');
    // Admin page content should be visible — not redirected away
    await expect(page).toHaveURL(/\/admin/);
  });

  test('Delivery Manager does not see the "User Management" admin panel heading', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Delivery Manager' }).click();
    await expect(page).toHaveURL(/\/projects/);
    await page.goto('/admin');
    // The admin page either shows "Access Denied" or doesn't show admin-only sections.
    // A delivery manager should NOT see user management controls.
    await expect(page.getByText('User Management')).not.toBeVisible();
  });
});
