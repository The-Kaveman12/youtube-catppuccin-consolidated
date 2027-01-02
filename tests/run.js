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

// ----- Pointer light -----
// What a button's light layer is showing, with the pointer where it is now
const SHARE = 'ytd-watch-metadata #actions button[aria-label="Share"]';
const lightOf = (page, sel) => page.evaluate((sel) => {
  const el = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length);
  // Our layer if it has one; the chat card also holds a hidden button of its own
  const host = el?.querySelector(':scope > .ctp-light .ytLightTouchFeedbackShapeHost') || el?.querySelector('.ytLightTouchFeedbackShapeHost');
  if (!host) return null;
  const box = el.getBoundingClientRect(), h = host.getBoundingClientRect();
  const css = (name) => getComputedStyle(host.querySelector('.ytLightTouchFeedbackShape' + name));
  const num = (v) => Math.round(parseFloat(v) * 100) / 100;
  const glow = css('HoverLight');
  return { overlay: num(css('HoverOverlay').opacity), overlayColor: css('HoverOverlay').backgroundColor,
    glow: num(glow.opacity), glowSize: num(parseFloat(glow.width) / h.height), glowX: num(h.left + parseFloat(glow.left)), glowY: num(h.top + parseFloat(glow.top)),
    pressed: host.classList.contains('ytLightTouchFeedbackShapePressed'),
    spread: Math.max(...[...host.querySelectorAll('.ytLightTouchFeedbackShapeTouchLight')].map((t) => (getComputedStyle(t).opacity > 0.01 ? parseFloat(getComputedStyle(t).width) : 0))),
    background: getComputedStyle(el).backgroundColor, covers: h.width >= box.width - 1 && h.height >= box.height - 5 };
}, sel);

// Hovers and presses a control like a person would and compares it with Share
async function lightsUpLikeShare(page, sel, name, { press = true } = {}) {
  const look = async (target) => {
    const loc = page.locator(target).locator('visible=true').first();
    await page.mouse.move(5, 5);
    await page.waitForTimeout(700);
    // Over the player, controls slide in and move the pill, so bring them up first
    const where = await loc.boundingBox();
    await page.mouse.move(where.x + where.width / 2, where.y - 150);
    await page.waitForTimeout(600);
    const b = await loc.boundingBox();
    const rest = await lightOf(page, target);
    const x = b.x + b.width * 0.3, y = b.y + b.height * 0.4;
    await page.mouse.move(x, y, { steps: 3 });
    await page.waitForTimeout(700);
    const hover = await lightOf(page, target);
    const out = { rest, hover, follows: !!hover && near(hover.glowX, x, 1.5) && near(hover.glowY, y, 1.5) };
    if (press) {
      await page.mouse.down();
      await page.waitForTimeout(250);
      out.down = await lightOf(page, target);
      // Let go elsewhere, so nothing is clicked
      await page.mouse.move(5, 5);
      await page.mouse.up();
      await page.waitForTimeout(2700);
      out.after = await lightOf(page, target);
    }
    return out;
  };
  const own = await look(SHARE), ours = await look(sel);
  const keys = ['overlay', 'overlayColor', 'glow', 'glowSize'];
  const same = (a, b) => !!a && !!b && keys.every((k) => String(a[k]) === String(b[k]));
  const show = (s) => s && keys.map((k) => s[k]).join(' ');
  check(`${name}: dark at rest, glows on hover like Share`, ours.rest?.overlay === 0 && ours.rest?.glow === 0 && same(ours.hover, own.hover), `${show(ours.hover)} vs ${show(own.hover)}`);
  check(`${name}: glow follows the pointer across the whole control`, own.follows && ours.follows && ours.hover?.covers);
  check(`${name}: background no longer jumps on hover`, !!ours.hover && ours.hover.background === ours.rest.background, `${ours.rest?.background} > ${ours.hover?.background}`);
  if (press) {
    check(`${name}: press spreads light, then clears, like Share`, !!ours.down?.pressed && own.down.pressed && same(ours.down, own.down) && ours.down.spread > 0 && !ours.after.pressed && ours.after.spread === 0 && own.after.spread === 0,
      `spread ${ours.down?.spread.toFixed(0)}px vs ${own.down.spread.toFixed(0)}px, after ${ours.after?.spread}`);
  }
}

// The player's controls slide the pill up as they appear, so wake them first
async function wakeControls(page) {
  const b = await page.locator('#ctp-sb-pill').boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y - 150);
  await page.waitForTimeout(600);
}

async function pointerLight() {
  const { browser, page, logs } = await open(watch(VIDEO));
  try {
    const tab = '#right-tabs .tab-btn[tyt-tab-content="#tab-videos"]';
    await lightsUpLikeShare(page, tab, 'Videos tab');
    await page.hover(tab);
    await page.waitForTimeout(700);
    await shot(page, 'light-tab');
    await page.click(tab);
    await page.waitForTimeout(500);
    check('tab still switches when clicked', await page.evaluate((s) => document.querySelector(s).classList.contains('active'), tab));
    await addSkipNotice(page);
    await page.waitForTimeout(800);
    await lightsUpLikeShare(page, '#ctp-sb-pill', 'SponsorBlock pill');
    await wakeControls(page);
    await page.hover('#ctp-sb-pill');
    await page.waitForTimeout(700);
    await shot(page, 'light-sponsorblock');
    await addHype(page);
    await page.waitForTimeout(3000);
    await lightsUpLikeShare(page, 'ytd-watch-metadata #actions button[aria-label="Hype"]', 'Hype button');
    const layers = await page.evaluate(() => [...document.querySelectorAll('[data-ctp-light]')].map((e) => e.querySelectorAll(':scope > .ctp-light').length));
    check('each lit control has exactly one light layer', layers.length >= 4 && layers.every((n) => n === 1), layers.join(' '));
    check('no errors from the light', !logs.length, logs.join(' | '));
  } finally { await browser.close(); }
}

// Viewers YouTube hasn't given the pointer light keep the plain hover colours
async function pointerLightOff() {
  const { browser, page } = await open(watch(VIDEO), { light: false });
  try {
    await addSkipNotice(page);
    await page.waitForTimeout(1500);
    const state = () => page.evaluate(() => {
      const of = (s) => { const e = document.querySelector(s); return { light: e.getAttribute('data-ctp-light'), glow: !!e.querySelector('.ytLightTouchFeedbackShapeHost'), rim: !!e.querySelector('.contribYtLightShapeStaticRimLight'), bg: getComputedStyle(e).backgroundColor }; };
      return { pill: of('#ctp-sb-pill'), tab: of('#right-tabs [tyt-tab-content="#tab-videos"]'), share: of('ytd-watch-metadata #actions button[aria-label="Share"]') };
    });
    const rest = await state();
    check('light off: no pointer light on our controls or YouTube\'s', !rest.pill.glow && !rest.tab.glow && !rest.share.glow);
    check('light off: pill has the resting rim only if Share does', rest.pill.rim === rest.share.rim && !rest.tab.rim, `pill ${rest.pill.rim}, Share ${rest.share.rim}`);
    await page.hover('#ctp-sb-pill');
    await page.waitForTimeout(500);
    const onPill = await state();
    await page.hover('#right-tabs [tyt-tab-content="#tab-videos"]');
    await page.waitForTimeout(500);
    const onTab = await state();
    check('light off: hover still changes the pill and tab colours', onPill.pill.bg !== rest.pill.bg && onTab.tab.bg !== rest.tab.bg);
  } finally { await browser.close(); }
}

// YouTube can fill in the views and date late on a slow load
const infoLineReady = (page) => page.waitForSelector('#tab-info[data-ctp-stats]', { state: 'attached', timeout: 20000 }).catch(() => {});

async function normalVideo() {
  const { browser, page, logs } = await open(watch(VIDEO));
  try {
    await infoLineReady(page);
    const s = await page.evaluate(() => ({
      scroll: [document.documentElement.scrollHeight, innerHeight],
      context: document.documentElement.getAttribute('data-ctp-page'),
      icons: [...document.querySelectorAll('link[rel*="icon"]')].map((l) => l.id),
      tabs: !!document.querySelector('#right-tabs #tab-info'),
      stats: document.querySelector('#tab-info')?.getAttribute('data-ctp-stats') || '',
      // Anything YouTube puts under the buttons (a merch shelf) is there to scroll to
      primary: [document.querySelector('ytd-watch-metadata').getBoundingClientRect().bottom, document.querySelector('#primary.ytd-watch-flexy').getBoundingClientRect().bottom],
    }));
    check('page fits the window without scrolling', s.scroll[0] <= s.scroll[1], s.scroll.join('/'));
    check('title and buttons fit without scrolling the left column', s.primary[0] <= s.primary[1] + 1, s.primary.join('/'));
    check('userscript page code runs despite the page CSP', s.context === 'page', 'context=' + s.context);
    check('custom favicon is the only icon', s.icons.length === 1 && s.icons[0] === 'yt-ctp-favicon', s.icons.join(','));
    check('Tabview tabs are present', s.tabs);
    const corners = await page.evaluate(() => {
      const r = (sel, a, b) => { const cs = getComputedStyle(document.querySelector(sel)); return [cs[a], cs[b]]; };
      return [...r('#right-tabs #material-tabs', 'borderTopLeftRadius', 'borderTopRightRadius'),
        ...r('#right-tabs .tab-content', 'borderBottomLeftRadius', 'borderBottomRightRadius')];
    });
    check('Tabview sidebar has rounded corners', corners.every((c) => c === '12px'), corners.join(' '));

    // A seasonal doodle: YouTube hides the regular logo and shows the doodle
    const logo = await page.evaluate(async () => {
      const t = document.querySelector('ytd-masthead ytd-topbar-logo-renderer');
      const regular = t.querySelector('#logo > div');
      const doodle = t.querySelector('ytd-yoodle-renderer');
      regular.setAttribute('hidden', '');
      doodle.removeAttribute('hidden');
      const img = document.createElement('img');
      img.className = 'style-scope ytd-yoodle-renderer';
      img.width = 122;
      img.height = 56;
      doodle.append(img);
      await new Promise((r) => setTimeout(r, 300));
      const shown = (e) => e.getClientRects().length > 0 && e.getBoundingClientRect().width > 0;
      const fill = t.querySelector('ytd-logo svg [fill]');
      return { regular: shown(regular), doodle: shown(doodle), fill: fill && getComputedStyle(fill).fill, accent: getComputedStyle(document.documentElement).getPropertyValue('--ctp-accent').trim() };
    });
    check('seasonal doodle is replaced by the accent logo', logo.regular && !logo.doodle,
      `regular shown=${logo.regular}, doodle shown=${logo.doodle}, logo fill ${logo.fill}`);

    // The hold-for-2x pill on the progress bar. Showing it is gated behind
    // account experiments, so do what the player does when it shows it.
    const pill = await page.evaluate(async () => {
      const p = document.querySelector('#movie_player');
      p.classList.add('ytp-unified-seek-active', 'ytp-unified-seek-revealed');
      const w = p.querySelector('.ytp-unified-seek-wrapper');
      w.style.setProperty('--seek-scrubber-width-destination', '56px');
      w.querySelector('.ytp-unified-seek-text').textContent = '2x';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'ytp-unified-seek-icon');
      svg.setAttribute('fill', 'currentColor');
      w.querySelector('.ytp-unified-seek-icon-right-wrapper').append(svg);
      await new Promise((r) => setTimeout(r, 300));
      const css = (e) => getComputedStyle(e);
      const root = css(document.documentElement);
      const out = { fill: css(w).backgroundColor, image: css(w).backgroundImage, text: css(w.querySelector('.ytp-unified-seek-text')).color,
        icon: css(svg).fill, knob: css(p.querySelector('.ytp-scrubber-button')).backgroundColor,
        accent: root.getPropertyValue('--ctp-accent').trim(), base: root.getPropertyValue('--ctp-base').trim() };
      p.classList.remove('ytp-unified-seek-active', 'ytp-unified-seek-revealed');
      return out;
    });
    const hex = (c) => '#' + (c.match(/\d+/g) || []).slice(0, 3).map((n) => (+n).toString(16).padStart(2, '0')).join('');
    check('2x pill is filled with the accent', pill.image === 'none' && hex(pill.fill) === pill.accent, `${pill.fill} vs ${pill.accent}`);
    check('2x pill text and icon use the base colour', hex(pill.text) === pill.base && hex(pill.icon) === pill.base, `text ${pill.text}, icon ${pill.icon}`);
    check('knob behind the 2x pill stays transparent', pill.knob === 'rgba(0, 0, 0, 0)', pill.knob);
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
    await lightsUpLikeShare(page, '#teaser-carousel .ytVideoMetadataCarouselViewModelHost', 'chat pill');
    await page.click('#teaser-carousel');
    await page.waitForTimeout(2500);
    check('clicking the pill reopens the chat', await page.evaluate(() => document.querySelector('ytd-watch-flexy').getAttribute('tyt-chat') === '+'));
  } finally { await browser.close(); }
}

// Hype only exists for signed-in viewers, so reproduce its data: a "Hype"
// entry in the "..." menu's item list, with an icon name the row button can't
// draw, as YouTube's can be. It borrows
// the Report entry's action, which opens a dialog, to prove the action runs.
function addHype(page) {
  return page.evaluate(() => {
    const menu = document.querySelector('ytd-watch-metadata #actions ytd-menu-renderer');
    const data = menu.data;
    const report = data.items.find((i) => i.menuServiceItemRenderer?.icon?.iconType === 'FLAG');
    const hype = JSON.parse(JSON.stringify(report));
    hype.menuServiceItemRenderer.text = { runs: [{ text: 'Hype' }] };
    hype.menuServiceItemRenderer.icon = { iconType: 'UNKNOWN_ICON' };
    menu.data = Object.assign({}, data, { items: [hype, ...data.items] });
  });
}

async function hypeButton() {
  const { browser, page } = await open(watch(VIDEO));
  try {
    await addHype(page);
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

// YouTube builds the views/date line two ways; VIDEO covers one, this the other
// (views and date in their own elements, the visible line holding only extras)
async function infoLineLayouts() {
  const { browser, page } = await open(watch(process.env.VIDEO2 || 'Jhg45kqunuE'));
  try {
    await infoLineReady(page);
    const stats = await page.evaluate(() => document.querySelector('#tab-info')?.getAttribute('data-ctp-stats') || '');
    const parts = stats.split('\u2022').map((t) => t.trim()).filter(Boolean);
    check('Info tab line reads views and date on the other layout too', parts.length === 2 && /view|watching/i.test(parts[0]), JSON.stringify(stats));
  } finally { await browser.close(); }
}

// SponsorBlock's skip notice, rebuilt with its real markup (checked against
// SponsorBlock 6.1.7). Like SponsorBlock, it adds the container empty and
// fills it a moment later.
function addSkipNotice(page) {
  return page.evaluate(async () => {
    window.__sbClicks = 0;
    const n = document.createElement('div');
    n.className = 'sponsorSkipNoticeContainer';
    n.id = 'sponsorSkipNoticeContainerTEST0';
    document.querySelector('#movie_player').prepend(n);
    await new Promise((r) => setTimeout(r, 300));
    n.innerHTML = '<div class="sponsorSkipNoticeTableContainer"><table class="sponsorSkipObject sponsorSkipNotice"><tbody><tr><td>'
      + '<span class="sponsorSkipMessage sponsorSkipObject">Skip Intermission?</span></td><td>'
      + '<button id="sponsorSkipUnskipButtonTEST0" class="sponsorSkipObject sponsorSkipNoticeButton">Skip (Enter)</button></td>'
      + '<td class="sponsorSkipObject sponsorSkipNoticeTimeLeft">5s</td></tr></tbody></table></div>';
    n.querySelector('button').addEventListener('click', () => { window.__sbClicks++; });
  });
}

async function sponsorBlockPill() {
  const { browser, page } = await open(watch(VIDEO));
  try {
    const pill = () => page.evaluate(() => {
      const p = document.getElementById('ctp-sb-pill');
      const n = document.querySelector('#movie_player .sponsorSkipNoticeContainer');
      if (!p) return { exists: false, noticeOpacity: n && getComputedStyle(n).opacity };
      const r = p.getBoundingClientRect(), pr = document.querySelector('#movie_player').getBoundingClientRect();
      return { exists: true, label: p.textContent.trim(), h: r.height, right: Math.round(pr.right - r.right), icon: p.querySelector('path').getAttribute('d').slice(0, 6),
        bar: p.querySelector('.ctp-sb-bar').style.transform, noticeOpacity: n && getComputedStyle(n).opacity };
    });
    await addSkipNotice(page);
    await page.waitForTimeout(800);
    let s = await pill();
    check('SponsorBlock prompt becomes a single pill', s.exists && s.label === 'Skip Intermission', JSON.stringify(s.label));
    check('SponsorBlock\'s own notice is hidden', s.noticeOpacity === '0', 'opacity ' + s.noticeOpacity);
    check('pill is button-sized in the corner', s.h === 40 && s.right === 12, `${s.h}px tall, ${s.right}px from the right`);
    check('countdown bar starts draining', s.bar === 'scaleX(0.8)', s.bar);
    await shot(page, 'sponsorblock-pill');

    await page.evaluate(() => { document.querySelector('.sponsorSkipNoticeTimeLeft').textContent = '3s'; });
    await page.waitForTimeout(500);
    s = await pill();
    check('bar follows the countdown', s.bar === 'scaleX(0.4)', s.bar);

    await wakeControls(page);
    await page.click('#ctp-sb-pill');
    check('clicking the pill presses SponsorBlock\'s button', await page.evaluate(() => window.__sbClicks) === 1);
    // The controls appearing mid-press slide the pill up
    const hide = (on) => page.evaluate((on) => document.querySelector('#movie_player').classList.toggle('ytp-autohide', on), on);
    const bottom = () => page.evaluate(() => getComputedStyle(document.getElementById('ctp-sb-pill')).bottom);
    await hide(true);
    await page.waitForTimeout(300);
    const low = await page.locator('#ctp-sb-pill').boundingBox();
    await page.mouse.move(low.x + 20, low.y + 30);
    await hide(true);
    await page.waitForTimeout(150);
    await page.mouse.down();
    await hide(false);
    await page.waitForTimeout(300);
    await page.mouse.up();
    await page.waitForTimeout(300);
    check('a press still counts if the pill would move during it', await page.evaluate(() => window.__sbClicks) === 2 && await bottom() === '76px', `then sits at ${await bottom()}`);

    // After an auto-skip SponsorBlock offers to undo it
    await page.evaluate(() => {
      document.querySelector('.sponsorSkipMessage').textContent = 'Sponsor Skipped';
      document.querySelector('[id^="sponsorSkipUnskipButton"]').textContent = 'Unskip (Enter)';
    });
    await page.waitForTimeout(500);
    s = await pill();
    check('auto-skips read as "Unskip <segment>"', s.label === 'Unskip Sponsor' && s.icon !== 'M5 18l', JSON.stringify(s.label));

    // A one-time SponsorBlock message (same container, no skip button) on top
    // of the skip prompt: the pill takes the prompt, the message stays visible
    // in the theme's notice style
    const other = await page.evaluate(async () => {
      const g = document.createElement('div');
      g.className = 'sponsorSkipNoticeContainer';
      g.id = 'sponsorSkipNoticeContainerwarningNotice';
      g.innerHTML = '<div class="sponsorSkipNoticeTableContainer"><table class="sponsorSkipObject sponsorSkipNotice"><tbody><tr><td>'
        + '<span class="sponsorSkipMessage sponsorSkipObject">A one-time message</span></td></tr></tbody></table></div>';
      document.querySelector('#movie_player').prepend(g);
      await new Promise((r) => setTimeout(r, 700));
      const t = g.querySelector('.sponsorSkipNoticeTableContainer');
      return { opacity: getComputedStyle(g).opacity, radius: getComputedStyle(t).borderRadius, pill: document.getElementById('ctp-sb-pill')?.textContent.trim() };
    });
    check('other SponsorBlock notices stay visible and themed', other.opacity === '1' && other.radius === '12px', `opacity ${other.opacity}, corners ${other.radius}`);
    check('a message on top doesn\'t block the pill', other.pill === 'Unskip Sponsor', JSON.stringify(other.pill));
    await page.evaluate(() => document.getElementById('sponsorSkipNoticeContainerwarningNotice').remove());

    await page.evaluate(() => document.querySelector('.sponsorSkipNoticeContainer').remove());
    await page.waitForTimeout(500);
    s = await pill();
    check('pill leaves with the notice', !s.exists && !(await page.evaluate(() => document.querySelector('#movie_player').hasAttribute('data-ctp-sb-pill'))));
  } finally { await browser.close(); }
}

// The home filter bar only appears for signed-in viewers, so build one with
// YouTube's own component and chips like a real bar, including a custom feed.
async function homeFilterBar() {
  // HOME_WIDTH narrows the window so the chips themselves have to wrap
  const { browser, page } = await open('https://www.youtube.com/', { waitFor: 'ytd-browse[page-subtype="home"]', width: +(process.env.HOME_WIDTH || 1918) });
  try {
    const names = ['All', 'Custom feed 1', 'Gaming', 'Music', 'Podcasts', 'Trailers', 'Balatro', "Five Nights at Freddy's 3", 'Mixes',
      'Audio commentaries', 'Loops', 'Rocket League', 'Live', 'Media theories', 'Synthesizers', 'Memes', 'New-Age Music'];
    await page.evaluate((names) => {
      const home = document.querySelector('ytd-browse[page-subtype="home"]');
      const bar = document.createElement('ytd-feed-filter-chip-bar-renderer');
      bar.data = { contents: names.map((t, i) => ({ chipCloudChipRenderer: { text: { runs: [{ text: t }] }, isSelected: i === 0 } })) };
      (home.querySelector('#primary') || home).prepend(bar);
    }, names);
    await page.waitForTimeout(2500);
    const state = () => page.evaluate(() => {
      const bar = document.querySelector('ytd-browse[page-subtype="home"] ytd-feed-filter-chip-bar-renderer');
      const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
      const chips = [...bar.querySelectorAll('#chips > yt-chip-cloud-chip-renderer')].filter((c) => c.getClientRects().length)
        .map((c) => ({ text: c.textContent.trim(), ...box(c) }));
      const t = bar.querySelector('#ctp-chip-toggle');
      return { chips, toggle: t && t.getClientRects().length ? { text: t.textContent.trim(), ...box(t) } : null };
    });
    const visible = (s) => s.chips.map((c) => c.text).join(', ');
    const expected = names.filter((n) => !/custom feed/i.test(n));

    let s = await state();
    check('home bar starts collapsed', visible(s) === 'All' && s.toggle?.text === `${expected.length - 1} more`, `${visible(s)} | ${s.toggle?.text}`);
    if (s.toggle) {
      const all = s.chips[0];
      check('toggle chip matches the chips beside it', near(s.toggle.h, all.h) && near(s.toggle.y, all.y) && near(s.toggle.x - (all.x + all.w), 12),
        `h ${s.toggle.h}/${all.h}, gap ${(s.toggle.x - (all.x + all.w)).toFixed(1)}`);
    }
    // YouTube's chips don't react to the pointer, so the toggle mustn't either
    const chipLook = async (sel) => {
      const look = () => page.evaluate((s) => {
        const c = document.querySelector(s);
        const cs = getComputedStyle(c.querySelector('.ytChipShapeChip'));
        return [cs.color, cs.backgroundColor, cs.borderRadius, cs.borderColor, cs.boxShadow, c.querySelector('.ytChipShapeChip').className].join(' ');
      }, sel);
      const b = await page.locator(sel).boundingBox();
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await page.waitForTimeout(400);
      const hover = await look();
      await page.mouse.down();
      await page.waitForTimeout(400);
      const down = await look();
      await page.mouse.move(5, 500);
      await page.mouse.up();
      await page.waitForTimeout(600);
      return { hover, down, after: await look() };
    };
    const ours = await chipLook('#ctp-chip-toggle');
    await shot(page, 'home-bar-collapsed');

    await page.click('#ctp-chip-toggle button');
    await page.waitForTimeout(500);
    const own = await chipLook('ytd-browse[page-subtype="home"] #chips > yt-chip-cloud-chip-renderer:nth-of-type(3)');
    check('toggle reacts to hover and press like the other chips', JSON.stringify(ours) === JSON.stringify(own), `${JSON.stringify(ours)} vs ${JSON.stringify(own)}`);
    s = await state();
    check('toggle expands to every filter except the custom feed', visible(s) === expected.join(', ') && s.toggle?.text === 'Show less', `${s.chips.length} chips | ${s.toggle?.text}`);
    const width = await page.evaluate(() => innerWidth);
    const last = s.chips[s.chips.length - 1];
    const rows = new Set([...s.chips, s.toggle].map((c) => Math.round(c.y))).size;
    check('expanded chips wrap with nothing cut off', [...s.chips, s.toggle].every((c) => c.x >= 0 && c.x + c.w <= width), `${rows} rows at ${width}px`);
    check('"Show less" comes after the last chip', s.toggle && (s.toggle.y > last.y + 1 || (near(s.toggle.y, last.y) && s.toggle.x > last.x)),
      `toggle ${Math.round(s.toggle?.x)},${Math.round(s.toggle?.y)} last ${Math.round(last.x)},${Math.round(last.y)}`);
    check('wrapped rows line up on the left', near(Math.min(...[...s.chips, s.toggle].filter((c) => c.y > s.chips[0].y + 1).map((c) => c.x)), s.chips[0].x),
      `row 1 starts ${Math.round(s.chips[0].x)}, row 2 starts ${Math.round(Math.min(...[...s.chips, s.toggle].filter((c) => c.y > s.chips[0].y + 1).map((c) => c.x)))}`);
    const room = await page.evaluate(() => {
      const bar = document.querySelector('ytd-browse[page-subtype="home"] ytd-feed-filter-chip-bar-renderer');
      return [bar.getBoundingClientRect().height, bar.querySelector('#chips-wrapper').getBoundingClientRect().height];
    });
    check('page makes room for the extra rows', room[0] >= room[1] - 1, `placeholder ${room[0]} / bar ${room[1]}`);
    await shot(page, 'home-bar-expanded');

    await page.click('#ctp-chip-toggle button');
    await page.waitForTimeout(500);
    s = await state();
    check('"Show less" collapses it again', visible(s) === 'All');

    await page.evaluate(() => { document.querySelector('ytd-browse[page-subtype="home"] ytd-feed-filter-chip-bar-renderer #chips').selected = 2; });
    await page.waitForTimeout(1500);
    s = await state();
    check('a selected filter stays visible while collapsed', visible(s) === 'All, Gaming' && s.toggle?.text === `${expected.length - 2} more`, `${visible(s)} | ${s.toggle?.text}`);

    await page.click('#ctp-chip-toggle button');
    await page.evaluate(() => document.dispatchEvent(new CustomEvent('yt-navigate-finish')));
    await page.waitForTimeout(500);
    check('returning to the home page collapses it', (await state()).toggle?.text?.endsWith('more'));
  } finally { await browser.close(); }
}

// "Open without playing" in a video's three-dot menu, up to the video being held and then played
async function openPausedFrom(page, logs, card, kind) {
  const player = () => page.evaluate(() => {
    const p = document.querySelector('#movie_player'), v = p?.querySelector('video');
    return { id: new URLSearchParams(location.search).get('v'), playing: p?.getVideoData?.().video_id, paused: v?.paused, time: v?.currentTime, sameLoad: !!window.__ctpSameLoad };
  });
  const menu = () => page.evaluate(() => {
    const d = [...document.querySelectorAll('ytd-popup-container tp-yt-iron-dropdown')].find((x) => x.getClientRects().length);
    if (!d) return null;
    const box = d.getBoundingClientRect();
    const rows = [...d.querySelectorAll('.ytListItemViewModelTitle, tp-yt-paper-item yt-formatted-string')].filter((t) => t.getClientRects().length).map((t) => {
      const row = t.closest('yt-list-item-view-model, #ctp-open-paused-row, tp-yt-paper-item'), r = row.getBoundingClientRect(), svgs = [...row.querySelectorAll('svg')].filter((i) => i.getClientRects().length), s = svgs[0]?.getBoundingClientRect();
      const x = t.getBoundingClientRect();
      return { text: t.textContent.trim(), h: Math.round(r.height), textX: Math.round(x.x), textH: Math.round(x.height), icons: svgs.length, icon: s && `${Math.round(s.x)}/${Math.round(s.width)}x${Math.round(s.height)}`,
        inside: r.top >= box.top - 1 && r.bottom <= box.bottom + 1 && x.right <= box.right + 1 };
    });
    return { rows, onScreen: box.right <= innerWidth && box.bottom <= innerHeight };
  });
  const LABEL = 'Open without playing';
  const target = await card.evaluate((c) => new URL([...c.querySelectorAll('a[href*="/watch?"]')][0].href).searchParams.get('v'));
  await page.evaluate(() => {
    window.__ctpSameLoad = true;
    window.__media = [];
    for (const type of ['play', 'pause']) {
      document.addEventListener(type, (e) => { if (e.target.closest?.('#movie_player')) window.__media.push(`${type}@${e.target.currentTime.toFixed(2)} ${new URLSearchParams(location.search).get('v')}`); }, true);
    }
  });
  const dots = card.locator('ytd-menu-renderer button, [class*="MenuButton"] button').locator('visible=true').first();
  await card.hover();
  // Twice, since YouTube reuses the menu
  for (const pass of ['first', 'second']) {
    await dots.click();
    await page.waitForTimeout(1200);
    // YouTube's own icons load separately
    for (let i = 0; i < 10 && !(await menu())?.rows.every((r) => r.icon); i++) await page.waitForTimeout(300);
    const m = await menu();
    const ours = m?.rows.filter((r) => r.text === LABEL) || [], other = m?.rows.find((r) => r.text !== LABEL);
    check(`${kind}: menu has the entry once (${pass} opening)`, ours.length === 1, m?.rows.map((r) => r.text).join(', '));
    check(`${kind}: it lines up with YouTube's entries (${pass} opening)`, ours[0] && ours[0].h === other.h && ours[0].textX === other.textX && ours[0].textH === other.textH && ours[0].icon === other.icon && ours[0].icons === 1 && ours[0].inside && m.onScreen, JSON.stringify([ours[0], other, m?.onScreen]));
    // Same colour under the pointer as the entry above it
    const shade = async (text) => {
      await page.locator('ytd-popup-container').getByText(text, { exact: true }).locator('visible=true').first().hover();
      await page.waitForTimeout(500);
      return page.evaluate((text) => {
        const t = [...document.querySelectorAll('ytd-popup-container .ytListItemViewModelTitle, ytd-popup-container tp-yt-paper-item yt-formatted-string')].find((x) => x.getClientRects().length && x.textContent.trim() === text);
        const out = [];
        for (let e = t; e && !/POPUP|DROPDOWN|LIST-VIEW-MODEL/.test(e.tagName); e = e.parentElement) out.push(getComputedStyle(e).backgroundColor);
        return [...new Set(out)].filter((c) => c !== 'rgba(0, 0, 0, 0)').join(' ') + (t.closest('.ytListItemViewModelHovered') ? ' + YouTube\'s hover class' : '');
      }, text);
    };
    if (other && ours[0]) {
      const [a, b] = [await shade(LABEL), await shade(other.text)];
      check(`${kind}: it highlights like YouTube's entries (${pass} opening)`, a === b && !!a, `${a} vs ${b}`);
    }
    if (pass === 'first') { await shot(page, `open-paused-menu-${kind}`); await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
  }
  await page.locator('ytd-popup-container').getByText(LABEL, { exact: true }).locator('visible=true').first().click({ timeout: 5000 });
  // YouTube has to try to start it, or "paused" would prove nothing; then outlast the hold
  const tried = await page.waitForFunction((id) => window.__media.some((m) => m.startsWith('play@') && m.endsWith(id)), target, { timeout: 25000 }).then(() => true, () => false);
  await page.waitForTimeout(4500);
  check(`${kind}: YouTube tried to start it and was held`, tried, (await page.evaluate(() => window.__media)).join(', '));
  const opened = await player();
  check(`${kind}: the video opens, without a full reload`, opened.id === target && opened.playing === target && opened.sameLoad, `${target} ${JSON.stringify(opened)}`);
  check(`${kind}: it stays paused at the start`, opened.paused && opened.time < 0.5, `paused ${opened.paused} at ${opened.time}s`);
  check(`${kind}: the menu is closed`, await menu() === null);
  await page.click('#movie_player .ytp-play-button');
  await page.waitForTimeout(3000);
  const resumed = await player();
  check(`${kind}: the play button starts it`, !resumed.paused && resumed.time > opened.time, JSON.stringify(resumed));

  // Shift-click the title of a video beside the player
  await page.click('#right-tabs [tyt-tab-content="#tab-videos"]');
  const next = page.locator(`#tab-videos a[href*="/watch?v="]:not([href*="${target}"])`).locator('visible=true').first();
  await next.waitFor({ timeout: 10000 });
  const nextId = new URL(await next.getAttribute('href'), 'https://www.youtube.com').searchParams.get('v');
  await next.click({ modifiers: ['Shift'] });
  const triedNext = await page.waitForFunction((id) => window.__media.some((m) => m.startsWith('play@') && m.endsWith(id)), nextId, { timeout: 15000 }).then(() => true, () => false);
  await page.waitForTimeout(3500);
  const shifted = await player();
  check(`${kind}: Shift-click opens a video paused, in the same tab`, triedNext && shifted.id === nextId && shifted.sameLoad && shifted.paused && shifted.time < 0.5 && page.context().pages().length === 1,
    `${nextId} ${JSON.stringify(shifted)} tabs ${page.context().pages().length}`);
  check(`${kind}: no script errors`, !logs.some((l) => /Catppuccin|USERSCRIPT/.test(l)), logs.join(' | ').slice(0, 300));
}

// Suggested videos use YouTube's newer menu
async function openPausedSuggested() {
  const { browser, page, logs } = await open(watch(VIDEO));
  try {
    await page.click('#right-tabs [tyt-tab-content="#tab-videos"]');
    const card = page.locator('#tab-videos yt-lockup-view-model:has(a[href*="/watch?v="])').locator('visible=true').first();
    await card.waitFor({ timeout: 10000 });
    await openPausedFrom(page, logs, card, 'suggested');
  } finally { await browser.close(); }
}

// Search results use the older one
async function openPausedSearch() {
  const { browser, page, logs } = await open('https://www.youtube.com/results?search_query=catppuccin', { waitFor: 'ytd-video-renderer' });
  try {
    await openPausedFrom(page, logs, page.locator('ytd-video-renderer').locator('visible=true').first(), 'search');
  } finally { await browser.close(); }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  // ONLY=<test name> runs a single group, e.g. ONLY=homeFilterBar npm test
  const all = [normalVideo, pointerLight, pointerLightOff, infoLineLayouts, shortWindow, streamChatPill, hypeButton, sponsorBlockPill, homeFilterBar, openPausedSuggested, openPausedSearch];
  for (const t of all.filter((t) => !process.env.ONLY || t.name === process.env.ONLY)) {
    console.log(`\n# ${t.name}`);
    try { await t(); } catch (e) { check(t.name + ' completed', false, e.message.split('\n')[0]); }
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed. Screenshots: ${OUT}`);
  process.exit(failed ? 1 : 0);
})();
