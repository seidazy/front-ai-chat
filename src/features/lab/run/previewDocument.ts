export type PreviewKind = 'javascript' | 'html' | 'css' | 'unsupported';

export function previewKindFromPath(path: string): PreviewKind {
  const name = path.split('?')[0]?.toLowerCase() ?? '';
  if (name.endsWith('.html') || name.endsWith('.htm')) return 'html';
  if (name.endsWith('.css')) return 'css';
  if (name.endsWith('.js') || name.endsWith('.mjs') || name.endsWith('.ts') || name.endsWith('.tsx')) {
    return 'javascript';
  }
  return 'unsupported';
}

const CONSOLE_HOOK = `<script>
(function () {
  const send = (level, args) => {
    parent.postMessage({ source: 'lumen-lab', level, args: args.map((item) => {
      try { return typeof item === 'string' ? item : JSON.stringify(item); }
      catch { return String(item); }
    }) }, '*');
  };
  ['log', 'info', 'warn', 'error'].forEach((level) => {
    const original = console[level].bind(console);
    console[level] = (...args) => {
      send(level, args);
      original(...args);
    };
  });
  window.addEventListener('error', (event) => send('error', [event.message]));
  window.addEventListener('unhandledrejection', (event) => send('error', [String(event.reason)]));
})();
</script>`;

export function buildPreviewDocument(kind: PreviewKind, source: string) {
  if (kind === 'unsupported') {
    return {
      runnable: false,
      document: '',
      reason: 'Run works for JavaScript, HTML, and CSS in the browser. Other languages stay in the editor.',
    };
  }

  if (kind === 'html') {
    const inject = CONSOLE_HOOK;
    const document = /<head[\s>]/i.test(source)
      ? source.replace(/<head([^>]*)>/i, `<head$1>${inject}`)
      : `<!doctype html><html><head>${inject}</head><body>${source}</body></html>`;
    return { runnable: true, document, reason: '' };
  }

  if (kind === 'css') {
    return {
      runnable: true,
      document: `<!doctype html><html><head>${CONSOLE_HOOK}<style>${source}</style></head><body>
        <main class="sample">
          <h1>Preview</h1>
          <p>This is a sample page so you can see the CSS.</p>
          <button type="button">Button</button>
        </main>
      </body></html>`,
      reason: '',
    };
  }

  return {
    runnable: true,
    document: `<!doctype html><html><head>${CONSOLE_HOOK}</head><body>
      <div id="root"></div>
      <script>
${source}
      </script>
    </body></html>`,
    reason: '',
  };
}

export const SCRATCH_FILE = 'scratch.js';

export const SCRATCH_SOURCE = `console.log('Lab is running in a sandbox.');

const root = document.getElementById('root');
if (root) {
  root.innerHTML = '<p style="font: 16px/1.5 sans-serif">Hello from Lab. Change this file and press Run.</p>';
}
`;
