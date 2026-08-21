(function () {
  "use strict";

  const DEFAULT_BRAND = "@DIGITALAMMONIUM";
  const DEFAULT_BORDER = 2.5;
  const FONT_TO_BORDER_RATIO = 3;
  const JPEG_QUALITY = 0.95;
  const OUTPUT_SUFFIX = "_framed.jpg";
  const STORAGE_KEY = "photo-border-tool-web-v1";
  const BLUE = [0, 49, 83];
  const BORDER_COLORS = {
    black: [0, 0, 0],
    white: [255, 255, 255],
    blue: BLUE
  };
  const TEXT_COLORS = {
    black: [255, 255, 255],
    white: [0, 0, 0],
    blue: [255, 255, 255]
  };
  const PREVIEW_MAX = 1600;
  const EXPORT_MAX = 8192;

  let UPDATE_PROMPT = "";

  const $ = (id) => document.getElementById(id);
  const fileInput = $("file");
  const drop = $("drop");
  const fileLabel = $("fileLabel");
  const borderEl = $("border");
  const borderOut = $("borderOut");
  const brandEl = $("brand");
  const dateEl = $("dateStr");
  const nameEl = $("nameStr");
  const cameraEl = $("cameraStr");
  const fontEl = $("fontFamily");
  const customPanel = $("customPanel");
  const rgbR = $("rgbR");
  const rgbG = $("rgbG");
  const rgbB = $("rgbB");
  const rgbHex = $("rgbHex");
  const rgbColor = $("rgbColor");
  const swatchLg = $("swatchLg");
  const dropperCanvas = $("dropperCanvas");
  const dropperHint = $("dropperHint");
  const preview = $("preview");
  const previewEmpty = $("previewEmpty");
  const chips = $("chips");
  const toast = $("toast");
  const downloadDesk = $("downloadDesk");
  const downloadMob = $("downloadMob");
  const shareDesk = $("shareDesk");
  const shareMob = $("shareMob");
  const updatePromptEl = $("updatePrompt");

  fetch("GROK_BUILD_PROMPT.md")
    .then((r) => r.ok ? r.text() : "")
    .then((text) => {
      UPDATE_PROMPT = (text || "").trim();
      if (!UPDATE_PROMPT) UPDATE_PROMPT = "See GROK_BUILD_PROMPT.md in the project folder.";
      updatePromptEl.textContent = UPDATE_PROMPT;
    })
    .catch(() => {
      UPDATE_PROMPT = "See GROK_BUILD_PROMPT.md in the project folder.";
      updatePromptEl.textContent = UPDATE_PROMPT;
    });

  const state = { file: null, source: null, photoW: 0, photoH: 0, exif: {}, rawName: "", previewTimer: 0 };

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
  }

  function savePrefs() {
    const prefs = {
      color: selectedColor(),
      border: Number(borderEl.value),
      customRgb: rgbFromInputs(),
      brand: (brandEl.value || "").trim(),
      font: fontEl.value
    };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs)); } catch (e) {}
  }

  function applyPrefs() {
    const p = loadPrefs();
    const color = p.color && (BORDER_COLORS[p.color] || p.color === "custom") ? p.color : "black";
    const radio = document.querySelector('input[name="color"][value="' + color + '"]');
    if (radio) radio.checked = true;
    const b = Number(p.border);
    borderEl.value = Number.isFinite(b) && b > 0 ? String(b) : String(DEFAULT_BORDER);
    borderOut.textContent = Number(borderEl.value) + "%";
    const rgb = Array.isArray(p.customRgb) && p.customRgb.length === 3 ? p.customRgb : BLUE.slice();
    setRgb(rgb[0], rgb[1], rgb[2], false);
    brandEl.value = (typeof p.brand === "string" && p.brand.trim()) ? p.brand.trim() : "";
    if (p.font && [...fontEl.options].some((o) => o.value === p.font)) fontEl.value = p.font;
    toggleCustom();
  }

  function selectedColor() {
    const el = document.querySelector('input[name="color"]:checked');
    return el ? el.value : "black";
  }

  function clampByte(n) {
    n = Number(n);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(255, Math.round(n)));
  }

  function rgbFromInputs() {
    return [clampByte(rgbR.value), clampByte(rgbG.value), clampByte(rgbB.value)];
  }

  function toHex(r, g, b) {
    return "#" + [r, g, b].map((v) => clampByte(v).toString(16).padStart(2, "0")).join("");
  }

  function setRgb(r, g, b, persist) {
    r = clampByte(r); g = clampByte(g); b = clampByte(b);
    rgbR.value = r; rgbG.value = g; rgbB.value = b;
    const hex = toHex(r, g, b);
    rgbHex.value = hex;
    rgbColor.value = hex;
    swatchLg.style.background = hex;
    if (persist !== false) savePrefs();
    schedulePreview();
  }

  function autoTextColor(fill) {
    const luma = (0.2126 * fill[0] + 0.7152 * fill[1] + 0.0722 * fill[2]) / 255;
    return luma > 0.55 ? [0, 0, 0] : [255, 255, 255];
  }

  function resolveColors() {
    const name = selectedColor();
    if (name === "custom") {
      const fill = rgbFromInputs();
      return { fill, text: autoTextColor(fill) };
    }
    return { fill: BORDER_COLORS[name] || [0, 0, 0], text: TEXT_COLORS[name] || [255, 255, 255] };
  }

  function toggleCustom() {
    customPanel.classList.toggle("open", selectedColor() === "custom");
  }

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  function borderThickness(w, h, pct) {
    return Math.max(1, Math.round(Math.min(w, h) * pct / 100));
  }

  function cleanFilenameStem(stem) {
    let name = String(stem || "");
    const patterns = [
      /[\s._-]*copy(?:[\s._-]*\d+)?\b/ig,
      /\s*\(\d+\)/g,
      /[\s._-]*v\d+\b/ig
    ];
    let changed = true;
    while (changed) {
      const prev = name;
      for (const pat of patterns) name = name.replace(pat, "");
      name = name.replace(/[\s._-]+$/g, "").replace(/^[\s._-]+/g, "");
      name = name.replace(/\s+/g, " ").trim();
      changed = name !== prev;
    }
    return name || String(stem || "photo");
  }

  function stemFromFilename(filename) {
    var name = String(filename || "photo");
    var dot = name.lastIndexOf(".");
    if (dot > 0) name = name.slice(0, dot);
    return name;
  }

  function formatDatetime(raw) {
    if (raw == null) return "";
    var s = String(raw).split("\0").join("").trim();
    if (!s) return "";
    var norm = s.replace(/T/g, " ");
    var datePart = "";
    var timePart = "";
    var sp = norm.indexOf(" ");
    if (sp >= 0) {
      datePart = norm.slice(0, sp);
      timePart = norm.slice(sp + 1);
    } else {
      datePart = norm;
    }
    var dp = datePart.replace(/-/g, ":").split(":");
    if (dp.length < 3) return "";
    var y = dp[0], mo = dp[1], d = dp[2];
    if (y.length !== 4 || mo.length !== 2 || d.length !== 2) return "";
    var hh = "00", mm = "00";
    if (timePart) {
      var tp = timePart.split(":");
      if (tp.length >= 2) {
        hh = tp[0];
        mm = tp[1];
      }
    }
    if (hh.length === 1) hh = "0" + hh;
    if (mm.length === 1) mm = "0" + mm;
    return y + "." + mo + "." + d + "." + hh + "." + mm;
  }

  function asFloat(value) {
    if (value == null) return null;
    if (typeof value === "number") return value;
    if (typeof value === "object" && "n" in value && "d" in value) {
      if (!value.d) return null;
      return value.n / value.d;
    }
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  function limitDenominator(sec, maxDen) {
    if (sec <= 0) return { n: 0, d: 1 };
    let a0 = 0, a1 = 1, b0 = 1, b1 = 0;
    let x = sec;
    for (let i = 0; i < 24; i++) {
      const a = Math.floor(x);
      const n = a * a1 + a0;
      const d = a * b1 + b0;
      if (d > maxDen) break;
      a0 = a1; a1 = n; b0 = b1; b1 = d;
      const frac = x - a;
      if (frac < 1e-12) break;
      x = 1 / frac;
    }
    return { n: a1, d: Math.max(1, b1) };
  }

  function formatExposure(value) {
    const sec = asFloat(value);
    if (sec == null || sec <= 0) return "";
    if (sec < 1) {
      const frac = limitDenominator(sec, 8000);
      if (frac.n === 1) return "1/" + frac.d;
      return "1/" + Math.max(1, Math.round(1 / sec));
    }
    if (sec === Math.floor(sec)) return String(Math.floor(sec)) + "s";
    return sec.toFixed(1) + "s";
  }

  function formatFNumber(value) {
    const f = asFloat(value);
    if (f == null || f <= 0) return "";
    let text = f.toFixed(1).replace(/0+$/, "").replace(/\.$/, "");
    return "f/" + text;
  }

  function formatIso(value) {
    if (value == null) return "";
    if (Array.isArray(value)) value = value[0];
    if (typeof value === "object" && value && "n" in value) value = asFloat(value);
    const iso = parseInt(value, 10);
    if (!Number.isFinite(iso) || iso <= 0) return "";
    return "ISO " + iso;
  }

  function formatFocal(value) {
    const mm = asFloat(value);
    if (mm == null || mm <= 0) return "";
    if (Math.abs(mm - Math.round(mm)) < 0.05) return Math.round(mm) + "mm";
    return mm.toFixed(1) + "mm";
  }

  function cleanExifStr(v) {
    if (v == null) return "";
    return String(v).replace(/\0/g, "").trim();
  }

  function buildCameraLine(exif) {
    const parts = [];
    const camera = cleanExifStr(exif.Model) || cleanExifStr(exif.Make);
    if (camera) parts.push(camera);
    const exp = formatExposure(exif.ExposureTime);
    if (exp) parts.push(exp);
    const fnum = formatFNumber(exif.FNumber);
    if (fnum) parts.push(fnum);
    const iso = formatIso(exif.PhotographicSensitivity || exif.ISOSpeedRatings || exif.ISOSpeed);
    if (iso) parts.push(iso);
    const focal = formatFocal(exif.FocalLength);
    if (focal) parts.push(focal);
    const lens = cleanExifStr(exif.LensModel) || cleanExifStr(exif.LensMake);
    if (lens) parts.push(lens);
    return parts.join(" | ");
  }

  function readAscii(view, offset, length) {
    let s = "";
    const end = Math.min(view.byteLength, offset + length);
    for (let i = offset; i < end; i++) {
      const c = view.getUint8(i);
      if (c === 0) break;
      s += String.fromCharCode(c);
    }
    return s;
  }

  function readIFD(view, tiffStart, ifdOffset, le) {
    const tags = {};
    if (ifdOffset < 0 || ifdOffset + 2 > view.byteLength) return tags;
    const count = view.getUint16(ifdOffset, le);
    for (let i = 0; i < count; i++) {
      const entry = ifdOffset + 2 + i * 12;
      if (entry + 12 > view.byteLength) break;
      const tag = view.getUint16(entry, le);
      const type = view.getUint16(entry + 2, le);
      const num = view.getUint32(entry + 4, le);
      const typeSize = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 }[type] || 1;
      const byteLen = typeSize * num;
      let valueOffset = entry + 8;
      if (byteLen > 4) valueOffset = tiffStart + view.getUint32(entry + 8, le);
      if (valueOffset < 0 || valueOffset + byteLen > view.byteLength) continue;
      let value;
      if (type === 2) value = readAscii(view, valueOffset, byteLen);
      else if (type === 3) value = num === 1 ? view.getUint16(valueOffset, le) : Array.from({ length: num }, (_, k) => view.getUint16(valueOffset + k * 2, le));
      else if (type === 4) value = num === 1 ? view.getUint32(valueOffset, le) : Array.from({ length: num }, (_, k) => view.getUint32(valueOffset + k * 4, le));
      else if (type === 5) {
        const rats = [];
        for (let k = 0; k < num; k++) rats.push({ n: view.getUint32(valueOffset + k * 8, le), d: view.getUint32(valueOffset + k * 8 + 4, le) });
        value = num === 1 ? rats[0] : rats;
      } else if (type === 10) {
        const rats = [];
        for (let k = 0; k < num; k++) rats.push({ n: view.getInt32(valueOffset + k * 8, le), d: view.getInt32(valueOffset + k * 8 + 4, le) });
        value = num === 1 ? rats[0] : rats;
      } else if (type === 1 || type === 7) value = num === 1 ? view.getUint8(valueOffset) : Array.from({ length: Math.min(num, 64) }, (_, k) => view.getUint8(valueOffset + k));
      else continue;
      const names = {
        0x010F: "Make", 0x0110: "Model", 0x0112: "Orientation", 0x0132: "DateTime",
        0x829A: "ExposureTime", 0x829D: "FNumber", 0x8769: "ExifOffset",
        0x8827: "ISOSpeedRatings", 0x8822: "ExposureProgram",
        0x9003: "DateTimeOriginal", 0x9004: "DateTimeDigitized", 0x920A: "FocalLength",
        0xA433: "LensMake", 0xA434: "LensModel", 0xA405: "FocalLengthIn35mmFilm", 0x8833: "ISOSpeed"
      };
      const name = names[tag];
      if (name) tags[name] = value;
      if (tag === 0x8827) tags.PhotographicSensitivity = value;
    }
    return tags;
  }

  function parseJpegExif(buffer) {
    const view = new DataView(buffer);
    if (view.byteLength < 4 || view.getUint16(0) !== 0xFFD8) return {};
    let offset = 2;
    while (offset + 4 < view.byteLength) {
      if (view.getUint8(offset) !== 0xFF) break;
      const marker = view.getUint8(offset + 1);
      if (marker === 0xDA || marker === 0xD9) break;
      const size = view.getUint16(offset + 2);
      if (size < 2) break;
      if (marker === 0xE1) {
        const start = offset + 4;
        if (start + 6 <= view.byteLength && readAscii(view, start, 4) === "Exif") {
          const tiffStart = start + 6;
          const endian = view.getUint16(tiffStart);
          const le = endian === 0x4949;
          if (endian !== 0x4949 && endian !== 0x4D4D) return {};
          if (view.getUint16(tiffStart + 2, le) !== 42) return {};
          const ifd0 = tiffStart + view.getUint32(tiffStart + 4, le);
          const tags = readIFD(view, tiffStart, ifd0, le);
          if (tags.ExifOffset) Object.assign(tags, readIFD(view, tiffStart, tiffStart + Number(tags.ExifOffset), le));
          return tags;
        }
      }
      offset += 2 + size;
    }
    return {};
  }

  function loadImageFromUrl(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Could not decode that image."));
      img.src = url;
    });
  }

  function applyOrientation(img, orientation) {
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const o = Number(orientation) || 1;
    if (o === 5 || o === 6 || o === 7 || o === 8) { canvas.width = h; canvas.height = w; }
    else { canvas.width = w; canvas.height = h; }
    switch (o) {
      case 2: ctx.translate(w, 0); ctx.scale(-1, 1); break;
      case 3: ctx.translate(w, h); ctx.rotate(Math.PI); break;
      case 4: ctx.translate(0, h); ctx.scale(1, -1); break;
      case 5: ctx.rotate(0.5 * Math.PI); ctx.scale(1, -1); break;
      case 6: ctx.rotate(0.5 * Math.PI); ctx.translate(0, -h); break;
      case 7: ctx.rotate(0.5 * Math.PI); ctx.translate(w, -h); ctx.scale(-1, 1); break;
      case 8: ctx.rotate(-0.5 * Math.PI); ctx.translate(-w, 0); break;
      default: break;
    }
    ctx.drawImage(img, 0, 0);
    return canvas;
  }

  function fontCss(size) {
    return "600 " + Math.max(1, Math.round(size)) + "px \"" + fontEl.value + "\", \"Arial Narrow\", sans-serif";
  }

  function measureText(ctx, text, size) {
    ctx.font = fontCss(size);
    const m = ctx.measureText(text || "");
    const w = m.width;
    const ascent = m.actualBoundingBoxAscent || size * 0.8;
    const descent = m.actualBoundingBoxDescent || size * 0.2;
    return { w, h: ascent + descent, ascent, descent };
  }

  const TEXT_SSAA = 2;

  function renderHorizontalText(text, size, color) {
    const ss = TEXT_SSAA;
    const drawSize = Math.max(1, Math.round(size) * ss);
    const probe = document.createElement("canvas").getContext("2d");
    const m = measureText(probe, text, drawSize);
    const pad = Math.max(2, ss);
    const hi = document.createElement("canvas");
    hi.width = Math.max(1, Math.ceil(m.w) + pad * 2);
    hi.height = Math.max(1, Math.ceil(m.h) + pad * 2);
    const hctx = hi.getContext("2d");
    hctx.font = fontCss(drawSize);
    hctx.fillStyle = "rgb(" + color[0] + "," + color[1] + "," + color[2] + ")";
    hctx.textBaseline = "alphabetic";
    hctx.textAlign = "left";
    hctx.fillText(text, pad, Math.round(pad + m.ascent));
    const out = document.createElement("canvas");
    out.width = Math.max(1, Math.round(hi.width / ss));
    out.height = Math.max(1, Math.round(hi.height / ss));
    const octx = out.getContext("2d");
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = "high";
    octx.drawImage(hi, 0, 0, out.width, out.height);
    return out;
  }

  function rotate90CCW(src) {
    const dst = document.createElement("canvas");
    dst.width = src.height;
    dst.height = src.width;
    const ctx = dst.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.translate(0, src.width);
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(src, 0, 0);
    return dst;
  }

  function drawFramed(target, photo, photoW, photoH, opts) {
    const t = borderThickness(photoW, photoH, opts.borderPct);
    const pageW = photoW + 2 * t;
    const pageH = photoH + 2 * t;
    target.width = pageW;
    target.height = pageH;
    const ctx = target.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "rgb(" + opts.fill[0] + "," + opts.fill[1] + "," + opts.fill[2] + ")";
    ctx.fillRect(0, 0, pageW, pageH);
    ctx.drawImage(photo, 0, 0, photoW, photoH, t, t, photoW, photoH);
    const size = Math.max(1, Math.round(t / FONT_TO_BORDER_RATIO));
    const pad = Math.max(2, Math.floor(t / 8));
    const color = opts.text;
    if (opts.brand) {
      const brandImg = renderHorizontalText(opts.brand, size, color);
      const bx = Math.round(pageW - pad - brandImg.width);
      const by = Math.round(t + photoH + Math.floor((t - brandImg.height) / 2));
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(brandImg, bx, by);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
    }
    const leftMid = Math.floor(t / 2);
    const rightMid = t + photoW + Math.floor(t / 2);
    function placeVertical(text, midX, topY) {
      if (!text) return;
      const layer = renderHorizontalText(text, size, color);
      const rotated = rotate90CCW(layer);
      let x = Math.round(midX - Math.floor(rotated.width / 2));
      let y = Math.round(topY);
      x = Math.max(0, Math.min(x, pageW - rotated.width));
      y = Math.max(0, Math.min(y, pageH - rotated.height));
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(rotated, x, y);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
    }
    if (opts.date) placeVertical(opts.date, leftMid, t + pad);
    if (opts.name) {
      const nameLayer = renderHorizontalText(opts.name, size, color);
      const nameRot = rotate90CCW(nameLayer);
      let x = Math.round(leftMid - Math.floor(nameRot.width / 2));
      let y = Math.round(t + photoH - pad - nameRot.height);
      x = Math.max(0, Math.min(x, pageW - nameRot.width));
      y = Math.max(0, Math.min(y, pageH - nameRot.height));
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(nameRot, x, y);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
    }
    if (opts.camera) {
      const maxRun = Math.max(8, photoH - 2 * pad);
      let display = opts.camera;
      const probe = document.createElement("canvas").getContext("2d");
      while (measureText(probe, display, size).w > maxRun && display.length > 4) {
        display = display.slice(0, Math.max(1, display.length - 4)).replace(/[ |]+$/g, "") + "\u2026";
      }
      placeVertical(display, rightMid, t + pad);
    }
    return { pageW, pageH, t, size };
  }

  function currentOpts() {
    const colors = resolveColors();
    return {
      borderPct: Number(borderEl.value) || DEFAULT_BORDER,
      fill: colors.fill,
      text: colors.text,
      brand: (brandEl.value || "").trim(),
      date: (dateEl.value || "").trim(),
      name: (nameEl.value || "").trim(),
      camera: (cameraEl.value || "").trim()
    };
  }

  function fitCanvas(src, maxSide) {
    const w = src.width;
    const h = src.height;
    const scale = Math.min(1, maxSide / Math.max(w, h));
    if (scale >= 1) return { canvas: src, w, h };
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * scale));
    c.height = Math.max(1, Math.round(h * scale));
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(src, 0, 0, c.width, c.height);
    return { canvas: c, w: c.width, h: c.height };
  }

  function schedulePreview() {
    clearTimeout(state.previewTimer);
    state.previewTimer = setTimeout(renderPreview, 40);
  }

  async function renderPreview() {
    if (!state.source) return;
    await document.fonts.ready;
    const fit = fitCanvas(state.source, PREVIEW_MAX);
    const info = drawFramed(preview, fit.canvas, fit.w, fit.h, currentOpts());
    preview.hidden = false;
    previewEmpty.hidden = true;
    downloadDesk.disabled = false;
    downloadMob.disabled = false;
    if (shareDesk) shareDesk.disabled = false;
    if (shareMob) shareMob.disabled = false;
    const colors = resolveColors();
    chips.innerHTML =
      chip("Border " + currentOpts().borderPct + "% \u00b7 " + info.t + "px") +
      chip("Type " + Math.round(info.size) + "px") +
      chip("Fill rgb(" + colors.fill.join(", ") + ")") +
      chip(state.exif.DateTimeOriginal || state.exif.DateTime ? "EXIF date" : "No EXIF date", state.exif.DateTimeOriginal || state.exif.DateTime ? "ok" : "warn") +
      chip(state.exif.Model || state.exif.Make ? (state.exif.Model || state.exif.Make) : "No camera tag", state.exif.Model || state.exif.Make ? "ok" : "warn");
  }

  function chip(text, kind) {
    return '<span class="chip' + (kind ? " " + kind : "") + '">' + escapeHtml(text) + "</span>";
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "\u0026amp;")
      .replace(/</g, "\u0026lt;")
      .replace(/>/g, "\u0026gt;")
      .replace(/"/g, "\u0026quot;")
      .replace(/'/g, "\u0026#39;");
  }

  function paintDropper() {
    if (!state.source) {
      const ctx = dropperCanvas.getContext("2d");
      ctx.clearRect(0, 0, dropperCanvas.width, dropperCanvas.height);
      dropperHint.textContent = "Upload a photo, then tap it to sample a border color.";
      return;
    }
    const maxW = dropperCanvas.parentElement.clientWidth || 420;
    const maxH = 180;
    const scale = Math.min(maxW / state.source.width, maxH / state.source.height, 1);
    const w = Math.max(1, Math.round(state.source.width * scale));
    const h = Math.max(1, Math.round(state.source.height * scale));
    dropperCanvas.width = w;
    dropperCanvas.height = h;
    const ctx = dropperCanvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(state.source, 0, 0, w, h);
    dropperHint.textContent = "Tap the photo to sample a border color (eyedropper).";
  }

  async function handleFile(file) {
    if (!file) return;
    state.file = file;
    fileLabel.textContent = file.name + " \u00b7 " + Math.round(file.size / 1024) + " KB";
    const buf = await file.arrayBuffer();
    state.exif = parseJpegExif(buf);
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImageFromUrl(url);
      const oriented = applyOrientation(img, state.exif.Orientation);
      state.source = oriented;
      state.photoW = oriented.width;
      state.photoH = oriented.height;
    } finally {
      URL.revokeObjectURL(url);
    }
    state.rawName = file.name;
    nameEl.value = cleanFilenameStem(stemFromFilename(file.name));
    dateEl.value = formatDatetime(state.exif.DateTimeOriginal || state.exif.DateTime || state.exif.DateTimeDigitized);
    cameraEl.value = buildCameraLine(state.exif);
    paintDropper();
    await renderPreview();
    savePrefs();
  }

  async function encodeFramed() {
    if (!state.source) return null;
    await document.fonts.ready;
    const fit = fitCanvas(state.source, EXPORT_MAX);
    const canvas = document.createElement("canvas");
    drawFramed(canvas, fit.canvas, fit.w, fit.h, currentOpts());
    const stem = cleanFilenameStem((nameEl.value || "").trim() || stemFromFilename(state.rawName));
    const filename = stem + OUTPUT_SUFFIX;
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
    if (!blob) return null;
    return { blob, filename };
  }

  async function downloadJpeg() {
    const encoded = await encodeFramed();
    if (!encoded) { showToast("Could not encode JPEG"); return; }
    const { blob, filename } = encoded;
    const a = document.createElement("a");
    const href = URL.createObjectURL(blob);
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 2000);
    savePrefs();
    showToast("Saved " + filename);
  }

  async function shareJpeg() {
    const encoded = await encodeFramed();
    if (!encoded) { showToast("Could not encode JPEG"); return; }
    const { blob, filename } = encoded;
    const file = new File([blob], filename, { type: "image/jpeg" });
    const shareData = { files: [file] };
    const canShareFiles = typeof navigator.canShare === "function" && navigator.canShare(shareData);
    if (canShareFiles) {
      try {
        await navigator.share(shareData);
        savePrefs();
        showToast("Shared");
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    await downloadJpeg();
    showToast("Downloaded — open Files or Photos, or attach in X");
  }

  drop.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput.click();
    }
  });
  ["dragenter", "dragover"].forEach((ev) => {
    drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("dragover"); });
  });
  ["dragleave", "drop"].forEach((ev) => {
    drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("dragover"); });
  });
  drop.addEventListener("drop", (e) => {
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) handleFile(f);
  });
  fileInput.addEventListener("change", () => {
    if (fileInput.files && fileInput.files[0]) handleFile(fileInput.files[0]);
  });

  document.querySelectorAll('input[name="color"]').forEach((el) => {
    el.addEventListener("change", () => {
      toggleCustom();
      savePrefs();
      schedulePreview();
      if (selectedColor() === "custom") paintDropper();
    });
  });
  ["input", "change"].forEach((ev) => {
    rgbR.addEventListener(ev, () => setRgb(rgbR.value, rgbG.value, rgbB.value));
    rgbG.addEventListener(ev, () => setRgb(rgbR.value, rgbG.value, rgbB.value));
    rgbB.addEventListener(ev, () => setRgb(rgbR.value, rgbG.value, rgbB.value));
  });
  rgbHex.addEventListener("change", () => {
    let h = (rgbHex.value || "").trim();
    if (h.startsWith("#")) h = h.slice(1);
    if (/^[0-9a-fA-F]{6}$/.test(h)) {
      setRgb(parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16));
    }
  });
  rgbColor.addEventListener("input", () => {
    const h = rgbColor.value;
    if (h && h.length === 7) {
      setRgb(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16));
    }
  });
  dropperCanvas.addEventListener("pointerdown", (ev) => {
    if (!state.source) return;
    const rect = dropperCanvas.getBoundingClientRect();
    const x = Math.floor((ev.clientX - rect.left) * (dropperCanvas.width / rect.width));
    const y = Math.floor((ev.clientY - rect.top) * (dropperCanvas.height / rect.height));
    if (x < 0 || y < 0 || x >= dropperCanvas.width || y >= dropperCanvas.height) return;
    const ctx = dropperCanvas.getContext("2d", { willReadFrequently: true });
    const px = ctx.getImageData(x, y, 1, 1).data;
    setRgb(px[0], px[1], px[2]);
  });

  borderEl.addEventListener("input", () => {
    borderOut.textContent = Number(borderEl.value) + "%";
    schedulePreview();
  });
  borderEl.addEventListener("change", savePrefs);
  [brandEl, dateEl, nameEl, cameraEl, fontEl].forEach((el) => {
    el.addEventListener("input", schedulePreview);
    el.addEventListener("change", savePrefs);
  });
  $("resetBrand").addEventListener("click", () => {
    brandEl.value = DEFAULT_BRAND;
    savePrefs();
    schedulePreview();
  });
  downloadDesk.addEventListener("click", downloadJpeg);
  downloadMob.addEventListener("click", downloadJpeg);
  if (shareDesk) shareDesk.addEventListener("click", shareJpeg);
  if (shareMob) shareMob.addEventListener("click", shareJpeg);
  $("copyPrompt").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(UPDATE_PROMPT);
      showToast("Update prompt copied");
    } catch (e) {
      const range = document.createRange();
      range.selectNodeContents(updatePromptEl);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      showToast("Select the prompt and copy it");
    }
  });

  applyPrefs();
  window.addEventListener("resize", () => {
    if (selectedColor() === "custom") paintDropper();
  });
})();
