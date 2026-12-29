import { Button } from 'react-bootstrap';
import type { Artifact } from '../../types/api';

export interface ArtifactHeaderActionsProps {
  artifactType: Artifact['type'];
  exportingDocx: boolean;
  exportingPng: boolean;
  hasMermaidSvg: boolean;
  isFullscreen: boolean;
  onCopy: () => void;
  onDownload: () => void;
  onExportDocx: () => void;
  onExportMermaidSvg: () => void;
  onExportMermaidPng: () => void;
  onToggleFullscreen: () => void;
  onClose: () => void;
}

export default function ArtifactHeaderActions({
  artifactType,
  exportingDocx,
  exportingPng,
  hasMermaidSvg,
  isFullscreen,
  onCopy,
  onDownload,
  onExportDocx,
  onExportMermaidSvg,
  onExportMermaidPng,
  onToggleFullscreen,
  onClose,
}: ArtifactHeaderActionsProps) {
  return (
    <div className="d-flex align-items-center gap-1">
      <Button
        variant="outline-light"
        size="sm"
        onClick={onCopy}
        aria-label="Копіювати"
        title="Копіювати код"
        className="d-inline-flex align-items-center gap-1 py-1 px-2"
      >
        <span aria-hidden="true">📋</span>
        <span className="d-none d-md-inline">Копіювати</span>
      </Button>

      {artifactType === 'docx' ? (
        <Button
          variant="outline-light"
          size="sm"
          onClick={onExportDocx}
          disabled={exportingDocx}
          aria-label="Завантажити документ у форматі Word (.docx)"
          title="Завантажити документ у форматі Word (.docx)"
          className="d-inline-flex align-items-center gap-1 py-1 px-2"
        >
          <span aria-hidden="true">⬇️</span>
          <span className="d-none d-md-inline">
            {exportingDocx ? 'Експорт...' : '.docx'}
          </span>
        </Button>
      ) : artifactType === 'mermaid' ? (
        <>
          <Button
            variant="outline-light"
            size="sm"
            onClick={onExportMermaidSvg}
            disabled={!hasMermaidSvg}
            aria-label="Експорт діаграми у SVG"
            title="Завантажити діаграму (.svg)"
            className="d-inline-flex align-items-center gap-1 py-1 px-2"
          >
            <span aria-hidden="true">⬇️</span>
            <span className="d-none d-md-inline">.svg</span>
          </Button>
          <Button
            variant="outline-light"
            size="sm"
            onClick={onExportMermaidPng}
            disabled={!hasMermaidSvg || exportingPng}
            aria-label="Експорт діаграми у PNG"
            title="Завантажити діаграму (.png)"
            className="d-inline-flex align-items-center gap-1 py-1 px-2"
          >
            <span aria-hidden="true">🖼️</span>
            <span className="d-none d-md-inline">
              {exportingPng ? 'Експорт...' : '.png'}
            </span>
          </Button>
        </>
      ) : (
        <>
          <Button
            variant="outline-light"
            size="sm"
            onClick={onDownload}
            aria-label="Завантажити"
            title="Завантажити файл"
            className="d-inline-flex align-items-center gap-1 py-1 px-2"
          >
            <span aria-hidden="true">⬇️</span>
            <span className="d-none d-md-inline">Завантажити</span>
          </Button>

          {artifactType === 'html' && (
            <Button
              variant="outline-light"
              size="sm"
              onClick={onExportDocx}
              disabled={exportingDocx}
              aria-label="Експорт у Word (.docx)"
              title="Експорт у Word (.docx)"
              className="d-inline-flex align-items-center gap-1 py-1 px-2"
            >
              <span aria-hidden="true">📄</span>
              <span className="d-none d-md-inline">
                {exportingDocx ? 'Експорт...' : '.docx'}
              </span>
            </Button>
          )}
        </>
      )}

      <Button
        variant="outline-light"
        size="sm"
        onClick={onToggleFullscreen}
        aria-label={isFullscreen ? 'Згорнути' : 'На весь екран'}
        title={isFullscreen ? 'Згорнути' : 'На весь екран'}
        className="d-inline-flex align-items-center gap-1 py-1 px-2"
      >
        <span aria-hidden="true">{isFullscreen ? '🗗' : '⛶'}</span>
        <span className="d-none d-md-inline">
          {isFullscreen ? 'Згорнути' : 'На весь екран'}
        </span>
      </Button>

      <Button
        variant="outline-secondary"
        size="sm"
        onClick={onClose}
        aria-label="Закрити"
        title="Закрити"
        className="py-1 px-2"
      >
        <span aria-hidden="true">✕</span>
      </Button>
    </div>
  );
}
