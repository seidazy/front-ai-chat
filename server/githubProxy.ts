import type { IncomingMessage, ServerResponse } from 'node:http';
import { assertSafeHttpsHost, readJsonBody, writeJson } from './httpJson.ts';

interface GithubRequest {
  token?: string;
  host?: string;
  action?: string;
  projectId?: string | number;
  path?: string;
  ref?: string;
  branch?: string;
  startBranch?: string;
  sourceBranch?: string;
  targetBranch?: string;
  filePath?: string;
  content?: string;
  message?: string;
  title?: string;
  description?: string;
}

interface GithubRepo {
  name?: string;
  full_name?: string;
  default_branch?: string;
  html_url?: string;
}

interface GithubContent {
  name?: string;
  path?: string;
  sha?: string;
  type?: string;
  encoding?: string;
  content?: string;
}

function githubApiBase(host: string) {
  const url = new URL(host);
  const hostname = url.hostname.replace(/^www\./i, '').toLowerCase();
  if (hostname === 'github.com' || hostname === 'api.github.com') {
    return 'https://api.github.com';
  }
  return `${url.protocol}//${url.host}/api/v3`;
}

function githubHeaders(token: string, json = true) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'Lumen-Lab',
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  };
}

function githubMessage(payload: unknown, status: number) {
  if (payload && typeof payload === 'object' && 'message' in payload && payload.message != null) {
    return String(payload.message);
  }
  return `GitHub returned HTTP ${status}.`;
}

function parseRepo(projectId: string | number) {
  const trimmed = String(projectId).trim();
  const slash = trimmed.indexOf('/');
  if (slash <= 0 || slash === trimmed.length - 1 || trimmed.includes('//')) {
    throw new Error('Pick a GitHub repository first.');
  }
  const owner = trimmed.slice(0, slash);
  const repo = trimmed.slice(slash + 1);
  if (!owner || !repo || repo.includes('/')) {
    throw new Error('GitHub repository must be owner/name.');
  }
  return `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
}

function contentsPath(filePath: string) {
  const encoded = filePath
    .split('/')
    .filter(Boolean)
    .map((part) => encodeURIComponent(part))
    .join('/');
  return encoded ? `/contents/${encoded}` : '/contents';
}

async function githubFetch(apiBase: string, token: string, path: string, init?: RequestInit) {
  const response = await fetch(`${apiBase}${path}`, {
    ...init,
    headers: {
      ...githubHeaders(token),
      ...(init?.headers ?? {}),
    },
  });
  const text = await response.text();
  let payload: unknown = text;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    /* keep text */
  }
  if (!response.ok) {
    throw new Error(githubMessage(payload, response.status));
  }
  return payload;
}

function mapRepo(repo: GithubRepo) {
  return {
    id: repo.full_name ?? '',
    name: repo.name ?? repo.full_name ?? '',
    path_with_namespace: repo.full_name ?? '',
    default_branch: repo.default_branch,
    web_url: repo.html_url,
  };
}

function mapTree(payload: unknown) {
  const items = Array.isArray(payload) ? payload : [];
  return items.map((item) => {
    const entry = item as GithubContent;
    return {
      id: entry.sha ?? entry.path ?? '',
      name: entry.name ?? '',
      type: entry.type === 'dir' ? 'tree' : 'blob',
      path: entry.path ?? '',
    };
  });
}

export async function handleGithub(req: IncomingMessage, res: ServerResponse) {
  let body: GithubRequest;
  try {
    body = (await readJsonBody(req)) as GithubRequest;
  } catch {
    writeJson(res, 400, { error: 'The GitHub request was not valid JSON.' });
    return;
  }

  const token = body.token?.trim() ?? '';
  if (!token) {
    writeJson(res, 400, { error: 'Add a GitHub personal access token in Settings → Integrations.' });
    return;
  }

  let host: string;
  try {
    host = assertSafeHttpsHost(body.host?.trim() || 'https://github.com', 'GitHub');
  } catch (error) {
    writeJson(res, 400, { error: error instanceof Error ? error.message : 'Invalid GitHub host.' });
    return;
  }

  const apiBase = githubApiBase(host);

  try {
    const action = body.action ?? 'test';
    if (action === 'test') {
      const user = await githubFetch(apiBase, token, '/user');
      writeJson(res, 200, { ok: true, user });
      return;
    }
    if (action === 'projects') {
      const repos = (await githubFetch(
        apiBase,
        token,
        '/user/repos?sort=updated&per_page=50&affiliation=owner,collaborator,organization_member',
      )) as GithubRepo[];
      writeJson(res, 200, { projects: Array.isArray(repos) ? repos.map(mapRepo) : [] });
      return;
    }
    if (!body.projectId) {
      writeJson(res, 400, { error: 'Pick a GitHub repository first.' });
      return;
    }
    const repo = parseRepo(body.projectId);
    if (action === 'tree') {
      const ref = body.ref ? `?ref=${encodeURIComponent(body.ref)}` : '';
      const tree = await githubFetch(apiBase, token, `/repos/${repo}${contentsPath(body.path ?? '')}${ref}`);
      if (!Array.isArray(tree)) {
        writeJson(res, 400, { error: 'That GitHub path is a file, not a folder.' });
        return;
      }
      writeJson(res, 200, { tree: mapTree(tree) });
      return;
    }
    if (action === 'file') {
      if (!body.path) {
        writeJson(res, 400, { error: 'Missing file path.' });
        return;
      }
      const ref = body.ref ? `?ref=${encodeURIComponent(body.ref)}` : '';
      const file = (await githubFetch(
        apiBase,
        token,
        `/repos/${repo}${contentsPath(body.path)}${ref}`,
      )) as GithubContent;
      if (file.type && file.type !== 'file') {
        writeJson(res, 400, { error: 'That GitHub path is not a file.' });
        return;
      }
      writeJson(res, 200, {
        file: {
          file_path: file.path ?? body.path,
          encoding: file.encoding ?? 'base64',
          content: file.content ?? '',
          sha: file.sha,
        },
      });
      return;
    }
    if (action === 'archive') {
      const ref = body.ref ? `/${encodeURIComponent(body.ref)}` : '';
      const response = await fetch(`${apiBase}/repos/${repo}/zipball${ref}`, {
        headers: githubHeaders(token, false),
        redirect: 'follow',
      });
      if (!response.ok) {
        let message = `GitHub returned HTTP ${response.status}.`;
        try {
          const payload = (await response.json()) as { message?: string };
          if (payload.message) message = String(payload.message);
        } catch {
          /* keep status message */
        }
        throw new Error(message);
      }
      const buffer = Buffer.from(await response.arrayBuffer());
      const maxBytes = 15 * 1024 * 1024;
      if (buffer.length > maxBytes) {
        writeJson(res, 413, {
          error: 'This GitHub repository is too large to run in Lab (over 15MB compressed).',
        });
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'application/zip',
        'Cache-Control': 'no-store',
      });
      res.end(buffer);
      return;
    }
    if (action === 'commit') {
      if (!body.branch || !body.startBranch || !body.filePath || !body.message || body.content == null) {
        writeJson(res, 400, { error: 'Commit needs a branch, file, content, and message.' });
        return;
      }
      const startRef = (await githubFetch(
        apiBase,
        token,
        `/repos/${repo}/git/ref/heads/${body.startBranch
          .split('/')
          .map((part) => encodeURIComponent(part))
          .join('/')}`,
      )) as { object?: { sha?: string } };
      const startSha = startRef.object?.sha;
      if (!startSha) {
        throw new Error('Could not read the GitHub default branch.');
      }
      await githubFetch(apiBase, token, `/repos/${repo}/git/refs`, {
        method: 'POST',
        body: JSON.stringify({
          ref: `refs/heads/${body.branch}`,
          sha: startSha,
        }),
      });
      const existing = (await githubFetch(
        apiBase,
        token,
        `/repos/${repo}${contentsPath(body.filePath)}?ref=${encodeURIComponent(body.branch)}`,
      )) as GithubContent;
      const commit = await githubFetch(apiBase, token, `/repos/${repo}${contentsPath(body.filePath)}`, {
        method: 'PUT',
        body: JSON.stringify({
          message: body.message,
          content: Buffer.from(body.content, 'utf8').toString('base64'),
          branch: body.branch,
          sha: existing.sha,
        }),
      });
      writeJson(res, 200, { commit });
      return;
    }
    if (action === 'mergeRequest') {
      if (!body.sourceBranch || !body.targetBranch || !body.title) {
        writeJson(res, 400, { error: 'Pull request needs branches and a title.' });
        return;
      }
      const pull = (await githubFetch(apiBase, token, `/repos/${repo}/pulls`, {
        method: 'POST',
        body: JSON.stringify({
          title: body.title,
          head: body.sourceBranch,
          base: body.targetBranch,
          body: body.description ?? '',
        }),
      })) as { number?: number; html_url?: string; title?: string };
      writeJson(res, 200, {
        mergeRequest: {
          iid: pull.number,
          web_url: pull.html_url,
          title: pull.title ?? body.title,
        },
      });
      return;
    }
    writeJson(res, 400, { error: `Unknown GitHub action: ${action}` });
  } catch (error) {
    writeJson(res, 502, {
      error: error instanceof Error ? error.message : 'GitHub request failed.',
    });
  }
}
