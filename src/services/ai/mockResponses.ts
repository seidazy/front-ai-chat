import type { ModelId, ResponseStyle } from '@/types/domain';

interface ResponseContext {
  prompt: string;
  modelId: ModelId;
  responseStyle: ResponseStyle;
  attachmentNames: string[];
}

function styleWrap(body: string, style: ResponseStyle) {
  if (style === 'concise') {
    return body.split('\n\n').slice(0, 3).join('\n\n').replace(/\n- /g, '\n- ');
  }
  if (style === 'detailed') {
    return `${body}

## What I would do next
1. Confirm the constraints and the current failure mode.
2. Isolate the smallest reproducible example.
3. Change one thing at a time, then re-test.
4. Write down the decision so the next pass is cheaper.`;
  }
  return body;
}

function modelVoice(modelId: ModelId) {
  switch (modelId) {
    case 'gpt':
      return 'I will keep this practical and structured.';
    case 'gemini':
      return 'I will map the idea, then get specific.';
    case 'local':
      return 'Working from the local workspace, without leaving this machine.';
    default:
      return 'I will slow down enough to be precise.';
  }
}

const CODE_RESPONSE = `Here is a focused TypeScript utility, then the reasoning behind it.

\`\`\`typescript
type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

export function pickDefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, item]) => item !== undefined),
  ) as Partial<T>;
}
\`\`\`

### Why this shape
- \`DeepPartial\` is useful for patches, form drafts, and API updates.
- \`pickDefined\` keeps empty values from accidentally overwriting stored state.
- Both stay small enough to test without a framework.

> If you are wiring this into React state, prefer updating from the previous snapshot rather than mutating in place.`;

const DEBUG_RESPONSE = `Let’s treat this as a debugging loop, not a guess.

### 1. Name the failure
Write down the expected result, the actual result, and where you first noticed the gap.

### 2. Reduce the surface
Strip the reproduction down until one input still fails. If the bug disappears, the discarded code is part of the cause.

### 3. Read the stack, not just the message
The last frame you own is usually more useful than the first library frame.

\`\`\`bash
# Keep this nearby while you iterate
npm run typecheck
npm run test
\`\`\`

### Common frontend traps
| Symptom | Likely cause | First check |
| --- | --- | --- |
| UI stale after fetch | Missing query key or uncloned state | Identity of the cache entry |
| Event handler sees old props | Stale closure | Dependencies / functional setState |
| Layout jump on mobile | Viewport units vs keyboard | \`dvh\` and sticky composer |

If you paste the error and the surrounding component, I can walk the exact path.`;

const ARCHITECTURE_RESPONSE = `A frontend architecture should make change cheap, not look impressive in a diagram.

### Recommended layers
1. **UI** — components render state and emit intents.
2. **Application hooks** — send message, rename conversation, switch theme.
3. **Repositories / providers** — conversations, settings, AI stream.
4. **Adapters** — localStorage today, HTTP tomorrow.

\`\`\`text
ChatPage
  → useChatSession
    → ConversationRepository
    → AIProvider
\`\`\`

### Rules that hold up
- The UI should not know whether the model is Claude, GPT, Gemini, or a local runtime.
- Streaming belongs in a session hook, not inside a message bubble.
- Persistence should fail visibly. Silent \`localStorage\` writes become lost work.
- Keep provider secrets on a backend. The browser can only hold public config.

This is the same shape you would use later for auth, RAG, or usage tracking — without building those systems now.`;

const API_RESPONSE = `When I review an API from the frontend side, I look for contracts the UI can trust.

### What I want from the endpoint
- Stable resource ids
- Explicit error payloads, not only HTTP status
- Pagination that does not shift under the cursor
- Idempotency for creates that the UI may retry

\`\`\`ts
type ApiError = {
  code: 'UNAUTHORIZED' | 'NOT_FOUND' | 'UNPROCESSABLE' | 'UNAVAILABLE';
  message: string;
};
\`\`\`

### Chat-specific notes
Streaming should be a sequence of events (\`delta\`, \`done\`, \`error\`), not a single JSON blob pretending to animate.

If you share an OpenAPI snippet or a route table, I can mark the breaking points.`;

const RSC_RESPONSE = `React Server Components split work by **where it should run**, not by whether it looks like a component.

- The server can read data, keep secrets, and send a description of the UI.
- The client still owns interactivity: input, streaming tokens, optimistic messages.
- The useful question is “does this component need the browser?” If not, keep it off the client bundle.

A chat app is a good example of the split:
- Conversation metadata can be rendered from a server later.
- The composer, markdown stream, and cancellation **must** stay client-side.

\`\`\`tsx
// Client island: the composer cannot live on the server
'use client';

export function Composer() {
  return <textarea aria-label="Message" />;
}
\`\`\`

If you want, we can sketch which parts of this workspace would stay client-only after a backend exists.`;

const DEFAULT_RESPONSE = `I can help you think this through without turning it into a wall of generic advice.

Tell me the constraint that actually matters — deadline, audience, performance, or correctness — and I will work from that.

Meanwhile, a solid default approach:
1. Restate the problem in one sentence.
2. List the facts you already have.
3. Separate unknowns from decisions.
4. Take the smallest next step that reduces risk.

If you share a snippet, an error, or a sketch of the architecture, I will go concrete.`;

export function buildMockResponse(context: ResponseContext) {
  const prompt = context.prompt.toLowerCase();
  const attachmentNote =
    context.attachmentNames.length > 0
      ? `\n\nI can see the attached file${context.attachmentNames.length > 1 ? 's' : ''}: ${context.attachmentNames.join(', ')}. I am reading them locally in this session; nothing was uploaded to a remote backend.`
      : '';

  let body = DEFAULT_RESPONSE;
  if (/server component|rsc/.test(prompt)) body = RSC_RESPONSE;
  else if (/debug|error|stack|bug/.test(prompt)) body = DEBUG_RESPONSE;
  else if (/architect|system design|folder structure/.test(prompt)) {
    body = ARCHITECTURE_RESPONSE;
  } else if (/api|endpoint|openapi/.test(prompt)) body = API_RESPONSE;
  else if (/typescript|ts function|utility|code/.test(prompt)) body = CODE_RESPONSE;

  const intro = `${modelVoice(context.modelId)}\n\n`;
  return styleWrap(`${intro}${body}${attachmentNote}`, context.responseStyle);
}
