import { createId } from '@/lib/ids';
import type { Attachment, AttachmentKind } from '@/types/domain';

const CODE_EXTENSIONS = [
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.py',
  '.go',
  '.rs',
  '.java',
  '.rb',
  '.php',
  '.css',
  '.scss',
  '.html',
  '.json',
  '.yml',
  '.yaml',
  '.sql',
  '.sh',
];

const TEXT_EXTENSIONS = ['.txt', '.md', '.csv', '.log'];
const MAX_BYTES = 2 * 1024 * 1024;

export type UploadResult =
  | { ok: true; remoteId: string }
  | { ok: false; code: 'NOT_IMPLEMENTED' | 'TOO_LARGE' | 'UNSUPPORTED'; message: string };

function extensionOf(name: string) {
  const index = name.lastIndexOf('.');
  return index >= 0 ? name.slice(index).toLowerCase() : '';
}

export function kindForFile(file: File): AttachmentKind | null {
  if (file.type.startsWith('image/')) return 'image';
  const extension = extensionOf(file.name);
  if (CODE_EXTENSIONS.includes(extension)) return 'code';
  if (TEXT_EXTENSIONS.includes(extension) || file.type.startsWith('text/')) return 'text';
  return null;
}

function readFile(file: File, kind: AttachmentKind) {
  return new Promise<Pick<Attachment, 'textContent' | 'dataUrl'>>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read this file.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Could not read this file.'));
        return;
      }
      if (kind === 'image') resolve({ dataUrl: result });
      else resolve({ textContent: result });
    };
    if (kind === 'image') reader.readAsDataURL(file);
    else reader.readAsText(file);
  });
}

export async function prepareAttachment(file: File): Promise<Attachment> {
  const kind = kindForFile(file);
  const base: Attachment = {
    id: createId('file'),
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    kind: kind ?? 'text',
    status: 'reading',
  };

  if (!kind) {
    return {
      ...base,
      status: 'error',
      error: 'Only text, code, and image files are supported.',
    };
  }

  if (file.size > MAX_BYTES) {
    return {
      ...base,
      kind,
      status: 'error',
      error: 'Files larger than 2 MB cannot be attached in this workspace.',
    };
  }

  try {
    const content = await readFile(file, kind);
    return { ...base, kind, status: 'ready', ...content };
  } catch (error) {
    return {
      ...base,
      kind,
      status: 'error',
      error: error instanceof Error ? error.message : 'Could not read this file.',
    };
  }
}

export async function uploadAttachment(_attachment: Attachment): Promise<UploadResult> {
  return {
    ok: false,
    code: 'NOT_IMPLEMENTED',
    message:
      'Remote upload requires a backend. The file stays on this device and is included in the local session only.',
  };
}
