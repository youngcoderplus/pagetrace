import {
  detectHeadings,
  extractBookmarks,
  organizeHighlights
} from "./topic-organizer.js";

import {
  extractPageLines,
  extractTocEntries,
  matchTocToDocument
} from "./toc-extractor.js";

import * as pdfjsLib from "pdfjs-dist/build/pdf.mjs";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

function insideRectangle(x, y, rectangle) {
  const [x1, y1, x2, y2] = rectangle;

  return (
    x >= Math.min(x1, x2) &&
    x <= Math.max(x1, x2) &&
    y >= Math.min(y1, y2) &&
    y <= Math.max(y1, y2)
  );
}

function getHighlightRectangles(annotation) {
  const quads = annotation.quadPoints;

  if (!Array.isArray(quads) || quads.length === 0) {
    return annotation.rect ? [annotation.rect] : [];
  }

  const rectangles = [];

  // PDF.js may return quadrilateral points as objects.
  for (const quad of quads) {
    if (!Array.isArray(quad)) continue;

    const points = quad.map((point) => {
      if (Array.isArray(point)) {
        return { x: point[0], y: point[1] };
      }

      return point;
    });

    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);

    if (
      xs.length &&
      xs.every(Number.isFinite) &&
      ys.every(Number.isFinite)
    ) {
      rectangles.push([
        Math.min(...xs),
        Math.min(...ys),
        Math.max(...xs),
        Math.max(...ys)
      ]);
    }
  }

  return rectangles.length
    ? rectangles
    : annotation.rect
      ? [annotation.rect]
      : [];
}

function extractTextFromHighlight(textItems, rectangles) {
  const selected = [];

  for (const item of textItems) {
    if (!item.str || !item.transform) continue;

    const text = item.str;
    const [a, b, , , x, y] = item.transform;

    const estimatedWidth =
      item.width || Math.abs(a) * text.length;

    let extracted = "";

    for (let index = 0; index < text.length; index++) {
      const fraction = (index + 0.5) / text.length;

      const charX = x + estimatedWidth * fraction;
      const charY = y;

      const matched = rectangles.some((rectangle) =>
        insideRectangle(charX, charY, rectangle)
      );

      if (matched) {
        extracted += text[index];
      }
    }

    if (extracted.trim()) {
      selected.push(extracted.trim());
    }
  }

  return selected.join(" ").replace(/\s+/g, " ").trim();
}

export async function extractHighlights(file, onProgress = () => {}) {
  const buffer = await file.arrayBuffer();

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer)
  });

  const pdf = await loadingTask.promise;
  const highlights = [];
  const detectedHeadings = [];
  const allPageLines = [];

  const bookmarks = await extractBookmarks(pdf);

  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);

      const annotations = await page.getAnnotations();
      const textContent = await page.getTextContent();

      allPageLines[pageNumber - 1] = extractPageLines(
        textContent.items,
        pageNumber
      );

      // Detect headings from the page text.

      const pageHeadings = detectHeadings(
      textContent.items,
      pageNumber
        );

      detectedHeadings.push(...pageHeadings);

      const highlightAnnotations = annotations.filter(
        (annotation) =>
          annotation.subtype === "Highlight" ||
          annotation.annotationType === 9
      );

      for (const annotation of highlightAnnotations) {
        const rectangles = getHighlightRectangles(annotation);

        const text = extractTextFromHighlight(
          textContent.items,
          rectangles
        );

        highlights.push({
          id: `${pageNumber}-${annotation.id}`,
          page: pageNumber,
          text,
          color: annotation.color || null,
          comment: annotation.contents || "",
          status: text ? "extracted" : "needs-review"
        });
      }

      onProgress({
        current: pageNumber,
        total: pdf.numPages
      });
    }

            // Prefer existing PDF bookmarks because
        // they represent explicit document structure.

        // Extract possible table-of-contents entries.

        const tocEntries = extractTocEntries(allPageLines);

        // Match TOC titles to their actual PDF pages.

        const tocHeadings = matchTocToDocument(
          tocEntries,
          allPageLines
        );

        // Choose the strongest available structure.

        let headings;
        let headingSource;

        if (bookmarks.length) {
          headings = bookmarks;
          headingSource = "PDF bookmarks";

        } else if (tocHeadings.length) {
          headings = tocHeadings;
          headingSource = "Table of Contents";

        } else {
          headings = detectedHeadings;
          headingSource = "Detected headings";
        }

        console.log("TOC ENTRIES:", tocEntries);
        console.log("MATCHED TOC HEADINGS:", tocHeadings);
        console.log("HEADING SOURCE:", headingSource);

        // Assign each highlight to its chapter and topic.

        const organizedHighlights = organizeHighlights(
        highlights,
        headings
        );

        return {
          filename: file.name,
          totalPages: pdf.numPages,
          totalHighlights: organizedHighlights.length,

          totalHeadings: headings.length,

          headingSource,

          tocEntries,

          headings,

          highlights: organizedHighlights
        };

  } finally {
    await loadingTask.destroy();
  }
}