import type { Connect, Plugin } from 'vite';
import { loadEnv } from 'vite';
import { handleGeminiChat } from './geminiChat.ts';
import { handleGeminiDistill } from './geminiDistill.ts';
import { handleGitlab } from './gitlabProxy.ts';
import { handleGithub } from './githubProxy.ts';
import { handleJira } from './jiraProxy.ts';
import { CROSS_ORIGIN_ISOLATION_HEADERS } from './isolationHeaders.ts';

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
    if (url === '/api/gitlab') {
      void handleGitlab(req, res);
      return;
    }
    if (url === '/api/github') {
      void handleGithub(req, res);
      return;
    }
    if (url === '/api/jira') {
      void handleJira(req, res);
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
      server.middlewares.use((_req, res, next) => {
        for (const [name, value] of Object.entries(CROSS_ORIGIN_ISOLATION_HEADERS)) {
          res.setHeader(name, value);
        }
        next();
      });
      attachChatMiddleware(server.middlewares, apiKey, model);
    },
    configurePreviewServer(server) {
      server.middlewares.use((_req, res, next) => {
        for (const [name, value] of Object.entries(CROSS_ORIGIN_ISOLATION_HEADERS)) {
          res.setHeader(name, value);
        }
        next();
      });
      attachChatMiddleware(server.middlewares, apiKey, model);
    },
  };
}
