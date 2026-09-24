import { decodeGithubFile, githubApiBase } from '@/features/lab/api/githubClient';
import { describe, expect, it } from 'vitest';

describe('github client', () => {
  it('uses api.github.com for github.com hosts', () => {
    expect(githubApiBase('https://github.com')).toBe('https://api.github.com');
    expect(githubApiBase('https://www.github.com')).toBe('https://api.github.com');
    expect(githubApiBase('https://api.github.com')).toBe('https://api.github.com');
  });

  it('uses /api/v3 on GitHub Enterprise hosts', () => {
    expect(githubApiBase('https://github.mycompany.com')).toBe(
      'https://github.mycompany.com/api/v3',
    );
  });

  it('decodes GitHub base64 file payloads', () => {
    expect(
      decodeGithubFile({
        file_path: 'src/App.vue',
        encoding: 'base64',
        content: btoa('<template>Hi</template>'),
      }),
    ).toBe('<template>Hi</template>');
  });
});
