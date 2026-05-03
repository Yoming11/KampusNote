const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto('https://kampusnote-api.budasuyasa.workers.dev/');
  await page.fill('#login-email', 'admin@kampus.ac.id');
  await page.fill('#login-password', 'password123');
  await page.click('#login-form button[type="submit"]');

  await page.waitForSelector('.note-card');
  
  const html = await page.evaluate(() => {
    const card = document.querySelector('.note-card').outerHTML;
    return card;
  });
  
  console.log("NOTE CARD HTML:");
  console.log(html);
  
  // click delete
  await page.click('.note-card button:has-text("Hapus")');
  await page.waitForTimeout(1000);
  
  const modalHtml = await page.evaluate(() => {
    // find modal
    return document.querySelector('#delete-modal')?.outerHTML || 'No #delete-modal found';
  });
  console.log("\nMODAL HTML:");
  console.log(modalHtml);
  
  // also get all modals or dialogs
  const allDialogs = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.modal, dialog, [role="dialog"]')).map(el => el.outerHTML).join('\n\n');
  });
  console.log("\nALL DIALOGS:");
  console.log(allDialogs);

  await browser.close();
})();
