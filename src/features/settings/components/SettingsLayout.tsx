import { cn } from '@/lib/cn';
import { NavLink, Outlet } from 'react-router-dom';

const links = [
  { to: '/settings/general', label: 'General' },
  { to: '/settings/appearance', label: 'Appearance' },
  { to: '/settings/ai', label: 'AI' },
  { to: '/settings/integrations', label: 'Integrations' },
];

export function SettingsLayout() {
  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col overflow-y-auto px-4 py-8 sm:px-8">
      <p className="text-xs tracking-[0.18em] text-ink-subtle uppercase">Workspace</p>
      <h1 className="mt-2 font-serif text-4xl text-ink">Settings</h1>
      <p className="mt-2 max-w-lg text-sm text-ink-muted">
        These preferences stay on this device. A future backend can replace this store
        without changing the screens.
      </p>
      <div className="mt-6 flex gap-2 border-b border-line">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              cn(
                'border-b-2 px-3 py-2 text-sm',
                isActive
                  ? 'border-accent text-ink'
                  : 'border-transparent text-ink-muted hover:text-ink',
              )
            }
          >
            {link.label}
          </NavLink>
        ))}
      </div>
      <div className="py-6">
        <Outlet />
      </div>
    </div>
  );
}
