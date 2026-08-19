import { useSettingsStore } from '@/features/settings/store/settingsStore';
import type { Density, ThemePreference } from '@/types/domain';
import { Monitor, Moon, Sun } from 'lucide-react';

const themes: { id: ThemePreference; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

export function AppearanceSettings() {
  const theme = useSettingsStore((state) => state.theme);
  const density = useSettingsStore((state) => state.density);
  const update = useSettingsStore((state) => state.update);

  return (
    <div className="space-y-8">
      <fieldset>
        <legend className="text-sm font-medium text-ink">Theme</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {themes.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={theme === item.id}
              onClick={() => update({ theme: item.id })}
              className="flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-3 text-sm text-ink aria-pressed:border-accent aria-pressed:bg-accent-soft"
            >
              <item.icon size={16} />
              {item.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium text-ink">Density</legend>
        <p className="mt-1 text-sm text-ink-muted">
          How tightly messages sit on the page.
        </p>
        <div className="mt-3 flex gap-2">
          {(['comfortable', 'compact'] as Density[]).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={density === item}
              onClick={() => update({ density: item })}
              className="rounded-md border border-line bg-surface px-3 py-2 text-sm capitalize aria-pressed:border-accent aria-pressed:bg-accent-soft"
            >
              {item}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
