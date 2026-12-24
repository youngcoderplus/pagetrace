// toc-extractor.js

// ======================================
// NORMALIZE TEXT FOR MATCHING
// ======================================

function normalize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}


// ======================================
// REBUILD TEXT LINES
// ======================================

export function extractPageLines(textItems, pageNumber) {
  const groups = [];

  const items = textItems
    .filter(item => item.str?.trim() && item.transform)
    .map(item => ({
      text: item.str.trim(),
      x: item.transform[4],
      y: item.transform[5]
    }))
    .sort((a, b) => b.y - a.y || a.x - b.x);

  for (const item of items) {
    let group = groups.find(
      line => Math.abs(line.y - item.y) <= 2
    );

    if (!group) {
      group = {
        page: pageNumber,
        y: item.y,
        x: item.x,
        items: []
      };

      groups.push(group);
    }

    group.items.push(item);
    group.x = Math.min(group.x, item.x);
  }

  return groups
    .map(group => ({
      page: group.page,
      y: group.y,
      x: group.x,

      text: group.items
        .sort((a, b) => a.x - b.x)
        .map(item => item.text)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim()
    }))
    .filter(line => line.text);
}


// ======================================
// EXTRACT TABLE OF CONTENTS ENTRIES
// ======================================

export function extractTocEntries(allPages) {
  const candidates = [];
  const maxScanPages = Math.min(allPages.length, 40);

  for (let index = 0; index < maxScanPages; index++) {
    const lines = allPages[index];

    if (!lines?.length) continue;

    const contentsIndex = lines.findIndex(line =>
      /^(table of )?contents$/i.test(line.text.trim())
    );

    if (contentsIndex === -1) continue;

    // Examine this page and several following pages.
    const tocEnd = Math.min(index + 6, maxScanPages);

    for (let pageIndex = index; pageIndex < tocEnd; pageIndex++) {
      const pageLines = allPages[pageIndex] || [];

      const start = pageIndex === index
        ? contentsIndex + 1
        : 0;

      for (const line of pageLines.slice(start)) {
        const text = line.text.trim();

        // Match a title followed by printed page number.
        // Examples:
        // Understanding Money ........ 25
        // Chapter 2: Financial Freedom  42

        const match = text.match(
          /^(.{5,120}?)\s*(?:\.{2,}|…+|\s{2,}|\s)\s*(\d{1,4})$/
        );

        if (!match) continue;

        const title = match[1]
          .replace(/[.\s…]+$/g, "")
          .trim();

        const printedPage = Number(match[2]);

        if (
          title.length < 5 ||
          title.length > 110 ||
          !printedPage
        ) {
          continue;
        }

        candidates.push({
          title,
          printedPage,
          tocPage: line.page,
          indentation: line.x
        });
      }
    }

    // Use the first identifiable contents section.
    if (candidates.length) break;
  }

  // Remove duplicate entries.
  const seen = new Set();

  return candidates.filter(entry => {
    const key = normalize(entry.title);

    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });
}


// ======================================
// MATCH TOC TITLES TO ACTUAL PDF PAGES
// ======================================

export function matchTocToDocument(entries, allPages) {
  if (!entries.length) return [];

  const minIndent = Math.min(
    ...entries.map(entry => entry.indentation)
  );

  const headings = [];

  for (const entry of entries) {
    const target = normalize(entry.title);

    if (target.length < 6) continue;

    let found = null;

    // Search after the table-of-contents pages.
    for (
      let pageIndex = entry.tocPage;
      pageIndex < allPages.length;
      pageIndex++
    ) {
      const lines = allPages[pageIndex] || [];

      const matchingLine = lines.find(line =>
        normalize(line.text) === target
      );

      if (matchingLine) {
        found = matchingLine;
        break;
      }
    }

    if (!found) continue;

    // Indented entries are treated as subtopics.
    // This is provisional and needs testing.
    const isSubtopic =
      entry.indentation > minIndent + 15;

    headings.push({
      title: entry.title,
      type: isSubtopic ? "subtopic" : "chapter",
      page: found.page,
      position: found.y,
      source: "table-of-contents"
    });
  }

  return headings.sort(
    (a, b) =>
      a.page - b.page ||
      b.position - a.position
  );
}