import ReactMarkdown from 'react-markdown';
import { MARKDOWN_COMPONENTS } from './MessageItem';
import { splitStreamingMarkdown } from '../../utils/streamingMarkdown';

export default function StreamingMarkdown({ text }: { text: string }) {
  const { done, tail } = splitStreamingMarkdown(text);
  return (
    <>
      {done ? (
        <ReactMarkdown components={MARKDOWN_COMPONENTS}>{done}</ReactMarkdown>
      ) : null}
      {tail ? <span className="streaming-tail">{tail}</span> : null}
    </>
  );
}
