// Test harness: Firefox at a given window size with YouTube in dark mode, the
// userscript injected the way a userscript manager would (GM_* shimmed, page
// CSP enforced) and the theme compiled with its default settings.
const fs = require('fs');
const path = require('path');
const less = require('less');
const { firefox } = require('playwright');

const ROOT = path.join(__dirname, '..');
const THEME = path.join(ROOT, 'youtube-tabbed-catppuccin.user.less');
const SCRIPT = path.join(ROOT, 'youtube-tabbed-catppuccin.user.js');
const OUT = path.join(__dirname, 'output');

// Default values of the theme's @var settings, read from its header
function defaultVars(src) {
  const vars = [];
  for (const m of src.matchAll(/^@var\s+(select|checkbox)\s+(\w+)\s+"[^"]*"\s+(.+)$/gm)) {
    const [, kind, name, rest] = m;
    if (kind === 'checkbox') vars.push(`@${name}: ${rest.trim()};`);
    else {
      const opts = JSON.parse(rest.trim());
      const pick = opts.find((o) => o.endsWith('*')) || opts[0];
      vars.push(`@${name}: ${pick.split(':')[0]};`);
    }
  }
  return vars.join('\n');
}

// Compiles the theme and returns the body of its youtube.com section as plain CSS
async function themeCss() {
  const src = fs.readFileSync(THEME, 'utf8');
  const css = (await less.render(defaultVars(src) + '\n' + src)).css;
  const start = css.indexOf('@-moz-document domain("youtube.com")');
  const open = css.indexOf('{', start);
  let depth = 0, i = open;
  for (; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) break;
  }
  return css.slice(open + 1, i);
}

// The userscript's @require'd helper, fetched once
let requireCache;
async function requiredLib() {
  if (requireCache) return requireCache;
  const src = fs.readFileSync(SCRIPT, 'utf8');
  const urls = [...src.matchAll(/^\/\/ @require\s+(\S+)/gm)].map((m) => m[1]);
  requireCache = (await Promise.all(urls.map((u) => fetch(u).then((r) => r.text())))).join('\n;');
  return requireCache;
}

async function open(url, { width = 1918, height = 960, scale = 1, theme = true, script = true, waitFor = 'ytd-watch-flexy', light = true } = {}) {
  const browser = await firefox.launch();
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, locale: 'en-US' });
  await context.addCookies([
    { name: 'SOCS', value: 'CAI', domain: '.youtube.com', path: '/' },
    { name: 'PREF', value: 'f6=400', domain: '.youtube.com', path: '/' },
  ]);
  // YouTube decides per viewer whether buttons light up under the pointer, so
  // set its own switch for it either way instead of taking what it serves
  await context.route((u) => u.hostname === 'www.youtube.com' && /^\/(watch)?$/.test(u.pathname), async (route) => {
    if (route.request().resourceType() !== 'document') return route.fallback();
    const response = await route.fetch();
    const body = (await response.text()).replace(/(\\?"webAdaptiveEnableLightTouchResponse\\?":)(true|false)/g, `$1${light}`);
    return route.fulfill({ response, body });
  });
  if (script) {
    const userscript = fs.readFileSync(SCRIPT, 'utf8');
    const lib = await requiredLib();
    await context.addInitScript(`if (window.top === window && location.hostname === 'www.youtube.com') {
      window.GM_addElement = function (parent, tag, attrs) {
        if (typeof parent === 'string') { attrs = tag; tag = parent; parent = document.head || document.documentElement; }
        const el = document.createElement(tag);
        for (const k in attrs) { if (k === 'textContent') el.textContent = attrs[k]; else el.setAttribute(k, attrs[k]); }
        parent.appendChild(el);
        return el;
      };
      window.GM_registerMenuCommand = function () {};
      window.GM_getResourceText = function () { return ''; };
      window.GM = { getResourceText: async () => '' };
      try { (function () { ${lib}\n;${userscript}\n })(); } catch (e) { console.error('USERSCRIPT ERROR', e); }
    }`);
  }
  const page = await context.newPage();
  const logs = [];
  page.on('console', (m) => { if (/Catppuccin|USERSCRIPT|Trusted Types|injection sink/i.test(m.text())) logs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector(waitFor, { timeout: 60000 });
  if (theme) {
    const css = await themeCss();
    await page.evaluate((text) => {
      const style = document.createElement('style');
      style.textContent = text;
      document.documentElement.appendChild(style);
    }, css);
  }
  await page.waitForTimeout(8000);
  return { browser, page, logs };
}

// Bounding boxes of the visible buttons in the action row, left to right
function actionButtons(page) {
  return page.evaluate(() => [...document.querySelectorAll('ytd-watch-metadata #actions ytd-menu-renderer button, #teaser-carousel .ytVideoMetadataCarouselViewModelHost')]
    .filter((e) => e.getClientRects().length && e.getBoundingClientRect().width > 0)
    .map((e) => {
      const r = e.getBoundingClientRect();
      return { label: (e.getAttribute('aria-label') || '').trim(), x: r.left, y: r.top, w: r.width, h: r.height, icon: !!e.querySelector('svg') };
    })
    .sort((a, b) => a.x - b.x));
}

module.exports = { open, themeCss, actionButtons, OUT };
