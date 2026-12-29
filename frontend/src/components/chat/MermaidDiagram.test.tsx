import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MermaidDiagram from './MermaidDiagram';

const { initializeMock, renderMock } = vi.hoisted(() => ({
  initializeMock: vi.fn(),
  renderMock: vi.fn(),
}));

vi.mock('mermaid', () => ({
  default: {
    initialize: initializeMock,
    render: renderMock,
  },
}));

describe('MermaidDiagram', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('initializes mermaid with strict security and renders SVG', async () => {
    const svgMarkup = '<svg data-testid="rendered-svg"><text>OK</text></svg>';
    renderMock.mockResolvedValueOnce({ svg: svgMarkup });
    const onSvgReady = vi.fn();

    render(
      <MermaidDiagram
        code={'graph TD\n  A --> B'}
        onSvgReady={onSvgReady}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('mermaid-svg-container')).toBeInTheDocument();
    });

    expect(initializeMock).toHaveBeenCalledWith(
      expect.objectContaining({
        startOnLoad: false,
        securityLevel: 'strict',
      })
    );
    expect(screen.getByTestId('rendered-svg')).toBeInTheDocument();
    expect(onSvgReady).toHaveBeenCalledWith(svgMarkup);
  });

  it('shows Ukrainian fallback alert and raw code on syntax error', async () => {
    renderMock.mockRejectedValueOnce(new Error('Parse error on line 2'));
    const onSvgReady = vi.fn();

    render(
      <MermaidDiagram
        code={'graph TD\n  invalid syntax'}
        onSvgReady={onSvgReady}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('mermaid-error-fallback')).toBeInTheDocument();
    });

    expect(
      screen.getByText(/Не вдалося побудувати діаграму Mermaid:/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Parse error on line 2/i)).toBeInTheDocument();
    expect(screen.getByText(/invalid syntax/)).toBeInTheDocument();
    expect(onSvgReady).toHaveBeenCalledWith('');
  });
});
