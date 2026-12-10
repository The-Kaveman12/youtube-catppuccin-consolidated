# YouTube Catppuccin Consolidated

A [Catppuccin](https://github.com/catppuccin/catppuccin) theme for YouTube, plus a companion userscript, built from
the Catppuccin userstyle, a lavender accent theme, and Tabview YouTube Totara.

## Install

| File | Install with | Link |
|---|---|---|
| Theme | [Stylus](https://add0n.com/stylus.html) | [youtube-catppuccin-consolidated.user.less](https://raw.githubusercontent.com/The-Kaveman12/youtube-catppuccin-consolidated/main/youtube-catppuccin-consolidated.user.less) |
| Userscript | [ScriptCat](https://scriptcat.org/) (or another userscript manager) | [youtube-catppuccin-consolidated.user.js](https://raw.githubusercontent.com/The-Kaveman12/youtube-catppuccin-consolidated/main/youtube-catppuccin-consolidated.user.js) |

Open each link with the extension installed and it offers to install. Both files carry update links, so Stylus and
ScriptCat pick up new versions through their normal update checks.

Install both, and disable the standalone Tabview YouTube Totara script if you have it: the userscript already
includes it, and two copies conflict.

## What it does

- Catppuccin colors across YouTube, using your chosen flavor and accent, including YouTube's newer color tokens.
- Accent-colored progress bar, scrubber, volume knob, tab underline, chips and Subscribe button.
- Tabview tabs (Info, Comments, Videos) themed to match, with the views and date moved into the Info tab.
- A watch page that fits on one screen (the left column scrolls on its own if the window is too short), with a
  pill to reopen a closed live chat replay.
- An accent-colored favicon and browser theme color.
- On videos that offer Hype, a Hype button beside Share and Save instead of an entry in the "…" menu.
- Optional: hide the voice search and Create buttons; keep YouTube's black background.

Options are in the theme's settings in Stylus.

## Development

After changing either file, bump its `@version` (Stylus and ScriptCat only update when it increases) and push.

`tests/` holds browser checks that run the theme and userscript against live YouTube in Firefox:

```sh
cd tests
npm install
npm run setup    # downloads the test browser, once
npm test         # page fits one screen, favicon, Info tab line, chat pill, Hype button
npm run tokens   # checks the theme's colour variables against YouTube's current stylesheet
```

`npm test` uses two videos that can be swapped with `VIDEO=<id>` and `STREAM=<id of a stream replay with chat>`.
The Hype check reproduces Hype's data, since YouTube only shows Hype to signed-in viewers. Screenshots are saved
in `tests/output/`.

A weekly GitHub Action (`.github/workflows/tabview-update.yml`) opens an issue when a newer Tabview YouTube Totara
is published than the copy bundled in the userscript.

## Credits

- [Catppuccin userstyles](https://github.com/catppuccin/userstyles): the YouTube userstyle this theme is forked from (MIT).
- [Tabview YouTube Totara](https://github.com/tabview-youtube/Tabview-YouTube-Totara) by CY Fung: bundled unmodified in the userscript (MIT).
