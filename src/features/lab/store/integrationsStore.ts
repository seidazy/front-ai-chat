import {
  DEFAULT_INTEGRATIONS,
  type IntegrationSettings,
} from '@/features/lab/types';
import {
  loadIntegrations,
  saveIntegrations,
} from '@/features/lab/services/integrationsRepository';
import { create } from 'zustand';

interface IntegrationsState extends IntegrationSettings {
  hydrated: boolean;
  hydrate: () => void;
  update: (patch: Partial<IntegrationSettings>) => void;
}

export const useIntegrationsStore = create<IntegrationsState>((set, get) => ({
  ...DEFAULT_INTEGRATIONS,
  hydrated: false,
  hydrate: () => {
    set({ ...loadIntegrations(), hydrated: true });
  },
  update: (patch) => {
    const next = { ...get(), ...patch, hydrated: true };
    set(next);
    saveIntegrations({
      gitlabHost: next.gitlabHost,
      gitlabToken: next.gitlabToken,
      githubHost: next.githubHost,
      githubToken: next.githubToken,
      jiraHost: next.jiraHost,
      jiraEmail: next.jiraEmail,
      jiraToken: next.jiraToken,
    });
  },
}));
