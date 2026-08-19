import { Boxes, Bug, Code, Network, Sparkles, type LucideIcon } from 'lucide-react';

export interface SuggestedPrompt {
  id: string;
  title: string;
  description: string;
  prompt: string;
  icon: LucideIcon;
}

export const SUGGESTED_PROMPTS: SuggestedPrompt[] = [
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
