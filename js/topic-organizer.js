// topic-organizer.js

// ========================================
// IDENTIFY POTENTIAL CHAPTERS AND TOPICS
// ========================================

export function detectHeadings(textItems, pageNumber) {
  const headings = [];

  const validItems = textItems.filter(
    item => item.str &&
            item.str.trim() &&
            item.transform
  );

  if (!validItems.length) return headings;

  // Calculate typical font size on the page.
  const sizes = validItems
    .map(item => Math.abs(item.transform[3]))
    .filter(size => size > 0)
    .sort((a, b) => a - b);

  const averageSize = sizes[
    Math.floor(sizes.length / 2)
  ];

  for (const item of validItems) {
    const text = item.str.trim();

    const fontSize = Math.abs(item.transform[3]);

    if (text.length < 3 || text.length > 110) {
      continue;
    }

    // Detect explicit chapter/part headings.
    const chapterPattern =
      /^(chapter|part)\s+(\d+|[ivxlcdm]+|one|two|three|four|five|six|seven|eight|nine|ten)\b/i;

    // Detect numbered section headings.
    const sectionPattern =
      /^\d+(?:\.\d+){1,3}\s+\S+/;

    const isChapter = chapterPattern.test(text);

    const isNumberedSection = sectionPattern.test(text);

    // Short, prominent headings may indicate topics.
    const isLargeHeading =
      fontSize >= averageSize * 1.4 &&
      text.length <= 75;

    if (isChapter) {
      headings.push({
        title: text,
        type: "chapter",
        page: pageNumber,
        position: item.transform[5],
        source: "detected"
      });
    }

    else if (isNumberedSection || isLargeHeading) {
      headings.push({
        title: text,
        type: "subtopic",
        page: pageNumber,
        position: item.transform[5],
        source: "detected"
      });
    }
  }

  return headings;
}


// ========================================
// EXTRACT PDF BOOKMARKS
// ========================================

export async function extractBookmarks(pdf) {
  const outline = await pdf.getOutline();

  if (!outline?.length) return [];

  const headings = [];

  async function processItems(items, depth = 0) {
    for (const item of items) {

      let destination = item.dest;

      if (typeof destination === "string") {
        destination = await pdf.getDestination(destination);
      }

      let pageNumber = null;

      if (Array.isArray(destination)) {
        const reference = destination[0];

        try {
          if (Number.isInteger(reference)) {
            pageNumber = reference + 1;
          } else if (reference) {
            pageNumber = await pdf.getPageIndex(reference) + 1;
          }
        } catch (error) {
          console.warn("Bookmark destination error:", error);
        }
      }

      if (
        pageNumber !== null &&
        pageNumber >= 1 &&
        pageNumber <= pdf.numPages &&
        item.title?.trim()
      ) {
        headings.push({
          title: item.title.trim(),
          type: depth === 0 ? "chapter" : "subtopic",
          page: pageNumber,
          depth,
          source: "bookmark"
        });
      }

      if (item.items?.length) {
        await processItems(item.items, depth + 1);
      }
    }
  }

  await processItems(outline);

  return headings;
}


// ========================================
// ORGANIZE HIGHLIGHTED PASSAGES
// ========================================

export function organizeHighlights(highlights, headings) {

  const sortedHeadings = [...headings].sort(
    (a, b) => a.page - b.page
  );

  const organized = [];

  for (const highlight of highlights) {

    let chapter = "Chapter not identified";
    let subtopic = "Subtopic not identified";

    for (const heading of sortedHeadings) {

      if (heading.page > highlight.page) {
        break;
      }

      if (heading.type === "chapter") {
        chapter = heading.title;
        subtopic = "Subtopic not identified";
      }

      else if (heading.type === "subtopic") {
        subtopic = heading.title;
      }
    }

    organized.push({
      ...highlight,
      chapter,
      subtopic
    });
  }

  return organized;
}