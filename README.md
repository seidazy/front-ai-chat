# Lumen

A calm AI workspace for writing, reasoning, and working through problems.

Lumen is a portfolio frontend: it looks and behaves like a small SaaS product, not a ChatGPT clone. Conversations stream, persist locally, and can be resumed after a reload.

**Gemini is the live model.** GPT, Claude, and Local stay in the UI as “Available later”.

```text
UI → /api/chat (Vite dev server) → Google Gemini
```

The API key never ships in the frontend bundle. The browser only talks to your local `/api/chat` route.

## 1. Install

```bash
npm install
```

## 2. Add a Gemini API key

1. Open [Google AI Studio](https://aistudio.google.com/apikey).
2. Sign in with a Google account.
3. Click **Create API key**.
4. Copy the key.
5. In this project folder, copy the example env file:

```bash
cp .env.example .env
```

6. Open `.env` and paste the key:

```bash
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.6-flash
```

7. Save the file. **Restart** the dev server if it is already running — Vite only reads `.env` on startup.

If Gemini returns a model error, set `GEMINI_MODEL` to the current Flash model name shown in [Google AI Studio](https://aistudio.google.com/).

## 3. Run

```bash
npm run dev
```

Open the printed local URL, start a conversation, and you should get a live Gemini reply.

If the key is missing, the chat shows an error telling you to add `GEMINI_API_KEY` and restart.

## Security

- `.env` is gitignored. Do not commit the key.
- Do not rename it to `VITE_GEMINI_API_KEY`. Anything starting with `VITE_` is exposed to the browser.
- This local proxy is for development. A production deploy still needs your own backend.

## Scripts

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Architecture

- `src/services/ai` — provider interface, Gemini gateway client, and mock (used in tests)
- `server/geminiChat.ts` — local `/api/chat` proxy that holds the secret
- `src/features/conversations/services` — conversation repository over local storage
- `src/features/chat/hooks/useChatSession.ts` — send, stream, cancel, retry, edit, continue
