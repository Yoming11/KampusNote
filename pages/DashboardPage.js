const { expect } = require('@playwright/test');

/**
 * Page Object Model for the KampusNote Dashboard (Catatan Saya).
 * Handles note listing, navigation, and delete actions.
 */
class DashboardPage {
  /**
   * @param {import('@playwright/test').Page} page - Playwright page instance
   */
  constructor(page) {
    this.page = page;

    // --- Navigation ---
    this.navCatatan = page.locator('button.nav-link', { hasText: 'Catatan' });
    this.navProfil = page.locator('button.nav-link', { hasText: 'Profil' });
    this.logoutButton = page.locator('button.btn-ghost', { hasText: 'Keluar' });

    // --- Notes ---
    this.addNoteButton = page.locator('button.btn-primary', { hasText: /Catatan Baru/i });
    this.noteCards = page.locator('.note-card');
    this.emptyState = page.locator('text=/belum ada|kosong|no notes/i');
  }

  /**
   * Wait for the dashboard to be fully loaded.
   */
  async waitForLoad() {
    // Wait for the main content area and the "Catatan Baru" button
    await this.addNoteButton.waitFor({ state: 'visible', timeout: 10_000 });
  }

  /**
   * Assert that the dashboard is displayed.
   */
  async expectOnDashboard() {
    await expect(this.addNoteButton).toBeVisible();
  }

  /**
   * Click the "+ Catatan Baru" button to open the note creation form.
   */
  async clickAddNote() {
    await this.addNoteButton.click();
    // Wait for the note form to appear
    await this.page.locator('#note-title').waitFor({ state: 'visible', timeout: 5_000 });
  }

  /**
   * Get the count of visible note cards.
   * @returns {Promise<number>}
   */
  async getNoteCount() {
    // Small wait to allow any animations/loading to finish
    await this.page.waitForTimeout(500);
    return await this.noteCards.count();
  }

  /**
   * Find a note card by its title text.
   * @param {string} title - The note title to search for
   * @returns {import('@playwright/test').Locator}
   */
  getNoteByTitle(title) {
    return this.noteCards.filter({ hasText: title });
  }

  /**
   * Delete a note by its title via UI.
   * Clicks the "Hapus" button on the card, then confirms in the modal dialog.
   * Note: This currently triggers a bug in the KampusNote frontend where it requests DELETE /api/notes/null.
   * @param {string} title - Title of the note to delete
   */
  async deleteNoteByTitle(title) {
    const noteCard = this.getNoteByTitle(title);
    await expect(noteCard).toBeVisible({ timeout: 5_000 });

    // Click "Hapus" on the specific note card
    const deleteBtn = noteCard.locator('button', { hasText: 'Hapus' });
    await deleteBtn.click();

    // Confirm deletion in the modal dialog (button with btn-danger class)
    const confirmBtn = this.page.locator('button.btn-danger', { hasText: 'Hapus' });
    await confirmBtn.waitFor({ state: 'visible', timeout: 5_000 });
    await confirmBtn.click();

    // Wait for the note to disappear from the list (reduced timeout since we know it might fail due to bug)
    await expect(noteCard).toBeHidden({ timeout: 3_000 });
  }

  /**
   * Delete a note via API directly.
   * Used as a reliable cleanup method bypassing the frontend bug.
   * @param {string} title - Title of the note to delete
   */
  async deleteNoteViaAPI(title) {
    const noteCard = this.getNoteByTitle(title);
    if (await noteCard.isVisible()) {
      // Extract the ID from the onclick attribute
      const onclickAttr = await noteCard.getAttribute('onclick');
      const match = onclickAttr.match(/"id":(\d+)/);
      if (match && match[1]) {
        const id = match[1];
        // Execute API call directly
        const token = await this.page.evaluate(() => localStorage.getItem('kampusnote_token'));
        await this.page.request.delete(`/api/notes/${id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        // Reload page to reflect changes
        await this.page.reload();
        await this.waitForLoad();
      }
    }
  }

  /**
   * Assert that a note with the given title exists in the list.
   * @param {string} title
   */
  async expectNoteExists(title) {
    const noteCard = this.getNoteByTitle(title);
    await expect(noteCard).toBeVisible({ timeout: 5_000 });
  }

  /**
   * Assert that a note with the given title does NOT exist in the list.
   * @param {string} title
   */
  async expectNoteNotExists(title) {
    const noteCard = this.getNoteByTitle(title);
    await expect(noteCard).toBeHidden({ timeout: 5_000 });
  }

  /**
   * Log out from the dashboard.
   */
  async logout() {
    await this.logoutButton.click();
    // Wait for redirect back to login page
    await this.page.locator('#login-email').waitFor({ state: 'visible', timeout: 10_000 });
  }
}

module.exports = { DashboardPage };
