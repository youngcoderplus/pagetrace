import {
  PDFDocument,
  StandardFonts,
  rgb
} from "pdf-lib";

export async function downloadHighlightsPDF(result) {
  if (!result?.highlights?.length) {
    throw new Error("No highlights available.");
  }

  function normalizePdfText(value) {
    return Array.from(String(value ?? "")
      .normalize("NFKC")
      .replace(/\u00a0/g, " ")
      .replace(/[‘’‚]/g, "'")
      .replace(/[“”„]/g, '"')
      .replace(/[–—]/g, "-")
      .replace(/…/g, "..."))
      .map((character) => {
        const code = character.codePointAt(0);
        return code === 0x9 ||
          (code >= 32 && code <= 126) ||
          (code >= 160 && code <= 255)
          ? character
          : "?";
      })
      .join("")
      .replace(/\s+/g, " ")
      .trim();
  }

  const pdf = await PDFDocument.create();

  const font = await pdf.embedFont(
    StandardFonts.Helvetica
  );

  const boldFont = await pdf.embedFont(
    StandardFonts.HelveticaBold
  );

  const pageWidth = 595;
  const pageHeight = 842;

  const margin = 50;
  const maxWidth = pageWidth - margin * 2;

  let page;
  let y;

  function addPage() {
    page = pdf.addPage([pageWidth, pageHeight]);
    y = pageHeight - margin;
  }

  function ensureSpace(height = 25) {
    if (y - height < margin) {
      addPage();
    }
  }

  function drawLine(text, size = 11, isBold = false) {
    const printableText = normalizePdfText(text);
    if (!printableText) return;

    ensureSpace(size + 8);

    page.drawText(printableText, {
      x: margin,
      y,
      size,
      font: isBold ? boldFont : font,
      color: rgb(0.15, 0.2, 0.3)
    });

    y -= size + 8;
  }

  function wrapText(text, size = 11) {
    const normalizedText = normalizePdfText(text);
    const words = normalizedText.split(/\s+/).filter(Boolean);
    const lines = [];

    let line = "";

    for (const word of words) {
      const testLine = line
        ? `${line} ${word}`
        : word;

      if (font.widthOfTextAtSize(testLine, size) <= maxWidth) {
        line = testLine;
      } else {
        if (line) {
          lines.push(line);
        }

        // Split unusually long words.
        line = "";

        for (const character of word) {
          const candidate = line + character;

          if (
            line &&
            font.widthOfTextAtSize(candidate, size) > maxWidth
          ) {
            lines.push(line);
            line = character;
          } else {
            line = candidate;
          }
        }
      }
    }

    if (line) {
      lines.push(line);
    }

    return lines;
  }

  addPage();

  drawLine("MY BOOK HIGHLIGHTS", 20, true);

  // The document title is passed through this renderer too.
  for (const line of wrapText(result.filename, 12)) {
    drawLine(line, 12);
  }

  y -= 15;

  let currentChapter = null;
  let currentSubtopic = null;

  for (const highlight of result.highlights) {
    const text = highlight.text?.trim();

    if (!text) continue;
    
    if (highlight.chapter !== currentChapter) {

        currentChapter = highlight.chapter;
        currentSubtopic = null;

        ensureSpace(50);
        y -= 10;

        for (const line of wrapText(currentChapter, 14)) {
            drawLine(line, 14, true);
        }

        y -= 10;
        }

        if (highlight.subtopic !== currentSubtopic) {

        currentSubtopic = highlight.subtopic;

        ensureSpace(35);

        for (const line of wrapText(currentSubtopic, 12)) {
            drawLine(line, 12, true);
        }

        y -= 5;
        }

    ensureSpace(45);

    drawLine(`Page ${highlight.page}`, 12, true);

    const lines = wrapText(text);

    for (const line of lines) {
      drawLine(line);
    }

    y -= 15;
  }

  const pdfBytes = await pdf.save();

  const blob = new Blob(
    [pdfBytes.buffer.slice(
      pdfBytes.byteOffset,
      pdfBytes.byteOffset + pdfBytes.byteLength
    )],
    { type: "application/pdf" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  const baseFilename = normalizePdfText(result.filename)
    .replace(/\.pdf$/i, "")
    .replace(/[<>:"/\\|?*]/g, "_")
    .trim();
  link.download = `${baseFilename || "my-book"}-highlights.pdf`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}