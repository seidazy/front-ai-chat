import { zipSync } from 'fflate';
import {
  filesToTree,
  npmStartArgs,
  overlayFile,
  readPackageJson,
  shouldSkipPath,
  sharedRootPrefix,
  unzipProjectArchive,
} from '@/features/lab/run/projectFiles';
import { describe, expect, it } from 'vitest';

function encode(text: string) {
  return new TextEncoder().encode(text);
}

describe('project archive unpack', () => {
  it('strips the GitLab zip root folder and skips node_modules', () => {
    const archive = zipSync({
      'app-main/package.json': encode(
        JSON.stringify({
          scripts: { dev: 'vite' },
          devDependencies: { vite: '8.0.0' },
        }),
      ),
      'app-main/src/App.vue': encode('<template><p>Hi</p></template>'),
      'app-main/node_modules/vue/index.js': encode('skip me'),
    });
    const files = unzipProjectArchive(archive);
    expect(files['package.json']).toBeDefined();
    expect(files['src/App.vue']).toContain('Hi');
    expect(files['node_modules/vue/index.js']).toBeUndefined();
  });

  it('overlays the open editor file', () => {
    const files = overlayFile({ 'src/App.vue': '<template />' }, 'src/App.vue', '<template>edited</template>');
    expect(files['src/App.vue']).toBe('<template>edited</template>');
  });

  it('builds a nested WebContainer tree', () => {
    const tree = filesToTree({
      'package.json': '{}',
      'src/App.vue': '<template />',
    });
    expect(tree['package.json']).toEqual({ file: { contents: '{}' } });
    expect(tree.src).toEqual({
      directory: { 'App.vue': { file: { contents: '<template />' } } },
    });
  });
});

describe('npm start args', () => {
  it('adds --host for Vite so the preview iframe can reach the server', () => {
    expect(
      npmStartArgs({
        scripts: { dev: 'vite' },
        devDependencies: { vite: '8.0.0' },
      }),
    ).toEqual(['run', 'dev', '--', '--host']);
  });

  it('does not append Vite flags for other scripts', () => {
    expect(npmStartArgs({ scripts: { start: 'node server.js' } })).toEqual(['run', 'start']);
  });

  it('reads package.json from the unpacked files', () => {
    const pkg = readPackageJson({
      'package.json': JSON.stringify({ scripts: { dev: 'vite' } }),
    });
    expect(pkg.scripts?.dev).toBe('vite');
  });

  it('detects a shared zip prefix', () => {
    expect(sharedRootPrefix(['repo-abc/package.json', 'repo-abc/src/main.ts'])).toBe('repo-abc/');
  });

  it('skips build output folders', () => {
    expect(shouldSkipPath('dist/index.js')).toBe(true);
    expect(shouldSkipPath('src/App.vue')).toBe(false);
  });
});
