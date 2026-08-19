import { cn } from '@/lib/cn';
import type { ButtonHTMLAttributes } from 'react';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
}

export function IconButton({
  label,
  className,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-9 items-center justify-center rounded-md text-ink-muted transition-colors',
        'hover:bg-canvas-muted hover:text-ink disabled:opacity-40',
        className,
      )}
      {...props}
    />
  );
}
