import { createReadStream, existsSync, readFileSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleGeminiChat } from './geminiChat.ts';
import { handleGeminiDistill } from './geminiDistill.ts';
import { handleGitlab } from './gitlabProxy.ts';
import { handleGithub } from './githubProxy.ts';
import { handleJira } from './jiraProxy.ts';
import { CROSS_ORIGIN_ISOLATION_HEADERS } from './isolationHeaders.ts';

function loadDotEnv() {
  const envPath = fileURLToPath(new URL('../.env', import.meta.url));
  if (!existsSync(envPath)) return;
  const raw = readFileSync(envPath, 'utf8');
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const separator = trimmed.indexOf('=');
    if (separator < 0) continue;
    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim().replace(/^['"]|['"]$/g, '');
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

loadDotEnv();

const distDir = resolve(fileURLToPath(new URL('../dist', import.meta.url)));
const port = Number(process.env.PORT || 4173);
const apiKey = process.env.GEMINI_API_KEY || '';
const model = process.env.GEMINI_MODEL || 'gemini-3.6-flash';

const MIME: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

function isInsideDist(filePath: string) {
  const relativePath = relative(distDir, filePath);
  return (
    relativePath !== '' &&
    !relativePath.startsWith('..') &&
    !relativePath.startsWith(sep)
  );
}

async function resolvePublicFile(urlPath: string) {
  const decoded = decodeURIComponent((urlPath.split('?')[0] || '/').replace(/\\/g, '/'));
  const target = resolve(join(distDir, decoded === '/' ? 'index.html' : decoded));
  if (target !== distDir && !isInsideDist(target) && target !== join(distDir, 'index.html')) {
    return null;
  }
  try {
    const info = await stat(target);
    if (info.isFile()) return target;
  } catch {
    return null;
  }
  return null;
}

function sendFile(res: ServerResponse, filePath: string) {
  const type = MIME[extname(filePath)] ?? 'application/octet-stream';
  const isHtml = filePath.endsWith('.html');
  res.writeHead(200, {
    'Content-Type': type,
    'Cache-Control': isHtml ? 'no-cache' : 'public, max-age=31536000, immutable',
    ...CROSS_ORIGIN_ISOLATION_HEADERS,
  });
  createReadStream(filePath).pipe(res);
}

if (!existsSync(join(distDir, 'index.html'))) {
  console.error('Missing dist/. Run npm run build before npm start.');
  process.exit(1);
}

createServer(async (req: IncomingMessage, res: ServerResponse) => {
  const url = req.url?.split('?')[0] ?? '/';

  if (url === '/api/chat' && req.method === 'POST') {
    await handleGeminiChat(req, res, apiKey, model);
    return;
  }

  if (url === '/api/desk/distill' && req.method === 'POST') {
    await handleGeminiDistill(req, res, apiKey, model);
    return;
  }

  if (url === '/api/gitlab' && req.method === 'POST') {
    await handleGitlab(req, res);
    return;
  }

  if (url === '/api/github' && req.method === 'POST') {
    await handleGithub(req, res);
    return;
  }

  if (url === '/api/jira' && req.method === 'POST') {
    await handleJira(req, res);
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405).end('Method not allowed');
    return;
  }

  const file = await resolvePublicFile(url);
  if (file) {
    sendFile(res, file);
    return;
  }

  sendFile(res, join(distDir, 'index.html'));
}).listen(port, '0.0.0.0', () => {
  console.log(`Lumen is running on http://0.0.0.0:${port}`);
});
