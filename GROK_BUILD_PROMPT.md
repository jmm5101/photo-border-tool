# Grok Build reuse prompt — Photo Border Tool (GitHub Pages web app)

Copy everything below the line into a new Grok Build session whenever you want to change the hosted web app. It describes the **current web version**, not the original Python desktop tool.

---

Update the GitHub Pages Photo Border Tool (static HTML/CSS/JS).

PROJECT
Path: photo-border-web/ (sibling of the original Python app at grok-projects/photo-border-tool).
Deploy target: GitHub Pages for user jmm5101, typically https://jmm5101.github.io/photo-border-tool/
Stack: a single index.html (inline CSS + JS), logo.svg, README.md, GROK_BUILD_PROMPT.md. No build step, no backend, no npm.

WHAT THE APP IS
A mobile-first, touch-friendly web port of the desktop Photo Border Tool. Users upload a photo in the browser, get a live framed preview, edit labels, and download a JPEG. All work is client-side. Photos never leave the device.

CORE RENDERING (must stay faithful)
- Expand the canvas outward on all four sides. Never crop the photo.
- Border thickness T = round(min(photoW, photoH) * percent / 100), minimum 1 px.
- Default percent = 5, UI range 0.5–50, step 0.5, slider + numeric readout.
- Named fills: black (0,0,0), white (255,255,255), blue RGB(0, 49, 83) / #003153, plus Custom.
- Named text colors are fixed: white on black/blue, black on white.
- Custom fill uses Rec. 709 luma: luma = (0.2126R + 0.7152G + 0.0722B) / 255; black text if luma > 0.55 else white.
- Custom controls: native color picker, hex #RRGGBB, RGB 0–255 fields (kept in sync), and an eyedropper that samples a pixel from the uploaded photo.
- Apply EXIF orientation (Pillow ImageOps.exif_transpose equivalent) before measuring or drawing.
- Font size is uniform for every label: T / 3. Pad = max(2, floor(T / 8)).
- Labels sit only in the border strips, centered across strip width:
  - Bottom right, horizontal: credit/brand
  - Left top, vertical 90° CCW (reads bottom → top): date
  - Left bottom, vertical 90° CCW: cleaned filename
  - Right top, vertical 90° CCW: camera EXIF line; if wider than photo height − 2*pad, truncate by 4 chars, strip trailing " |", append …
- Date format YYYY.MM.DD.HH.MM from DateTimeOriginal, else DateTime, else DateTimeDigitized.
- Camera line: Model (else Make) | exposure | f-number | ISO | focal length | LensModel (else LensMake), joined with " | ".
  Exposure: sub-second as 1/N (Fraction limit_denominator 8000; if numerator ≠ 1 use 1/round(1/sec)); whole seconds as Ns; else one decimal + s.
  F-number: f/{value} with trailing zeros stripped. ISO: "ISO N". Focal: Nmm or one decimal.
- Filename cleaner (loop until stable): strip copy / copy N; strip (N); strip vN; trim leading/trailing space . _ - ; collapse spaces.
- Export: <cleaned-stem>_framed.jpg, JPEG quality 95, never overwrite the original File.
- Live preview (downscale long side to ~1600 for speed). Download uses full resolution, cap long side at 8192 for browser canvas limits.

CREDIT FIELD (intentional change from the Python app)
- The bottom brand is NOT hard-coded. It is an editable text field.
- Factory default: @DIGITALAMMONIUM
- Persist the last non-empty value the user typed in localStorage and restore it on the next visit (same browser/device). A Reset button restores @DIGITALAMMONIUM.
- Date, filename, and camera are also editable after EXIF/filename autofill so missing metadata can be completed. Empty field = that label is omitted.

FONTS
- Do NOT bundle PENNDOT_VERTICAL.ttf or Avenir Next Condensed. No webfont license for GitHub Pages redistribution.
- Default face: Barlow Condensed (Google Fonts, SIL OFL) — condensed engineering-plan notes.
- Also offered: Overpass (Highway Gothic / US highway), IBM Plex Sans Condensed (technical sheets), Oswald (condensed gothic title block), Titillium Web (CAD/engineering UI).
- Use the selected family for all label text, including the pipe character.
- Wait for document.fonts.ready before measuring/drawing.

UI / UX
- Dark glass look from the original web GUI: #070b10 / #0e1620, accent #5aa2ff, blue #003153, logo.svg hero.
- Mobile-first: 44px+ tap targets, 16px inputs (no iOS zoom), safe-area insets, sticky Download bar on phones, two-column sticky preview from 900px up.
- Upload: tap/click zone + drag-and-drop. Accept JPEG primarily; also PNG/WebP; try HEIC. JPEG EXIF is the reliable metadata source.
- Built-in User guide (collapsible) explaining labels, border math, privacy, font substitution, and this update prompt.
- Persist color, border %, custom RGB, credit, and font in localStorage key photo-border-tool-web-v1.

CONSTRAINTS
- Keep it static for GitHub Pages. Prefer one HTML file. No Python, no server, no paid APIs.
- Preserve the layout, math, EXIF formatting, and filename cleaning above unless the user asks to change them.
- After changes, update the in-app User guide AND the standalone GROK_BUILD_PROMPT.md so the next session stays current.

Please implement: [DESCRIBE THE CHANGE HERE]
