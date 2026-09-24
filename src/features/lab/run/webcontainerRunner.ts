import {
  filesToTree,
  npmStartArgs,
  overlayFile,
  readPackageJson,
  unzipProjectArchive,
  type ProjectFileMap,
} from '@/features/lab/run/projectFiles';
import type { FileSystemTree, WebContainer, WebContainerProcess } from '@webcontainer/api';

export interface ProjectRunInput {
  fetchArchive: () => Promise<Uint8Array>;
  sourceName: string;
  projectKey: string;
  overlay?: { path: string; contents: string };
  onLog: (line: string, level?: 'log' | 'error') => void;
  onStatus: (status: string) => void;
  signal?: AbortSignal;
}

interface RunnerState {
  container: WebContainer;
  projectKey: string;
  previewUrl: string;
  installedKey: string;
  devProcess: WebContainerProcess | null;
}

const archiveCache = new Map<string, Uint8Array>();
let state: RunnerState | null = null;

export function projectRunnerBlockedReason() {
  if (typeof SharedArrayBuffer === 'undefined') {
    return 'Project run needs a browser that supports WebContainers (Chrome or Edge work well).';
  }
  if (typeof crossOriginIsolated !== 'undefined' && !crossOriginIsolated) {
    return 'Restart `npm run dev` and hard-refresh this tab so Lab can isolate the project runner.';
  }
  return null;
}

export async function runLabProject(input: ProjectRunInput) {
  const blocked = projectRunnerBlockedReason();
  if (blocked) throw new Error(blocked);

  let archive = archiveCache.get(input.projectKey);
  if (!archive) {
    input.onStatus(`Downloading the project from ${input.sourceName}…`);
    archive = await input.fetchArchive();
    throwIfAborted(input.signal);
    archiveCache.set(input.projectKey, archive);
  }

  input.onStatus('Unpacking the project…');
  let files: ProjectFileMap = unzipProjectArchive(archive);
  if (input.overlay) {
    files = overlayFile(files, input.overlay.path, input.overlay.contents);
  }
  const pkg = readPackageJson(files);
  const startArgs = npmStartArgs(pkg);
  throwIfAborted(input.signal);

  const { WebContainer } = await import('@webcontainer/api');
  if (!state || state.projectKey !== input.projectKey) {
    if (state) {
      state.devProcess?.kill();
      state.container.teardown();
      state = null;
    }
    input.onStatus('Starting the in-browser Node runner…');
    const container = await WebContainer.boot({
      coep: 'credentialless',
      workdirName: 'lab',
      forwardPreviewErrors: true,
    });
    throwIfAborted(input.signal);
    state = {
      container,
      projectKey: input.projectKey,
      previewUrl: '',
      installedKey: '',
      devProcess: null,
    };
  }

  const runner = state;
  const needsInstall = runner.installedKey !== input.projectKey;

  if (needsInstall) {
    await runner.container.mount(filesToTree(files) as FileSystemTree);
    throwIfAborted(input.signal);
    input.onStatus('Installing packages…');
    const install = await runner.container.spawn('npm', ['install']);
    pipeOutput(install, input.onLog);
    const installCode = await install.exit;
    throwIfAborted(input.signal);
    if (installCode !== 0) {
      throw new Error('npm install failed. Check the console for details.');
    }
    runner.installedKey = input.projectKey;
  } else if (input.overlay) {
    await writeOverlay(runner.container, input.overlay.path, input.overlay.contents);
  }

  if (runner.devProcess && runner.previewUrl && input.overlay?.path !== 'package.json') {
    input.onStatus('');
    return { url: runner.previewUrl };
  }

  runner.devProcess?.kill();
  input.onStatus('Starting the dev server…');
  const ready = waitForServer(runner.container, input.signal);
  runner.devProcess = await runner.container.spawn('npm', startArgs);
  pipeOutput(runner.devProcess, input.onLog);
  runner.previewUrl = await ready;
  input.onStatus('');
  return { url: runner.previewUrl };
}

function waitForServer(container: WebContainer, signal?: AbortSignal) {
  return new Promise<string>((resolve, reject) => {
    const stop = container.on('server-ready', (_port, url) => {
      window.clearTimeout(timer);
      stop();
      signal?.removeEventListener('abort', onAbort);
      resolve(url);
    });
    const timer = window.setTimeout(() => {
      stop();
      signal?.removeEventListener('abort', onAbort);
      reject(new Error('The dev server started but never became ready. Check the console.'));
    }, 90_000);
    const onAbort = () => {
      window.clearTimeout(timer);
      stop();
      reject(new DOMException('Run cancelled.', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function writeOverlay(container: WebContainer, path: string, contents: string) {
  const slash = path.lastIndexOf('/');
  if (slash > 0) {
    await container.fs.mkdir(path.slice(0, slash), { recursive: true });
  }
  await container.fs.writeFile(path, contents);
}

function pipeOutput(process: WebContainerProcess, onLog: ProjectRunInput['onLog']) {
  void process.output.pipeTo(
    new WritableStream({
      write(chunk) {
        for (const line of chunk.split(/\r?\n/)) {
          if (!line.trim()) continue;
          onLog(line, /error|ERR!|failed/i.test(line) ? 'error' : 'log');
        }
      },
    }),
  ).catch(() => undefined);
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new DOMException('Run cancelled.', 'AbortError');
  }
}
