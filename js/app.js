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
  const previousScroll = readyState.scrollTop;

  readyState.replaceChildren();

  const heading = document.createElement("h3");
  heading.textContent = result.filename;
  readyState.appendChild(heading);

  const info = document.createElement("p");
  info.className = "extraction-info";

  info.textContent =
    `${result.totalHighlights} highlights • ` +
    `${result.totalHeadings} headings found • ` +
    `Source: ${result.headingSource}`;

  readyState.appendChild(info);

  if (!result.highlights.length) {
    const notice = document.createElement("p");
    notice.textContent = "No highlighted passages were found.";
    readyState.appendChild(notice);
    return;
  }

  let currentChapter = null;
  let currentSubtopic = null;

  result.highlights.forEach((highlight, index) => {
    const chapter = highlight.chapter?.trim() || null;
    const subtopic = highlight.subtopic?.trim() || null;

        if (!chapter) {
      currentChapter = null;
    }

    if (!subtopic) {
      currentSubtopic = null;
    }

    // CHAPTER HEADING
    if (chapter && chapter !== currentChapter) {
      currentChapter = chapter;
      currentSubtopic = null;

      const chapterHeading = document.createElement("h3");
      chapterHeading.className = "chapter-heading";
      chapterHeading.textContent = chapter;

      readyState.appendChild(chapterHeading);
    }

    if (subtopic && subtopic !== currentSubtopic) {
      currentSubtopic = subtopic;

      const topicHeading = document.createElement("h4");
      topicHeading.className = "topic-heading";
      topicHeading.textContent = subtopic;

      readyState.appendChild(topicHeading);
    }

    // HIGHLIGHT CARD
    const card = document.createElement("article");
    card.className = "highlight-card";

    const page = document.createElement("strong");
    page.textContent = `Page ${highlight.page}`;

    const text = document.createElement("p");
    text.textContent =
      highlight.text || "Text could not be extracted.";

    card.append(page, text);

    if (highlight.comment) {
      const comment = document.createElement("small");
      comment.textContent = `Note: ${highlight.comment}`;
      card.appendChild(comment);
    }

    // EDIT BUTTON
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "edit-topic-btn";
    editBtn.textContent = "✏️ Edit Highlight";

    editBtn.addEventListener("click", () => {
      openTopicEditor(card, highlight, index, result);
    });

    card.appendChild(editBtn);
    readyState.appendChild(card);
  });

  readyState.scrollTop = previousScroll;
}


// ======================================
// EDIT CHAPTER AND SUBTOPIC
// ======================================

function openTopicEditor(card, highlight, index, result) {

  if (card.querySelector(".topic-editor")) return;

  const editor = document.createElement("form");
  editor.className = "topic-editor";

  // ==================================
  // CHAPTER FIELD
  // ==================================

  const chapterLabel = document.createElement("label");
  chapterLabel.textContent = "Chapter";

  const chapterInput = document.createElement("input");
  chapterInput.type = "text";
  chapterInput.value = highlight.chapter || "";
  chapterInput.maxLength = 200;

  const removeChapter = document.createElement("label");
  removeChapter.className = "remove-heading-option";

  const chapterCheckbox = document.createElement("input");
  chapterCheckbox.type = "checkbox";
  chapterCheckbox.checked = !highlight.chapter;

  removeChapter.append(
    chapterCheckbox,
    document.createTextNode("Remove chapter")
  );

  // ==================================
  // SUBTOPIC FIELD
  // ==================================

  const topicLabel = document.createElement("label");
  topicLabel.textContent = "Subtopic";

  const topicInput = document.createElement("input");
  topicInput.type = "text";
  topicInput.value = highlight.subtopic || "";
  topicInput.maxLength = 200;

  const removeSubtopic = document.createElement("label");
  removeSubtopic.className = "remove-heading-option";

  const topicCheckbox = document.createElement("input");
  topicCheckbox.type = "checkbox";
  topicCheckbox.checked = !highlight.subtopic;

  removeSubtopic.append(
    topicCheckbox,
    document.createTextNode("Remove subtopic")
  );

  // ==================================
  // HIGHLIGHT TEXT FIELD
  // ==================================

  const textLabel = document.createElement("label");
  textLabel.textContent = "Highlighted Text";

  const textInput = document.createElement("textarea");
  textInput.value = highlight.text || "";
  textInput.rows = 6;
  textInput.required = true;

  // ==================================
  // BUTTONS
  // ==================================

  const saveBtn = document.createElement("button");
  saveBtn.type = "submit";
  saveBtn.textContent = "Save Changes";
  saveBtn.className = "save-topic-btn";

    // DELETE HIGHLIGHT BUTTON

  const deleteBtn = document.createElement("button");

  deleteBtn.type = "button";
  deleteBtn.className = "delete-highlight-btn";
  deleteBtn.textContent = "🗑️ Delete Highlight";

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.textContent = "Cancel";
  cancelBtn.className = "cancel-topic-btn";

  chapterLabel.appendChild(chapterInput);
  topicLabel.appendChild(topicInput);
  textLabel.appendChild(textInput);

  editor.append(
  chapterLabel,
  removeChapter,
  topicLabel,
  removeSubtopic,
  textLabel,
  saveBtn,
  cancelBtn,
  deleteBtn
);

  card.appendChild(editor);

  // ==================================
  // ENABLE / DISABLE HEADING INPUTS
  // ==================================

  function updateFields() {
    chapterInput.disabled = chapterCheckbox.checked;
    topicInput.disabled = topicCheckbox.checked;
  }

  chapterCheckbox.addEventListener("change", updateFields);
  topicCheckbox.addEventListener("change", updateFields);

  updateFields();

  // ==================================
  // CANCEL
  // ==================================

  cancelBtn.addEventListener("click", () => {
    editor.remove();
  });

        // ======================================
      // DELETE INDIVIDUAL HIGHLIGHT
      // ======================================

      deleteBtn.addEventListener("click", () => {

        const confirmed = confirm(
          "Remove this highlighted passage from your notes?"
        );

        if (!confirmed) return;

        // Remove only the selected highlight.
        result.highlights.splice(index, 1);

        // Update highlight count.
        result.totalHighlights = result.highlights.length;

        // Update export data.
        extractedResult = result;

        // Refresh the preview.
        displayHighlights(result);

        // Disable exports if no highlights remain.
        const hasHighlights = result.highlights.some(
          highlight => highlight.text?.trim()
        );

        copyBtn.disabled = !hasHighlights;
        downloadPdfBtn.disabled = !hasHighlights;
        downloadWordBtn.disabled = !hasHighlights;

        message.textContent =
          "Highlight removed successfully.";

      });

  // ==================================
  // SAVE CHANGES
  // ==================================

  editor.addEventListener("submit", (event) => {
    event.preventDefault();

    const newChapter = chapterCheckbox.checked
      ? null
      : chapterInput.value.trim();

    const newSubtopic = topicCheckbox.checked
      ? null
      : topicInput.value.trim();

    const newText = textInput.value.trim();

    if (!newText) {
      message.textContent =
        "Highlighted text cannot be empty.";
      return;
    }

    if (!chapterCheckbox.checked && !newChapter) {
      message.textContent =
        "Enter a chapter or select Remove chapter.";
      return;
    }

    if (!topicCheckbox.checked && !newSubtopic) {
      message.textContent =
        "Enter a subtopic or select Remove subtopic.";
      return;
    }

    // Update the specific highlighted passage.
    result.highlights[index].chapter = newChapter;
    result.highlights[index].subtopic = newSubtopic;
    result.highlights[index].text = newText;

    extractedResult = result;

    message.textContent =
      "Highlight updated successfully.";

    displayHighlights(result);
  });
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

        const lines = [];

        // Include chapter only if it exists
        if (highlight.chapter?.trim()) {
          lines.push(`Chapter: ${highlight.chapter}`);
        }

        // Include subtopic only if it exists
        if (highlight.subtopic?.trim()) {
          lines.push(`Subtopic: ${highlight.subtopic}`);
        }

        lines.push(`Page: ${highlight.page}`);
        lines.push(highlight.text);

        return lines.join("\n");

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