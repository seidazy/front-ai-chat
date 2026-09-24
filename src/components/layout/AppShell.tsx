import { IconButton } from '@/components/ui/IconButton';
import { Logo } from '@/components/ui/Logo';
import { ProductSwitcher } from '@/components/layout/ProductSwitcher';
import { Sidebar } from '@/components/layout/Sidebar';
import { ToastViewport } from '@/components/ui/ToastViewport';
import { useUiStore } from '@/features/chat/store/uiStore';
import { useIntegrationsStore } from '@/features/lab/store/integrationsStore';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { useThemeSync } from '@/hooks/useTheme';
import { cn } from '@/lib/cn';
import { Menu, X } from 'lucide-react';
import { useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';

export function AppShell() {
  useThemeSync();
  const isDesktop = useIsDesktop();
  const location = useLocation();
  const navigate = useNavigate();
  const hydrateIntegrations = useIntegrationsStore((state) => state.hydrate);
  const mobileNavOpen = useUiStore((state) => state.mobileNavOpen);
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen);
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const focusSearch = useUiStore((state) => state.focusConversationSearch);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const meta = event.metaKey || event.ctrlKey;
      if (meta && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        navigate('/chat');
      }
      if (meta && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        focusSearch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusSearch, navigate]);

  useEffect(() => {
    hydrateIntegrations();
  }, [hydrateIntegrations]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname, setMobileNavOpen]);

  return (
    <div className="flex h-dvh overflow-hidden bg-canvas text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to {location.pathname.startsWith('/lab') ? 'lab' : 'conversation'}
      </a>

      <aside
        className={cn(
          'hidden h-full shrink-0 border-r border-line md:block',
          collapsed ? 'w-[72px]' : 'w-[272px]',
        )}
      >
        <Sidebar variant="desktop" />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-line px-2 py-2 md:hidden">
          <IconButton label="Open conversations" onClick={() => setMobileNavOpen(true)}>
            <Menu size={18} />
          </IconButton>
          <Link to="/chat" className="min-w-0">
            <Logo />
          </Link>
          <div className="ml-auto w-36">
            <ProductSwitcher />
          </div>
        </header>
        <main id="main" className="min-h-0 min-w-0 flex-1">
          <Outlet />
        </main>
      </div>

      {!isDesktop && mobileNavOpen ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Close conversations"
            className="absolute inset-0 bg-overlay"
            onClick={() => setMobileNavOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Conversations"
            className="relative h-full w-[min(100%,20rem)] bg-sidebar shadow-[var(--shadow-soft)]"
          >
            <div className="absolute top-2 right-2 z-10">
              <IconButton
                label="Close conversations"
                onClick={() => setMobileNavOpen(false)}
              >
                <X size={16} />
              </IconButton>
            </div>
            <Sidebar variant="mobile" onNavigate={() => setMobileNavOpen(false)} />
          </div>
        </div>
      ) : null}

      <ToastViewport />
    </div>
  );
}
