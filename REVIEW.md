# QPDF.Tools — technical review and roadmap

Reviewed against the "Stage 1 – Floating Controls" package. Code read: `visual.js` (about 1,300 lines), `object-editor.js`, `existing-text.js`, `work-layout.js`, the CSS, the launcher and the QA notes.

## What is solid
- Browser-only design (pdf-lib to write, pdf.js to render). Files never leave the device, and everything needed is bundled, so it works offline.
- Page tools (merge, split, extract, rotate, delete, blank) are clean and well tested. Undo, Redo, Reset, exit guards and source-colour badges are better than most free tools.
- Objects are kept as data until save, so Undo and Redo are simple and reliable.

## Findings (most important first)
1. **Existing-text editing was too narrow.** The original engine only worked on plain horizontal text in unsubset standard fonts, and rejected any replacement that was wider than the original. Most real PDFs (Word, ERP, CAD exports) use embedded subset fonts, so the tool usually offered nothing. *Changed:* it now reads text with pdf.js, so any selectable text can be edited (cover and replace, as you chose).
2. **Cover and replace leaves the old text in the file.** Search and copy still find it (confirmed in testing). Fine for quotations and typos; wrong for anything confidential. Real removal needs either page flattening to an image (loses text) or rewriting content streams. Both are on the roadmap below.
3. **No non-Latin text.** Only the 14 standard PDF fonts are used, which cannot encode Arabic. For an Abu Dhabi business this is the biggest functional gap. It needs fontkit plus a bundled Arabic font and text shaping (RTL, letter joining). Not possible in this build because packages could not be installed.
4. **Edit objects are flattened on save.** Reopening the saved PDF does not bring the objects back as editable, so a session cannot be resumed. A "save project" file or embedded metadata would fix this.
5. **Rebuilt PDFs lose structure.** Bookmarks, links, form fields, tags and attachments can be dropped when pages are copied, and digital signatures break. Encrypted PDFs are rejected. A warning on open and a "keep original structure" path for single-file edits would help.
6. **Performance.** Every object change re-renders a full one-page PDF for the thumbnail. Fine for a few pages, slow for scans. A cached page render plus a drawn overlay would avoid this. The whole job lives in memory with no autosave, so a crash or tab close loses it.
7. **Rotated pages.** Sideways text (after rotating in Organize) is not editable.
8. **Hardening.** Add a Content-Security-Policy and a strict `X-Frame-Options` when it is hosted. The launcher already limits paths and sets `nosniff`.
9. **Coverage.** Only Chromium-based browsers were tested. Firefox, Safari and touch dragging remain unchecked.

## What changed in this revision
- **Edit PDF:** Edit Text on any line; multi-line Add Text with an in-place editor; drag-to-draw Highlight, Whiteout, Rectangle, Ellipse, Line and Arrow; fill/outline and opacity; grouped icon toolbar that collapses labels instead of clipping; sectioned Properties panel; on-canvas guides kept.
- **Themes:** two selectable themes (Teal & Navy, Forest & Terracotta) from a header menu, remembered per browser, with matching logo, favicon and every colour driven by tokens in `assets/themes.css`.
- **Template:** new home page (hero, grouped tool cards with icons, trust badges, how-it-works), consistent header on every tool, cleaner phone layout.
- **Fixed:** toolbar clipping at laptop widths, Edit header overflow on phones.
- **Logos:** redrawn as SVG from your two images (the originals were screenshots). They are close, not exact; send the source files if you have them and I will swap them in.

## Roadmap
1. Arabic and extra fonts (fontkit plus Noto fonts, RTL shaping).
2. True text removal and a Redact tool (flatten or rewrite content streams).
3. Save and resume editable projects.
4. Form filling, page numbers, watermark, header and footer.
5. Compress, protect and unlock PDF.
6. OCR for scans (tesseract.js, fully local).
7. Installable offline app, then optional hosting with the CSP above.
