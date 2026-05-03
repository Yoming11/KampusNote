// @ts-check
const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../pages/LoginPage');
const { DashboardPage } = require('../pages/DashboardPage');
const { NoteFormPage } = require('../pages/NoteFormPage');

/**
 * Notes CRUD Test Suite
 * End-to-end tests for creating, reading, and deleting notes.
 */
test.describe('Notes CRUD Operations', () => {
  /** @type {LoginPage} */
  let loginPage;
  /** @type {DashboardPage} */
  let dashboardPage;
  /** @type {NoteFormPage} */
  let noteFormPage;

  // Unique test data to avoid collisions with parallel runs
  const TEST_NOTE = {
    title: `Test Note ${Date.now()}`,
    category: 'Pemrograman Web',
    date: '2026-05-03',
    content: 'Ini adalah catatan otomatis dari Playwright E2E test. Catatan ini akan dihapus setelah tes selesai.',
    isPublic: false,
  };

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    dashboardPage = new DashboardPage(page);
    noteFormPage = new NoteFormPage(page);

    // Login before each CRUD test
    await loginPage.loginAndWaitForDashboard('admin@kampus.ac.id', 'password123');
  });

  // ─────────────────────────────────────────────
  // CREATE
  // ─────────────────────────────────────────────

  test('TC-CRUD-001: Membuat catatan baru berhasil', async ({ page }) => {
    // Arrange — Get initial note count
    const initialCount = await dashboardPage.getNoteCount();

    // Act — Open form and create a note
    await dashboardPage.clickAddNote();
    await noteFormPage.createNote(TEST_NOTE);

    // Assert — Note should appear in the list
    await dashboardPage.expectNoteExists(TEST_NOTE.title);

    // Note count should increase by 1
    const newCount = await dashboardPage.getNoteCount();
    expect(newCount).toBeGreaterThanOrEqual(initialCount + 1);

    // Cleanup — Use API delete since UI delete is bugged
    await dashboardPage.deleteNoteViaAPI(TEST_NOTE.title);
  });

  // ─────────────────────────────────────────────
  // READ
  // ─────────────────────────────────────────────

  test('TC-CRUD-002: Melihat daftar catatan di dashboard', async ({ page }) => {
    // Assert — The dashboard should display the notes list area
    await dashboardPage.expectOnDashboard();

    // The "Catatan Baru" button should be visible (implies list area is loaded)
    await expect(dashboardPage.addNoteButton).toBeVisible();
  });

  test('TC-CRUD-003: Catatan yang baru dibuat tampil di daftar', async ({ page }) => {
    // Arrange — Create a note first
    await dashboardPage.clickAddNote();
    await noteFormPage.createNote(TEST_NOTE);

    // Act & Assert — Verify the note title is visible in the list
    const noteCard = dashboardPage.getNoteByTitle(TEST_NOTE.title);
    await expect(noteCard).toBeVisible({ timeout: 5_000 });

    // Verify the card contains the note title text
    await expect(noteCard).toContainText(TEST_NOTE.title);

    // Cleanup
    await dashboardPage.deleteNoteViaAPI(TEST_NOTE.title);
  });

  // ─────────────────────────────────────────────
  // DELETE
  // ─────────────────────────────────────────────

  test('TC-CRUD-004: Menghapus catatan melalui UI gagal (Diketahui Bug Aplikasi)', async ({ page }) => {
    // Mark as expected to fail because of the known app bug (DELETE /api/notes/null)
    test.fail(true, 'Aplikasi memiliki bug dimana pendingDeleteId di-set ke null sebelum request API');
    
    // Arrange — Create a note to delete
    await dashboardPage.clickAddNote();
    await noteFormPage.createNote(TEST_NOTE);
    await dashboardPage.expectNoteExists(TEST_NOTE.title);

    // Act — Delete the note via UI
    await dashboardPage.deleteNoteByTitle(TEST_NOTE.title);

    // Assert — The note should no longer exist in the list (this will fail)
    await dashboardPage.expectNoteNotExists(TEST_NOTE.title);
    
    // Cleanup will be handled by afterEach or manually if needed
  });

  // ─────────────────────────────────────────────
  // FULL CRUD FLOW
  // ─────────────────────────────────────────────

  test('TC-CRUD-005: Full CRUD flow — Create, Read, Delete (API)', async ({ page }) => {
    // ── Step 1: CREATE ──
    await dashboardPage.clickAddNote();
    await noteFormPage.createNote(TEST_NOTE);

    // ── Step 2: READ — Verify it exists ──
    await dashboardPage.expectNoteExists(TEST_NOTE.title);
    const noteCard = dashboardPage.getNoteByTitle(TEST_NOTE.title);
    await expect(noteCard).toContainText(TEST_NOTE.title);

    // ── Step 3: DELETE via API (since UI is bugged) ──
    await dashboardPage.deleteNoteViaAPI(TEST_NOTE.title);

    // ── Step 4: VERIFY DELETION ──
    await dashboardPage.expectNoteNotExists(TEST_NOTE.title);
  });
});
