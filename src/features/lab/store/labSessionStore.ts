import type { LabProject, LabTreeItem, GitProvider } from '@/features/lab/types';
import { SCRATCH_FILE, SCRATCH_SOURCE } from '@/features/lab/run/previewDocument';
import { create } from 'zustand';

interface LabSessionState {
  gitProvider: GitProvider;
  project: LabProject | null;
  tree: LabTreeItem[];
  treePath: string;
  filePath: string;
  source: string;
  originalSource: string;
  branch: string;
  jiraKey: string;
  setGitProvider: (gitProvider: GitProvider) => void;
  setProject: (project: LabProject | null) => void;
  setTree: (tree: LabTreeItem[], treePath: string) => void;
  setFile: (filePath: string, source: string) => void;
  setSource: (source: string) => void;
  setJiraKey: (jiraKey: string) => void;
  openScratch: () => void;
  reset: () => void;
}

const scratchState = {
  gitProvider: 'gitlab' as GitProvider,
  project: null as LabProject | null,
  tree: [] as LabTreeItem[],
  treePath: '',
  filePath: SCRATCH_FILE,
  source: SCRATCH_SOURCE,
  originalSource: SCRATCH_SOURCE,
  branch: '',
  jiraKey: '',
};

export const useLabSessionStore = create<LabSessionState>((set) => ({
  ...scratchState,
  setGitProvider: (gitProvider) =>
    set({
      gitProvider,
      project: null,
      tree: [],
      treePath: '',
      branch: '',
    }),
  setProject: (project) =>
    set({
      project,
      tree: [],
      treePath: '',
      branch: project?.default_branch ?? '',
      gitProvider: project?.provider ?? scratchState.gitProvider,
    }),
  setTree: (tree, treePath) => set({ tree, treePath }),
  setFile: (filePath, source) =>
    set({
      filePath,
      source,
      originalSource: source,
    }),
  setSource: (source) => set({ source }),
  setJiraKey: (jiraKey) => set({ jiraKey }),
  openScratch: () =>
    set((state) => ({
      ...scratchState,
      gitProvider: state.gitProvider,
    })),
  reset: () => set({ ...scratchState }),
}));
