import { useEffect, useId, useRef, useState } from 'react';
import { Alert, Button } from 'react-bootstrap';
import { copyTextWithToast } from '../../utils/clipboard';
import { useI18n } from '../../i18n/I18nContext';

export interface MermaidDiagramProps {
  code: string;
  onSvgReady?: (svg: string) => void;
  showInlineControls?: boolean;
}

function getMermaidTheme(): 'default' | 'dark' {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.getAttribute('data-theme') === 'light'
    ? 'default'
    : 'dark';
}

export default function MermaidDiagram({
  code,
  onSvgReady,
  showInlineControls = false,
}: MermaidDiagramProps) {
  const { t } = useI18n();
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const renderCounterRef = useRef(0);
  const [svg, setSvg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showCode, setShowCode] = useState<boolean>(false);

  const trimmed = code.trim();

  useEffect(() => {
    if (!trimmed) {
      onSvgReady?.('');
      return;
    }

    let cancelled = false;
    const renderId = `mermaid-${reactId}-${++renderCounterRef.current}`;

    void import('mermaid')
      .then(async (mod) => {
        const mermaid = mod.default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: getMermaidTheme(),
        });
        const result = await mermaid.render(renderId, trimmed);
        if (!cancelled) {
          setSvg(result.svg);
          setErrorMsg(null);
          onSvgReady?.(result.svg);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : t('chat.mermaid.unknownSyntaxError');
          setSvg('');
          setErrorMsg(message);
          onSvgReady?.('');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [trimmed, reactId, onSvgReady, t]);

  if (!trimmed) {
    return null;
  }

  if (errorMsg) {
    return (
      <div className="my-2" data-testid="mermaid-error-fallback">
        <Alert variant="warning" className="py-2 px-3 mb-2 small">
          <strong>{t('chat.mermaid.renderFailedPrefix')}</strong> {errorMsg}
        </Alert>
        <pre className="m-0 p-2 rounded bg-black text-light small overflow-auto">
          <code>{code}</code>
        </pre>
      </div>
    );
  }

  return (
    <div className="my-2 rounded border border-secondary p-2 bg-dark bg-opacity-50">
      {showInlineControls && (
        <div className="d-flex justify-content-end align-items-center gap-1 mb-2">
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={() => setShowCode((prev) => !prev)}
            style={{ fontSize: '0.7rem', padding: '2px 8px' }}
          >
            {showCode ? t('chat.mermaid.showDiagram') : t('chat.mermaid.showCode')}
          </Button>
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={() => copyTextWithToast(code, t('chat.mermaid.codeCopied'))}
            style={{ fontSize: '0.7rem', padding: '2px 8px' }}
          >
            <span aria-hidden="true">📋</span> Copy
          </Button>
        </div>
      )}

      {showCode ? (
        <pre className="m-0 p-2 rounded bg-black text-light small overflow-auto">
          <code>{code}</code>
        </pre>
      ) : svg ? (
        <div
          className="mermaid-diagram-surface d-flex justify-content-center overflow-auto"
          data-testid="mermaid-svg-container"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="text-muted small p-2" data-testid="mermaid-loading">
          {t('chat.mermaid.rendering')}
        </div>
      )}
    </div>
  );
}
