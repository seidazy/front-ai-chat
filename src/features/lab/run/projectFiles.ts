import { unzipSync } from 'fflate';

export type ProjectFileMap = Record<string, string | Uint8Array>;

export type ProjectTree = {
  [name: string]: { file: { contents: string | Uint8Array } } | { directory: ProjectTree };
};

export interface NpmPackageJson {
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'coverage',
  '.nuxt',
  '.output',
  '.next',
  '.turbo',
  '.cache',
  '.vite',
]);

const MAX_FILE_BYTES = 1.5 * 1024 * 1024;

export function isZipArchive(bytes: Uint8Array) {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}

export function shouldSkipPath(path: string) {
  const parts = path.split('/').filter(Boolean);
  if (parts.some((part) => SKIP_DIRS.has(part) || part === '.DS_Store')) return true;
  if (/\.(mp4|mov|webm|zip|gz|tgz|7z)$/i.test(path)) return true;
  return false;
}

export function sharedRootPrefix(paths: string[]) {
  if (paths.length === 0) return '';
  const normalized = paths.map((path) => path.replace(/\\/g, '/'));
  const first = normalized[0]?.split('/')[0] ?? '';
  if (!first) return '';
  const prefix = `${first}/`;
  return normalized.every((path) => path === first || path.startsWith(prefix)) ? prefix : '';
}

export function unzipProjectArchive(bytes: Uint8Array): ProjectFileMap {
  if (!isZipArchive(bytes)) {
    throw new Error('GitLab did not return a zip archive for this project.');
  }
  const unzipped = unzipSync(bytes);
  const names = Object.keys(unzipped);
  const prefix = sharedRootPrefix(names);
  const files: ProjectFileMap = {};
  for (const [rawName, data] of Object.entries(unzipped)) {
    let path = rawName.replace(/\\/g, '/');
    if (prefix && path.startsWith(prefix)) path = path.slice(prefix.length);
    if (!path || path.endsWith('/')) continue;
    if (shouldSkipPath(path) || data.length > MAX_FILE_BYTES) continue;
    files[path] = looksLikeText(data) ? new TextDecoder().decode(data) : data;
  }
  return files;
}

export function overlayFile(files: ProjectFileMap, path: string, contents: string): ProjectFileMap {
  return { ...files, [path]: contents };
}

export function readPackageJson(files: ProjectFileMap): NpmPackageJson {
  const raw = files['package.json'];
  if (raw == null) {
    throw new Error(
      'This GitLab project has no package.json at the root, so Lab cannot start Vite.',
    );
  }
  const text = typeof raw === 'string' ? raw : new TextDecoder().decode(raw);
  return JSON.parse(text) as NpmPackageJson;
}

export function npmStartArgs(pkg: NpmPackageJson) {
  const scripts = pkg.scripts ?? {};
  const name = scripts.dev ? 'dev' : scripts.serve ? 'serve' : scripts.start ? 'start' : null;
  if (!name) {
    throw new Error('package.json has no dev, serve, or start script.');
  }
  const script = scripts[name] ?? '';
  const usesVite =
    /\bvite\b/.test(script) ||
    Boolean(pkg.dependencies?.vite || pkg.devDependencies?.vite);
  return usesVite ? ['run', name, '--', '--host'] : ['run', name];
}

export function filesToTree(files: ProjectFileMap): ProjectTree {
  const root: ProjectTree = {};
  for (const [path, contents] of Object.entries(files)) {
    const parts = path.split('/').filter(Boolean);
    let node = root;
    parts.forEach((part, index) => {
      const last = index === parts.length - 1;
      if (last) {
        node[part] = { file: { contents } };
        return;
      }
      const existing = node[part];
      if (!existing || !('directory' in existing)) {
        node[part] = { directory: {} };
      }
      node = (node[part] as { directory: ProjectTree }).directory;
    });
  }
  return root;
}

function looksLikeText(data: Uint8Array) {
  if (data.includes(0)) return false;
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(data);
    return true;
  } catch {
    return false;
  }
}
