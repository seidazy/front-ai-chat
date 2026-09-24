import { ProductSwitcher } from '@/components/layout/ProductSwitcher';
import { IconButton } from '@/components/ui/IconButton';
import { useToastStore } from '@/features/chat/store/toastStore';
import { useUiStore } from '@/features/chat/store/uiStore';
import {
  decodeGitlabFile,
  gitlabApi,
  type GitlabProject,
} from '@/features/lab/api/gitlabClient';
import { decodeGithubFile, githubApi } from '@/features/lab/api/githubClient';
import { hasGithub, hasGitlab } from '@/features/lab/services/integrationsRepository';
import { useIntegrationsStore } from '@/features/lab/store/integrationsStore';
import { useLabSessionStore } from '@/features/lab/store/labSessionStore';
import type { GitProvider, LabProject } from '@/features/lab/types';
import { cn } from '@/lib/cn';
import { FileCode, Folder, PanelLeft, Plus, Settings } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

interface LabSidebarProps {
  variant: 'desktop' | 'mobile';
  onNavigate?: () => void;
}

function asGitlabLabProject(item: GitlabProject): LabProject {
  return {
    provider: 'gitlab',
    id: String(item.id),
    name: item.name,
    path_with_namespace: item.path_with_namespace,
    default_branch: item.default_branch,
    web_url: item.web_url,
  };
}

export function LabSidebar({ variant, onNavigate }: LabSidebarProps) {
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const toggleCollapsed = useUiStore((state) => state.toggleCollapsed);
  const compact = variant === 'desktop' && collapsed;
  const integrations = useIntegrationsStore();
  const gitlabConnected = hasGitlab(integrations);
  const githubConnected = hasGithub(integrations);
  const connected = gitlabConnected || githubConnected;
  const push = useToastStore((state) => state.push);
  const gitProvider = useLabSessionStore((state) => state.gitProvider);
  const project = useLabSessionStore((state) => state.project);
  const tree = useLabSessionStore((state) => state.tree);
  const treePath = useLabSessionStore((state) => state.treePath);
  const filePath = useLabSessionStore((state) => state.filePath);
  const setGitProvider = useLabSessionStore((state) => state.setGitProvider);
  const setProject = useLabSessionStore((state) => state.setProject);
  const setTree = useLabSessionStore((state) => state.setTree);
  const setFile = useLabSessionStore((state) => state.setFile);
  const openScratch = useLabSessionStore((state) => state.openScratch);
  const [projects, setProjects] = useState<LabProject[] | null>(null);

  const source: GitProvider =
    gitProvider === 'github' && githubConnected
      ? 'github'
      : gitProvider === 'gitlab' && gitlabConnected
        ? 'gitlab'
        : githubConnected
          ? 'github'
          : 'gitlab';

  useEffect(() => {
    if (compact || !connected) return;
    let cancelled = false;
    const load =
      source === 'github'
        ? githubApi(integrations.githubHost, integrations.githubToken)
            .projects()
            .then((result) =>
              (result.projects ?? []).map(
                (item): LabProject => ({
                  provider: 'github',
                  id: String(item.id),
                  name: item.name,
                  path_with_namespace: item.path_with_namespace,
                  default_branch: item.default_branch,
                  web_url: item.web_url,
                }),
              ),
            )
        : gitlabApi(integrations.gitlabHost, integrations.gitlabToken)
            .projects()
            .then((result) => (result.projects ?? []).map(asGitlabLabProject));
    void load
      .then((list) => {
        if (!cancelled) setProjects(list);
      })
      .catch((error) => {
        if (!cancelled) {
          setProjects([]);
          push({
            tone: 'error',
            title:
              source === 'github'
                ? 'Could not list GitHub repositories'
                : 'Could not list GitLab projects',
            description: error instanceof Error ? error.message : undefined,
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [
    compact,
    connected,
    integrations.githubHost,
    integrations.githubToken,
    integrations.gitlabHost,
    integrations.gitlabToken,
    push,
    source,
  ]);

  const visibleProjects =
    projects == null ||
    projects.length === 0 ||
    projects[0]?.provider === source
      ? projects
      : null;
  const loading = connected && !compact && visibleProjects === null;

  async function loadTree(nextProject: LabProject, path = '') {
    if (nextProject.provider === 'github') {
      const result = await githubApi(integrations.githubHost, integrations.githubToken).tree(
        nextProject.id,
        path,
        nextProject.default_branch,
      );
      setTree(result.tree ?? [], path);
      return;
    }
    const result = await gitlabApi(integrations.gitlabHost, integrations.gitlabToken).tree(
      nextProject.id,
      path,
      nextProject.default_branch,
    );
    setTree(result.tree ?? [], path);
  }

  async function openFile(path: string) {
    if (!project) return;
    if (project.provider === 'github') {
      const result = await githubApi(integrations.githubHost, integrations.githubToken).file(
        project.id,
        path,
        project.default_branch,
      );
      setFile(path, decodeGithubFile(result.file));
      onNavigate?.();
      return;
    }
    const result = await gitlabApi(integrations.gitlabHost, integrations.gitlabToken).file(
      project.id,
      path,
      project.default_branch,
    );
    setFile(path, decodeGitlabFile(result.file));
    onNavigate?.();
  }

  const parentPath = treePath.includes('/')
    ? treePath.slice(0, treePath.lastIndexOf('/'))
    : '';

  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div
        className={cn(
          'flex items-center gap-2 px-3 pt-3 pb-2',
          compact && 'justify-center px-2',
        )}
      >
        <div className={cn('min-w-0 flex-1', compact && 'hidden')}>
          <ProductSwitcher />
        </div>
        {variant === 'desktop' ? (
          <IconButton
            label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn(!compact && 'ml-auto')}
            onClick={toggleCollapsed}
          >
            <PanelLeft size={16} />
          </IconButton>
        ) : null}
      </div>

      {compact ? (
        <div className="px-2">
          <ProductSwitcher compact />
        </div>
      ) : (
        <div className="px-3">
          <button
            type="button"
            onClick={() => {
              openScratch();
              onNavigate?.();
            }}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-ink text-sm font-medium text-accent-fg"
          >
            <Plus size={16} />
            Scratch file
          </button>
        </div>
      )}

      {compact ? (
        <p className="mt-4 px-2 text-center text-[10px] tracking-wide text-ink-subtle uppercase">
          Lab
        </p>
      ) : (
        <div className="scrollbar-thin mt-3 min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          {!connected ? (
            <div className="space-y-3 text-sm text-ink-muted">
              <p>Connect a git host to open and run a repo.</p>
              <Link
                to="/settings/integrations"
                className="inline-flex h-9 items-center rounded-md bg-surface px-3 text-sm text-ink ring-1 ring-line"
                onClick={onNavigate}
              >
                Add GitHub or GitLab
              </Link>
            </div>
          ) : (
            <>
              {gitlabConnected && githubConnected ? (
                <label className="mb-3 block text-[11px] tracking-[0.16em] text-ink-subtle uppercase">
                  Source
                  <select
                    className="mt-1.5 h-9 w-full rounded-md border border-line bg-surface px-2 text-sm text-ink"
                    value={source}
                    onChange={(event) => setGitProvider(event.target.value as GitProvider)}
                  >
                    <option value="gitlab">GitLab</option>
                    <option value="github">GitHub</option>
                  </select>
                </label>
              ) : null}
              <label className="block text-[11px] tracking-[0.16em] text-ink-subtle uppercase">
                {source === 'github' ? 'Repository' : 'Project'}
                <select
                  className="mt-1.5 h-9 w-full rounded-md border border-line bg-surface px-2 text-sm text-ink"
                  value={project?.provider === source ? project.id : ''}
                  onChange={(event) => {
                    const next = visibleProjects?.find((item) => item.id === event.target.value);
                    if (!next) return;
                    setProject(next);
                    void loadTree(next).catch((error) => {
                      push({
                        tone: 'error',
                        title: 'Could not load files',
                        description: error instanceof Error ? error.message : undefined,
                      });
                    });
                  }}
                >
                  <option value="">{loading ? 'Loading…' : 'Choose a project'}</option>
                  {visibleProjects?.map((item) => (
                    <option key={`${item.provider}-${item.id}`} value={item.id}>
                      {item.path_with_namespace}
                    </option>
                  ))}
                </select>
              </label>
              {project && project.provider === source ? (
                <div className="mt-4">
                  <p className="text-[11px] tracking-[0.16em] text-ink-subtle uppercase">Files</p>
                  {treePath ? (
                    <button
                      type="button"
                      className="mt-2 text-xs text-accent"
                      onClick={() => void loadTree(project, parentPath)}
                    >
                      ← {treePath}
                    </button>
                  ) : null}
                  <ul className="mt-2 space-y-0.5">
                    {tree.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            if (item.type === 'tree') {
                              void loadTree(project, item.path);
                              return;
                            }
                            void openFile(item.path).catch((error) => {
                              push({
                                tone: 'error',
                                title: 'Could not open file',
                                description: error instanceof Error ? error.message : undefined,
                              });
                            });
                          }}
                          className={cn(
                            'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm',
                            filePath === item.path
                              ? 'bg-surface text-ink'
                              : 'text-ink-muted hover:bg-canvas-muted hover:text-ink',
                          )}
                        >
                          {item.type === 'tree' ? <Folder size={14} /> : <FileCode size={14} />}
                          <span className="truncate">{item.name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          )}
        </div>
      )}

      <div className="border-t border-line p-3">
        <Link
          to="/settings/integrations"
          onClick={onNavigate}
          className={cn(
            'flex items-center gap-3 rounded-md px-2 py-2 hover:bg-canvas-muted',
            compact && 'justify-center px-0',
          )}
        >
          <Settings size={15} className="text-ink-subtle" />
          <span className={cn('text-sm text-ink', compact && 'sr-only')}>Integrations</span>
        </Link>
      </div>
    </div>
  );
}
