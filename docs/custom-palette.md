# Make your own color version

This guide turns the theme into your own version with your own colors. You don't need to know how to code or install
anything new: it's copying, pasting and swapping color codes, all in your web browser.

**You need:** a free [GitHub](https://github.com/signup) account, and this project
[already installed](../README.md#install) so you know it works for you.

**A few words you'll see**

- **Fork:** your own copy of a project on GitHub. Nothing you do in it affects the original.
- **Commit:** GitHub's word for "save".
- **Color code:** a `#` followed by six characters, such as `#8fce94`. Each code is one exact color.

You only change the theme. The userscript (the tabs, buttons and browser tab icon) picks up its colors from the theme,
so keep using the original.

## 1. Make your copy

1. On [the project page](https://github.com/The-Kaveman12/youtube-catppuccin-consolidated), click **Fork** at the top right.
2. Leave everything as it is and click **Create fork**.

You're now looking at your own copy. Your username is in the address bar.

## 2. Open the theme for editing

1. In your copy, click the file `youtube-catppuccin-consolidated.user.less`.
2. Click the **pencil** at the top right of the file.

Do steps 3 and 4 before you save.

## 3. Give it your own name

At the top of the file, select everything from the very first line down to and including the line that starts with
`@var select darkFlavor`. Replace it with this:

```less
/* ==UserStyle==
@name My YouTube Theme
@namespace https://github.com/YOUR-USERNAME
@version 1.0.0
@homepageURL https://github.com/YOUR-USERNAME/youtube-catppuccin-consolidated
@updateURL https://raw.githubusercontent.com/YOUR-USERNAME/youtube-catppuccin-consolidated/main/youtube-catppuccin-consolidated.user.less
@description My own color version of YouTube Catppuccin Consolidated.
@author Catppuccin, The-Kaveman12, YOUR-USERNAME
@license MIT

@preprocessor less
@var select lightFlavor "Light mode colors" ["latte:My light colors*", "mocha:My dark colors"]
@var select darkFlavor "Dark mode colors" ["latte:My light colors", "mocha:My dark colors*"]
```

Then change `YOUR-USERNAME` to your GitHub username in all four places, and `My YouTube Theme` to any name you like.

> **Don't skip the `@updateURL` line.** It tells Stylus where to look for updates. If it still points to the original
> project, an update will replace your colors with the original ones.

A few lines further down, find the line that starts with `@var checkbox stockBackground` and change the `1` at the end
to `0`. With `1`, the page keeps YouTube's own black background instead of using yours.

## 4. Add your colors

Find this line, a little below the part you just replaced:

```less
@import "https://userstyles.catppuccin.com/lib/std/v1.less";
```

Click at the end of it, press Enter, and paste this underneath. It's a ready-made example called "Forest":

```less
@catppuccin: {
  /* ===== DARK MODE ===== */
  @mocha: {
    /* Backgrounds, from the page itself to the darkest */
    @base: #1b211c;
    @mantle: #151a16;
    @crust: #0f1310;

    /* Buttons, boxes and outlines, each a bit lighter */
    @surface0: #2b342d;
    @surface1: #3b463d;
    @surface2: #4c594f;

    /* Greyed-out writing and icons, each a bit lighter */
    @overlay0: #66756a;
    @overlay1: #7c8b80;
    @overlay2: #93a297;

    /* Writing, from small details to titles */
    @subtext0: #abb8ae;
    @subtext1: #c2cdc4;
    @text: #dbe5dc;

    /* Your main color */
    @mauve: #8fce94;

    /* Other colors */
    @red: #e88a80;
    @maroon: #dd9c8c;
    @peach: #e8ac78;
    @yellow: #e6d08c;
    @green: #a5d68a;
    @teal: #86cdb4;
    @sky: #8fcfd3;
    @sapphire: #79bccb;
    @blue: #86b3dc;
    @lavender: #b4bfe6;
    @pink: #dfb0c4;
    @flamingo: #e3bfae;
    @rosewater: #ecdccb;
  };

  /* ===== LIGHT MODE ===== */
  @latte: {
    @base: #eff1f5;
    @mantle: #e6e9ef;
    @crust: #dce0e8;

    @surface0: #ccd0da;
    @surface1: #bcc0cc;
    @surface2: #acb0be;

    @overlay0: #9ca0b0;
    @overlay1: #8c8fa1;
    @overlay2: #7c7f93;

    @subtext0: #6c6f85;
    @subtext1: #5c5f77;
    @text: #4c4f69;

    @mauve: #8839ef;

    @red: #d20f39;
    @maroon: #e64553;
    @peach: #fe640b;
    @yellow: #df8e1d;
    @green: #40a02b;
    @teal: #179299;
    @sky: #04a5e5;
    @sapphire: #209fb5;
    @blue: #1e66f5;
    @lavender: #7287fd;
    @pink: #ea76cb;
    @flamingo: #dd7878;
    @rosewater: #dc8a78;
  };
};
```

Now swap in your own color codes. **Only change the codes**, not the names in front of them, and keep the `;` at the end
of each line. A name doesn't have to match its color: `@mauve` is simply "the main color", and here it's green.

If you only use YouTube in dark mode, leave the light section alone, but don't delete it.

### Which color goes where

![A simplified YouTube page with each area labelled with its color name](color-map.svg)

If you're not sure where to begin, change these first, since they make up most of what you see:

| Name | What it colors |
|---|---|
| `@mauve` | the main color: progress bar, Subscribe button, selected tab, links, browser tab icon |
| `@base` | the page background |
| `@mantle` | menus and the unselected tabs |
| `@surface0` | buttons and boxes |
| `@text` | titles and most writing |

### Picking colors that work

- **Finding codes:** search the web for "color picker" and copy the code marked HEX.
- **Keep the order.** In dark mode, `@crust` is the darkest, and each step from `@mantle` to `@base`, `@surface0` and on
  up to `@text` gets lighter. In light mode it runs the other way: `@crust` to `@text` gets darker.
- **Make writing easy to read.** `@text` should stand out strongly from `@base`. Paste both into
  [this contrast checker](https://webaim.org/resources/contrastchecker/) and aim for 4.5 or higher.
- **Keep red reddish and green greenish.** They're used for errors and success messages.

## 5. Save it

Click **Commit changes** at the top right, then **Commit changes** again in the box that appears.

## 6. Install your version

1. In Stylus, turn off the original theme. Two YouTube themes at once will clash.
2. Put your username into this address and open it:

   ```
   https://raw.githubusercontent.com/YOUR-USERNAME/youtube-catppuccin-consolidated/main/youtube-catppuccin-consolidated.user.less
   ```

3. Click **Install style**, then refresh YouTube.

That address is also the link to share if you want other people to use your version.

## Changing colors later

1. Edit the file on GitHub again and change the codes.
2. Raise the number on the `@version` line, for example from `1.0.0` to `1.0.1`. Stylus only updates when it goes up.
3. Commit, wait about five minutes, then check for updates in Stylus.

**To try colors quickly:** open your theme in Stylus's own editor and change the codes there. Open YouTube tabs update
once you save. When you're happy, copy your color block into the file on GitHub, or the next update will undo it.

## Getting new features from the original

When YouTube changes, the original theme gets fixes. To bring them into your version:

1. Copy the parts you made, from steps 3 and 4, somewhere safe.
2. Open [the original theme file](https://raw.githubusercontent.com/The-Kaveman12/youtube-catppuccin-consolidated/main/youtube-catppuccin-consolidated.user.less) and copy all of it.
3. Edit the file in your copy, delete everything in it, and paste.
4. Repeat steps 3 and 4 of this guide with your saved parts, and set the `stockBackground` number to `0` again.
5. Raise your `@version` number above the last one you used, and commit.

GitHub also has a **Sync fork** button. It usually can't combine the two versions of this file by itself, and its
**Discard commits** option deletes your changes, so the steps above are safer.

## If something looks wrong

| Problem | Likely cause |
|---|---|
| Stylus shows an error and won't install | A `;`, `{` or `}` went missing, or a color code isn't `#` plus six characters. Compare with the example above. |
| The colors didn't change | The original theme is still on, or the color block isn't below the `@import` line. |
| The background is still black | The `stockBackground` number is still `1`. If it was `1` when you installed, also turn that option off in the theme's settings in Stylus. |
| Your colors went back to the original | `@updateURL` still points to the original project. Fix step 3 and install your version again. |
| Your change isn't showing up | The `@version` number didn't go up, or GitHub needs a few more minutes. |

If you're stuck, undo is easy: on GitHub, open the file and click **History** to see and copy any earlier version.

## Sharing your version

You're free to share it. The project uses the MIT License, which asks that you keep the `LICENSE` file, so leave it in
your copy. Please also keep the credits in the README, since the theme builds on work by the Catppuccin team and the
tabs are by CY Fung.
