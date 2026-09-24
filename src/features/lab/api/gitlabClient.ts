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

export interface GitlabProject {
  id: number;
  name: string;
  path_with_namespace: string;
  default_branch?: string;
  web_url?: string;
}

export interface GitlabTreeItem {
  id: string;
  name: string;
  type: 'tree' | 'blob';
  path: string;
}

export interface GitlabFile {
  file_path: string;
  encoding: string;
  content: string;
  ref?: string;
}

export function decodeGitlabFile(file: GitlabFile) {
  if (file.encoding !== 'base64') return file.content;
  const binary = atob(file.content.replace(/\s/g, ''));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export async function fetchGitlabArchive(
  host: string,
  token: string,
  projectId: number | string,
  ref?: string,
) {
  const response = await fetch('/api/gitlab', {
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

export function gitlabApi(host: string, token: string) {
  const creds = { host, token };
  return {
    test: () => postJson<{ ok: boolean }>(`/api/gitlab`, { ...creds, action: 'test' }),
    projects: () =>
      postJson<{ projects: GitlabProject[] }>(`/api/gitlab`, { ...creds, action: 'projects' }),
    tree: (projectId: number | string, path: string, ref?: string) =>
      postJson<{ tree: GitlabTreeItem[] }>(`/api/gitlab`, {
        ...creds,
        action: 'tree',
        projectId,
        path,
        ref,
      }),
    file: (projectId: number | string, path: string, ref?: string) =>
      postJson<{ file: GitlabFile }>(`/api/gitlab`, {
        ...creds,
        action: 'file',
        projectId,
        path,
        ref,
      }),
    archive: (projectId: number | string, ref?: string) =>
      fetchGitlabArchive(host, token, projectId, ref),
    commit: (input: {
      projectId: number | string;
      branch: string;
      startBranch?: string;
      filePath: string;
      content: string;
      message: string;
    }) => postJson<{ commit: { id: string; web_url?: string } }>(`/api/gitlab`, {
      ...creds,
      action: 'commit',
      ...input,
    }),
    mergeRequest: (input: {
      projectId: number | string;
      sourceBranch: string;
      targetBranch: string;
      title: string;
      description?: string;
    }) =>
      postJson<{ mergeRequest: { iid: number; web_url?: string; title: string } }>(`/api/gitlab`, {
        ...creds,
        action: 'mergeRequest',
        ...input,
      }),
  };
}
