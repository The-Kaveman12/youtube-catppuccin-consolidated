# YouTube Tabbed Catppuccin

A [Catppuccin](https://github.com/catppuccin/catppuccin) theme for YouTube, plus a companion userscript, built from
the Catppuccin userstyle, a lavender accent theme, and Tabview YouTube Totara.

## What it does

- Catppuccin colors across YouTube, using your chosen flavor and accent, including YouTube's newer color tokens.
- Accent-colored progress bar, scrubber, volume knob, tab underline, chips and Subscribe button.
- Tabview tabs (Info, Comments, Videos) themed to match, with the views and date moved into the Info tab.
- A watch page that fits on one screen (the left column scrolls on its own if the window is too short), with a
  pill to reopen a closed live chat replay.
- SponsorBlock's skip notice replaced by a single "Skip Intermission"-style pill with a countdown bar.
- An accent-colored favicon and browser theme color.
- A home page filter bar that starts collapsed (expand it with the "N more" chip), with custom feed chips hidden.
- On videos that offer Hype, a Hype button beside Share and Save instead of an entry in the "…" menu.
- The tabs, the chat and SponsorBlock pills and the Hype button light up under the pointer the way YouTube's own
  buttons do, whenever YouTube has that turned on for you.
- Shift-click a video, or choose "Open without playing" in its three-dot menu, to open its page with the video paused.
- Optional: hide the voice search and Create buttons; keep YouTube's black background.

## Install

There are two parts. The **theme** does the colors and layout; the **userscript** adds the tabs, buttons and other
features. They are made to be used together, so install both.

### 1. Get the two browser extensions

| Extension | Used for | Get it |
|---|---|---|
| Stylus | the theme | [Firefox](https://addons.mozilla.org/firefox/addon/styl-us/) · [Chrome](https://chromewebstore.google.com/detail/stylus/clngdbkpkpeebahjckkjfobafhncgmne) |
| ScriptCat | the userscript | [scriptcat.org](https://scriptcat.org/) has links for each browser |

LibreWolf and other Firefox-based browsers use the Firefox versions. On Chrome-based browsers, ScriptCat also needs
permission to run userscripts; it tells you how to turn that on.

### 2. Install the theme

1. Open **[the theme file](https://raw.githubusercontent.com/The-Kaveman12/youtube-tabbed-catppuccin/main/youtube-tabbed-catppuccin.user.less)**. Stylus shows an install page.
2. Click **Install style**.

If you only see plain text, copy all of it, open Stylus > **Manage**, tick **as UserCSS**, click **Write new style**,
paste over what's there and save.

### 3. Install the userscript

1. If you already have the standalone Tabview YouTube Totara script, disable it. This userscript includes it, and two
   copies conflict.
2. Open **[the userscript file](https://raw.githubusercontent.com/The-Kaveman12/youtube-tabbed-catppuccin/main/youtube-tabbed-catppuccin.user.js)**. ScriptCat shows an install page.
3. Click **Install**.

If you only see plain text, copy all of it, open the ScriptCat dashboard, create a new script, paste over what's there
and save.

### 4. Reload YouTube

Refresh any open YouTube tabs. To check that both parts work: the page is in Catppuccin colors (theme), and videos have
Info, Comments and Videos tabs beside the player (userscript).

### Options

In Stylus, open the theme's settings (the gear beside it) to change the flavor, the accent color, YouTube's own black
background, the one-screen watch page, and more. The defaults are Mocha with a Mauve accent.

### Your own colors

Want a completely different palette? **[Make your own color version](docs/custom-palette.md)** is a step-by-step guide, no
coding experience needed.

### Updates

Stylus and ScriptCat check for new versions on their own, and you can run their update checks by hand at any time.
Installing from the links above is all this needs.

Each version is also listed under
[Releases](https://github.com/The-Kaveman12/youtube-tabbed-catppuccin/releases), with the file attached. Theme
releases are tagged `theme-v…` and userscript releases `userscript-v…`, because the two are numbered separately. To go
back to an older version, install the file from its release and turn off updates for it.

## Development

After changing either file, bump its `@version` (Stylus and ScriptCat only update when it increases) and push.
Then publish a release for the changed file, tagged `theme-v<version>` or `userscript-v<version>`, with the file attached.

`tests/` holds browser checks that run the theme and userscript against live YouTube in Firefox:

```sh
cd tests
npm install
npm run setup    # downloads the test browser, once
npm test         # page fits one screen, favicon, Tabview tabs, Info tab line, chat pill, Hype button, pointer light, SponsorBlock pill, home filter bar, open without playing
npm run tokens   # checks the theme's colour variables against YouTube's current stylesheet
```

The tests load real YouTube pages from your own connection. Run them sparingly (`ONLY=<group> npm test` runs one group): many runs in a short time can get your network flagged by Google for automated traffic, which stops comments loading in your normal browser too until the flag lifts.

`npm test` uses two videos that can be swapped with `VIDEO=<id>` and `STREAM=<id of a stream replay with chat>`.
The tests turn on YouTube's pointer light for the page (`pointerLightOff` covers it being off).
The Hype check reproduces Hype's data, since YouTube only shows Hype to signed-in viewers. Screenshots are saved
in `tests/output/`.

A weekly GitHub Action (`.github/workflows/tabview-update.yml`) opens an issue when a newer Tabview YouTube Totara
is published than the copy bundled in the userscript.

## Credits

### Tabview YouTube Totara, by CY Fung

The tabbed sidebar (Info, Comments, Videos) is **Tabview YouTube Totara**, written by
**CY Fung** ([cyfung1031](https://github.com/cyfung1031)). Version **5.1.1** is bundled in
`youtube-tabbed-catppuccin.user.js` (Part 2), unmodified, under its MIT License, with its copyright notice
kept at the top of the bundled code. All tab functionality is CY Fung's work; this project only themes it and
adjusts the layout around it.

- Source and issues: [tabview-youtube/Tabview-YouTube-Totara](https://github.com/tabview-youtube/Tabview-YouTube-Totara)
- Releases: [Greasy Fork, script 501249](https://greasyfork.org/scripts/501249)

If you'd rather run Tabview on its own, install it from Greasy Fork; just don't run it alongside this userscript.

### Catppuccin

The theme is forked from the YouTube userstyle in [catppuccin/userstyles](https://github.com/catppuccin/userstyles)
(MIT), by the Catppuccin team, using the [Catppuccin](https://github.com/catppuccin/catppuccin) palette.
