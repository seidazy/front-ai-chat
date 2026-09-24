import type { IncomingMessage, ServerResponse } from 'node:http';
import { assertSafeHttpsHost, readJsonBody, writeJson } from './httpJson.ts';

interface GitlabRequest {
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

function gitlabHeaders(token: string) {
  return {
    'PRIVATE-TOKEN': token,
    'Content-Type': 'application/json',
  };
}

async function gitlabFetch(host: string, token: string, path: string, init?: RequestInit) {
  const response = await fetch(`${host}${path}`, {
    ...init,
    headers: {
      ...gitlabHeaders(token),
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
    const message =
      payload &&
      typeof payload === 'object' &&
      'message' in payload &&
      payload.message != null
        ? String(payload.message)
        : `GitLab returned HTTP ${response.status}.`;
    throw new Error(message);
  }
  return payload;
}

export async function handleGitlab(req: IncomingMessage, res: ServerResponse) {
  let body: GitlabRequest;
  try {
    body = (await readJsonBody(req)) as GitlabRequest;
  } catch {
    writeJson(res, 400, { error: 'The GitLab request was not valid JSON.' });
    return;
  }

  const token = body.token?.trim() ?? '';
  if (!token) {
    writeJson(res, 400, { error: 'Add a GitLab personal access token in Settings → Integrations.' });
    return;
  }

  let host: string;
  try {
    host = assertSafeHttpsHost(body.host?.trim() || 'https://gitlab.com', 'GitLab');
  } catch (error) {
    writeJson(res, 400, { error: error instanceof Error ? error.message : 'Invalid GitLab host.' });
    return;
  }

  try {
    const action = body.action ?? 'test';
    if (action === 'test') {
      const user = await gitlabFetch(host, token, '/api/v4/user');
      writeJson(res, 200, { ok: true, user });
      return;
    }
    if (action === 'projects') {
      const projects = await gitlabFetch(
        host,
        token,
        '/api/v4/projects?membership=true&simple=true&order_by=last_activity_at&per_page=50',
      );
      writeJson(res, 200, { projects });
      return;
    }
    if (!body.projectId) {
      writeJson(res, 400, { error: 'Pick a GitLab project first.' });
      return;
    }
    const projectId = encodeURIComponent(String(body.projectId));
    if (action === 'tree') {
      const path = body.path ? `&path=${encodeURIComponent(body.path)}` : '';
      const ref = body.ref ? `&ref=${encodeURIComponent(body.ref)}` : '';
      const tree = await gitlabFetch(
        host,
        token,
        `/api/v4/projects/${projectId}/repository/tree?per_page=100${path}${ref}`,
      );
      writeJson(res, 200, { tree });
      return;
    }
    if (action === 'file') {
      if (!body.path) {
        writeJson(res, 400, { error: 'Missing file path.' });
        return;
      }
      const ref = body.ref ? `?ref=${encodeURIComponent(body.ref)}` : '';
      const file = await gitlabFetch(
        host,
        token,
        `/api/v4/projects/${projectId}/repository/files/${encodeURIComponent(body.path)}${ref}`,
      );
      writeJson(res, 200, { file });
      return;
    }
    if (action === 'archive') {
      const ref = body.ref ? `?sha=${encodeURIComponent(body.ref)}` : '';
      const response = await fetch(
        `${host}/api/v4/projects/${projectId}/repository/archive.zip${ref}`,
        { headers: { 'PRIVATE-TOKEN': token } },
      );
      if (!response.ok) {
        let message = `GitLab returned HTTP ${response.status}.`;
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
          error: 'This GitLab project is too large to run in Lab (over 15MB compressed).',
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
      if (!body.branch || !body.filePath || !body.message || body.content == null) {
        writeJson(res, 400, { error: 'Commit needs a branch, file, content, and message.' });
        return;
      }
      const commit = await gitlabFetch(host, token, `/api/v4/projects/${projectId}/repository/commits`, {
        method: 'POST',
        body: JSON.stringify({
          branch: body.branch,
          start_branch: body.startBranch,
          commit_message: body.message,
          actions: [
            {
              action: 'update',
              file_path: body.filePath,
              content: body.content,
            },
          ],
        }),
      });
      writeJson(res, 200, { commit });
      return;
    }
    if (action === 'mergeRequest') {
      if (!body.sourceBranch || !body.targetBranch || !body.title) {
        writeJson(res, 400, { error: 'Merge request needs branches and a title.' });
        return;
      }
      const mergeRequest = await gitlabFetch(host, token, `/api/v4/projects/${projectId}/merge_requests`, {
        method: 'POST',
        body: JSON.stringify({
          source_branch: body.sourceBranch,
          target_branch: body.targetBranch,
          title: body.title,
          description: body.description ?? '',
        }),
      });
      writeJson(res, 200, { mergeRequest });
      return;
    }
    writeJson(res, 400, { error: `Unknown GitLab action: ${action}` });
  } catch (error) {
    writeJson(res, 502, {
      error: error instanceof Error ? error.message : 'GitLab request failed.',
    });
  }
}
