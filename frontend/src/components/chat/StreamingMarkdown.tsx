import { MARKDOWN_COMPONENTS } from './MessageItem';
import { splitStreamingMarkdown } from '../../utils/streamingMarkdown';
import RichMarkdown from './RichMarkdown';

export default function StreamingMarkdown({ text }: { text: string }) {
  const { done, tail } = splitStreamingMarkdown(text);
  return (
    <>
      {done ? (
        <RichMarkdown components={MARKDOWN_COMPONENTS}>{done}</RichMarkdown>
      ) : null}
      {tail ? <span className="streaming-tail">{tail}</span> : null}
    </>
  );
}
