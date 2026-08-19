import { settingsRepository } from '@/features/settings/services/settingsRepository';
import type {
  AppSettings,
  Density,
  ModelId,
  ResponseStyle,
  ThemePreference,
} from '@/types/domain';
import { DEFAULT_SETTINGS } from '@/types/domain';
import { create } from 'zustand';

function resolveDark(theme: ThemePreference) {
  if (theme === 'dark') return true;
  if (theme === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function applyDocumentTheme(theme: ThemePreference, density: Density) {
  document.documentElement.classList.toggle('dark', resolveDark(theme));
  document.documentElement.dataset.density = density;
  document.documentElement.style.colorScheme = resolveDark(theme) ? 'dark' : 'light';
}

interface SettingsState extends AppSettings {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  update: (patch: Partial<AppSettings>) => void;
}

function persist(state: SettingsState) {
  const settings: AppSettings = {
    theme: state.theme,
    density: state.density,
    defaultModelId: state.defaultModelId,
    streamingEnabled: state.streamingEnabled,
    temperature: state.temperature,
    responseStyle: state.responseStyle,
  };
  applyDocumentTheme(settings.theme, settings.density);
  void settingsRepository.save(settings);
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...DEFAULT_SETTINGS,
  hydrated: false,
  hydrate: async () => {
    const saved = await settingsRepository.get();
    set({ ...saved, hydrated: true });
    applyDocumentTheme(saved.theme, saved.density);
  },
  update: (patch) => {
    set(patch);
    persist(get());
  },
}));

export function setThemePreference(theme: ThemePreference) {
  useSettingsStore.getState().update({ theme });
}

export function setDefaultModel(defaultModelId: ModelId) {
  useSettingsStore.getState().update({ defaultModelId });
}

export function setResponseStyle(responseStyle: ResponseStyle) {
  useSettingsStore.getState().update({ responseStyle });
}
