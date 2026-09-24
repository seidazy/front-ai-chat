import {
  DEFAULT_INTEGRATIONS,
  type IntegrationSettings,
} from '@/features/lab/types';
import { STORAGE_KEYS, readJson, writeJson } from '@/services/persistence/storage';

export function loadIntegrations(): IntegrationSettings {
  const stored = readJson<Partial<IntegrationSettings>>(STORAGE_KEYS.integrations, {});
  return { ...DEFAULT_INTEGRATIONS, ...stored };
}

export function saveIntegrations(settings: IntegrationSettings) {
  writeJson(STORAGE_KEYS.integrations, settings);
}

export function hasGitlab(settings: IntegrationSettings) {
  return Boolean(settings.gitlabToken.trim());
}

export function hasGithub(settings: IntegrationSettings) {
  return Boolean(settings.githubToken.trim());
}

export function hasJira(settings: IntegrationSettings) {
  return Boolean(settings.jiraHost.trim() && settings.jiraEmail.trim() && settings.jiraToken.trim());
}
