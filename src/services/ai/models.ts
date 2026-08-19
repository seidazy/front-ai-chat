import type { ModelId } from '@/types/domain';

export interface ModelDefinition {
  id: ModelId;
  label: string;
  description: string;
  providerLabel: string;
  available: boolean;
}

export const MODELS: ModelDefinition[] = [
  {
    id: 'gemini',
    label: 'Gemini',
    description: 'Live Google Gemini responses',
    providerLabel: 'Google',
    available: true,
  },
  {
    id: 'claude',
    label: 'Claude',
    description: 'Careful analysis and long-form writing',
    providerLabel: 'Anthropic',
    available: false,
  },
  {
    id: 'gpt',
    label: 'GPT',
    description: 'Fast general-purpose reasoning',
    providerLabel: 'OpenAI',
    available: false,
  },
  {
    id: 'local',
    label: 'Local',
    description: 'On-device responses for private work',
    providerLabel: 'Local runtime',
    available: false,
  },
];

export function getModel(id: ModelId) {
  return MODELS.find((model) => model.id === id) ?? MODELS[0];
}

export function resolveLiveModel(id: ModelId): ModelId {
  const model = getModel(id);
  return model?.available ? id : 'gemini';
}
