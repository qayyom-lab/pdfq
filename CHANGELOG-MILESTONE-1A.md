# PDFQ.Tools — Milestone 1A changelog

**Date:** 1 December 2026

## Added

- Images to PDF: converts one or more JPG, PNG or WebP images into a PDF, with page size, orientation and margin controls.
- PDF to JPG, PDF to PNG and PDF to WebP: renders selected pages at a chosen scale and bundles the resulting images into a ZIP download.
- PDF to Text: extracts selectable text from all pages or a page range into a UTF-8 `.txt` file.
- Text to PDF: creates a paginated PDF from typed/pasted text or a `.txt` file, with page size, font size and margin settings.
- Crop PDF: applies per-edge crop margins to all pages or a page range.
- Resize PDF: resizes pages to A4, A3, US Letter, US Legal or their original page size, with contain/fill options.
- Eight tool pages with matching instructions, FAQs, metadata, canonical URLs and sitemap entries.
- Homepage groups for Convert and Page size; the existing tools and their routes remain listed.

## Preserved

- All 13 existing tools, their source files, approved PDFQ branding, favicon, theme switch, and the existing image Reset Size behavior.
- Existing output naming behavior. New exports use descriptive names without the retired `qpdf_` prefix.
- Static GitHub Pages deployment model, with PDF.js and pdf-lib loaded from the bundled local assets.

## Notes

- New processing code is isolated in `assets/conversion-tools.js`; the original page-editor and PDF finish-tool implementations were not replaced.
- PDF-to-image ZIP files use uncompressed ZIP entries to avoid an additional dependency; output image data itself is encoded in the selected format.
- OCR, non-Western font embedding, and removal of data hidden outside Crop PDF's visible crop are not included.

## Live Preview and Split PDF refinement

- Crop PDF now has a live page canvas, draggable/resizable crop box, shared or page-by-page setup, page navigation and physical-size readout. Cropped content outside the box is permanently removed from the output; cropped pages are rasterized (up to 300 DPI / 20 MP per page).
- Resize PDF previews the result as page size and fit settings change.
- Page Numbers and Watermark preview the output while settings change.
- PDF result screens include page navigation so users can review all output pages before download.
- Split PDF offers marked cut points, every-N-pages splitting and one-page-per-file splitting. Thumbnails show output/page ranges, with optional per-output filenames.
- Updated crop guidance, README and QA report to describe the new behavior and flattening tradeoff.