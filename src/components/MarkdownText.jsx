import Markdown from "react-markdown";

export function MarkdownText({ text }) {
  return (
    <div className="md">
      <Markdown>{text}</Markdown>
    </div>
  );
}
