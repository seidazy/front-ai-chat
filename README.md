# Lumen

A calm AI workspace for writing, reasoning, and working through problems.

Lumen is a portfolio frontend: it looks and behaves like a small SaaS product, not a ChatGPT clone. Conversations stream, persist locally, and can be resumed after a reload.

**Gemini is the live model.** GPT, Claude, and Local stay in the UI as “Available later”.

```text
UI → POST /api/chat (your server) → Google Gemini
```

The API key never ships in the frontend bundle. The browser only talks to `/api/chat` on the same origin.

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

## 4. Production

Yes — you can run this as a real hosted app. The UI is static files. Gemini still goes through **your server** (`POST /api/chat`), never through the browser with the API key.

### Test production locally first

```bash
npm run build
npm start
```

Open [http://localhost:4173](http://localhost:4173) and send a message. This is the same mode Render will run.

### Deploy on Render (public URL)

1. Push this project to GitHub (do **not** commit `.env`).
2. Open [https://render.com](https://render.com) and sign in.
3. Click **New → Web Service** → connect the GitHub repo.
4. Render can use `render.yaml` in this repo. Confirm:
   - **Build command:** `npm ci && npm run build`
   - **Start command:** `npm start`
5. Add environment variables:
   - `GEMINI_API_KEY` = your Gemini key
   - `GEMINI_MODEL` = `gemini-3.6-flash`
6. Create the service and wait for the green deploy.
7. Open the `onrender.com` URL and chat.

Free Render services sleep after 15 minutes of inactivity, so the first request after a pause can take ~30–60 seconds.

### API key settings for production

Because the key is used **on the server**, do **not** restrict it by HTTP referrer (that is for browser keys). In Google AI Studio / Cloud:

- Application restriction: **None**, or IP-based if you have a static IP
- API restriction: only **Generative Language API**

If chat works locally but fails on Render, the key is usually restricted to localhost.

## Security

- `.env` is gitignored. Do not commit the key.
- Do not rename it to `VITE_GEMINI_API_KEY`. Anything starting with `VITE_` is exposed to the browser.
- In production the key lives in the host’s environment variables, not in the frontend bundle.

## Scripts

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm start          # production server (after build)
```

## Architecture

- `src/services/ai` — provider interface, Gemini gateway client, and mock (used in tests)
- `server/geminiChat.ts` — `/api/chat` proxy that holds the secret
- `server/prodServer.ts` — production static files + `/api/chat`
- `src/features/conversations/services` — conversation repository over local storage
- `src/features/chat/hooks/useChatSession.ts` — send, stream, cancel, retry, edit, continue
