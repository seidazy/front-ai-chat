export function ThinkingIndicator() {
  return (
    <div className="flex items-center gap-2 text-sm text-ink-muted" aria-live="polite">
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-40" />
        <span className="relative inline-flex size-2 rounded-full bg-accent" />
      </span>
      Thinking…
    </div>
  );
}
