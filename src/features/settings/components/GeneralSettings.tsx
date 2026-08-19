import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { MODELS } from '@/services/ai/models';
import type { ResponseStyle } from '@/types/domain';

const styles: { id: ResponseStyle; label: string; hint: string }[] = [
  { id: 'concise', label: 'Concise', hint: 'Shorter answers, fewer asides.' },
  { id: 'balanced', label: 'Balanced', hint: 'Default length for most work.' },
  { id: 'detailed', label: 'Detailed', hint: 'Adds a next-steps section.' },
];

export function GeneralSettings() {
  const defaultModelId = useSettingsStore((state) => state.defaultModelId);
  const responseStyle = useSettingsStore((state) => state.responseStyle);
  const update = useSettingsStore((state) => state.update);

  return (
    <div className="space-y-8">
      <fieldset>
        <legend className="text-sm font-medium text-ink">Default model</legend>
        <p className="mt-1 text-sm text-ink-muted">Used for new conversations.</p>
        <div className="mt-3 grid gap-2">
          {MODELS.map((model) => (
            <label
              key={model.id}
              className="flex items-start gap-3 rounded-md border border-line bg-surface px-3 py-3"
            >
              <input
                type="radio"
                name="default-model"
                disabled={!model.available}
                checked={defaultModelId === model.id}
                onChange={() => update({ defaultModelId: model.id })}
              />
              <span>
                <span className="block text-sm text-ink">{model.label}</span>
                <span className="block text-xs text-ink-muted">
                  {model.available ? model.description : 'Available later'}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium text-ink">Response style</legend>
        <p className="mt-1 text-sm text-ink-muted">
          Changes how Gemini writes. Concise stays short; detailed adds next steps.
        </p>
        <div className="mt-3 grid gap-2">
          {styles.map((item) => (
            <label
              key={item.id}
              className="flex cursor-pointer items-start gap-3 rounded-md border border-line bg-surface px-3 py-3"
            >
              <input
                type="radio"
                name="response-style"
                checked={responseStyle === item.id}
                onChange={() => update({ responseStyle: item.id })}
              />
              <span>
                <span className="block text-sm text-ink">{item.label}</span>
                <span className="block text-xs text-ink-muted">{item.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
