// @ts-check
const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../pages/LoginPage');
const { DashboardPage } = require('../pages/DashboardPage');

/**
 * Authentication Test Suite
 * Tests both positive and negative login scenarios for KampusNote.
 */
test.describe('Authentication', () => {
  /** @type {LoginPage} */
  let loginPage;
  /** @type {DashboardPage} */
  let dashboardPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    dashboardPage = new DashboardPage(page);
    await loginPage.goto();
  });

  // ─────────────────────────────────────────────
  // Positive Cases
  // ─────────────────────────────────────────────

  test('TC-AUTH-001: Login sukses dengan akun Admin', async ({ page }) => {
    // Arrange
    const email = 'admin@kampus.ac.id';
    const password = 'password123';

    // Act — Login with admin credentials
    await loginPage.login(email, password);

    // Assert — Should redirect to dashboard
    await dashboardPage.waitForLoad();
    await dashboardPage.expectOnDashboard();

    // Verify the logout button is accessible (proves we're authenticated)
    await expect(dashboardPage.logoutButton).toBeVisible();
  });

  test('TC-AUTH-002: Login sukses dengan akun User biasa', async ({ page }) => {
    // Arrange
    const email = 'alice@kampus.ac.id';
    const password = 'password123';

    // Act
    await loginPage.login(email, password);

    // Assert
    await dashboardPage.waitForLoad();
    await dashboardPage.expectOnDashboard();
    await expect(dashboardPage.logoutButton).toBeVisible();
  });

  // ─────────────────────────────────────────────
  // Negative Cases
  // ─────────────────────────────────────────────

  test('TC-AUTH-003: Login gagal dengan password salah', async ({ page }) => {
    // Arrange
    const email = 'admin@kampus.ac.id';
    const wrongPassword = 'wrongpassword999';

    // Act — Attempt login with wrong password
    await loginPage.login(email, wrongPassword);

    // Assert — Error message should be visible
    await loginPage.expectErrorVisible();

    // Should remain on the login page
    await loginPage.expectOnLoginPage();
  });

  test('TC-AUTH-004: Login gagal dengan email tidak terdaftar', async ({ page }) => {
    // Arrange
    const unknownEmail = 'unknown@kampus.ac.id';
    const password = 'password123';

    // Act
    await loginPage.login(unknownEmail, password);

    // Assert — Error message should appear
    await loginPage.expectErrorVisible();

    // Should remain on the login page
    await loginPage.expectOnLoginPage();
  });

  test('TC-AUTH-005: Login gagal dengan field kosong', async ({ page }) => {
    // Act — Click login without filling any fields
    await loginPage.loginButton.click();

    // Assert — Should stay on login page (HTML5 validation or app-level validation)
    await loginPage.expectOnLoginPage();
  });

  // ─────────────────────────────────────────────
  // Session & Logout
  // ─────────────────────────────────────────────

  test('TC-AUTH-006: Logout berhasil dari dashboard', async ({ page }) => {
    // Arrange — Login first
    await loginPage.login('admin@kampus.ac.id', 'password123');
    await dashboardPage.waitForLoad();

    // Act — Logout
    await dashboardPage.logout();

    // Assert — Should return to login page
    await loginPage.expectOnLoginPage();
  });
});
