import { resolveLiveModel } from '@/services/ai/models';
import { STORAGE_KEYS, readJson, writeJson } from '@/services/persistence/storage';
import { DEFAULT_SETTINGS, type AppSettings } from '@/types/domain';

export interface SettingsRepository {
  get(): Promise<AppSettings>;
  save(settings: AppSettings): Promise<void>;
}

export const settingsRepository: SettingsRepository = {
  async get() {
    const stored = readJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {});
    const merged = { ...DEFAULT_SETTINGS, ...stored };
    return { ...merged, defaultModelId: resolveLiveModel(merged.defaultModelId) };
  },
  async save(settings) {
    writeJson(STORAGE_KEYS.settings, settings);
  },
};
