import { IconButton } from '@/components/ui/IconButton';
import { Logo } from '@/components/ui/Logo';
import { ProductSwitcher } from '@/components/layout/ProductSwitcher';
import { ConversationList } from '@/features/conversations/components/ConversationList';
import { ConversationSearch } from '@/features/conversations/components/ConversationSearch';
import { LabSidebar } from '@/features/lab/components/LabSidebar';
import { useUiStore } from '@/features/chat/store/uiStore';
import { cn } from '@/lib/cn';
import { PanelLeft, Plus, Settings } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

interface SidebarProps {
  variant: 'desktop' | 'mobile';
  onNavigate?: () => void;
}

export function Sidebar({ variant, onNavigate }: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const toggleCollapsed = useUiStore((state) => state.toggleCollapsed);
  const compact = variant === 'desktop' && collapsed;

  if (location.pathname.startsWith('/lab')) {
    return <LabSidebar variant={variant} onNavigate={onNavigate} />;
  }

  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div
        className={cn(
          'flex items-center gap-2 px-3 pt-3 pb-2',
          compact && 'justify-center px-2',
        )}
      >
        <Link to="/chat" onClick={onNavigate} className="min-w-0 rounded-md">
          <Logo compact={compact} />
        </Link>
        {variant === 'desktop' ? (
          <IconButton
            label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="ml-auto"
            onClick={toggleCollapsed}
          >
            <PanelLeft size={16} />
          </IconButton>
        ) : null}
      </div>

      {compact ? (
        <div className="px-2 pb-2">
          <ProductSwitcher compact />
        </div>
      ) : (
        <div className="px-3 pb-2">
          <ProductSwitcher />
        </div>
      )}

      <div className="px-3">
        <button
          type="button"
          onClick={() => {
            navigate('/chat');
            onNavigate?.();
          }}
          className={cn(
            'flex h-10 w-full items-center justify-center gap-2 rounded-md bg-ink text-sm font-medium text-accent-fg',
            compact && 'px-0',
          )}
        >
          <Plus size={16} />
          <span className={cn(compact && 'sr-only')}>New conversation</span>
        </button>
      </div>

      {compact ? null : <ConversationSearch />}

      <div className="scrollbar-thin mt-3 min-h-0 flex-1 overflow-y-auto px-1 pb-3">
        {compact ? (
          <p className="px-2 text-center text-[10px] tracking-wide text-ink-subtle uppercase">
            Journal
          </p>
        ) : (
          <ConversationList onNavigate={onNavigate} />
        )}
      </div>

      <div className="border-t border-line p-3">
        <Link
          to="/settings/general"
          onClick={onNavigate}
          className={cn(
            'flex items-center gap-3 rounded-md px-2 py-2 hover:bg-canvas-muted',
            compact && 'justify-center px-0',
          )}
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-canvas-muted text-xs font-medium text-ink">
            AR
          </span>
          <span className={cn('min-w-0', compact && 'sr-only')}>
            <span className="block truncate text-sm text-ink">Alex Rivera</span>
            <span className="block truncate text-xs text-ink-subtle">
              Local workspace
            </span>
          </span>
          <Settings
            size={15}
            className={cn('ml-auto text-ink-subtle', compact && 'hidden')}
          />
        </Link>
      </div>
    </div>
  );
}
