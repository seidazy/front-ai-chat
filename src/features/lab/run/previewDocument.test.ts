import {
  buildPreviewDocument,
  previewKindFromPath,
} from '@/features/lab/run/previewDocument';
import { describe, expect, it } from 'vitest';

describe('lab preview', () => {
  it('runs javascript inside a sandboxed document', () => {
    expect(previewKindFromPath('scratch.js')).toBe('javascript');
    const preview = buildPreviewDocument('javascript', "console.log('hi')");
    expect(preview.runnable).toBe(true);
    expect(preview.document).toContain("console.log('hi')");
    expect(preview.document).toContain('lumen-lab');
  });

  it('rejects languages the browser cannot run', () => {
    const preview = buildPreviewDocument(previewKindFromPath('main.rs'), 'fn main() {}');
    expect(preview.runnable).toBe(false);
    expect(preview.reason).toMatch(/JavaScript, HTML, and CSS/);
  });
});
