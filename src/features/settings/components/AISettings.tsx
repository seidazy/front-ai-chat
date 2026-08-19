import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { MODELS } from '@/services/ai/models';
import type { ModelId } from '@/types/domain';

export function AISettings() {
  const defaultModelId = useSettingsStore((state) => state.defaultModelId);
  const streamingEnabled = useSettingsStore((state) => state.streamingEnabled);
  const temperature = useSettingsStore((state) => state.temperature);
  const update = useSettingsStore((state) => state.update);

  return (
    <div className="space-y-8">
      <fieldset>
        <legend className="text-sm font-medium text-ink">Model routing</legend>
        <p className="mt-1 text-sm text-ink-muted">
          Gemini is live. Other providers stay in the list for later, without changing the
          chat UI.
        </p>
        <select
          className="mt-3 h-10 rounded-md border border-line bg-surface px-3 text-sm"
          value={defaultModelId}
          onChange={(event) => update({ defaultModelId: event.target.value as ModelId })}
          aria-label="Default AI model"
        >
          {MODELS.map((model) => (
            <option key={model.id} value={model.id} disabled={!model.available}>
              {model.available
                ? `${model.label} · ${model.providerLabel}`
                : `${model.label} · available later`}
            </option>
          ))}
        </select>
      </fieldset>

      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={streamingEnabled}
          onChange={(event) => update({ streamingEnabled: event.target.checked })}
          className="mt-1"
        />
        <span>
          <span className="block text-sm font-medium text-ink">Stream responses</span>
          <span className="block text-sm text-ink-muted">
            When off, Lumen waits for the full answer before showing it.
          </span>
        </span>
      </label>

      <label className="block">
        <span className="text-sm font-medium text-ink">Temperature</span>
        <span className="mt-1 block text-sm text-ink-muted">
          Higher values make Gemini a bit more varied.
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.1}
          value={temperature}
          onChange={(event) => update({ temperature: Number(event.target.value) })}
          className="mt-3 w-full"
          aria-valuemin={0}
          aria-valuemax={1}
          aria-valuenow={temperature}
        />
        <span className="mt-1 block text-xs text-ink-subtle">
          {temperature.toFixed(1)}
        </span>
      </label>
    </div>
  );
}
