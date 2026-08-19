import { cn } from '@/lib/cn';
import { Check, Copy } from 'lucide-react';
import {
  Children,
  isValidElement,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

interface CodeBlockProps {
  children?: ReactNode;
}

function getText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getText).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return getText(node.props.children);
  }
  return '';
}

export function CodeBlock({ children }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const child = Children.toArray(children).find((node) => isValidElement(node)) as
    ReactElement<{ className?: string; children?: ReactNode }> | undefined;
  const className = child?.props.className ?? '';
  const language = /language-([\w-]+)/.exec(className)?.[1] ?? 'text';
  const code = getText(child?.props.children).replace(/\n$/, '');

  return (
    <div className="overflow-hidden rounded-md border border-line bg-code">
      <div className="flex items-center justify-between border-b border-line px-3 py-1.5">
        <span className="font-mono text-[11px] tracking-wide text-ink-subtle uppercase">
          {language}
        </span>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-sm px-1.5 py-1 text-xs text-ink-muted hover:bg-canvas-muted hover:text-ink"
          onClick={async () => {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
          }}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre
        className={cn('max-w-full overflow-x-auto p-3 font-mono text-[13px] leading-6')}
      >
        {child}
      </pre>
    </div>
  );
}
