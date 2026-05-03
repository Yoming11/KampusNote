const { expect } = require('@playwright/test');

/**
 * Page Object Model for the KampusNote Note Form (Create/Edit).
 * Encapsulates the note creation and editing form fields and actions.
 */
class NoteFormPage {
  /**
   * @param {import('@playwright/test').Page} page - Playwright page instance
   */
  constructor(page) {
    this.page = page;

    // --- Form Fields ---
    this.titleInput = page.locator('#note-title');
    this.categorySelect = page.locator('#note-category');
    this.dateInput = page.locator('#note-date');
    this.contentTextarea = page.locator('#note-content');
    this.publicCheckbox = page.locator('#note-public');
    this.saveButton = page.locator('#save-btn');
    this.cancelButton = page.locator('.btn', { hasText: /Batal|Cancel/i });
  }

  /**
   * Wait for the note form to be visible and ready for input.
   */
  async waitForForm() {
    await this.titleInput.waitFor({ state: 'visible', timeout: 10_000 });
    await this.contentTextarea.waitFor({ state: 'visible', timeout: 5_000 });
  }

  /**
   * Fill the note form with the provided data.
   * @param {Object} noteData - The note data
   * @param {string} noteData.title - Note title
   * @param {string} [noteData.category] - Category option value (e.g., 'Kuliah', 'Tugas')
   * @param {string} [noteData.date] - Date string in YYYY-MM-DD format
   * @param {string} noteData.content - Note content/body
   * @param {boolean} [noteData.isPublic=false] - Whether the note should be public
   */
  async fillNoteForm({ title, category, date, content, isPublic = false }) {
    // Fill title
    await this.titleInput.fill(title);

    // Select category if provided
    if (category) {
      await this.categorySelect.selectOption({ label: category });
    }

    // Fill date if provided
    if (date) {
      await this.dateInput.fill(date);
    }

    // Fill content
    await this.contentTextarea.fill(content);

    // Set public checkbox
    const isChecked = await this.publicCheckbox.isChecked();
    if (isPublic && !isChecked) {
      await this.publicCheckbox.check();
    } else if (!isPublic && isChecked) {
      await this.publicCheckbox.uncheck();
    }
  }

  /**
   * Click the save/submit button on the form.
   */
  async save() {
    await this.saveButton.click();
  }

  /**
   * Fill the form and save in one step.
   * @param {Object} noteData - The note data (same shape as fillNoteForm)
   */
  async createNote(noteData) {
    await this.waitForForm();
    await this.fillNoteForm(noteData);
    await this.save();
    // Wait for the form to close / dashboard to reload
    await this.page.waitForTimeout(1_000);
  }

  /**
   * Assert the form is visible and ready.
   */
  async expectFormVisible() {
    await expect(this.titleInput).toBeVisible();
    await expect(this.contentTextarea).toBeVisible();
    await expect(this.saveButton).toBeVisible();
  }
}

module.exports = { NoteFormPage };
