import type { Connect, Plugin } from 'vite';
import { loadEnv } from 'vite';
import { handleGeminiChat } from './geminiChat.ts';
import { handleGeminiDistill } from './geminiDistill.ts';

function attachChatMiddleware(middlewares: Connect.Server, apiKey: string, model: string) {
  middlewares.use((req, res, next) => {
    const url = req.url?.split('?')[0];
    if (req.method !== 'POST') {
      next();
      return;
    }
    if (url === '/api/chat') {
      void handleGeminiChat(req, res, apiKey, model);
      return;
    }
    if (url === '/api/desk/distill') {
      void handleGeminiDistill(req, res, apiKey, model);
      return;
    }
    next();
  });
}

export function geminiChatPlugin(): Plugin {
  let apiKey = '';
  let model = 'gemini-3.6-flash';

  return {
    name: 'lumen-gemini-chat',
    configResolved(config) {
      const env = loadEnv(config.mode, config.envDir, '');
      apiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';
      model = env.GEMINI_MODEL || process.env.GEMINI_MODEL || 'gemini-3.6-flash';
    },
    configureServer(server) {
      attachChatMiddleware(server.middlewares, apiKey, model);
    },
    configurePreviewServer(server) {
      attachChatMiddleware(server.middlewares, apiKey, model);
    },
  };
}
