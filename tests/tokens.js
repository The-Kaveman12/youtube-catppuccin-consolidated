// Checks the theme's machine-named colour variables (--t<16 hex>) against the
// stylesheet YouTube serves today:
// - variables the theme sets that YouTube no longer uses (renamed or retired);
// - variables YouTube uses a lot that the theme doesn't set and whose colour
//   differs between light and dark mode (opacity-only differences ignored) (likely new theme colours worth mapping).
const fs = require('fs');
const path = require('path');

const THEME = path.join(__dirname, '..', 'youtube-catppuccin-consolidated.user.less');
const UA = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0', cookie: 'SOCS=CAI' };

(async () => {
  const html = await (await fetch('https://www.youtube.com/watch?v=jNQXAC9IVRw', { headers: UA })).text();
  const cssUrl = html.match(/https:\/\/www\.youtube\.com\/s\/_\/ytmainappweb\/_\/ss\/[^"]+/)?.[0];
  if (!cssUrl) throw new Error('could not find YouTube\'s main stylesheet in the page');
  const css = await (await fetch(cssUrl, { headers: UA })).text();

  const ours = [...new Set(fs.readFileSync(THEME, 'utf8').match(/--t[0-9a-f]{16}(?=\s*:)/g))];
  const uses = {};
  for (const m of css.matchAll(/var\((--t[0-9a-f]{16})/g)) uses[m[1]] = (uses[m[1]] || 0) + 1;
  const value = (scope, t) => css.match(new RegExp('(?:^|})' + scope + '\\{[^}]*' + t + ':([^;}]+)'))?.[1];

  // Same colour at a different opacity is not a light/dark difference
  const rgb = (v) => v.replace(/\s/g, '').replace(/^rgba\((\d+,\d+,\d+),[\d.]+\)$/, 'rgb($1)').toLowerCase();

  const retired = ours.filter((t) => !uses[t]);
  const missing = Object.entries(uses)
    .filter(([t, n]) => !ours.includes(t) && n >= 10)
    .map(([t, n]) => ({ t, n, dark: value('\\[dark\\]', t), light: value('\\[light\\]', t) }))
    .filter((v) => v.dark && v.light && rgb(v.dark) !== rgb(v.light))
    .sort((a, b) => b.n - a.n);

  console.log(`Theme sets ${ours.length} variables; YouTube still uses ${ours.length - retired.length}.`);
  if (retired.length) console.log('No longer used by YouTube:\n  ' + retired.join('\n  '));
  if (missing.length) {
    console.log('Used by YouTube, not set by the theme, different in light and dark:');
    for (const v of missing) console.log(`  ${v.t}  used ${v.n}x  light ${v.light}  dark ${v.dark}`);
  }
  if (!retired.length && !missing.length) console.log('Nothing to update.');
  process.exit(retired.length || missing.length ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(2); });
