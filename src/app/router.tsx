import { AppShell } from '@/components/layout/AppShell';
import { ChatPage } from '@/features/chat/components/ChatPage';
import { LabPage } from '@/features/lab/components/LabPage';
import { AISettings } from '@/features/settings/components/AISettings';
import { AppearanceSettings } from '@/features/settings/components/AppearanceSettings';
import { GeneralSettings } from '@/features/settings/components/GeneralSettings';
import { IntegrationsSettings } from '@/features/settings/components/IntegrationsSettings';
import { SettingsLayout } from '@/features/settings/components/SettingsLayout';
import { Link, Navigate, createBrowserRouter } from 'react-router-dom';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/chat" replace /> },
      { path: 'chat', element: <ChatPage /> },
      { path: 'chat/:conversationId', element: <ChatPage /> },
      { path: 'lab', element: <LabPage /> },
      {
        path: 'settings',
        element: <SettingsLayout />,
        children: [
          { index: true, element: <Navigate to="general" replace /> },
          { path: 'general', element: <GeneralSettings /> },
          { path: 'appearance', element: <AppearanceSettings /> },
          { path: 'ai', element: <AISettings /> },
          { path: 'integrations', element: <IntegrationsSettings /> },
        ],
      },
      {
        path: '*',
        element: (
          <div className="flex h-full flex-col items-center justify-center gap-3">
            <h1 className="font-serif text-3xl">Page not found</h1>
            <Link to="/chat" className="text-sm text-accent underline">
              Back to workspace
            </Link>
          </div>
        ),
      },
    ],
  },
]);
