import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Button } from 'react-bootstrap';
import type { Artifact } from '../../types/api';
import { toast } from 'react-toastify';
import { copyTextWithToast } from '../../utils/clipboard';
import { downloadTextFile } from '../../hooks/useChatExport';
import { injectArtifactGuard } from './artifactGuard';
import { downloadArtifactAsDocx } from '../../utils/docxExport';
import {
  downloadMermaidPng,
  downloadMermaidSvg,
  sanitizeArtifactFilename,
} from '../../utils/mermaidExport';
import RichMarkdown from './RichMarkdown';
import ArtifactHeaderActions from './ArtifactHeaderActions';
import { useI18n } from '../../i18n/I18nContext';
import '../../styles/chat/_chat-layout.css';

const LazyMermaidDiagram = lazy(() => import('./MermaidDiagram'));

export interface ArtifactPanelProps {
  artifact: Artifact;
  onClose: () => void;
}

export function buildSafeSrcDoc(artifact: Artifact): string {
  if (artifact.type === 'svg') {
    return injectArtifactGuard(`<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>*, *::before, *::after { box-sizing: border-box; } html, body { margin: 0; padding: 0; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background-color: #ffffff; overflow: auto; } svg { max-width: 95%; max-height: 95%; height: auto; }</style>
</head><body>${artifact.content}</body></html>`);
  }

  const isFullDocument =
    /<html\b/i.test(artifact.content) || /<!doctype\b/i.test(artifact.content);

  if (isFullDocument) {
    return injectArtifactGuard(artifact.content);
  }

  return injectArtifactGuard(`<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>*, *::before, *::after { box-sizing: border-box; } body { margin: 0; padding: 1rem; font-family: Inter, system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; line-height: 1.5; color: #212529; background-color: #ffffff; }</style>
</head><body>${artifact.content}</body></html>`);
}

export default function ArtifactPanel({ artifact, onClose }: ArtifactPanelProps) {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<'preview' | 'edit' | 'code'>('preview');
  const [editedContent, setEditedContent] = useState<string>(artifact.content ?? '');
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [prevId, setPrevId] = useState<string>(artifact.id);
  const [prevContent, setPrevContent] = useState<string>(artifact.content ?? '');
  const [exportingDocx, setExportingDocx] = useState<boolean>(false);
  const [exportingPng, setExportingPng] = useState<boolean>(false);
  const [renderedMermaidSvg, setRenderedMermaidSvg] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // Sync state during render when artifact id changes or content streams (standard React pattern)
  if (prevId !== artifact.id) {
    setPrevId(artifact.id);
    setEditedContent(artifact.content ?? '');
    setPrevContent(artifact.content ?? '');
    setIsDirty(false);
    setRenderedMermaidSvg('');
  } else if (!isDirty && prevContent !== artifact.content) {
    setPrevContent(artifact.content ?? '');
    setEditedContent(artifact.content ?? '');
  }

  const effectiveTab =
    artifact.type === 'svg' && activeTab === 'edit' ? 'preview' : activeTab;

  const usesSandboxIframe = artifact.type === 'html' || artifact.type === 'svg';

  const safeDoc = useMemo(
    () => (usesSandboxIframe ? buildSafeSrcDoc({ ...artifact, content: editedContent }) : ''),
    [artifact, editedContent, usesSandboxIframe]
  );

  // Isolated /artifact-sandbox.html avoids inheriting parent's strict script-src 'self' CSP.
  const sendArtifactToSandbox = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage({ type: 'ARTIFACT_RENDER', html: safeDoc }, '*');
  }, [safeDoc]);

  useEffect(() => {
    if (effectiveTab !== 'preview' || !usesSandboxIframe) return;
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (event.data?.type === 'ARTIFACT_SANDBOX_READY') {
        sendArtifactToSandbox();
      }
      if (event.data?.type === 'ARTIFACT_NAV_BLOCKED') {
        toast.info(t('chat.artifact.navBlocked'));
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [effectiveTab, usesSandboxIframe, sendArtifactToSandbox, t]);

  useEffect(() => {
    if (effectiveTab === 'preview' && usesSandboxIframe) {
      sendArtifactToSandbox();
    }
  }, [effectiveTab, usesSandboxIframe, sendArtifactToSandbox]);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  const lineCount = useMemo(
    () => editedContent.split('\n').length,
    [editedContent]
  );

  const handleCopy = () => {
    copyTextWithToast(editedContent, t('chat.artifact.codeCopied'));
  };

  const handleDownload = () => {
    const extension = artifact.type === 'svg' ? 'svg' : 'html';
    const mimeType =
      artifact.type === 'svg'
        ? 'image/svg+xml;charset=utf-8'
        : 'text/html;charset=utf-8';
    const safeTitle = sanitizeArtifactFilename(artifact.title);
    try {
      downloadTextFile(editedContent, `${safeTitle}.${extension}`, mimeType);
    } catch (err: unknown) {
      console.error('Artifact download failed:', err);
      toast.error(t('chat.artifact.downloadFailed'));
    }
  };

  const handleExportMermaidSvg = () => {
    if (!renderedMermaidSvg) return;
    try {
      downloadMermaidSvg(renderedMermaidSvg, artifact.title);
    } catch (err: unknown) {
      console.error('Mermaid SVG export failed:', err);
      toast.error(t('chat.artifact.svgDownloadFailed'));
    }
  };

  const handleExportMermaidPng = async () => {
    if (!renderedMermaidSvg) return;
    try {
      setExportingPng(true);
      await downloadMermaidPng(renderedMermaidSvg, artifact.title);
    } catch (err: unknown) {
      console.error('Mermaid PNG export failed:', err);
      toast.error(t('chat.artifact.pngExportFailed'));
    } finally {
      setExportingPng(false);
    }
  };

  const handleExportDocx = async () => {
    try {
      setExportingDocx(true);
      await downloadArtifactAsDocx(editedContent, artifact.title);
    } catch (err) {
      toast.error(t('chat.artifact.docxExportFailed'));
      console.error('Docx export failed:', err);
    } finally {
      setExportingDocx(false);
    }
  };

  const handleResetEdit = () => {
    setEditedContent(artifact.content ?? '');
    setIsDirty(false);
  };

  const containerClasses = isFullscreen
    ? 'artifact-panel card bg-dark text-light border-secondary shadow-lg position-fixed top-0 start-0 w-100 h-100 m-0 rounded-0'
    : 'artifact-panel card bg-dark text-light border-secondary shadow-sm h-100 rounded';

  const contentMinHeight = isFullscreen ? 'calc(100dvh - 120px)' : '240px';

  return (
    <div
      data-testid="artifact-panel"
      className={containerClasses}
      style={isFullscreen ? { zIndex: 1050 } : undefined}
    >
      {/* Header */}
      <div className="card-header bg-dark border-bottom border-secondary d-flex flex-wrap align-items-center justify-content-between p-2 gap-2">
        <div className="d-flex align-items-center gap-2 overflow-hidden me-auto">
          <Badge bg="primary" className="text-uppercase px-2 py-1">
            {artifact.type.toUpperCase()}
          </Badge>
          <h6 className="mb-0 text-truncate text-light fw-semibold">
            {artifact.title}
          </h6>
        </div>

        <ArtifactHeaderActions
          artifactType={artifact.type}
          exportingDocx={exportingDocx}
          exportingPng={exportingPng}
          hasMermaidSvg={Boolean(renderedMermaidSvg)}
          isFullscreen={isFullscreen}
          onCopy={handleCopy}
          onDownload={handleDownload}
          onExportDocx={handleExportDocx}
          onExportMermaidSvg={handleExportMermaidSvg}
          onExportMermaidPng={handleExportMermaidPng}
          onToggleFullscreen={() => setIsFullscreen((prev) => !prev)}
          onClose={onClose}
        />
      </div>

      {/* Tabs */}
      <div className="d-flex align-items-center gap-1 border-bottom border-secondary px-3 py-2 bg-dark">
        <button
          type="button"
          className={`btn btn-sm ${
            effectiveTab === 'preview'
              ? 'btn-secondary text-white fw-semibold'
              : 'btn-outline-secondary'
          }`}
          onClick={() => setActiveTab('preview')}
          aria-pressed={effectiveTab === 'preview'}
          aria-label={t('chat.artifact.previewLabel')}
        >
          {t('chat.artifact.previewTab')}
        </button>

        {(artifact.type === 'docx' ||
          artifact.type === 'html' ||
          artifact.type === 'mermaid') && (
          <button
            type="button"
            className={`btn btn-sm ${
              effectiveTab === 'edit'
                ? 'btn-secondary text-white fw-semibold'
                : 'btn-outline-secondary'
            }`}
            onClick={() => setActiveTab('edit')}
            aria-pressed={effectiveTab === 'edit'}
            aria-label={t('chat.artifact.editLabel')}
          >
            {t('chat.artifact.editTab')}
          </button>
        )}

        <button
          type="button"
          className={`btn btn-sm ${
            effectiveTab === 'code'
              ? 'btn-secondary text-white fw-semibold'
              : 'btn-outline-secondary'
          }`}
          onClick={() => setActiveTab('code')}
          aria-pressed={effectiveTab === 'code'}
          aria-label={t('chat.artifact.codeLabel')}
        >
          {t('chat.artifact.codeTab')}
        </button>
      </div>

      {/* Body */}
      <div className="card-body p-2 d-flex flex-column flex-grow-1 overflow-hidden bg-dark">
        {effectiveTab === 'preview' ? (
          artifact.type === 'docx' ? (
            <div
              className="artifact-docx-viewport"
              style={{ minHeight: contentMinHeight }}
            >
              <div
                className="artifact-docx-sheet"
                data-testid="artifact-docx-sheet"
              >
                <RichMarkdown>{editedContent}</RichMarkdown>
              </div>
            </div>
          ) : artifact.type === 'mermaid' ? (
            <div
              className="w-100 flex-grow-1 overflow-auto rounded bg-dark p-3 border border-secondary"
              style={{ minHeight: contentMinHeight }}
            >
              <Suspense
                fallback={
                  <div className="text-muted small p-2">
                    {t('chat.artifact.loadingMermaid')}
                  </div>
                }
              >
                <LazyMermaidDiagram
                  code={editedContent}
                  onSvgReady={setRenderedMermaidSvg}
                />
              </Suspense>
            </div>
          ) : (
            <div
              className="w-100 flex-grow-1 rounded overflow-hidden d-flex flex-column"
              style={{ minHeight: contentMinHeight }}
            >
              <iframe
                key={`${artifact.id}-${artifact.type}`}
                ref={iframeRef}
                data-testid="artifact-iframe"
                title={artifact.title}
                sandbox="allow-scripts"
                src="/artifact-sandbox.html"
                onLoad={sendArtifactToSandbox}
                className="w-100 h-100 border-0 bg-white rounded flex-grow-1"
                style={{ minHeight: contentMinHeight }}
              />
            </div>
          )
        ) : effectiveTab === 'edit' ? (
          <div
            className="w-100 flex-grow-1 d-flex flex-column rounded bg-dark p-2 border border-secondary"
            style={{ minHeight: contentMinHeight }}
          >
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="text-secondary small">
                {isDirty ? t('chat.artifact.dirtyChanges') : t('chat.artifact.editMode')}
              </span>
              {isDirty && (
                <Button
                  variant="outline-warning"
                  size="sm"
                  onClick={handleResetEdit}
                  className="py-0 px-2 small"
                  aria-label={t('chat.artifact.resetChanges')}
                >
                  {t('chat.artifact.resetChanges')}
                </Button>
              )}
            </div>
            <textarea
              data-testid="artifact-editor-textarea"
              aria-label={t('chat.artifact.editorLabel')}
              className="artifact-editor-textarea"
              value={editedContent}
              onChange={(e) => {
                setEditedContent(e.target.value);
                setIsDirty(true);
              }}
              placeholder={t('chat.artifact.editorPlaceholder')}
              spellCheck={false}
            />
          </div>
        ) : (
          <div
            className="w-100 flex-grow-1 overflow-auto rounded bg-black p-3 border border-secondary"
            style={{ minHeight: contentMinHeight }}
          >
            <div className="text-secondary small mb-2 d-flex justify-content-between align-items-center">
              <span>
                {lineCount} {lineCount === 1 ? t('chat.artifact.lineSingular') : t('chat.artifact.linePlural')}
              </span>
              <span className="text-uppercase">
                {artifact.language || artifact.type}
              </span>
            </div>
            <pre
              className="m-0 text-light"
              style={{
                fontFamily:
                  'SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                fontSize: '0.875rem',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              <code data-testid="artifact-raw-code">{editedContent}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
