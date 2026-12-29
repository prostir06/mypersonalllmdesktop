import { useCallback } from 'react';
import { toast } from 'react-toastify';
import type { AxiosError } from 'axios';
import type { jsPDF } from 'jspdf';
import { conversationAPI } from '../services/api';
import type { Message } from '../types/api';
import { applyUnicodeFont } from '../utils/pdfFont';
import { getCurrentLocale, translateCurrent } from '../i18n/messages';

type UseChatExportArgs = {
  conversationId: string | number | null | undefined;
  messages: Message[];
};

export function downloadBlobFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function downloadTextFile(
  content: string,
  filename: string,
  type: string
): void {
  downloadBlobFile(new Blob([content], { type }), filename);
}

function buildMarkdownExport(messages: Message[]): string {
  const dateStr = new Date().toLocaleDateString(
    getCurrentLocale() === 'en' ? 'en-US' : 'uk-UA'
  );
  const header = translateCurrent('hooksUi.exportChat.mdHeader', { date: dateStr });
  const body = messages
    .map(
      (message) =>
        `## ${
          message.role === 'user'
            ? translateCurrent('hooksUi.exportChat.userHeading')
            : translateCurrent('hooksUi.exportChat.assistantHeading')
        }\n\n${message.content}`
    )
    .join('\n\n---\n\n');
  return header + body;
}

async function renderPdfLines(doc: jsPDF, text: string): Promise<void> {
  await applyUnicodeFont(doc);
  doc.setFontSize(12);
  let y = 40;
  const lines = doc.splitTextToSize(text, 515);
  for (const line of lines) {
    if (y > 780) {
      doc.addPage();
      y = 40;
    }
    doc.text(line, 40, y);
    y += 14;
  }
}

async function createPdf(): Promise<jsPDF> {
  const { jsPDF } = await import('jspdf');
  return new jsPDF({ unit: 'pt', format: 'a4' });
}

export async function buildPdfFromMarkdown(markdown: string): Promise<Blob> {
  const doc = await createPdf();
  await renderPdfLines(doc, markdown);
  return doc.output('blob');
}

export async function buildPdfFromMessages(messages: Message[]): Promise<Blob> {
  const doc = await createPdf();
  await applyUnicodeFont(doc);
  doc.setFontSize(12);
  let y = 40;

  for (const message of messages) {
    const header =
      message.role === 'user'
        ? translateCurrent('hooksUi.exportChat.pdfUser')
        : translateCurrent('hooksUi.exportChat.pdfAssistant');
    const lines = doc.splitTextToSize(`${header}\n${message.content}`, 515);

    for (const line of lines) {
      if (y > 780) {
        doc.addPage();
        y = 40;
      }

      doc.text(line, 40, y);
      y += 14;
    }

    y += 16;
  }

  return doc.output('blob');
}

export function useChatExport({ conversationId, messages }: UseChatExportArgs) {
  const exportMarkdown = useCallback(async () => {
    if (!conversationId && messages.length === 0) {
      toast.warn(translateCurrent('hooksUi.exportChat.noMessages'));
      return;
    }

    try {
      if (conversationId) {
        const res = await conversationAPI.export(conversationId, 'md');
        const { content, filename } = res.data;
        downloadTextFile(
          content,
          filename || `chat-export-${Date.now()}.md`,
          'text/markdown;charset=utf-8'
        );
      } else {
        downloadTextFile(
          buildMarkdownExport(messages),
          `chat-export-${Date.now()}.md`,
          'text/markdown;charset=utf-8'
        );
      }
      toast.success(translateCurrent('hooksUi.exportChat.mdSuccess'));
    } catch (err: unknown) {
      console.warn('Chat export failed:', err);
      const ax = err as AxiosError<{ error?: string }>;
      toast.error(ax.response?.data?.error || translateCurrent('hooksUi.exportChat.exportError'));
    }
  }, [conversationId, messages]);

  const exportPdf = useCallback(async () => {
    if (!conversationId && messages.length === 0) {
      toast.warn(translateCurrent('hooksUi.exportChat.noMessages'));
      return;
    }

    try {
      const blob = conversationId
        ? await (async () => {
            const res = await conversationAPI.export(conversationId, 'md');
            return buildPdfFromMarkdown(res.data.content);
          })()
        : await buildPdfFromMessages(messages);
      downloadBlobFile(blob, `chat-export-${Date.now()}.pdf`);
      toast.success(translateCurrent('hooksUi.exportChat.pdfSuccess'));
    } catch (err: unknown) {
      console.warn('Chat export failed:', err);
      const ax = err as AxiosError<{ error?: string }>;
      toast.error(ax.response?.data?.error || translateCurrent('hooksUi.exportChat.exportError'));
    }
  }, [conversationId, messages]);

  return { exportMarkdown, exportPdf };
}
