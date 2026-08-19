import { CodeBlock } from '@/features/chat/components/CodeBlock';
import { closeOpenMarkdownFences } from '@/lib/text';
import '@/styles/markdown.css';
import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import python from 'highlight.js/lib/languages/python';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import { useMemo, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';

const languages = {
  bash,
  css,
  javascript,
  json,
  python,
  typescript,
  tsx: typescript,
  jsx: javascript,
  xml,
  html: xml,
};

interface MarkdownContentProps {
  content: string;
  streaming?: boolean;
}

export function MarkdownContent({ content, streaming = false }: MarkdownContentProps) {
  const source = useMemo(
    () => (streaming ? closeOpenMarkdownFences(content) : content),
    [content, streaming],
  );

  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlight, { languages, ignoreMissing: true }]]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noreferrer">
              {children}
            </a>
          ),
          pre: ({ children }: { children?: ReactNode }) => (
            <CodeBlock>{children}</CodeBlock>
          ),
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
