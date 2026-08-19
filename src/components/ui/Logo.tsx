import { cn } from '@/lib/cn';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 text-ink">
      <span
        className="flex size-8 items-center justify-center rounded-md bg-ink text-accent-fg"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none">
          <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 7v10" stroke="#e8c49a" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </span>
      <span className={cn(compact && 'sr-only')}>
        <span className="block font-serif text-xl leading-none">Lumen</span>
        <span className="block text-[11px] tracking-wide text-ink-subtle">Workspace</span>
      </span>
    </div>
  );
}
