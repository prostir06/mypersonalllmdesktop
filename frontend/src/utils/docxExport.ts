import {
  bodyParagraph,
  buildMarkdownTable,
  bulletParagraph,
  codeLineParagraph,
  headingParagraph,
  htmlToMarkdown,
  orderedListNumbering,
  orderedParagraph,
  quoteParagraph,
  type DocxModule,
} from './docxExportStyles';

export function sanitizeDocxFilename(title?: string): string {
  if (!title || !title.trim()) {
    return 'document.docx';
  }
  const strippedExtension = title.trim().replace(/\.docx$/i, '');
  const cleaned = strippedExtension
    .replace(/[^\p{L}\p{N}_-]+/gu, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) {
    return 'document.docx';
  }
  return `${cleaned}.docx`;
}

function parseMarkdownToDocxChildren(
  docx: DocxModule,
  rawContent: string
): (InstanceType<DocxModule['Paragraph']> | InstanceType<DocxModule['Table']>)[] {
  let content = rawContent;
  if (/<[a-z][\s\S]*>/i.test(content)) {
    content = htmlToMarkdown(content);
  }

  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const children: (InstanceType<DocxModule['Paragraph']> | InstanceType<DocxModule['Table']>)[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith('```')) {
      i++;
      const codeLines: string[] = [];
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      for (const cl of codeLines) {
        children.push(codeLineParagraph(docx, cl));
      }
      continue;
    }

    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }

      const table = buildMarkdownTable(docx, tableLines);
      if (table) children.push(table);
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      children.push(headingParagraph(docx, headingMatch[1].length, headingMatch[2]));
      i++;
      continue;
    }

    const bulletMatch = line.match(/^(\s*)[-*+]\s+(.*)$/);
    if (bulletMatch) {
      children.push(bulletParagraph(docx, bulletMatch[1].length, bulletMatch[2]));
      i++;
      continue;
    }

    const orderedMatch = line.match(/^(\s*)\d+\.\s+(.*)$/);
    if (orderedMatch) {
      children.push(orderedParagraph(docx, orderedMatch[1].length, orderedMatch[2]));
      i++;
      continue;
    }

    if (trimmed.startsWith('>')) {
      children.push(quoteParagraph(docx, trimmed.replace(/^>\s*/, '')));
      i++;
      continue;
    }

    children.push(bodyParagraph(docx, trimmed));
    i++;
  }

  return children;
}

export async function buildDocxBuffer(
  content: string,
  title?: string
): Promise<Uint8Array> {
  const docx = await import('docx');
  const children = parseMarkdownToDocxChildren(docx, content);

  const doc = new docx.Document({
    title: title || undefined,
    numbering: orderedListNumbering(docx),
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  const arrayBuffer = await docx.Packer.toArrayBuffer(doc);
  return new Uint8Array(arrayBuffer);
}

export async function downloadArtifactAsDocx(
  content: string,
  title?: string
): Promise<void> {
  const bytes = await buildDocxBuffer(content, title);
  const blob = new Blob([bytes as unknown as BlobPart], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  const filename = sanitizeDocxFilename(title);
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
  } finally {
    // Звільняємо URL об'єкта навіть у разі збою генерації події завантаження
    URL.revokeObjectURL(url);
  }
}
