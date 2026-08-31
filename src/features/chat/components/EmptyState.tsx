import { SUGGESTED_PROMPTS } from '@/features/chat/data/suggestedPrompts';

interface EmptyStateProps {
  onPrompt: (prompt: string) => void;
}

export function EmptyState({ onPrompt }: EmptyStateProps) {
  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col justify-center px-4 py-10">
      <p className="text-xs tracking-[0.18em] text-ink-subtle uppercase">
        Lumen workspace
      </p>
      <h1 className="mt-3 font-serif text-4xl leading-tight text-ink sm:text-5xl">
        A quieter place to think.
      </h1>
      <p className="mt-4 max-w-xl text-base text-ink-muted">
        Ask questions, analyze code, or work through a messy decision. Distill when you
        want the right-hand desk to hold the brief, draft, and open questions.
      </p>
      <ul className="mt-8 grid gap-3 sm:grid-cols-2">
        {SUGGESTED_PROMPTS.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onPrompt(item.prompt)}
              className="flex h-full w-full flex-col rounded-lg border border-line bg-surface p-4 text-left transition-colors hover:border-line-strong hover:bg-canvas-muted"
            >
              <item.icon size={16} className="text-accent" />
              <span className="mt-3 text-sm font-medium text-ink">{item.title}</span>
              <span className="mt-1 text-sm text-ink-muted">{item.description}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
