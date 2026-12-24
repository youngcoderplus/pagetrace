import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType
} from "docx";

export async function downloadHighlightsWord(result) {

  if (!result?.highlights?.length) {
    throw new Error("No highlights available.");
  }

  const children = [];

  // ==================================
  // DOCUMENT TITLE
  // ==================================

  children.push(
    new Paragraph({
      text: "MY BOOK HIGHLIGHTS",
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      spacing: {
        after: 300
      }
    })
  );

  // ==================================
  // BOOK NAME
  // ==================================

  children.push(
    new Paragraph({
      text: result.filename,
      alignment: AlignmentType.CENTER,
      spacing: {
        after: 400
      }
    })
  );

  let currentChapter = null;
  let currentSubtopic = null;

  // ==================================
  // ORGANIZE HIGHLIGHTS
  // ==================================

  for (const highlight of result.highlights) {

    if (!highlight.text?.trim()) {
      continue;
    }

    const chapter = highlight.chapter?.trim() || null;
    const subtopic = highlight.subtopic?.trim() || null;


    if (!chapter) currentChapter = null;
    if (!subtopic) currentSubtopic = null;
    // ==================================
    // CHAPTER HEADING
    // ==================================

    if (chapter && chapter !== currentChapter) {

      currentChapter = chapter;
      currentSubtopic = null;

      children.push(
        new Paragraph({
          text: chapter,
          heading: HeadingLevel.HEADING_1,
          spacing: {
            before: 350,
            after: 200
          }
        })
      );
    }

    // ==================================
    // SUBTOPIC HEADING
    // ==================================

    if (subtopic && subtopic !== currentSubtopic) {

      currentSubtopic = subtopic;

      children.push(
        new Paragraph({
          text: subtopic,
          heading: HeadingLevel.HEADING_2,
          spacing: {
            before: 250,
            after: 150
          }
        })
      );
    }

    // ==================================
    // ORIGINAL PAGE NUMBER
    // ==================================

    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: `Page ${highlight.page}`,
            bold: true,
            color: "6366F1",
            size: 20
          })
        ],
        spacing: {
          before: 150,
          after: 100
        }
      })
    );

    // ==================================
    // HIGHLIGHTED PASSAGE
    // ==================================

    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: highlight.text,
            size: 23
          })
        ],
        indent: {
          left: 300
        },
        spacing: {
          after: 200,
          line: 320
        }
      })
    );

    // ==================================
    // OPTIONAL COMMENT
    // ==================================

    if (highlight.comment) {

      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `Note: ${highlight.comment}`,
              italics: true,
              color: "64748B",
              size: 20
            })
          ],
          spacing: {
            after: 200
          }
        })
      );
    }
  }

  // ==================================
  // CREATE WORD DOCUMENT
  // ==================================

  const doc = new Document({
    creator: "HighlightFlow",
    title: "My Book Highlights",

    sections: [
      {
        properties: {},
        children
      }
    ]
  });

  // ==================================
  // GENERATE DOCX FILE
  // ==================================

  const blob = await Packer.toBlob(doc);

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  const safeFilename = result.filename
    .replace(/\.pdf$/i, "")
    .replace(/[\\/:*?"<>|]/g, "_");

  link.href = url;

  link.download = `${safeFilename}_highlights.docx`;

  document.body.appendChild(link);

  link.click();

  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}