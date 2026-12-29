import { describe, expect, it } from 'vitest';
import { parseArtifacts } from './artifactParser';

describe('artifactParser', () => {
  it('detects full HTML document as an HTML artifact with heading title', () => {
    const markdown = `
Ось інтерактивний документ:
\`\`\`html
<!DOCTYPE html>
<html>
<body>
  <h1>Hello</h1>
</body>
</html>
\`\`\`
Сподіваюся, вам сподобається!
`;

    const artifacts = parseArtifacts(markdown);
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0]).toMatchObject({
      id: 'artifact-1',
      type: 'html',
      language: 'html',
      title: 'Hello',
    });
    expect(artifacts[0].content).toContain('<!DOCTYPE html>');
    expect(artifacts[0].content).toContain('<h1>Hello</h1>');
  });

  it('detects HTML snippet with HTML elements as an HTML artifact with fallback title', () => {
    const markdown = `
\`\`\`html
<div class="card">
  <p>Hello world</p>
</div>
\`\`\`
`;

    const artifacts = parseArtifacts(markdown);
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0]).toMatchObject({
      id: 'artifact-1',
      type: 'html',
      language: 'html',
      title: 'Інтерактивний HTML',
    });
    expect(artifacts[0].content).toBe('<div class="card">\n  <p>Hello world</p>\n</div>');
  });

  it('detects xml block containing svg as an SVG artifact', () => {
    const markdown = `
\`\`\`xml
<svg viewBox="0 0 100 100">
  <circle cx="50" cy="50" r="40" fill="blue" />
</svg>
\`\`\`
`;

    const artifacts = parseArtifacts(markdown);
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0]).toMatchObject({
      id: 'artifact-1',
      type: 'svg',
      language: 'svg',
      title: 'Векторне зображення SVG',
    });
    expect(artifacts[0].content).toContain('<circle cx="50" cy="50" r="40"');
  });

  it('detects svg block as an SVG artifact with title from svg title tag', () => {
    const markdown = `
\`\`\`svg
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <title>Діаграма мережі</title>
  <rect width="100" height="100" fill="green" />
</svg>
\`\`\`
`;

    const artifacts = parseArtifacts(markdown);
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0]).toMatchObject({
      id: 'artifact-1',
      type: 'svg',
      language: 'svg',
      title: 'Діаграма мережі',
    });
  });

  it('ignores plain code blocks such as javascript, python, and non-svg xml', () => {
    const markdown = `
\`\`\`javascript
console.log('Hello, world!');
\`\`\`

\`\`\`python
def foo():
    return 42
\`\`\`

\`\`\`xml
<config>
  <setting name="debug" value="true" />
</config>
\`\`\`

\`\`\`json
{ "status": "ok" }
\`\`\`
`;

    const artifacts = parseArtifacts(markdown);
    expect(artifacts).toEqual([]);
  });

  it('extracts title from comment with title prefix inside code block', () => {
    const markdown = `
\`\`\`html
<!-- title: Картка профілю -->
<div class="profile-card">
  <span>Іван Франко</span>
</div>
\`\`\`
`;

    const artifacts = parseArtifacts(markdown);
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0].title).toBe('Картка профілю');
  });

  it('extracts title from leading comment without title prefix', () => {
    const markdown = `
\`\`\`html
<!-- Картка профілю -->
<div class="profile-card">
  <span>Іван Франко</span>
</div>
\`\`\`
`;

    const artifacts = parseArtifacts(markdown);
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0].title).toBe('Картка профілю');
  });

  it('extracts title from comment immediately preceding code block in markdown', () => {
    const markdown = `
<!-- title: Зовнішній заголовок -->
\`\`\`html
<div class="box">
  <p>Вміст</p>
</div>
\`\`\`
`;

    const artifacts = parseArtifacts(markdown);
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0].title).toBe('Зовнішній заголовок');
  });

  it('extracts title from html title tag when present', () => {
    const markdown = `
\`\`\`html
<!DOCTYPE html>
<html>
<head>
  <title>Калькулятор податків</title>
</head>
<body>
  <div>Калькулятор</div>
</body>
</html>
\`\`\`
`;

    const artifacts = parseArtifacts(markdown);
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0].title).toBe('Калькулятор податків');
  });

  it('extracts title from first heading tag (h1-h6) when present', () => {
    const markdown = `
\`\`\`html
<section>
  <h2>Статистика продажів</h2>
  <canvas id="chart"></canvas>
</section>
\`\`\`
`;

    const artifacts = parseArtifacts(markdown);
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0].title).toBe('Статистика продажів');
  });

  it('handles multiple artifacts in a single message with sequential ids', () => {
    const markdown = `
Ось віджет форми:
\`\`\`html
<!-- title: Форма реєстрації -->
<form>
  <button type="submit">Надіслати</button>
</form>
\`\`\`

І графічна іконка:
\`\`\`svg
<svg viewBox="0 0 50 50">
  <title>Іконка успіху</title>
  <circle cx="25" cy="25" r="20" fill="green" />
</svg>
\`\`\`
`;

    const artifacts = parseArtifacts(markdown);
    expect(artifacts).toHaveLength(2);
    expect(artifacts[0]).toMatchObject({
      id: 'artifact-1',
      type: 'html',
      title: 'Форма реєстрації',
    });
    expect(artifacts[1]).toMatchObject({
      id: 'artifact-2',
      type: 'svg',
      title: 'Іконка успіху',
    });
  });

  it('ignores empty, whitespace-only, or invalid code blocks safely without throwing', () => {
    expect(parseArtifacts('')).toEqual([]);
    expect(parseArtifacts(null as unknown as string)).toEqual([]);
    expect(parseArtifacts(undefined as unknown as string)).toEqual([]);
    expect(parseArtifacts(123 as unknown as string)).toEqual([]);

    const emptyBlocks = `
\`\`\`html
\`\`\`

\`\`\`html
   
\`\`\`

\`\`\`svg
\`\`\`

\`\`\`html
Це просто текст без жодних HTML тегів.
\`\`\`
`;

    expect(parseArtifacts(emptyBlocks)).toEqual([]);
  });

  it('detects unclosed trailing HTML code block cut off at EOF by token limit', () => {
    const truncatedMarkdown = `
Ось код опитування:
\`\`\`html
<!DOCTYPE html>
<html lang="uk">
<head>
  <title>Опитування з валідацією</title>
</head>
<body>
  <div class="form-container">
    <h1>Опитування</h1>
    <!-- Поле 5: Коментар (Необов'язкове, Текст)`;

    const artifacts = parseArtifacts(truncatedMarkdown);
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0]).toMatchObject({
      id: 'artifact-1',
      type: 'html',
      language: 'html',
      title: 'Опитування з валідацією',
    });
    expect(artifacts[0].content).toContain('<h1>Опитування</h1>');
  });

  it('detects unclosed trailing SVG code block cut off at EOF', () => {
    const truncatedSvg = `
\`\`\`svg
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <circle cx="50" cy="50" r="40" fill="purple" />`;

    const artifacts = parseArtifacts(truncatedSvg);
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0]).toMatchObject({
      id: 'artifact-1',
      type: 'svg',
      language: 'svg',
      title: 'Векторне зображення SVG',
    });
  });

  it('scopes artifact ids so the same block in two messages does not collide', () => {
    const markdown = '```html\n<div>A</div>\n```';
    const first = parseArtifacts(markdown, '11');
    const second = parseArtifacts(markdown, '22');
    expect(first[0].id).toBe('artifact-11-1');
    expect(second[0].id).toBe('artifact-22-1');
    expect(first[0].id).not.toBe(second[0].id);
  });
  it('extracts docx artifact from ```docx and ```document fenced blocks with Markdown heading title', () => {
    const md = [
      'Ось проєкт договору:',
      '```docx',
      '# Договір про надання послуг №12',
      '',
      'Місто Київ, 2026 рік.',
      '```',
    ].join('\n');

    const artifacts = parseArtifacts(md);
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0]).toMatchObject({
      type: 'docx',
      title: 'Договір про надання послуг №12',
      language: 'markdown',
    });
    expect(artifacts[0].content).toContain('Місто Київ, 2026 рік.');
  });

  it('extracts streaming unclosed ```docx block once content exceeds 32 chars', () => {
    const md = '```docx\n# Офіційний лист-запит\n\nПросимо надати інформацію щодо стану виконання робіт.';
    const artifacts = parseArtifacts(md);
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0].type).toBe('docx');
    expect(artifacts[0].title).toBe('Офіційний лист-запит');
  });

  it('extracts docx artifact from ```document and ```doc fenced blocks with fallback title', () => {
    const md1 = '```document\n# Звіт за квартал\nТекст\n```';
    const a1 = parseArtifacts(md1);
    expect(a1).toHaveLength(1);
    expect(a1[0].type).toBe('docx');
    expect(a1[0].title).toBe('Звіт за квартал');

    const md2 = '```doc\nБез заголовка текст документа\n```';
    const a2 = parseArtifacts(md2);
    expect(a2).toHaveLength(1);
    expect(a2[0].type).toBe('docx');
    expect(a2[0].title).toBe('Документ Word (DOCX)');
  });

  it('strips nested/malformed tags inside <title> without reconstructing tags', () => {
    const md = [
      '```html',
      '<html><head><title><scr<script>ipt>Hello</title></head><body><p>Body</p></body></html>',
      '```',
    ].join('\n');

    const artifacts = parseArtifacts(md);
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0].title).not.toContain('<script>');
    expect(artifacts[0].title).toBe('ipt>Hello');
  });

  it('preserves literal < comparisons inside <title>', () => {
    const md1 = [
      '```html',
      '<html><head><title>Score < 100</title></head><body><p>Body</p></body></html>',
      '```',
    ].join('\n');
    expect(parseArtifacts(md1)[0].title).toBe('Score < 100');

    const md2 = [
      '```html',
      '<html><head><title>a < b && c > d</title></head><body><p>Body</p></body></html>',
      '```',
    ].join('\n');
    expect(parseArtifacts(md2)[0].title).toBe('a < b && c > d');
  });

  it('decodes double-encoded HTML entities in <title> only once', () => {
    const md = [
      '```html',
      '<html><head><title>A &amp;lt; B</title></head><body><p>Body</p></body></html>',
      '```',
    ].join('\n');

    const artifacts = parseArtifacts(md);
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0].title).toBe('A &lt; B');
  });

  it('detects mermaid blocks with %% title comment, preceding heading, and default title', () => {
    const mdWithComment = [
      '```mermaid',
      '%% title: Потік авторизації',
      'sequenceDiagram',
      '  User->>API: Login',
      '```',
    ].join('\n');
    const a1 = parseArtifacts(mdWithComment);
    expect(a1).toHaveLength(1);
    expect(a1[0]).toMatchObject({
      type: 'mermaid',
      language: 'mermaid',
      title: 'Потік авторизації',
    });

    const mdWithHeading = [
      '### Архітектура RAG',
      '```mermaid',
      'graph LR',
      '  A --> B',
      '```',
    ].join('\n');
    expect(parseArtifacts(mdWithHeading)[0]).toMatchObject({
      type: 'mermaid',
      title: 'Архітектура RAG',
    });

    const mdDefault = ['```mermaid', 'graph TD', '  X --> Y', '```'].join('\n');
    expect(parseArtifacts(mdDefault)[0]).toMatchObject({
      type: 'mermaid',
      title: 'Діаграма Mermaid',
    });
  });
});
