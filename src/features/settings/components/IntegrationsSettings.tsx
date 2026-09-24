import { Button } from '@/components/ui/Button';
import { useToastStore } from '@/features/chat/store/toastStore';
import { gitlabApi } from '@/features/lab/api/gitlabClient';
import { githubApi } from '@/features/lab/api/githubClient';
import { jiraApi } from '@/features/lab/api/jiraClient';
import { hasGithub, hasGitlab, hasJira } from '@/features/lab/services/integrationsRepository';
import { useIntegrationsStore } from '@/features/lab/store/integrationsStore';
import { useEffect, useState } from 'react';

export function IntegrationsSettings() {
  const settings = useIntegrationsStore();
  const update = useIntegrationsStore((state) => state.update);
  const hydrate = useIntegrationsStore((state) => state.hydrate);
  const push = useToastStore((state) => state.push);
  const [busy, setBusy] = useState<'gitlab' | 'github' | 'jira' | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  async function testGitlab() {
    setBusy('gitlab');
    try {
      await gitlabApi(settings.gitlabHost, settings.gitlabToken).test();
      push({ tone: 'success', title: 'GitLab connected' });
    } catch (error) {
      push({
        tone: 'error',
        title: 'GitLab connection failed',
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setBusy(null);
    }
  }

  async function testGithub() {
    setBusy('github');
    try {
      await githubApi(settings.githubHost, settings.githubToken).test();
      push({ tone: 'success', title: 'GitHub connected' });
    } catch (error) {
      push({
        tone: 'error',
        title: 'GitHub connection failed',
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setBusy(null);
    }
  }

  async function testJira() {
    setBusy('jira');
    try {
      await jiraApi(settings.jiraHost, settings.jiraEmail, settings.jiraToken).test();
      push({ tone: 'success', title: 'Jira connected' });
    } catch (error) {
      push({
        tone: 'error',
        title: 'Jira connection failed',
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setBusy(null);
    }
  }

  const fieldClass =
    'mt-1.5 h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink';

  return (
    <div className="space-y-10">
      <p className="text-sm text-ink-muted">
        Add GitHub or GitLab here. Lab uses these tokens to open repos, run the project, and
        open a pull request or merge request.
      </p>

      <section>
        <h2 className="font-serif text-2xl text-ink">GitHub</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Create a personal access token with <code>repo</code> (classic) or Contents and Pull
          requests (fine-grained) so Lab can open files, download the repo, and open pull
          requests.{' '}
          <a
            className="text-accent underline"
            href="https://github.com/settings/tokens"
            target="_blank"
            rel="noreferrer"
          >
            GitHub tokens
          </a>
          . The token stays on this device and is sent only to your Lumen server, never to Gemini.
        </p>
        <label className="mt-4 block text-sm text-ink">
          Host
          <input
            className={fieldClass}
            value={settings.githubHost}
            onChange={(event) => update({ githubHost: event.target.value })}
            placeholder="https://github.com"
          />
        </label>
        <label className="mt-3 block text-sm text-ink">
          Personal access token
          <input
            className={fieldClass}
            type="password"
            autoComplete="off"
            value={settings.githubToken}
            onChange={(event) => update({ githubToken: event.target.value })}
          />
        </label>
        <Button
          className="mt-4"
          variant="secondary"
          disabled={!hasGithub(settings) || busy === 'github'}
          onClick={() => void testGithub()}
        >
          {busy === 'github' ? 'Checking…' : 'Test GitHub'}
        </Button>
      </section>

      <section>
        <h2 className="font-serif text-2xl text-ink">GitLab</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Create a personal access token with <code>read_api</code>, <code>write_repository</code>
          , and <code>api</code> so Lab can open files, download the repo, and merge requests. The
          token stays on this device and is sent only to your Lumen server, never to Gemini. Run
          boots Node projects (Vue + Vite included) in your browser, not on the server.
        </p>
        <label className="mt-4 block text-sm text-ink">
          Host
          <input
            className={fieldClass}
            value={settings.gitlabHost}
            onChange={(event) => update({ gitlabHost: event.target.value })}
            placeholder="https://gitlab.com"
          />
        </label>
        <label className="mt-3 block text-sm text-ink">
          Personal access token
          <input
            className={fieldClass}
            type="password"
            autoComplete="off"
            value={settings.gitlabToken}
            onChange={(event) => update({ gitlabToken: event.target.value })}
          />
        </label>
        <Button
          className="mt-4"
          variant="secondary"
          disabled={!hasGitlab(settings) || busy === 'gitlab'}
          onClick={() => void testGitlab()}
        >
          {busy === 'gitlab' ? 'Checking…' : 'Test GitLab'}
        </Button>
      </section>

      <section>
        <h2 className="font-serif text-2xl text-ink">Jira</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Use your Atlassian site URL, account email, and an API token from{' '}
          <a
            className="text-accent underline"
            href="https://id.atlassian.com/manage-profile/security/api-tokens"
            target="_blank"
            rel="noreferrer"
          >
            Atlassian API tokens
          </a>
          .
        </p>
        <label className="mt-4 block text-sm text-ink">
          Site URL
          <input
            className={fieldClass}
            value={settings.jiraHost}
            onChange={(event) => update({ jiraHost: event.target.value })}
            placeholder="https://your-site.atlassian.net"
          />
        </label>
        <label className="mt-3 block text-sm text-ink">
          Email
          <input
            className={fieldClass}
            value={settings.jiraEmail}
            onChange={(event) => update({ jiraEmail: event.target.value })}
          />
        </label>
        <label className="mt-3 block text-sm text-ink">
          API token
          <input
            className={fieldClass}
            type="password"
            autoComplete="off"
            value={settings.jiraToken}
            onChange={(event) => update({ jiraToken: event.target.value })}
          />
        </label>
        <Button
          className="mt-4"
          variant="secondary"
          disabled={!hasJira(settings) || busy === 'jira'}
          onClick={() => void testJira()}
        >
          {busy === 'jira' ? 'Checking…' : 'Test Jira'}
        </Button>
      </section>
    </div>
  );
}
