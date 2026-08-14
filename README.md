# Photo Border Tool (web)

Mobile-friendly GitHub Pages port of the desktop **Photo Border Tool**. Upload a JPEG, read date / camera EXIF, paint a professional border, and download `<name>_framed.jpg`. Everything runs in the browser.

Live (after Pages is enabled): **https://jmm5101.github.io/photo-border-tool/**

## Files

| File | Role |
|------|------|
| `index.html` | Page and controls |
| `styles.css` | Mobile-first dark glass UI |
| `app.js` | EXIF, border engine, live preview, download |
| `logo.svg` | App icon / favicon |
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

## Enable GitHub Pages

Repo: https://github.com/jmm5101/photo-border-tool

1. Open **Settings → Pages**
2. Under **Build and deployment → Source**, choose **Deploy from a branch**
3. Branch: **main** / folder: **/ (root)**
4. Save, wait about a minute, then open https://jmm5101.github.io/photo-border-tool/

Or use **GitHub Actions** (workflow at `.github/workflows/pages.yml`). First time: Settings → Pages → Source: **GitHub Actions**.

## Privacy

Photos and EXIF never leave the device. Preferences (color, width, last credit, font) stay in `localStorage` on that browser.

## Original desktop app

The Python / Mac app remains at `~/grok-projects/photo-border-tool`. This folder is the static web port only.
