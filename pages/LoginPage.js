const { expect } = require('@playwright/test');

/**
 * Page Object Model for the KampusNote Login Page.
 * Encapsulates all selectors and interactions for the authentication flow.
 */
class LoginPage {
  /**
   * @param {import('@playwright/test').Page} page - Playwright page instance
   */
  constructor(page) {
    this.page = page;

    // --- Selectors (scoped to #login-form to avoid ambiguity with register form) ---
    this.loginForm = page.locator('#login-form');
    this.emailInput = page.locator('#login-email');
    this.passwordInput = page.locator('#login-password');
    this.loginButton = this.loginForm.locator('button[type="submit"]');
    this.authTabMasuk = page.locator('.auth-tab', { hasText: 'Masuk' });
    this.authTabDaftar = page.locator('.auth-tab', { hasText: 'Daftar' });
    this.pageTitle = page.locator('h1, h2, .auth-title');
  }

  /**
   * Navigate to the login page and ensure the "Masuk" tab is active.
   */
  async goto() {
    await this.page.goto('/');
    await this.emailInput.waitFor({ state: 'visible', timeout: 10_000 });
    // Ensure we are on the "Masuk" (login) tab
    const isActive = await this.authTabMasuk.evaluate(el => el.classList.contains('active'));
    if (!isActive) {
      await this.authTabMasuk.click();
      await this.emailInput.waitFor({ state: 'visible', timeout: 5_000 });
    }
  }

  /**
   * Fill in login credentials and submit the form.
   * @param {string} email - User email address
   * @param {string} password - User password
   */
  async login(email, password) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  /**
   * Perform a full login flow: navigate to the page, fill credentials, and submit.
   * Waits for navigation away from the login page on success.
   * @param {string} email
   * @param {string} password
   */
  async loginAndWaitForDashboard(email, password) {
    await this.goto();
    await this.login(email, password);
    // Wait for the dashboard to load — the logout button should appear
    await this.page.locator('button', { hasText: 'Keluar' }).waitFor({
      state: 'visible',
      timeout: 10_000,
    });
  }

  /**
   * Assert that an error message is visible on the page after a failed login attempt.
   * @param {string|RegExp} [expectedText] - Optional text/regex to match against the error message
   */
  async expectErrorVisible(expectedText) {
    // The app may show errors as toast notifications, alert boxes, or inline messages.
    const errorLocator = this.page.locator('text=/salah|invalid|gagal|error|tidak ditemukan/i').first();
    await expect(errorLocator).toBeVisible({ timeout: 5_000 });

    if (expectedText) {
      await expect(errorLocator).toHaveText(expectedText);
    }
  }

  /**
   * Assert that we are on the login page.
   */
  async expectOnLoginPage() {
    await expect(this.emailInput).toBeVisible();
    await expect(this.passwordInput).toBeVisible();
    await expect(this.loginButton).toBeVisible();
  }
}

module.exports = { LoginPage };
