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

export interface JiraIssue {
  key: string;
  fields?: {
    summary?: string;
    status?: { name?: string };
    issuetype?: { name?: string };
    updated?: string;
  };
}

export function jiraApi(host: string, email: string, token: string) {
  const creds = { host, email, token };
  return {
    test: () => postJson<{ ok: boolean }>(`/api/jira`, { ...creds, action: 'test' }),
    issues: (jql?: string) =>
      postJson<{ issues: { issues?: JiraIssue[] } }>(`/api/jira`, {
        ...creds,
        action: 'issues',
        jql,
      }),
  };
}

export function extractJiraIssues(payload: { issues?: { issues?: JiraIssue[] } | JiraIssue[] }) {
  if (Array.isArray(payload.issues)) return payload.issues;
  if (payload.issues && Array.isArray(payload.issues.issues)) return payload.issues.issues;
  return [];
}
