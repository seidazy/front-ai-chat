import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  extractGeminiError,
  extractGeminiText,
  readChatJson,
  toGeminiContents,
} from './geminiChat.ts';

const DISTILL_PROMPT = `You are Lumen. Distill a conversation into a Desk — the work product, not a chat recap.

Return JSON only:
{
  "brief": "3-6 short lines: goal, constraints, and the current best answer",
  "draft": "the artifact the user would copy out (plan, email, RFC, code, or decision). Markdown. Not a transcript.",
  "questions": ["genuinely unresolved questions, max 6"]
}

Rules:
- If a current Desk is provided, update it. Do not discard good draft text unless the conversation has clearly changed direction.
- Brief is short. No greetings.
- questions is an empty array if the work is settled.
- Never dump the whole thread into the draft.`;

function writeJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function parseJsonObject(text: string) {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fence?.[1] ?? text;
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) {
    throw new Error('Gemini did not return a desk object.');
  }
  return JSON.parse(raw.slice(start, end + 1)) as unknown;
}

export async function handleGeminiDistill(
  req: IncomingMessage,
  res: ServerResponse,
  apiKey: string,
  model: string,
) {
  if (!apiKey) {
    writeJson(res, 503, {
      error:
        'Gemini is not configured. Add GEMINI_API_KEY to a .env file in the project root, then restart npm run dev.',
    });
    return;
  }

  let body: Awaited<ReturnType<typeof readChatJson>>;
  try {
    body = await readChatJson(req);
  } catch {
    writeJson(res, 400, { error: 'The distill request was not valid JSON.' });
    return;
  }

  const messages = (body.messages ?? [])
    .filter(
      (message): message is { role: 'user' | 'assistant'; content: string } =>
        Boolean(message.role && typeof message.content === 'string'),
    )
    .map((message) => ({ role: message.role, content: message.content }));

  const contents = toGeminiContents(messages, body.attachments ?? []);
  if (contents.length === 0) {
    writeJson(res, 400, { error: 'Talk it through, then Distill.' });
    return;
  }

  const currentDesk = {
    brief: body.desk?.brief?.trim() ?? '',
    draft: body.desk?.draft?.trim() ?? '',
    questions: Array.isArray(body.desk?.questions)
      ? body.desk.questions.map((item) => item.trim()).filter(Boolean)
      : [],
  };

  contents.push({
    role: 'user',
    parts: [
      {
        text: `Current Desk JSON:\n${JSON.stringify(currentDesk)}\n\nDistill the conversation into an updated Desk.`,
      },
    ],
  });

  const abort = new AbortController();
  const onClientGone = () => {
    if (!res.writableEnded) abort.abort();
  };
  res.on('close', onClientGone);

  const url = new URL(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
  );
  url.searchParams.set('key', apiKey);

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: abort.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: DISTILL_PROMPT }],
        },
        contents,
        generationConfig: {
          temperature: 0.3,
          responseMimeType: 'application/json',
          thinkingConfig: {
            thinkingLevel: 'minimal',
          },
        },
      }),
    });
  } catch (error) {
    if (abort.signal.aborted) return;
    writeJson(res, 502, {
      error: error instanceof Error ? error.message : 'Could not reach Gemini.',
    });
    return;
  }

  if (!upstream.ok) {
    let message = `Gemini returned HTTP ${upstream.status}.`;
    try {
      const failed = (await upstream.json()) as unknown;
      message = extractGeminiError(failed) ?? message;
    } catch {
      /* keep the HTTP status message */
    }
    writeJson(res, 502, { error: message });
    return;
  }

  try {
    const payload = (await upstream.json()) as unknown;
    const geminiError = extractGeminiError(payload);
    if (geminiError) {
      writeJson(res, 502, { error: geminiError });
      return;
    }
    const text = extractGeminiText(payload);
    if (!text.trim()) {
      writeJson(res, 502, { error: 'Gemini returned an empty desk.' });
      return;
    }
    const parsed = parseJsonObject(text);
    if (!parsed || typeof parsed !== 'object') {
      writeJson(res, 502, { error: 'Gemini returned an invalid desk.' });
      return;
    }
    const record = parsed as {
      brief?: unknown;
      draft?: unknown;
      questions?: unknown;
    };
    const questions = Array.isArray(record.questions)
      ? record.questions
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.replace(/^[-*]\s+/, '').trim())
          .filter(Boolean)
          .slice(0, 8)
      : typeof record.questions === 'string'
        ? record.questions
            .split('\n')
            .map((item) => item.replace(/^[-*]\s+/, '').trim())
            .filter(Boolean)
            .slice(0, 8)
        : [];
    writeJson(res, 200, {
      brief: typeof record.brief === 'string' ? record.brief.trim() : '',
      draft: typeof record.draft === 'string' ? record.draft.trim() : '',
      questions,
    });
  } catch (error) {
    if (abort.signal.aborted) return;
    writeJson(res, 502, {
      error: error instanceof Error ? error.message : 'Could not parse the distilled desk.',
    });
  }
}
