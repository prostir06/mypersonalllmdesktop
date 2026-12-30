export type DocxModule = typeof import('docx');

type TextRun = InstanceType<DocxModule['TextRun']>;
type Paragraph = InstanceType<DocxModule['Paragraph']>;
type Table = InstanceType<DocxModule['Table']>;

const ENTITY_MAP: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' ',
};

function decodeBasicEntities(text: string): string {
  return text.replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (entity) => ENTITY_MAP[entity] ?? entity);
}

/**
 * Pure character-level state-machine HTML-to-Markdown converter.
 * Avoids DOMParser (CodeQL js/xss-through-dom) and regex tag-stripping.
 */
export function htmlToMarkdown(html: string): string {
  const out: string[] = [];
  let skipTag: 'script' | 'style' | null = null;
  let headingLevel = 0;
  let blockBuffer = '';
  let inParagraph = false;
  const listStack: Array<{ type: 'ul' } | { type: 'ol'; index: number }> = [];
  let inLi = false;
  let liBuffer = '';
  let inTable = false;
  let tableRows: string[][] = [];
  let currentRow: string[] | null = null;
  let inCell = false;
  let cellBuffer = '';

  const appendText = (chunk: string) => {
    if (skipTag || !chunk) return;
    if (inCell) {
      cellBuffer += chunk;
    } else if (inLi) {
      liBuffer += chunk;
    } else if (headingLevel > 0 || inParagraph) {
      blockBuffer += chunk;
    } else if (!inTable) {
      out.push(chunk);
    }
  };

  let i = 0;
  const len = html.length;
  while (i < len) {
    const ch = html[i];
    if (ch !== '<') {
      const nextLt = html.indexOf('<', i);
      const end = nextLt === -1 ? len : nextLt;
      appendText(decodeBasicEntities(html.slice(i, end)));
      i = end;
      continue;
    }

    // Find closing '>' respecting quoted attribute values
    let j = i + 1;
    let quote: '"' | "'" | null = null;
    while (j < len) {
      const c = html[j];
      if (quote) {
        if (c === quote) quote = null;
      } else if (c === '"' || c === "'") {
        quote = c;
      } else if (c === '>') {
        break;
      }
      j++;
    }
    if (j >= len) {
      // Unclosed '<' — treat as literal text outside script/style
      appendText(decodeBasicEntities(html.slice(i)));
      break;
    }

    const rawTag = html.slice(i + 1, j).trim();
    i = j + 1;
    if (!rawTag || rawTag.startsWith('!')) continue;

    const isClosing = rawTag.startsWith('/');
    const nameMatch = (isClosing ? rawTag.slice(1) : rawTag).trim().match(/^([a-zA-Z0-9]+)/);
    if (!nameMatch) continue;
    const tag = nameMatch[1].toLowerCase();

    if (skipTag) {
      if (isClosing && tag === skipTag) {
        skipTag = null;
      }
      continue;
    }

    if (!isClosing && (tag === 'script' || tag === 'style')) {
      if (!rawTag.endsWith('/')) {
        skipTag = tag;
      }
      continue;
    }

    if (tag === 'br' && !isClosing) {
      appendText('\n');
      continue;
    }
    if (tag === 'hr' && !isClosing) {
      out.push('\n---\n');
      continue;
    }

    if (/^h[1-6]$/.test(tag)) {
      if (!isClosing) {
        headingLevel = Number(tag[1]);
        blockBuffer = '';
      } else if (headingLevel > 0) {
        out.push(`\n${'#'.repeat(headingLevel)} ${blockBuffer.trim()}\n\n`);
        headingLevel = 0;
        blockBuffer = '';
      }
      continue;
    }

    if (tag === 'p') {
      if (!isClosing) {
        inParagraph = true;
        blockBuffer = '';
      } else if (inParagraph) {
        out.push(`\n${blockBuffer.trim()}\n\n`);
        inParagraph = false;
        blockBuffer = '';
      }
      continue;
    }

    if (tag === 'ul' || tag === 'ol') {
      if (!isClosing) {
        listStack.push(tag === 'ul' ? { type: 'ul' } : { type: 'ol', index: 0 });
        out.push('\n');
      } else {
        listStack.pop();
        out.push('\n');
      }
      continue;
    }

    if (tag === 'li') {
      if (!isClosing) {
        inLi = true;
        liBuffer = '';
      } else if (inLi) {
        const top = listStack[listStack.length - 1];
        if (top?.type === 'ol') {
          top.index += 1;
          out.push(`${top.index}. ${liBuffer.trim()}\n`);
        } else {
          out.push(`- ${liBuffer.trim()}\n`);
        }
        inLi = false;
        liBuffer = '';
      }
      continue;
    }

    if (tag === 'table') {
      if (!isClosing) {
        inTable = true;
        tableRows = [];
      } else if (inTable) {
        if (tableRows.length > 0) {
          const [first, ...rest] = tableRows;
          const header = `| ${first.join(' | ')} |\n| ${first.map(() => '---').join(' | ')} |\n`;
          out.push(`\n${header}${rest.map((r) => `| ${r.join(' | ')} |`).join('\n')}\n`);
        }
        inTable = false;
        tableRows = [];
      }
      continue;
    }

    if (tag === 'tr' && inTable) {
      if (!isClosing) {
        currentRow = [];
      } else if (currentRow) {
        if (currentRow.length > 0) tableRows.push(currentRow);
        currentRow = null;
      }
      continue;
    }

    if ((tag === 'th' || tag === 'td') && inTable && currentRow) {
      if (!isClosing) {
        inCell = true;
        cellBuffer = '';
      } else if (inCell) {
        currentRow.push(cellBuffer.trim());
        inCell = false;
        cellBuffer = '';
      }
    }
  }

  return out.join('');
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
