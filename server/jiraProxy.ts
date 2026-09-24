import type { IncomingMessage, ServerResponse } from 'node:http';
import { assertSafeHttpsHost, readJsonBody, writeJson } from './httpJson.ts';

interface JiraRequest {
  host?: string;
  email?: string;
  token?: string;
  action?: string;
  jql?: string;
  issueKey?: string;
}

function jiraHeaders(email: string, token: string) {
  const basic = Buffer.from(`${email}:${token}`).toString('base64');
  return {
    Authorization: `Basic ${basic}`,
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
}

async function jiraFetch(host: string, email: string, token: string, path: string) {
  const response = await fetch(`${host}${path}`, { headers: jiraHeaders(email, token) });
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
      'errorMessages' in payload &&
      Array.isArray((payload as { errorMessages?: unknown }).errorMessages)
        ? String((payload as { errorMessages: string[] }).errorMessages[0])
        : `Jira returned HTTP ${response.status}.`;
    throw new Error(message);
  }
  return payload;
}

export async function handleJira(req: IncomingMessage, res: ServerResponse) {
  let body: JiraRequest;
  try {
    body = (await readJsonBody(req)) as JiraRequest;
  } catch {
    writeJson(res, 400, { error: 'The Jira request was not valid JSON.' });
    return;
  }

  const email = body.email?.trim() ?? '';
  const token = body.token?.trim() ?? '';
  if (!email || !token) {
    writeJson(res, 400, {
      error: 'Add a Jira email and API token in Settings → Integrations.',
    });
    return;
  }

  let host: string;
  try {
    host = assertSafeHttpsHost(body.host?.trim() || '', 'Jira');
  } catch (error) {
    writeJson(res, 400, { error: error instanceof Error ? error.message : 'Invalid Jira host.' });
    return;
  }

  try {
    const action = body.action ?? 'test';
    if (action === 'test') {
      const me = await jiraFetch(host, email, token, '/rest/api/3/myself');
      writeJson(res, 200, { ok: true, me });
      return;
    }
    if (action === 'issues') {
      const jql = encodeURIComponent(body.jql?.trim() || 'updated >= -14d ORDER BY updated DESC');
      const issues = await jiraFetch(
        host,
        email,
        token,
        `/rest/api/3/search?jql=${jql}&maxResults=25&fields=summary,status,issuetype,updated,assignee`,
      );
      writeJson(res, 200, { issues });
      return;
    }
    if (action === 'issue') {
      if (!body.issueKey) {
        writeJson(res, 400, { error: 'Missing issue key.' });
        return;
      }
      const issue = await jiraFetch(
        host,
        email,
        token,
        `/rest/api/3/issue/${encodeURIComponent(body.issueKey)}?fields=summary,status,issuetype,description,updated`,
      );
      writeJson(res, 200, { issue });
      return;
    }
    writeJson(res, 400, { error: `Unknown Jira action: ${action}` });
  } catch (error) {
    writeJson(res, 502, {
      error: error instanceof Error ? error.message : 'Jira request failed.',
    });
  }
}
