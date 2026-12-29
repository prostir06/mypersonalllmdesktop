import { Button } from 'react-bootstrap';
import type { Artifact } from '../../types/api';
import { useI18n } from '../../i18n/I18nContext';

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
  const { t } = useI18n();
  return (
    <div className="d-flex align-items-center gap-1">
      <Button
        variant="outline-light"
        size="sm"
        onClick={onCopy}
        aria-label={t('chat.artifact.copy')}
        title={t('chat.artifact.copyCode')}
        className="d-inline-flex align-items-center gap-1 py-1 px-2"
      >
        <span aria-hidden="true">📋</span>
        <span className="d-none d-md-inline">{t('chat.artifact.copy')}</span>
      </Button>

      {artifactType === 'docx' ? (
        <Button
          variant="outline-light"
          size="sm"
          onClick={onExportDocx}
          disabled={exportingDocx}
          aria-label={t('chat.artifact.downloadDocxLabel')}
          title={t('chat.artifact.downloadDocxLabel')}
          className="d-inline-flex align-items-center gap-1 py-1 px-2"
        >
          <span aria-hidden="true">⬇️</span>
          <span className="d-none d-md-inline">
            {exportingDocx ? t('chat.artifact.exporting') : '.docx'}
          </span>
        </Button>
      ) : artifactType === 'mermaid' ? (
        <>
          <Button
            variant="outline-light"
            size="sm"
            onClick={onExportMermaidSvg}
            disabled={!hasMermaidSvg}
            aria-label={t('chat.artifact.exportSvgLabel')}
            title={t('chat.artifact.exportSvgTitle')}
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
            aria-label={t('chat.artifact.exportPngLabel')}
            title={t('chat.artifact.exportPngTitle')}
            className="d-inline-flex align-items-center gap-1 py-1 px-2"
          >
            <span aria-hidden="true">🖼️</span>
            <span className="d-none d-md-inline">
              {exportingPng ? t('chat.artifact.exporting') : '.png'}
            </span>
          </Button>
        </>
      ) : (
        <>
          <Button
            variant="outline-light"
            size="sm"
            onClick={onDownload}
            aria-label={t('chat.artifact.download')}
            title={t('chat.artifact.downloadFile')}
            className="d-inline-flex align-items-center gap-1 py-1 px-2"
          >
            <span aria-hidden="true">⬇️</span>
            <span className="d-none d-md-inline">{t('chat.artifact.download')}</span>
          </Button>

          {artifactType === 'html' && (
            <Button
              variant="outline-light"
              size="sm"
              onClick={onExportDocx}
              disabled={exportingDocx}
              aria-label={t('chat.artifact.exportDocx')}
              title={t('chat.artifact.exportDocx')}
              className="d-inline-flex align-items-center gap-1 py-1 px-2"
            >
              <span aria-hidden="true">📄</span>
              <span className="d-none d-md-inline">
                {exportingDocx ? t('chat.artifact.exporting') : '.docx'}
              </span>
            </Button>
          )}
        </>
      )}

      <Button
        variant="outline-light"
        size="sm"
        onClick={onToggleFullscreen}
        aria-label={isFullscreen ? t('chat.artifact.collapse') : t('chat.artifact.fullscreen')}
        title={isFullscreen ? t('chat.artifact.collapse') : t('chat.artifact.fullscreen')}
        className="d-inline-flex align-items-center gap-1 py-1 px-2"
      >
        <span aria-hidden="true">{isFullscreen ? '🗗' : '⛶'}</span>
        <span className="d-none d-md-inline">
          {isFullscreen ? t('chat.artifact.collapse') : t('chat.artifact.fullscreen')}
        </span>
      </Button>

      <Button
        variant="outline-secondary"
        size="sm"
        onClick={onClose}
        aria-label={t('chat.artifact.close')}
        title={t('chat.artifact.close')}
        className="py-1 px-2"
      >
        <span aria-hidden="true">✕</span>
      </Button>
    </div>
  );
}
