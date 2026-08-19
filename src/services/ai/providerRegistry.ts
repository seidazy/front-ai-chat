import { geminiGatewayProvider } from '@/services/ai/geminiGatewayProvider';
import { mockProvider } from '@/services/ai/mockProvider';
import type { AIProvider } from '@/services/ai/types';

const defaultProvider = import.meta.env.MODE === 'test' ? mockProvider : geminiGatewayProvider;

let currentProvider: AIProvider = defaultProvider;

export function getAIProvider() {
  return currentProvider;
}

export function setAIProvider(provider: AIProvider) {
  currentProvider = provider;
}

export function resetAIProvider() {
  currentProvider = defaultProvider;
}
