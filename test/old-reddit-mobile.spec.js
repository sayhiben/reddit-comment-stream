import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const bundle = fileURLToPath(new URL('../dist/old-reddit-mobile.user.js', import.meta.url));
const url = 'https://old.reddit.com/r/Seattle/comments/';
// Old Reddit serves its desktop CSS on phones. Keep the sibling order, floats,
// and separate parent/entry/action markup that affect the comments feed.
function fixture(viewport = '') {
  return `<!doctype html><html><head><meta charset="utf-8">${viewport}<style>
    body { min-width: 900px; margin: 0; font: 12px Arial; }
    #header { background: #cee3f8; position: relative; }
    #header-bottom-right { position: absolute; right: 0; bottom: 0; white-space: nowrap; }
    .tabmenu, .buttons { list-style: none; padding: 0; }
    .tabmenu li, .buttons li { display: inline; }
    .side { float: right; width: 300px; }
    .content { margin: 12px 315px 0 8px; }
    .entry { overflow: hidden; } .midcol { float: left; }
    .parent, .buttons { white-space: nowrap; }
    .md { font-size: 12px; } .child { margin-left: 22px; }
  </style></head><body>
    <div id="header"><div id="header-bottom-left"><b>r/Seattle</b>
      <ul class="tabmenu"><li><a href="/r/Seattle/">posts</a></li><li><a href="/r/Seattle/comments/">comments</a></li></ul>
    </div><div id="header-bottom-right">account · preferences</div></div>
    <aside class="side"><a href="/r/Seattle/about/modqueue/">Moderation queue</a></aside>
    <main class="content"><div id="siteTable" class="sitetable">
      <div class="thing comment" data-fullname="t1_demo"><div class="parent"><a class="title" href="/r/Seattle/comments/abc/">Which neighborhood streets have the best view of the mountains?</a> by u/poster</div>
        <div class="midcol">▲<br>▼</div><div class="entry"><p class="tagline">u/neighbor · 3 minutes ago</p>
        <div class="usertext-body"><div class="md"><p>The view from the top of the hill was clear this morning.</p>
        <p><a href="#photo">https://example.com/${'photo'.repeat(35)}</a></p></div></div>
        <ul class="flat-list buttons"><li><a href="#context">context</a></li> <li><a href="#parent">parent</a></li>
        <li><a href="#mod">approve</a></li> <li><a href="#report">report</a></li></ul></div></div>
      <div class="nav-buttons"><span class="nextprev"><a rel="next" href="?after=t1_demo">next ›</a></span></div>
    </div></main></body></html>`;
}

test('mobile feed fits the screen, preserves native actions and restores the saved layout on navigation', async ({ page }, info) => {
  const mobile = info.project.name.startsWith('mobile-');
  await page.route('https://old.reddit.com/**', route => route.fulfill({ contentType: 'text/html', body: fixture() }));
  await page.goto(url);
  await page.addScriptTag({ path: bundle });
  const toggle = page.getByRole('button', { name: 'Mobile layout' });
  await expect(toggle).toHaveAttribute('aria-pressed', String(mobile));
  if (!mobile) await toggle.click();
  await expect(page.locator('.md')).toHaveCSS('font-size', '16px');
  const sidebar = await page.locator('.side').boundingBox();
  const content = await page.locator('.content').boundingBox();
  expect(sidebar.y).toBeGreaterThanOrEqual(content.y + content.height - 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: info.outputPath('feed.png') });
  await page.getByRole('link', { name: 'context', exact: true }).click();
  expect(page.url()).toBe(url + '#context');
  await page.getByRole('link', { name: 'approve' }).click();
  expect(page.url()).toBe(url + '#mod');
  await toggle.click();
  await expect(page.locator('meta[name=viewport]')).toHaveCount(0);
  await expect(page.locator('.md')).toHaveCSS('font-size', '12px');
  await page.getByRole('link', { name: 'next ›' }).click();
  await page.addScriptTag({ path: bundle });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await page.reload();
  await page.addScriptTag({ path: bundle });
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('meta[name=viewport]')).toHaveCount(1);
});

test('restores a pre-existing viewport and leaves the user’s original elements in place', async ({ page }) => {
  const prior = 'width=920, initial-scale=0.7';
  await page.route(url, route => route.fulfill({ contentType: 'text/html', body: fixture('<meta name="viewport" content="' + prior + '">') }));
  await page.goto(url);
  await page.evaluate(() => {
    localStorage.setItem('old-reddit-mobile:enabled', 'off');
    window.firstEntry = document.querySelector('.entry');
  });
  await page.addScriptTag({ path: bundle });
  const toggle = page.getByRole('button', { name: 'Mobile layout' });
  await toggle.focus();
  await toggle.press('Space');
  await expect(page.locator('meta[name=viewport]')).toHaveAttribute('content', /device-width/);
  await toggle.press('Enter');
  await expect(page.locator('meta[name=viewport]')).toHaveAttribute('content', prior);
  expect(await page.evaluate(() => window.firstEntry === document.querySelector('.entry'))).toBe(true);
});
