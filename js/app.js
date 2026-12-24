import { downloadHighlightsPDF } from "./pdf-exporter.js";
import { extractHighlights } from "./pdf-extractor.js";
import { downloadHighlightsWord } from "./word-exporter.js";

const fileInput = document.getElementById("fileInput");
const browseBtn = document.getElementById("browseBtn");
const dropZone = document.getElementById("dropZone");

const fileCard = document.getElementById("fileCard");
const fileName = document.getElementById("fileName");
const fileSize = document.getElementById("fileSize");

const removeBtn = document.getElementById("removeBtn");
const extractBtn = document.getElementById("extractBtn");
const previewBtn = document.getElementById("previewBtn");

const message = document.getElementById("message");
const statusPill = document.getElementById("statusPill");

const emptyState = document.getElementById("emptyState");
const readyState = document.getElementById("readyState");

const pdfDialog = document.getElementById("pdfDialog");
const pdfFrame = document.getElementById("pdfFrame");
const closeDialog = document.getElementById("closeDialog");

let extractedResult = null;
let selectedFile = null;
let previewURL = null;
let busy = false;

function openPdfAtPage(page) {
  if (!previewURL) return;

  pdfFrame.src = `${previewURL}#page=${page}`;

  if (!pdfDialog.open) {
    pdfDialog.showModal();
  }
}

browseBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  fileInput.click();
});

dropZone.addEventListener("click", (event) => {
  if (!event.target.closest("button")) {
    fileInput.click();
  }
});

dropZone.addEventListener("keydown", (event) => {
  if (event.target !== dropZone) return;

  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    fileInput.click();
  }
});

fileInput.addEventListener("change", () => {
  handleFile(fileInput.files[0]);
});

dropZone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropZone.classList.add("dragging");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragging");
});

dropZone.addEventListener("drop", (event) => {
  event.preventDefault();
  dropZone.classList.remove("dragging");

  handleFile(event.dataTransfer.files[0]);
});

function handleFile(file) {
  if (busy || !file) return;

  if (
    file.type !== "application/pdf" &&
    !file.name.toLowerCase().endsWith(".pdf")
  ) {
    message.textContent = "Please select a PDF file.";
    return;
  }

  if (!file.size || file.size > 100 * 1024 * 1024) {
    message.textContent = "Choose a non-empty PDF under 100 MB.";
    return;
  }

  selectedFile = file;

  extractedResult = null;
  downloadWordBtn.disabled = true;

  copyBtn.disabled = true;
  downloadPdfBtn.disabled = true;

  if (previewURL) {
    URL.revokeObjectURL(previewURL);
  }

  previewURL = URL.createObjectURL(file);

  fileCard.hidden = false;

  fileName.textContent = file.name;
  fileSize.textContent =
    (file.size / 1024 / 1024).toFixed(2) + " MB";

  extractBtn.disabled = false;
  previewBtn.disabled = false;

  emptyState.hidden = true;
  readyState.hidden = false;

  document.getElementById("readyMessage").textContent =
    `${file.name} is ready for extraction.`;

  statusPill.textContent = "PDF selected";
  message.textContent = "";
}

previewBtn.addEventListener("click", () => {
  openPdfAtPage(1);
});

closeDialog.addEventListener("click", () => {
  pdfDialog.close();
});

pdfDialog.addEventListener("close", () => {
  pdfFrame.removeAttribute("src");
});

removeBtn.addEventListener("click", () => {
  if (busy) return;

  selectedFile = null;
  fileInput.value = "";

  if (previewURL) {
    URL.revokeObjectURL(previewURL);
    previewURL = null;
  }

  fileCard.hidden = true;
  readyState.hidden = true;
  emptyState.hidden = false;

  extractBtn.disabled = true;
  previewBtn.disabled = true;

  statusPill.textContent = "No PDF selected";
  message.textContent = "PDF removed.";
});

extractBtn.addEventListener("click", async () => {
  if (!selectedFile || busy) return;

  busy = true;

  const file = selectedFile;

  extractBtn.disabled = true;
  removeBtn.disabled = true;
  extractBtn.textContent = "Extracting...";

  message.textContent = "";

  try {
    const result = await extractHighlights(file, (progress) => {
      statusPill.textContent =
        `Page ${progress.current} of ${progress.total}`;
    });

    extractedResult = result;
    downloadWordBtn.disabled = !result.highlights.some(
    highlight => highlight.text?.trim()
  );

    const hasHighlights = result.highlights.some(
    highlight => highlight.text?.trim()
    );

    document.getElementById("copyBtn").disabled = !hasHighlights;

    document.getElementById("downloadPdfBtn").disabled = !hasHighlights;

    displayHighlights(result);

    statusPill.textContent =
      `${result.totalHighlights} highlights found`;

  } catch (error) {
    console.error(error);

    message.textContent =
      "Unable to extract highlights from this PDF.";

    statusPill.textContent = "Extraction failed";
  } finally {
    busy = false;
    extractBtn.disabled = !selectedFile;
    removeBtn.disabled = false;
    extractBtn.textContent = "Extract highlights →";
  }
});

function displayHighlights(result) {

  readyState.replaceChildren();

  const heading = document.createElement("h3");
  heading.textContent = result.filename;

  readyState.appendChild(heading);

  // Display how topics were identified.

  const info = document.createElement("p");

  info.textContent =
    `${result.totalHighlights} highlights • ` +
    `${result.totalHeadings} headings found • ` +
    `Source: ${result.headingSource}`;

  info.className = "extraction-info";

  readyState.appendChild(info);

  if (!result.highlights.length) {

    const notice = document.createElement("p");

    notice.textContent =
      "No highlighted passages were found.";

    readyState.appendChild(notice);

    return;
  }

  let currentChapter = null;
  let currentSubtopic = null;

  for (const highlight of result.highlights) {

    // ==================================
    // DISPLAY CHAPTER
    // ==================================

    if (highlight.chapter !== currentChapter) {

      currentChapter = highlight.chapter;
      currentSubtopic = null;

      const chapterHeading =
        document.createElement("h3");

      chapterHeading.className = "chapter-heading";

      chapterHeading.textContent =
        currentChapter;

      readyState.appendChild(chapterHeading);
    }

    // ==================================
    // DISPLAY SUBTOPIC
    // ==================================

    if (highlight.subtopic !== currentSubtopic) {

      currentSubtopic = highlight.subtopic;

      const topicHeading =
        document.createElement("h4");

      topicHeading.className = "topic-heading";

      topicHeading.textContent =
        currentSubtopic;

      readyState.appendChild(topicHeading);
    }

    // ==================================
    // DISPLAY HIGHLIGHT
    // ==================================

    const card = document.createElement("article");

    card.className = "highlight-card";

    const page = document.createElement("button");

    page.type = "button";
    page.className = "page-link";
    page.textContent = `Page ${highlight.page}`;
    page.title = `Open page ${highlight.page} in the PDF`;
    page.addEventListener("click", () => openPdfAtPage(highlight.page));

    const text = document.createElement("p");

    text.textContent =
      highlight.text ||
      "Text could not be extracted.";

    card.appendChild(page);
    card.appendChild(text);

    if (highlight.comment) {

      const comment = document.createElement("small");

      comment.textContent =
        `Note: ${highlight.comment}`;

      card.appendChild(comment);
    }

    readyState.appendChild(card);
  }
}




// =================================
// COPY ALL HIGHLIGHTS
// =================================

const copyBtn = document.getElementById("copyBtn");

copyBtn.addEventListener("click", async () => {

  if (!extractedResult) return;

  const content = [
    extractedResult.filename,
    "",
    ...extractedResult.highlights
      .filter(highlight => highlight.text?.trim())
      .map(highlight => {
    return [
        `Chapter: ${highlight.chapter}`,
        `Subtopic: ${highlight.subtopic}`,
        `Page: ${highlight.page}`,
        highlight.text
    ].join("\n");
    })
  ].join("\n\n");

  try {
    await navigator.clipboard.writeText(content);

    copyBtn.textContent = "✓ Copied!";

    setTimeout(() => {
      copyBtn.textContent = "📋 Copy All";
    }, 2000);

  } catch (error) {
    console.error(error);
    message.textContent = "Unable to copy highlights.";
  }

});


// =================================
// DOWNLOAD HIGHLIGHTS AS PDF
// =================================

const downloadPdfBtn =
  document.getElementById("downloadPdfBtn");
const downloadWordBtn =
  document.getElementById("downloadWordBtn");

downloadPdfBtn.addEventListener("click", async () => {

  if (!extractedResult) return;

  downloadPdfBtn.disabled = true;
  downloadPdfBtn.textContent = "Generating PDF...";

  try {

    await downloadHighlightsPDF(extractedResult);

    downloadPdfBtn.textContent = "✓ Downloaded";

  } catch (error) {

    console.error(error);

    message.textContent =
      "Unable to generate PDF: " + error.message;

  } finally {

    setTimeout(() => {
      downloadPdfBtn.textContent = "↓ Download PDF";
      downloadPdfBtn.disabled = false;
    }, 1500);

  }

});



// ======================================
// DOWNLOAD HIGHLIGHTS AS WORD
// ======================================

downloadWordBtn.addEventListener("click", async () => {

  if (!extractedResult) return;

  downloadWordBtn.disabled = true;

  downloadWordBtn.textContent = "Generating Word...";

  try {

    await downloadHighlightsWord(extractedResult);

    downloadWordBtn.textContent = "✓ Downloaded";

  } catch (error) {

    console.error("Word export error:", error);

    message.textContent =
      "Unable to generate Word document: " + error.message;

  } finally {

    setTimeout(() => {

      downloadWordBtn.textContent = "↓ Word";

      downloadWordBtn.disabled = !extractedResult?.highlights?.some(
        highlight => highlight.text?.trim()
      );

    }, 1500);

  }

});