# PDFQ.Tools – Milestone 1A QA report

**Test date:** 1 December 2026 (Dubai time)  
**Build:** Local revision based on `PDFQ-Tools-UI-Refinements.zip`  
**Test environment:** Chromium-based ChatGPT in-app browser using the static local server at `127.0.0.1`; synthetic PDF fixtures (four-page crop/resize/finish checks and a five-page split workflow), PNG and TXT fixtures.

## Results

| Area | Checks | Result |
|---|---|---|
| Build and catalog | Confirmed the project contains the original 13 tools plus eight additions (21 total), with matching tool pages, homepage links and sitemap URLs. | Pass |
| New tools | Loaded all eight pages and checked their controls, package-relative libraries and local-processing guidance. | Pass |
| Images to PDF | Converted a valid PNG and reopened the output with pdf-lib; the result contained the expected page size. | Pass |
| PDF to JPG / PNG / WebP | Converted a two-page fixture; checked ZIP contents, CRC-32 values, filenames and image signatures. | Pass |
| PDF to Text | Extracted selectable text from both fixture pages; checked page labels and expected text. | Pass |
| Text to PDF | Converted a TXT fixture and reopened the generated PDF. | Pass |
| Crop PDF live workflow | Loaded a four-page PDF, dragged a crop rectangle on the live page, verified the updated physical-size readout, switched to page-by-page mode and navigated pages. Cropped and reopened a four-page result; its result screen preview navigated to page 2. | Pass |
| Resize PDF live workflow | Loaded a four-page PDF, changed the output size, confirmed preview refresh, generated a four-page resized PDF and confirmed its result preview. | Pass |
| Page Numbers and Watermark live previews | Loaded a four-page PDF in both tools, confirmed live preview readiness, changed settings, generated outputs and checked result page navigation. | Pass |
| Split PDF workflow | Used a five-page document. Verified one-output-per-page, every-two-pages ranges (1–2, 3–4), custom cut points, optional filename fields (including a generated `Section Alpha.pdf`) and output previews. | Pass |
| Existing tool regression | Loaded all 13 existing pages without console errors. Exercised Merge, Split, Extract, Rotate, Delete, Add Blank Page, Edit and Organize. | Pass |
| Existing finish-tool regression | Exercised page numbering, watermark, compression, Protect and password-based Unlock; confirmed ready/result screens. | Pass |
| Branding and theme | Confirmed PDFQ branding, favicon path and theme switch; checked dark theme on the crop screen. | Pass |
| Hosting and locality | Confirmed the added previews and workflows use bundled PDF.js/pdf-lib and browser canvas. No upload endpoint, paid API or new host is used. | Pass |

## Known limitations

- Crop permanently removes the excluded area by rendering cropped pages to high-resolution JPEG-backed page images, capped at 300 DPI and 20 million pixels per page. This makes cropped-page text non-selectable and may increase file size or slightly soften fine text. A page left at its full crop is copied without rasterization.
- Tests used small synthetic files in Chromium. Other browsers, mobile touch interaction, large production PDFs, unusual PDF structures and large-file memory behavior were not covered.
- PDF to Text extracts selectable text; it does not perform OCR on scanned pages.
- Text to PDF uses the bundled standard fonts; Arabic, emoji and other unsupported glyph embedding are not included.
- WebP export depends on browser canvas support; unsupported browsers show an error.
- Existing core tools received the listed workflow regressions and page-load checks; this was not a full retest of every existing editing control and edge case.

## Conclusion

The local package is ready for local user testing. The updated crop and split workflows, output page previews, and the earlier Milestone 1A tools are included. No GitHub repository or live website was modified or deployed.