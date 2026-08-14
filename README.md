# Photo Border Tool (web)

Mobile-friendly GitHub Pages port of the desktop **Photo Border Tool**. Upload a JPEG, read date / camera EXIF, paint a professional border, and download `<name>_framed.jpg`. Everything runs in the browser.

Live (after Pages is enabled): **https://jmm5101.github.io/photo-border-tool/**

## Files

| File | Role |
|------|------|
| `index.html` | Entire app (HTML + CSS + JS) |
| `logo.svg` | App icon / favicon (tree in the tool’s blue frame) |
| `GROK_BUILD_PROMPT.md` | Paste-ready prompt for future Grok Build edits |
| `.nojekyll` | Tells GitHub Pages not to run Jekyll |

## Use it

1. Open `index.html` locally, or the GitHub Pages URL.
2. Upload a photo (JPEG preferred — that is where EXIF lives).
3. Adjust border color and width. Edit date, filename, camera, or **credit**.
4. Download the framed JPEG.

The credit / `@DIGITALAMMONIUM` label is a normal field. It defaults to `@DIGITALAMMONIUM` the first time, then remembers whatever you last typed on that phone or computer.

Open **User guide** in the app for the full walkthrough. The same page includes a **Copy update prompt** button.

## Fonts (no PennDOT Vertical)

`PENNDOT_VERTICAL` cannot be redistributed as a webfont on GitHub Pages (CADD standard face, no open web license). Apple’s Avenir Next Condensed (used only for `|` on the desktop app) is also proprietary.

The web app uses SIL OFL Google Fonts that read like engineering-plan lettering:

- **Barlow Condensed** — default; tight plan-note look
- **Overpass** — open Highway Gothic / US highway
- **IBM Plex Sans Condensed** — technical sheets
- **Oswald** — condensed gothic title block
- **Titillium Web** — CAD / engineering UI

## Deploy to GitHub Pages

From this folder:

```bash
cd ~/grok-projects/photo-border-web
git init
git add index.html logo.svg README.md GROK_BUILD_PROMPT.md .nojekyll .github
git commit -m "Photo Border Tool web app"
# if the remote already exists:
git remote add origin https://github.com/jmm5101/photo-border-tool.git
git branch -M main
git push -u origin main
```

Then on GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → main / (root)**.

Wait a minute, then open `https://jmm5101.github.io/photo-border-tool/`.

## Privacy

Photos and EXIF never leave the device. Preferences (color, width, last credit, font) stay in `localStorage` on that browser.

## Original desktop app

The Python / Mac app remains at `~/grok-projects/photo-border-tool`. This folder is the static web port only.
