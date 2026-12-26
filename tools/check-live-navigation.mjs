// Check the deployed Tools -> Nav journey before retiring the old address pages.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser = await chromium.launch({channel:'chrome'});
try {
  for (const width of [390,1280]) {
    const context = await browser.newContext({viewport:{width,height:860}});
    const page = await context.newPage();
    for (const [id, place] of [['nyc-attractions','全部'], ['brand-stores','品牌店']]) {
      await page.goto('https://tools.openaa.com/', {waitUntil:'domcontentloaded'});
      const card = page.locator('#tool-groups a[data-tool-id="' + id + '"]');
      assert.ok([null,'_self'].includes(await card.getAttribute('target')));
      await card.click();
      await page.waitForURL('https://nav.openaa.com/category/nyc-address/**');
      // Nav region filter disabled 2026-12-22; no #area preselection expected.
      await page.locator('#results .nav-resource').first().waitFor();
      const addresses = page.locator('#results .nav-place-address');
      assert.ok(await addresses.count() > 0);
      if (place === '品牌店') {
        // Static HTML includes all address groups before the client restores ?place=品牌店.
        // Wait for the actual filtered result, not merely for a group that already exists in the static markup.
        await page.waitForFunction(() => {
          const groups = [...document.querySelectorAll('#results .nav-group-title')];
          return groups.length === 1 && groups[0].textContent.trim() === '品牌店';
        }, {timeout: 15000});
        assert.deepEqual(await page.locator('#results .nav-group-title').allTextContents(), ['品牌店']);
      }
      assert.equal(context.pages().length, 1);
      console.log(width, id, page.url(), await addresses.count(), 'addresses');
    }
    await context.close();
  }
} finally { await browser.close(); }
