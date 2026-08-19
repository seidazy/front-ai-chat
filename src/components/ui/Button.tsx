import { cn } from '@/lib/cn';
import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const variants: Record<Variant, string> = {
  primary: 'bg-accent text-accent-fg hover:opacity-90 disabled:opacity-40',
  secondary:
    'bg-surface text-ink border border-line hover:bg-canvas-muted disabled:opacity-40',
  ghost: 'text-ink-muted hover:bg-canvas-muted hover:text-ink disabled:opacity-40',
  danger: 'bg-danger-soft text-danger hover:opacity-90 disabled:opacity-40',
};

const sizes: Record<Size, string> = {
  sm: 'h-8 px-2.5 text-sm',
  md: 'h-10 px-3.5 text-sm',
};

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-opacity',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
