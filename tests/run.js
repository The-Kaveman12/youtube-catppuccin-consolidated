// Runs every check against live YouTube and exits non-zero if any fail.
// VIDEO and STREAM can be overridden if those videos ever go away:
//   VIDEO=<id> STREAM=<id of a stream replay with chat> npm test
const fs = require('fs');
const path = require('path');
const { open, actionButtons, OUT } = require('./lib');

const VIDEO = process.env.VIDEO || 'HkHWq0mp2cE';
const STREAM = process.env.STREAM || 'in_sKehGq7s';
const watch = (id) => 'https://www.youtube.com/watch?v=' + id;

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`);
};
const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });

async function normalVideo() {
  const { browser, page, logs } = await open(watch(VIDEO));
  try {
    const s = await page.evaluate(() => ({
      scroll: [document.documentElement.scrollHeight, innerHeight],
      context: document.documentElement.getAttribute('data-ctp-page'),
      icons: [...document.querySelectorAll('link[rel*="icon"]')].map((l) => l.id),
      tabs: !!document.querySelector('#right-tabs #tab-info'),
      stats: document.querySelector('#tab-info')?.getAttribute('data-ctp-stats') || '',
      primary: (() => { const p = document.querySelector('#primary.ytd-watch-flexy'); return [p.scrollHeight, p.clientHeight]; })(),
    }));
    check('page fits the window without scrolling', s.scroll[0] <= s.scroll[1], s.scroll.join('/'));
    check('left column does not need to scroll at full height', s.primary[0] <= s.primary[1] + 1, s.primary.join('/'));
    check('userscript page code runs despite the page CSP', s.context === 'page', 'context=' + s.context);
    check('custom favicon is the only icon', s.icons.length === 1 && s.icons[0] === 'yt-ctp-favicon', s.icons.join(','));
    check('Tabview tabs are present', s.tabs);
    const parts = s.stats.split('\u2022').map((t) => t.trim()).filter(Boolean);
    check('Info tab shows views and date only', parts.length === 2 && /view|watching/i.test(parts[0]), JSON.stringify(s.stats));
    check('no errors from the userscript', !logs.some((l) => /^(error|pageerror)/.test(l)), logs.join(' | '));
    await shot(page, 'normal-video');

    // Each Tabview tab opens and fills with its content
    for (const [tab, content] of [['#tab-comments', 'ytd-comment-thread-renderer'], ['#tab-videos', 'yt-lockup-view-model, ytd-compact-video-renderer']]) {
      await page.click(`#right-tabs [tyt-tab-content="${tab}"]`);
      const loaded = await page.waitForFunction(([t, c]) => {
        const pane = document.querySelector('#right-tabs ' + t);
        return pane && !pane.classList.contains('tab-content-hidden') && pane.querySelector(c);
      }, [tab, content], { timeout: 20000 }).then(() => true, () => false);
      check(`Tabview ${tab.slice(5)} tab opens and loads`, loaded);
    }
    await shot(page, 'tabview-videos-tab');
  } finally { await browser.close(); }
}

async function shortWindow() {
  const { browser, page } = await open(watch(VIDEO), { height: 640 });
  try {
    const s = await page.evaluate(async () => {
      const p = document.querySelector('#primary.ytd-watch-flexy');
      const before = [document.documentElement.scrollHeight, innerHeight];
      p.scrollTop = p.scrollHeight;
      await new Promise((r) => setTimeout(r, 300));
      const row = document.querySelector('ytd-watch-metadata #top-row').getBoundingClientRect();
      return { before, scrollable: p.scrollHeight > p.clientHeight, rowBottom: row.bottom, inner: innerHeight };
    });
    check('short window: page itself still does not scroll', s.before[0] <= s.before[1], s.before.join('/'));
    check('short window: left column scrolls instead', s.scrollable);
    check('short window: button row reachable after scrolling', s.rowBottom <= s.inner, `row bottom ${Math.round(s.rowBottom)} / ${s.inner}`);
    await shot(page, 'short-window');
  } finally { await browser.close(); }
}

async function streamChatPill() {
  const { browser, page } = await open(watch(STREAM));
  try {
    const closed = await page.evaluate(() => {
      const b = document.querySelector('ytd-live-chat-frame#chat #show-hide-button button');
      if (b) b.click();
      return !!b;
    });
    if (!closed) { check('stream replay: chat could be closed', false, 'no chat on ' + STREAM + '; set STREAM'); return; }
    await page.waitForTimeout(2500);
    const btns = await actionButtons(page);
    const share = btns.find((b) => b.label === 'Share');
    const pill = btns.find((b) => /live chat/i.test(b.label));
    const prev = btns[btns.indexOf(pill) - 1];
    check('chat pill appears when chat is closed', !!pill);
    if (pill && share) {
      check('chat pill lines up with the buttons', near(pill.y, share.y) && near(pill.h, share.h), `y ${pill.y.toFixed(1)}/${share.y.toFixed(1)}, h ${pill.h}/${share.h}`);
      check('chat pill has its icon', (await page.evaluate(() => getComputedStyle(document.querySelector('#teaser-carousel .ytVideoMetadataCarouselViewModelHost'), '::before').maskImage)).includes('svg'));
      check('chat pill sits 8px after the last button', near(pill.x - (prev.x + prev.w), 8), (pill.x - (prev.x + prev.w)).toFixed(1) + 'px');
    }
    const s = await page.evaluate(() => [document.documentElement.scrollHeight, innerHeight]);
    check('stream replay: page fits with chat closed', s[0] <= s[1], s.join('/'));
    await shot(page, 'stream-chat-closed');
    await page.click('#teaser-carousel');
    await page.waitForTimeout(2500);
    check('clicking the pill reopens the chat', await page.evaluate(() => document.querySelector('ytd-watch-flexy').getAttribute('tyt-chat') === '+'));
  } finally { await browser.close(); }
}

// Hype only exists for signed-in viewers, so reproduce its data: a "Hype"
// entry with the STAR_SHOOTING icon in the "..." menu's item list. It borrows
// the Report entry's action, which opens a dialog, to prove the action runs.
async function hypeButton() {
  const { browser, page } = await open(watch(VIDEO));
  try {
    await page.evaluate(() => {
      const menu = document.querySelector('ytd-watch-metadata #actions ytd-menu-renderer');
      const data = menu.data;
      const report = data.items.find((i) => i.menuServiceItemRenderer?.icon?.iconType === 'FLAG');
      const hype = JSON.parse(JSON.stringify(report));
      hype.menuServiceItemRenderer.text = { runs: [{ text: 'Hype' }] };
      hype.menuServiceItemRenderer.icon = { iconType: 'STAR_SHOOTING' };
      menu.data = Object.assign({}, data, { items: [hype, ...data.items] });
    });
    await page.waitForTimeout(3000);
    const btns = await actionButtons(page);
    const i = btns.findIndex((b) => b.label === 'Hype');
    const save = btns.find((b) => /save/i.test(b.label));
    check('Hype button is in the row', i >= 0);
    if (i < 0) return;
    check('Hype button comes right after Save', /save/i.test(btns[i - 1]?.label || ''), btns.map((b) => b.label.split(' ')[0]).join(' > '));
    check('Hype button matches Save', near(btns[i].y, save.y) && near(btns[i].h, save.h) && near(btns[i].w, save.w) && btns[i].icon,
      `${btns[i].w}x${btns[i].h} vs ${save.w}x${save.h}`);
    const inMenu = await page.evaluate(() => document.querySelector('ytd-watch-metadata #actions ytd-menu-renderer').data.items
      .some((it) => /hype/i.test(JSON.stringify(it.menuServiceItemRenderer?.text || ''))));
    check('Hype is no longer in the "..." menu', !inMenu);
    await shot(page, 'hype');
    await page.click('ytd-watch-metadata #actions button[aria-label="Hype"]');
    await page.waitForTimeout(2500);
    check('Hype button runs the menu entry\'s action', await page.evaluate(() => [...document.querySelectorAll('tp-yt-paper-dialog')].some((d) => d.getClientRects().length)));
  } finally { await browser.close(); }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const t of [normalVideo, shortWindow, streamChatPill, hypeButton]) {
    console.log(`\n# ${t.name}`);
    try { await t(); } catch (e) { check(t.name + ' completed', false, e.message.split('\n')[0]); }
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed. Screenshots: ${OUT}`);
  process.exit(failed ? 1 : 0);
})();
