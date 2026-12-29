import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import RichMarkdown, { hasMathSyntax } from './RichMarkdown';

describe('hasMathSyntax', () => {
  it('detects block and inline LaTeX math', () => {
    expect(hasMathSyntax('Inline formula $x^2 + y^2 = z^2$ here.')).toBe(true);
    expect(hasMathSyntax('$$\n\\int_0^1 x\\,dx = \\frac{1}{2}\n$$')).toBe(true);
    expect(hasMathSyntax('Equation \\(a + b = c\\)')).toBe(true);
    expect(hasMathSyntax('Display \\[E = mc^2\\]')).toBe(true);
  });

  it('ignores isolated currency amounts', () => {
    expect(hasMathSyntax('Total cost is $100 today.')).toBe(false);
    expect(hasMathSyntax('Price range: $100 and $200.')).toBe(false);
    expect(hasMathSyntax('No math in plain text.')).toBe(false);
  });
});

describe('RichMarkdown', () => {
  it('renders GFM tables, strikethrough, and task lists', () => {
    const md = [
      '| Name | Status |',
      '| --- | --- |',
      '| Task A | ~~old~~ |',
      '',
      '- [x] Done item',
      '- [ ] Pending item',
    ].join('\n');

    const { container } = render(<RichMarkdown>{md}</RichMarkdown>);

    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Task A')).toBeInTheDocument();
    expect(container.querySelector('del')?.textContent).toBe('old');

    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0]).toBeChecked();
    expect(checkboxes[1]).not.toBeChecked();
  });

  it('lazy-loads KaTeX and renders math expressions', async () => {
    const { container } = render(
      <RichMarkdown>{'Formula: $x^2 + y^2$'}</RichMarkdown>
    );

    await waitFor(() => {
      expect(container.querySelector('.katex')).not.toBeNull();
    });
  });
});
