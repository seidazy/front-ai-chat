import { cn } from '@/lib/cn';
import { useEffect, useRef } from 'react';

export interface ConsoleLine {
  level: 'log' | 'info' | 'warn' | 'error';
  text: string;
}

interface RunResultProps {
  document: string;
  previewUrl?: string;
  status?: string;
  runnable: boolean;
  reason: string;
  lines: ConsoleLine[];
  onMessage: (line: ConsoleLine) => void;
}

export function RunResult({
  document,
  previewUrl,
  status,
  runnable,
  reason,
  lines,
  onMessage,
}: RunResultProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    function onWindowMessage(event: MessageEvent) {
      const data = event.data as { source?: string; level?: ConsoleLine['level']; args?: string[] };
      if (data?.source !== 'lumen-lab' || !data.level) return;
      onMessage({
        level: data.level,
        text: (data.args ?? []).join(' '),
      });
    }
    window.addEventListener('message', onWindowMessage);
    return () => window.removeEventListener('message', onWindowMessage);
  }, [onMessage]);

  const preview = previewUrl ? (
    <iframe
      key={previewUrl}
      ref={frameRef}
      title="Lab preview"
      allow="cross-origin-isolated"
      sandbox="allow-scripts allow-forms allow-modals allow-popups allow-same-origin"
      className="h-full min-h-[10rem] w-full bg-white"
      src={previewUrl}
    />
  ) : runnable && document ? (
    <iframe
      ref={frameRef}
      title="Lab preview"
      sandbox="allow-scripts"
      className="h-full min-h-[10rem] w-full bg-white"
      srcDoc={document}
    />
  ) : (
    <p className="px-3 py-4 text-sm text-ink-muted">{status || reason}</p>
  );

  return (
    <div className="flex h-full min-h-0 flex-col border-t border-line bg-canvas">
      <div className="flex items-center justify-between px-3 py-2">
        <p className="text-[11px] tracking-[0.16em] text-ink-subtle uppercase">Result</p>
        {previewUrl ? (
          <p className="text-[11px] text-ink-muted">Project runner (Vite in the browser)</p>
        ) : null}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2">
        <div className="min-h-[10rem] border-b border-line lg:border-r lg:border-b-0">{preview}</div>
        <div className="scrollbar-thin min-h-[8rem] overflow-y-auto bg-ink px-3 py-2 font-mono text-[12px] text-accent-fg">
          {lines.length === 0 ? (
            <p className="text-white/50">Console is empty. Press Run.</p>
          ) : (
            lines.map((line, index) => (
              <p
                key={`${index}-${line.text}`}
                className={cn(
                  'whitespace-pre-wrap',
                  line.level === 'error' && 'text-red-300',
                  line.level === 'warn' && 'text-amber-200',
                )}
              >
                {line.text}
              </p>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
