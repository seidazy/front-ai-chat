import { cn } from '@/lib/cn';
import { Link, useLocation } from 'react-router-dom';

export function ProductSwitcher({ compact = false }: { compact?: boolean }) {
  const location = useLocation();
  const lab = location.pathname.startsWith('/lab');

  return (
    <div
      role="tablist"
      aria-label="Workspace"
      className={cn(
        'grid grid-cols-2 rounded-md border border-line bg-canvas p-0.5',
        compact && 'w-full',
      )}
    >
      <Link
        role="tab"
        aria-selected={!lab}
        to="/chat"
        className={cn(
          'rounded-[5px] px-2 py-1.5 text-center text-xs font-medium',
          !lab ? 'bg-ink text-accent-fg' : 'text-ink-muted hover:text-ink',
        )}
      >
        Lumen
      </Link>
      <Link
        role="tab"
        aria-selected={lab}
        to="/lab"
        className={cn(
          'rounded-[5px] px-2 py-1.5 text-center text-xs font-medium',
          lab ? 'bg-ink text-accent-fg' : 'text-ink-muted hover:text-ink',
        )}
      >
        Lab
      </Link>
    </div>
  );
}
