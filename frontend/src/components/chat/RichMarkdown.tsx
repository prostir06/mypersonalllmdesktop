import { useEffect, useMemo, useState, type ComponentProps } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

type RemarkPlugins = NonNullable<ComponentProps<typeof ReactMarkdown>['remarkPlugins']>;
type RehypePlugins = NonNullable<ComponentProps<typeof ReactMarkdown>['rehypePlugins']>;
type PluggablePlugin = RemarkPlugins[number];

interface MathPlugins {
  remarkMath: PluggablePlugin;
  rehypeKatex: PluggablePlugin;
}

let cachedMathPlugins: MathPlugins | null = null;
let mathPluginsPromise: Promise<MathPlugins> | null = null;

function loadMathPlugins(): Promise<MathPlugins> {
  if (cachedMathPlugins) {
    return Promise.resolve(cachedMathPlugins);
  }
  if (!mathPluginsPromise) {
    mathPluginsPromise = Promise.all([
      import('remark-math'),
      import('rehype-katex'),
      import('katex/dist/katex.min.css'),
    ]).then(([remarkMathMod, rehypeKatexMod]) => {
      const loaded: MathPlugins = {
        remarkMath: remarkMathMod.default as PluggablePlugin,
        rehypeKatex: rehypeKatexMod.default as PluggablePlugin,
      };
      cachedMathPlugins = loaded;
      return loaded;
    });
  }
  return mathPluginsPromise;
}

/**
 * Detects LaTeX math delimiters while ignoring isolated currency amounts like $100.
 */
export function hasMathSyntax(text: string): boolean {
  if (!text) return false;
  if (/\$\$[\s\S]+?\$\$/.test(text)) return true;
  if (/\\\([\s\S]+?\\\)/.test(text)) return true;
  if (/\\\[[\s\S]+?\\\]/.test(text)) return true;
  return /(^|[^\\$])\$(?!\s)([^\n$]+?)(?<!\s)\$(?!\d)/m.test(text);
}

export interface RichMarkdownProps {
  children: string;
  components?: Components;
}

export default function RichMarkdown({ children, components }: RichMarkdownProps) {
  const needsMath = useMemo(() => hasMathSyntax(children), [children]);
  const [mathPlugins, setMathPlugins] = useState<MathPlugins | null>(() => cachedMathPlugins);

  useEffect(() => {
    if (!needsMath || mathPlugins) return;
    let cancelled = false;
    void loadMathPlugins()
      .then((loaded) => {
        if (!cancelled) {
          setMathPlugins(loaded);
        }
      })
      .catch((err: unknown) => {
        console.warn('Failed to load KaTeX math plugins:', err);
      });
    return () => {
      cancelled = true;
    };
  }, [needsMath, mathPlugins]);

  const remarkPlugins = useMemo<RemarkPlugins>(() => {
    const plugins: RemarkPlugins = [remarkGfm];
    if (needsMath && mathPlugins) {
      plugins.push(mathPlugins.remarkMath);
    }
    return plugins;
  }, [needsMath, mathPlugins]);

  const rehypePlugins = useMemo<RehypePlugins>(() => {
    if (needsMath && mathPlugins) {
      return [mathPlugins.rehypeKatex];
    }
    return [];
  }, [needsMath, mathPlugins]);

  return (
    <ReactMarkdown
      remarkPlugins={remarkPlugins}
      rehypePlugins={rehypePlugins}
      components={components}
    >
      {children}
    </ReactMarkdown>
  );
}
