const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  page.on('console', msg => console.log('CONSOLE:', msg.text()));
  page.on('response', resp => {
    if (resp.url().includes('notes')) {
      console.log(`RESPONSE: ${resp.url()} [${resp.status()}]`);
    }
  });

  await page.goto('https://kampusnote-api.budasuyasa.workers.dev/');
  await page.fill('#login-email', 'admin@kampus.ac.id');
  await page.fill('#login-password', 'password123');
  await page.click('#login-form button[type="submit"]');

  await page.waitForSelector('.note-card');
  
  console.log("Found note cards, clicking delete...");
  
  // click delete
  await page.click('.note-card button:has-text("Hapus")');
  await page.waitForSelector('#delete-modal.visible');
  console.log("Modal visible. Clicking confirm...");
  
  await page.click('#delete-modal button.btn-danger');
  
  console.log("Confirm clicked, waiting 3s...");
  await page.waitForTimeout(3000);
  
  await browser.close();
})();
