# 📖 PageTrace

**Rediscover what mattered in every book you read.**

PageTrace is a browser-based tool that extracts highlighted passages from annotated PDF books, helps organize them under chapters and subtopics, and lets readers return to the original page or export their highlights as a PDF or Word document.

> **Project status:** Active development. Highlight extraction, page navigation, copying, and document export are implemented. Chapter and subtopic identification is experimental and may require review.

## 💡 Why I created PageTrace

I love reading books, especially books about finance. I often read PDFs in Microsoft Edge and highlight passages that surprise me, teach me something valuable, or simply make me stop and think.

But after finishing a book of 200 pages or more, I faced a problem: I wanted to revisit what I had learned, yet finding every highlighted passage meant opening the book again and scrolling through page after page. It was tiring, and important ideas were easy to lose among hundreds of pages.

I created PageTrace to solve that problem for myself. I wanted to upload an annotated PDF and immediately see the passages I had marked, alongside the chapter or topic they came from. I wanted a faster way to review what mattered, remember what I studied, and carry those insights forward.

PageTrace began as a personal reading tool. My goal is to keep improving it so other readers can benefit from it too.

## 🎯 Project goal

**Make revisiting a book's most meaningful passages as easy as highlighting them.**

PageTrace aims to help readers:

1. **Recover their highlights:** Extract existing highlighted text from a saved PDF.
2. **Understand the context:** Organize passages by their original chapters and subtopics where those can be identified.
3. **Return to the source:** Select a highlight or its page reference to jump to the corresponding page in the PDF viewer.
4. **Review and remember:** See important passages together without repeatedly scrolling through the entire book.
5. **Take their notes anywhere:** Copy passages or download them as PDF or editable Word documents.

The experience is designed to be simple: **choose a PDF → extract highlights → review by topic → revisit or export.**

## 🖼️ Screenshots

### 1. PageTrace workspace

<<<<<<< HEAD
![PageTrace upload and reading-notes workspace](images/image1.png)

### 2. Highlight review and navigation

![PageTrace highlight review and navigation interface](images/image2.png)
=======
![PageTrace upload and reading-notes workspace](pagetrace/images/image1.png)

### 2. Highlight review and navigation

![PageTrace highlight review and navigation interface](pagetrace/images/image2.png)
>>>>>>> f4b0482 (Add highlight editing and deletion features)

*Screenshots show the application during development. The interface and branding may evolve.*

## ✨ Features

| Feature | Status |
| --- | --- |
| Upload a saved, highlighted PDF | Implemented |
| Extract highlighted passages and their PDF page numbers | Implemented; accuracy depends on the PDF |
| Display extracted passages for review | Implemented |
| Navigate from a highlight to its original PDF page | Implemented |
| Copy extracted highlights | Implemented |
| Export highlights as PDF | Implemented |
| Export highlights as editable Word (.docx) | Implemented |
| Identify chapters and subtopics | Experimental |
| Use PDF bookmarks and table-of-contents information | Experimental |
| Cross-browser extension | Planned |

> **Note:** Chapter detection is not guaranteed to be correct. Some PDFs lack bookmarks, use unusual layouts, or store text in ways that make extraction difficult. PageTrace is being improved through testing with real books.

## 🧰 Tech stack

- **HTML & CSS** for the interface
- **JavaScript** for the application logic
- **Vite** for development and production builds
- **PDF.js (`pdfjs-dist`)** for reading PDF text and annotations
- **pdf-lib** for PDF export
- **docx** for Word export

The current application is designed to process files in the browser, without user accounts or permanent server-side PDF storage. A backend is not required for the current workflow.

## 🚀 Run locally

### Requirements

- Node.js and npm
- A modern browser

### Setup

From the repository root:

```bash
cd pagetrace
npm install
npm run dev
```

Open the local address printed by Vite (usually `http://localhost:5173/`).

To test the production build:

```bash
npm run build
npm run preview
```

## 📚 How to use

1. Read a PDF and highlight passages in a compatible PDF reader.
2. **Save the PDF with its annotations** so the highlights are included in the file.
3. Open PageTrace and select the saved PDF.
4. Choose **Extract highlights**.
5. Review the passages, page numbers, and any detected chapters or subtopics.
6. Select a passage/page reference to revisit the source page, or use **Copy All**, **Download PDF**, or **Word** to export your notes.

**Compatibility note:** Highlights must be stored as extractable PDF annotations. Highlight appearance alone does not guarantee that another PDF tool can read them.

## 🛣️ Roadmap

- [x] Build the first browser-based interface
- [x] Extract saved PDF highlight annotations
- [x] Show passages with page references
- [x] Jump back to the original PDF page
- [x] Copy and export highlights to PDF and Word
- [ ] Improve chapter and subtopic detection using the actual book structure
- [ ] Improve table-of-contents matching and page-number alignment
- [ ] Add an easy way to review and correct topic assignments
- [ ] Test across different books and PDF readers
- [ ] Build a reusable browser extension for Edge, Chrome, Brave, and Firefox

## 🔒 Privacy-first direction

PageTrace is intended to be a lightweight reading utility, **not a permanent knowledge-storage platform**. The current goal is to let readers process a PDF, review its highlights, and download their results without creating an account or storing their books on a server.

## ❤️ The bigger vision

I believe a good book can change how someone thinks, especially when it comes to money, work, and life. Highlighting an idea is only the first step. Being able to find it again, understand where it came from, and revisit it is what makes the idea useful long after the book is closed.

**PageTrace is my attempt to make that second step easier.**

---

*Built from a reader's real problem, with the hope of helping other readers remember what matters.*
