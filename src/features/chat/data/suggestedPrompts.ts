import { Boxes, Bug, Code, Network, NotebookPen, Sparkles, type LucideIcon } from 'lucide-react';

export interface SuggestedPrompt {
  id: string;
  title: string;
  description: string;
  prompt: string;
  icon: LucideIcon;
}

export const SUGGESTED_PROMPTS: SuggestedPrompt[] = [
  {
    id: 'desk',
    title: 'Work a decision onto the desk',
    description: 'Talk it through, then Distill. The right pane keeps the answer.',
    prompt:
      'Help me decide between Redis and Postgres for a session store. We are at 50k users, not millions. I need a recommendation I can paste into an RFC.',
    icon: NotebookPen,
  },
  {
    id: 'code',
    title: 'Explain this code',
    description: 'Walk through a snippet with intent, edge cases, and tradeoffs.',
    prompt: 'Explain this TypeScript function and suggest a cleaner version if needed.',
    icon: Code,
  },
  {
    id: 'debug',
    title: 'Help me debug an error',
    description: 'Turn a stack trace into a short, ordered investigation.',
    prompt: 'Help me debug this frontend error. Ask me for the stack if you need it.',
    icon: Bug,
  },
  {
    id: 'architecture',
    title: 'Design a frontend architecture',
    description: 'Shape folders, state, and AI provider boundaries.',
    prompt: 'Design a frontend architecture for an AI workspace with streaming chat.',
    icon: Boxes,
  },
  {
    id: 'api',
    title: 'Review my API',
    description: 'Look at contracts the UI can actually trust.',
    prompt:
      'Review my API from a frontend perspective. I care about errors and streaming.',
    icon: Network,
  },
  {
    id: 'ts',
    title: 'Generate a TypeScript function',
    description: 'Small utilities with types that hold up in production.',
    prompt: 'Generate a TypeScript utility for DeepPartial and picking defined values.',
    icon: Sparkles,
  },
];
