import { extractJiraIssues } from '@/features/lab/api/jiraClient';
import { describe, expect, it } from 'vitest';

describe('jira payload', () => {
  it('unwraps the Jira search envelope', () => {
    expect(
      extractJiraIssues({
        issues: {
          issues: [{ key: 'ENG-12', fields: { summary: 'Fix login' } }],
        },
      }),
    ).toEqual([{ key: 'ENG-12', fields: { summary: 'Fix login' } }]);
  });
});
