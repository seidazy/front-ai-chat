import type { IncomingMessage, ServerResponse } from 'node:http';

type Role = 'user' | 'assistant';
type ResponseStyle = 'concise' | 'balanced' | 'detailed';

interface Attachment {
  name: string;
  kind: 'text' | 'code' | 'image';
  status: 'reading' | 'ready' | 'error';
  textContent?: string;
  dataUrl?: string;
}

export interface ChatRequestBody {
  messages?: Array<{ role?: Role; content?: string }>;
  temperature?: number;
  responseStyle?: ResponseStyle;
  attachments?: Attachment[];
  desk?: { brief?: string; draft?: string; questions?: string[] };
}

interface GeminiPart {
  text?: string;
  inline_data?: { mime_type: string; data: string };
}

const STYLE_HINT: Record<ResponseStyle, string> = {
  concise: 'Keep answers short and concrete.',
  balanced: 'Be clear and well-structured. Use markdown when it helps.',
  detailed:
    'Be thorough. Use markdown, examples, and a short next-steps section when useful.',
};

function writeSse(res: ServerResponse, payload: unknown) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
  const flushable = res as ServerResponse & { flush?: () => void };
  flushable.flush?.();
}

function extractEventBlocks(buffer: string) {
  const normalized = buffer.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = normalized.split('\n\n');
  return {
    blocks: blocks.slice(0, -1),
    rest: blocks.at(-1) ?? '',
  };
}

function parseGeminiSseBlock(block: string) {
  const dataLine = block
    .split('\n')
    .find((line) => line.startsWith('data: ') || line.startsWith('data:'));
  if (!dataLine) return null;
  const raw = dataLine.replace(/^data:\s?/, '').trim();
  if (!raw || raw === '[DONE]') return null;
  return JSON.parse(raw) as unknown;
}

function deskInstruction(desk?: { brief?: string; draft?: string; questions?: string[] }) {
  if (!desk) return '';
  const brief = desk.brief?.trim() ?? '';
  const draft = desk.draft?.trim() ?? '';
  const questions = Array.isArray(desk.questions)
    ? desk.questions.map((item) => item.trim()).filter(Boolean)
    : [];
  if (!brief && !draft && questions.length === 0) return '';
  return [
    '',
    'The user is maintaining a Desk for this conversation. Treat it as the current work product, not a transcript.',
    brief ? `Brief:\n${brief}` : '',
    draft ? `Draft:\n${draft}` : '',
    questions.length > 0
      ? `Open questions:\n${questions.map((item) => `- ${item}`).join('\n')}`
      : '',
    'Continue this work. Prefer refining the existing direction over starting over.',
  ]
    .filter(Boolean)
    .join('\n\n');
}

async function readJson(req: IncomingMessage): Promise<ChatRequestBody> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw.trim()) return {};
  return JSON.parse(raw) as ChatRequestBody;
}

function toGeminiContents(
  messages: Array<{ role: Role; content: string }>,
  attachments: Attachment[] = [],
) {
  const contents: Array<{ role: 'user' | 'model'; parts: GeminiPart[] }> = [];

  for (const message of messages) {
    const role = message.role === 'assistant' ? 'model' : 'user';
    const text = message.content.trim();
    if (!text) continue;
    contents.push({ role, parts: [{ text }] });
  }

  const lastUser = [...contents].reverse().find((item) => item.role === 'user');
  if (lastUser) {
    for (const file of attachments.filter((item) => item.status === 'ready')) {
      if (file.kind === 'image' && file.dataUrl) {
        const match = /^data:([^;]+);base64,(.+)$/.exec(file.dataUrl);
        if (match?.[1] && match[2]) {
          lastUser.parts.push({
            inline_data: { mime_type: match[1], data: match[2] },
          });
        }
      } else if (file.textContent) {
        lastUser.parts.push({
          text: `\n\nAttached file: ${file.name}\n${file.textContent}`,
        });
      }
    }
  }

  return contents;
}

function extractGeminiText(payload: unknown) {
  if (!payload || typeof payload !== 'object') return '';
  const candidates = (payload as { candidates?: unknown }).candidates;
  if (!Array.isArray(candidates) || !candidates[0] || typeof candidates[0] !== 'object') {
    return '';
  }
  const content = (candidates[0] as { content?: { parts?: unknown } }).content;
  const parts = content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .map((part) => {
      if (!part || typeof part !== 'object') return '';
      if (!('text' in part) || typeof part.text !== 'string') return '';
      if ('thought' in part && part.thought === true) return '';
      return part.text;
    })
    .join('');
}

function extractGeminiError(payload: unknown) {
  if (!payload || typeof payload !== 'object' || !('error' in payload)) return null;
  const error = (payload as { error?: { message?: string } }).error;
  return error?.message ?? 'Gemini request failed.';
}

export async function readChatJson(req: IncomingMessage): Promise<ChatRequestBody> {
  return readJson(req);
}

export { extractGeminiError, extractGeminiText, toGeminiContents };

export async function handleGeminiChat(
  req: IncomingMessage,
  res: ServerResponse,
  apiKey: string,
  model: string,
) {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.statusCode = 200;
  res.flushHeaders?.();

  if (!apiKey) {
    writeSse(res, {
      type: 'error',
      message:
        'Gemini is not configured. Add GEMINI_API_KEY to a .env file in the project root, then restart npm run dev.',
    });
    res.end();
    return;
  }

  let body: ChatRequestBody;
  try {
    body = await readJson(req);
  } catch {
    writeSse(res, { type: 'error', message: 'The chat request was not valid JSON.' });
    res.end();
    return;
  }

  const messages = (body.messages ?? [])
    .filter((message): message is { role: Role; content: string } =>
      Boolean(message.role && typeof message.content === 'string'),
    )
    .map((message) => ({ role: message.role, content: message.content }));

  const contents = toGeminiContents(messages, body.attachments ?? []);
  if (contents.length === 0) {
    writeSse(res, { type: 'error', message: 'Type a message before sending.' });
    res.end();
    return;
  }

  const abort = new AbortController();
  const onClientGone = () => {
    if (!res.writableEnded) abort.abort();
  };
  res.on('close', onClientGone);

  const url = new URL(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent`,
  );
  url.searchParams.set('alt', 'sse');
  url.searchParams.set('key', apiKey);

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: abort.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: `You are Lumen, a calm, precise assistant in a developer workspace. ${STYLE_HINT[body.responseStyle ?? 'balanced']}${deskInstruction(body.desk)}`,
            },
          ],
        },
        contents,
        generationConfig: {
          temperature: typeof body.temperature === 'number' ? body.temperature : 0.7,
          thinkingConfig: {
            thinkingLevel: 'minimal',
          },
        },
      }),
    });
  } catch (error) {
    if (abort.signal.aborted) {
      res.end();
      return;
    }
    writeSse(res, {
      type: 'error',
      message: error instanceof Error ? error.message : 'Could not reach Gemini.',
    });
    res.end();
    return;
  }

  if (!upstream.ok || !upstream.body) {
    let message = `Gemini returned HTTP ${upstream.status}.`;
    try {
      const failed = (await upstream.json()) as unknown;
      message = extractGeminiError(failed) ?? message;
    } catch {
      /* keep the HTTP status message */
    }
    writeSse(res, { type: 'error', message });
    res.end();
    return;
  }

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const { blocks, rest } = extractEventBlocks(buffer);
      buffer = rest;

      for (const block of blocks) {
        let payload: unknown;
        try {
          payload = parseGeminiSseBlock(block);
        } catch {
          continue;
        }
        if (!payload) continue;
        const geminiError = extractGeminiError(payload);
        if (geminiError) {
          writeSse(res, { type: 'error', message: geminiError });
          res.end();
          return;
        }
        const text = extractGeminiText(payload);
        if (text) writeSse(res, { type: 'delta', content: text });
      }
    }

    if (buffer.trim()) {
      try {
        const payload = parseGeminiSseBlock(buffer);
        const text = payload ? extractGeminiText(payload) : '';
        if (text) writeSse(res, { type: 'delta', content: text });
      } catch {
        /* ignore a trailing partial frame */
      }
    }

    writeSse(res, { type: 'done' });
  } catch (error) {
    if (!abort.signal.aborted) {
      writeSse(res, {
        type: 'error',
        message: error instanceof Error ? error.message : 'Gemini stream interrupted.',
      });
    }
  } finally {
    res.end();
  }
}
