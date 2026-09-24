import { cn } from '@/lib/cn';
import Editor from '@monaco-editor/react';

interface CodeEditorProps {
  path: string;
  value: string;
  onChange: (value: string) => void;
}

function languageFromPath(path: string) {
  const name = path.toLowerCase();
  if (name.endsWith('.ts')) return 'typescript';
  if (name.endsWith('.tsx')) return 'typescript';
  if (name.endsWith('.js') || name.endsWith('.mjs')) return 'javascript';
  if (name.endsWith('.json')) return 'json';
  if (name.endsWith('.css')) return 'css';
  if (name.endsWith('.html') || name.endsWith('.htm')) return 'html';
  if (name.endsWith('.md')) return 'markdown';
  if (name.endsWith('.py')) return 'python';
  return 'plaintext';
}

export function CodeEditor({ path, value, onChange }: CodeEditorProps) {
  const dark = document.documentElement.classList.contains('dark');

  if (import.meta.env.MODE === 'test') {
    return (
      <textarea
        aria-label="Code editor"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-full min-h-[16rem] w-full resize-none bg-canvas p-3 font-mono text-sm text-ink focus:outline-none"
      />
    );
  }

  return (
    <div className={cn('h-full min-h-[16rem] overflow-hidden')}>
      <Editor
        path={path}
        language={languageFromPath(path)}
        value={value}
        onChange={(next) => onChange(next ?? '')}
        theme={dark ? 'vs-dark' : 'vs'}
        options={{
          minimap: { enabled: false },
          fontSize: 13,
          fontFamily: "IBM Plex Mono, ui-monospace, SFMono-Regular, Menlo, monospace",
          wordWrap: 'on',
          scrollBeyondLastLine: false,
          automaticLayout: true,
        }}
      />
    </div>
  );
}
