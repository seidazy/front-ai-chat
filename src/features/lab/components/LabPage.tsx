import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { useToastStore } from '@/features/chat/store/toastStore';
import { extractJiraIssues, jiraApi, type JiraIssue } from '@/features/lab/api/jiraClient';
import { gitlabApi, fetchGitlabArchive } from '@/features/lab/api/gitlabClient';
import { fetchGithubArchive, githubApi } from '@/features/lab/api/githubClient';
import { CodeEditor } from '@/features/lab/components/CodeEditor';
import { RunResult, type ConsoleLine } from '@/features/lab/components/RunResult';
import {
  buildPreviewDocument,
  previewKindFromPath,
} from '@/features/lab/run/previewDocument';
import { runLabProject } from '@/features/lab/run/webcontainerRunner';
import { hasGithub, hasGitlab, hasJira } from '@/features/lab/services/integrationsRepository';
import { useIntegrationsStore } from '@/features/lab/store/integrationsStore';
import { useLabSessionStore } from '@/features/lab/store/labSessionStore';
import { GitMerge, Play } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

export function LabPage() {
  const integrations = useIntegrationsStore();
  const hydrate = useIntegrationsStore((state) => state.hydrate);
  const project = useLabSessionStore((state) => state.project);
  const filePath = useLabSessionStore((state) => state.filePath);
  const source = useLabSessionStore((state) => state.source);
  const originalSource = useLabSessionStore((state) => state.originalSource);
  const jiraKey = useLabSessionStore((state) => state.jiraKey);
  const setSource = useLabSessionStore((state) => state.setSource);
  const setJiraKey = useLabSessionStore((state) => state.setJiraKey);
  const push = useToastStore((state) => state.push);
  const [lines, setLines] = useState<ConsoleLine[]>([]);
  const [preview, setPreview] = useState(() => ({
    ...buildPreviewDocument(previewKindFromPath(filePath), source),
    previewUrl: '',
    status: '',
  }));
  const [issues, setIssues] = useState<JiraIssue[]>([]);
  const [commitOpen, setCommitOpen] = useState(false);
  const [commitMessage, setCommitMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [running, setRunning] = useState(false);
  const [resultExpanded, setResultExpanded] = useState(false);
  const runAbort = useRef<AbortController | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!hasJira(integrations)) return;
    let cancelled = false;
    void jiraApi(integrations.jiraHost, integrations.jiraEmail, integrations.jiraToken)
      .issues()
      .then((payload) => {
        if (!cancelled) setIssues(extractJiraIssues(payload));
      })
      .catch(() => {
        if (!cancelled) setIssues([]);
      });
    return () => {
      cancelled = true;
    };
  }, [integrations]);

  const dirty = source !== originalSource;
  const kind = previewKindFromPath(filePath);
  const usesProjectRunner = Boolean(project && filePath !== 'scratch.js');
  const isGithub = project?.provider === 'github';
  const sourceName = isGithub ? 'GitHub' : 'GitLab';

  useEffect(() => {
    return () => runAbort.current?.abort();
  }, []);

  const run = useCallback(async () => {
    runAbort.current?.abort();
    const controller = new AbortController();
    runAbort.current = controller;
    setLines([]);

    if (!usesProjectRunner || !project) {
      setPreview({
        ...buildPreviewDocument(kind, source),
        previewUrl: '',
        status: '',
      });
      return;
    }

    setRunning(true);
    setPreview({
      document: '',
      runnable: false,
      reason: '',
      previewUrl: '',
      status: 'Starting the project runner…',
    });
    try {
      const result = await runLabProject({
        sourceName,
        projectKey: `${project.provider}:${project.id}:${project.default_branch ?? ''}`,
        fetchArchive: () =>
          isGithub
            ? fetchGithubArchive(
                integrations.githubHost,
                integrations.githubToken,
                project.id,
                project.default_branch,
              )
            : fetchGitlabArchive(
                integrations.gitlabHost,
                integrations.gitlabToken,
                project.id,
                project.default_branch,
              ),
        overlay: { path: filePath, contents: source },
        signal: controller.signal,
        onStatus: (status) => {
          setPreview((current) => ({ ...current, status, runnable: false, previewUrl: '' }));
        },
        onLog: (text, level) => {
          setLines((current) => [...current.slice(-80), { level: level ?? 'log', text }]);
        },
      });
      if (controller.signal.aborted) return;
      setPreview({
        document: '',
        runnable: true,
        reason: '',
        previewUrl: result.url,
        status: '',
      });
    } catch (error) {
      if (controller.signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
        return;
      }
      const message = error instanceof Error ? error.message : 'Could not run this project.';
      setPreview({
        document: '',
        runnable: false,
        reason: message,
        previewUrl: '',
        status: '',
      });
      push({ tone: 'error', title: 'Could not run the project', description: message });
    } finally {
      if (runAbort.current === controller) setRunning(false);
    }
  }, [filePath, integrations, isGithub, kind, project, push, source, sourceName, usesProjectRunner]);

  const onConsole = useCallback((line: ConsoleLine) => {
    setLines((current) => [...current.slice(-80), line]);
  }, []);

  const selectedIssue = useMemo(
    () => issues.find((issue) => issue.key === jiraKey),
    [issues, jiraKey],
  );

  async function commitAndOpenMr() {
    if (!project || filePath === 'scratch.js') {
      push({
        tone: 'error',
        title: `Open a ${sourceName} file first`,
        description: `Scratch files stay local. Choose a project file to open ${isGithub ? 'a pull request' : 'an MR'}.`,
      });
      return;
    }
    if (isGithub && !hasGithub(integrations)) {
      push({ tone: 'error', title: 'Connect GitHub in Settings → Integrations' });
      return;
    }
    if (!isGithub && !hasGitlab(integrations)) {
      push({ tone: 'error', title: 'Connect GitLab in Settings → Integrations' });
      return;
    }
    const message = commitMessage.trim();
    if (!message) return;
    setBusy(true);
    const branch = `lumen/${Date.now()}`;
    const target = project.default_branch || 'main';
    const title = jiraKey ? `${jiraKey} ${message}` : message;
    try {
      const api = isGithub
        ? githubApi(integrations.githubHost, integrations.githubToken)
        : gitlabApi(integrations.gitlabHost, integrations.gitlabToken);
      await api.commit({
        projectId: project.id,
        branch,
        startBranch: target,
        filePath,
        content: source,
        message,
      });
      const result = await api.mergeRequest({
        projectId: project.id,
        sourceBranch: branch,
        targetBranch: target,
        title,
        description: selectedIssue
          ? `${message}\n\nCloses ${selectedIssue.key}: ${selectedIssue.fields?.summary ?? ''}`
          : message,
      });
      setCommitOpen(false);
      setCommitMessage('');
      push({
        tone: 'success',
        title: isGithub ? 'Pull request opened' : 'Merge request opened',
        description: result.mergeRequest.web_url,
      });
      if (result.mergeRequest.web_url) {
        await navigator.clipboard.writeText(result.mergeRequest.web_url).catch(() => undefined);
      }
    } catch (error) {
      push({
        tone: 'error',
        title: isGithub ? 'Could not open pull request' : 'Could not open merge request',
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex flex-wrap items-center gap-2 border-b border-line bg-canvas/80 px-3 py-2 sm:px-5">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] tracking-[0.16em] text-ink-subtle uppercase">Lab</p>
          <h1 className="truncate font-serif text-xl text-ink sm:text-2xl">{filePath}</h1>
          <p className="truncate text-xs text-ink-muted">
            {usesProjectRunner
              ? `Run installs the ${sourceName} project in your browser and starts Vite.`
              : 'Scratch Run executes this file in a sandbox. Open a GitLab or GitHub project to boot Vue + Vite.'}
          </p>
        </div>
        {hasJira(integrations) ? (
          <label className="flex items-center gap-2 text-xs text-ink-muted">
            Jira
            <select
              className="h-9 max-w-[14rem] rounded-md border border-line bg-surface px-2 text-sm text-ink"
              value={jiraKey}
              onChange={(event) => setJiraKey(event.target.value)}
            >
              <option value="">No issue</option>
              {issues.map((issue) => (
                <option key={issue.key} value={issue.key}>
                  {issue.key} {issue.fields?.summary ?? ''}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <Link to="/settings/integrations" className="text-xs text-accent underline">
            Connect Jira
          </Link>
        )}
        <Button size="sm" variant="secondary" disabled={running} onClick={() => void run()}>
          <Play size={14} />
          {running ? 'Starting…' : 'Run'}
        </Button>
        <Button
          size="sm"
          disabled={!project || filePath === 'scratch.js' || !dirty || busy}
          onClick={() => {
            setCommitMessage(jiraKey ? `Update ${filePath}` : `Update ${filePath}`);
            setCommitOpen(true);
          }}
        >
          <GitMerge size={14} />
          {isGithub ? 'Commit & PR' : 'Commit & MR'}
        </Button>
      </header>

      {resultExpanded ? null : (
        <div className="min-h-0 flex-1 overflow-hidden">
          <CodeEditor path={filePath} value={source} onChange={setSource} />
        </div>
      )}

      <div className={resultExpanded ? 'min-h-0 flex-1' : 'h-[38%] min-h-[10rem]'}>
        <RunResult
          document={preview.document}
          previewUrl={preview.previewUrl}
          status={preview.status}
          runnable={preview.runnable}
          reason={preview.reason}
          lines={lines}
          expanded={resultExpanded}
          onExpandedChange={setResultExpanded}
          onMessage={onConsole}
        />
      </div>

      <Dialog
        open={commitOpen}
        title={isGithub ? 'Commit and open pull request' : 'Commit and open merge request'}
        description={
          selectedIssue
            ? `Linked to ${selectedIssue.key}. ${sourceName} will get a new branch and ${isGithub ? 'PR' : 'MR'}.`
            : `Creates a branch from the default branch, commits this file, and opens ${isGithub ? 'a pull request' : 'an MR'}.`
        }
        onClose={() => setCommitOpen(false)}
      >
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void commitAndOpenMr();
          }}
        >
          <textarea
            aria-label="Commit message"
            value={commitMessage}
            onChange={(event) => setCommitMessage(event.target.value)}
            className="min-h-24 w-full rounded-md border border-line bg-canvas p-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setCommitOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !commitMessage.trim()}>
              {busy ? 'Opening…' : isGithub ? 'Open pull request' : 'Open merge request'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
