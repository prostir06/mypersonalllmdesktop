export type DocxModule = typeof import('docx');

type TextRun = InstanceType<DocxModule['TextRun']>;
type Paragraph = InstanceType<DocxModule['Paragraph']>;
type Table = InstanceType<DocxModule['Table']>;

function serializeHtmlNode(node: Node): string {
  if (node.nodeType === 3) {
    return node.textContent ?? '';
  }
  if (node.nodeType !== 1) {
    return '';
  }
  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  if (tag === 'script' || tag === 'style') {
    return '';
  }
  if (/^h[1-6]$/.test(tag)) {
    const lvl = Number(tag[1]);
    return `\n${'#'.repeat(lvl)} ${(el.textContent ?? '').trim()}\n\n`;
  }
  if (tag === 'p') {
    return `\n${(el.textContent ?? '').trim()}\n\n`;
  }
  if (tag === 'ul') {
    const items = Array.from(el.children)
      .filter((c) => c.tagName.toLowerCase() === 'li')
      .map((li) => `- ${(li.textContent ?? '').trim()}\n`)
      .join('');
    return `\n${items}\n`;
  }
  if (tag === 'ol') {
    const items = Array.from(el.children)
      .filter((c) => c.tagName.toLowerCase() === 'li')
      .map((li, idx) => `${idx + 1}. ${(li.textContent ?? '').trim()}\n`)
      .join('');
    return `\n${items}\n`;
  }
  if (tag === 'table') {
    const rows = Array.from(el.querySelectorAll('tr'))
      .map((tr) =>
        Array.from(tr.querySelectorAll('th, td')).map((cell) => (cell.textContent ?? '').trim())
      )
      .filter((cells) => cells.length > 0);
    if (rows.length === 0) return '';
    const [first, ...rest] = rows;
    const header = `| ${first.join(' | ')} |\n| ${first.map(() => '---').join(' | ')} |\n`;
    return `\n${header}${rest.map((r) => `| ${r.join(' | ')} |`).join('\n')}\n`;
  }
  if (tag === 'br') {
    return '\n';
  }
  if (tag === 'hr') {
    return '\n---\n';
  }
  return Array.from(el.childNodes).map(serializeHtmlNode).join('');
}

export function htmlToMarkdown(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.body.querySelectorAll('script, style').forEach((el) => el.remove());
  return Array.from(doc.body.childNodes).map(serializeHtmlNode).join('');
}

export function parseInlineRuns(
  docx: DocxModule,
  text: string,
  baseOpts: { bold?: boolean; italics?: boolean } = {}
): TextRun[] {
  const INLINE_REGEX =
    /(?:`([^`]+)`|<code>([\s\S]*?)<\/code>|\*\*\*([^*]+)\*\*\*|\*\*([^*]+)\*\*|<strong>([\s\S]*?)<\/strong>|<b>([\s\S]*?)<\/b>|\*([^*]+)\*|_([^_]+)_|<em>([\s\S]*?)<\/em>|<i>([\s\S]*?)<\/i>)/g;
  const runs: TextRun[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = INLINE_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      runs.push(
        new docx.TextRun({
          text: text.slice(lastIndex, match.index),
          bold: baseOpts.bold,
          italics: baseOpts.italics,
        })
      );
    }

    const code = match[1] ?? match[2];
    const boldItalic = match[3];
    const bold = match[4] ?? match[5] ?? match[6];
    const italic = match[7] ?? match[8] ?? match[9] ?? match[10];

    if (code !== undefined) {
      runs.push(
        new docx.TextRun({
          text: code,
          font: 'Courier New',
          bold: baseOpts.bold,
          italics: baseOpts.italics,
        })
      );
    } else if (boldItalic !== undefined) {
      runs.push(
        new docx.TextRun({
          text: boldItalic,
          bold: true,
          italics: true,
        })
      );
    } else if (bold !== undefined) {
      runs.push(
        new docx.TextRun({
          text: bold,
          bold: true,
          italics: baseOpts.italics,
        })
      );
    } else if (italic !== undefined) {
      runs.push(
        new docx.TextRun({
          text: italic,
          bold: baseOpts.bold,
          italics: true,
        })
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    runs.push(
      new docx.TextRun({
        text: text.slice(lastIndex),
        bold: baseOpts.bold,
        italics: baseOpts.italics,
      })
    );
  }

  if (runs.length === 0) {
    runs.push(new docx.TextRun({ text: '', ...baseOpts }));
  }

  return runs;
}

function cellBorders(docx: DocxModule) {
  const cellBorder = {
    style: docx.BorderStyle.SINGLE,
    size: 1,
    color: 'CCCCCC',
  };
  return {
    top: cellBorder,
    bottom: cellBorder,
    left: cellBorder,
    right: cellBorder,
  };
}

export function buildMarkdownTable(docx: DocxModule, tableLines: string[]): Table | null {
  if (tableLines.length === 0) return null;

  const borders = cellBorders(docx);
  let isFirstRowHeader = false;
  let rowsToProcess = tableLines;

  if (
    tableLines.length >= 2 &&
    /^\|(?:\s*:?-+:?\s*\|)+$/.test(tableLines[1])
  ) {
    isFirstRowHeader = true;
    rowsToProcess = [tableLines[0], ...tableLines.slice(2)];
  }

  const tableRows = rowsToProcess.map((r, rowIndex) => {
    const cells = r
      .slice(1, -1)
      .split('|')
      .map((c) => c.trim());
    const isHeader = isFirstRowHeader && rowIndex === 0;

    return new docx.TableRow({
      tableHeader: isHeader,
      children: cells.map(
        (cellText) =>
          new docx.TableCell({
            children: [
              new docx.Paragraph({
                children: parseInlineRuns(docx, cellText, { bold: isHeader }),
              }),
            ],
            shading: isHeader
              ? {
                  type: docx.ShadingType.CLEAR,
                  fill: 'F0F0F0',
                }
              : undefined,
            borders,
          })
      ),
    });
  });

  return new docx.Table({
    width: {
      size: 100,
      type: docx.WidthType.PERCENTAGE,
    },
    rows: tableRows,
  });
}

export function codeLineParagraph(docx: DocxModule, text: string): Paragraph {
  return new docx.Paragraph({
    children: [
      new docx.TextRun({
        text: text || ' ',
        font: 'Courier New',
      }),
    ],
    shading: {
      type: docx.ShadingType.CLEAR,
      fill: 'F5F5F5',
    },
  });
}

export function headingParagraph(docx: DocxModule, level: number, text: string): Paragraph {
  const headingMap = [
    docx.HeadingLevel.HEADING_1,
    docx.HeadingLevel.HEADING_2,
    docx.HeadingLevel.HEADING_3,
    docx.HeadingLevel.HEADING_4,
    docx.HeadingLevel.HEADING_5,
    docx.HeadingLevel.HEADING_6,
  ];
  return new docx.Paragraph({
    heading: headingMap[level - 1] || docx.HeadingLevel.HEADING_1,
    children: parseInlineRuns(docx, text),
    spacing: { before: 200, after: 100 },
  });
}

export function bulletParagraph(docx: DocxModule, indentSpaces: number, text: string): Paragraph {
  const level = Math.min(Math.floor(indentSpaces / 2), 8);
  return new docx.Paragraph({
    bullet: { level },
    children: parseInlineRuns(docx, text),
  });
}

export function orderedParagraph(docx: DocxModule, indentSpaces: number, text: string): Paragraph {
  const level = Math.min(Math.floor(indentSpaces / 2), 8);
  return new docx.Paragraph({
    numbering: {
      reference: 'ordered-list',
      level,
    },
    children: parseInlineRuns(docx, text),
  });
}

export function quoteParagraph(docx: DocxModule, text: string): Paragraph {
  return new docx.Paragraph({
    indent: { left: 720 },
    children: parseInlineRuns(docx, text, { italics: true }),
  });
}

export function bodyParagraph(docx: DocxModule, text: string): Paragraph {
  return new docx.Paragraph({
    children: parseInlineRuns(docx, text),
    spacing: { after: 120 },
  });
}

export function orderedListNumbering(docx: DocxModule) {
  return {
    config: [
      {
        reference: 'ordered-list',
        levels: Array.from({ length: 9 }, (_, lvl) => ({
          level: lvl,
          format: docx.LevelFormat.DECIMAL,
          text: `%${lvl + 1}.`,
          alignment: docx.AlignmentType.START,
        })),
      },
    ],
  };
}
