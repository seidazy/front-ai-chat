export type GitProvider = 'gitlab' | 'github';

export interface IntegrationSettings {
  gitlabHost: string;
  gitlabToken: string;
  githubHost: string;
  githubToken: string;
  jiraHost: string;
  jiraEmail: string;
  jiraToken: string;
}

export const DEFAULT_INTEGRATIONS: IntegrationSettings = {
  gitlabHost: 'https://gitlab.com',
  gitlabToken: '',
  githubHost: 'https://github.com',
  githubToken: '',
  jiraHost: '',
  jiraEmail: '',
  jiraToken: '',
};

export interface LabProject {
  provider: GitProvider;
  id: string;
  name: string;
  path_with_namespace: string;
  default_branch?: string;
  web_url?: string;
}

export interface LabTreeItem {
  id: string;
  name: string;
  type: 'tree' | 'blob';
  path: string;
}
