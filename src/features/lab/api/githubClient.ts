async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(payload.error || `Request failed (HTTP ${response.status}).`);
  }
  return payload;
}

export interface GithubProject {
  id: string;
  name: string;
  path_with_namespace: string;
  default_branch?: string;
  web_url?: string;
}

export interface GithubTreeItem {
  id: string;
  name: string;
  type: 'tree' | 'blob';
  path: string;
}

export interface GithubFile {
  file_path: string;
  encoding: string;
  content: string;
  sha?: string;
}

export function githubApiBase(host: string) {
  const url = new URL(host);
  const hostname = url.hostname.replace(/^www\./i, '').toLowerCase();
  if (hostname === 'github.com' || hostname === 'api.github.com') {
    return 'https://api.github.com';
  }
  return `${url.protocol}//${url.host}/api/v3`;
}

export function decodeGithubFile(file: GithubFile) {
  if (file.encoding !== 'base64') return file.content;
  const binary = atob(file.content.replace(/\s/g, ''));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export async function fetchGithubArchive(
  host: string,
  token: string,
  projectId: string,
  ref?: string,
) {
  const response = await fetch('/api/github', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ host, token, action: 'archive', projectId, ref }),
  });
  const type = response.headers.get('content-type') ?? '';
  if (!response.ok || type.includes('application/json')) {
    let message = `Request failed (HTTP ${response.status}).`;
    try {
      const payload = (await response.json()) as { error?: string };
      if (payload.error) message = payload.error;
    } catch {
      /* keep status message */
    }
    throw new Error(message);
  }
  return new Uint8Array(await response.arrayBuffer());
}

export function githubApi(host: string, token: string) {
  const creds = { host, token };
  return {
    test: () => postJson<{ ok: boolean }>(`/api/github`, { ...creds, action: 'test' }),
    projects: () =>
      postJson<{ projects: GithubProject[] }>(`/api/github`, { ...creds, action: 'projects' }),
    tree: (projectId: string, path: string, ref?: string) =>
      postJson<{ tree: GithubTreeItem[] }>(`/api/github`, {
        ...creds,
        action: 'tree',
        projectId,
        path,
        ref,
      }),
    file: (projectId: string, path: string, ref?: string) =>
      postJson<{ file: GithubFile }>(`/api/github`, {
        ...creds,
        action: 'file',
        projectId,
        path,
        ref,
      }),
    archive: (projectId: string, ref?: string) => fetchGithubArchive(host, token, projectId, ref),
    commit: (input: {
      projectId: string;
      branch: string;
      startBranch?: string;
      filePath: string;
      content: string;
      message: string;
    }) => postJson<{ commit: { sha?: string } }>(`/api/github`, {
      ...creds,
      action: 'commit',
      ...input,
    }),
    mergeRequest: (input: {
      projectId: string;
      sourceBranch: string;
      targetBranch: string;
      title: string;
      description?: string;
    }) =>
      postJson<{ mergeRequest: { iid: number; web_url?: string; title: string } }>(`/api/github`, {
        ...creds,
        action: 'mergeRequest',
        ...input,
      }),
  };
}
