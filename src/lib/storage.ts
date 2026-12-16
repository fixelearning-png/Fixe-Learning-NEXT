// Armazenamento privado com fornecedor substituível. Driver "local": pasta STORAGE_DIR fora de public/.
// Em produção, implementar o mesmo contrato sobre S3 compatível (URLs assinadas de curta duração + CDN).
import 'server-only';
import { createReadStream, promises as fs } from 'node:fs';
import { join, resolve, sep, extname } from 'node:path';
import { randomUUID } from 'node:crypto';

const ROOT = resolve(process.env.STORAGE_DIR ?? './storage');

export function safePath(rel: string) {
  const p = resolve(ROOT, rel);
  if (!p.startsWith(ROOT + sep)) throw new Error('Invalid path');
  return p;
}

export async function stat(rel: string) { return fs.stat(safePath(rel)); }
export function stream(rel: string, opts?: { start: number; end: number }) { return createReadStream(safePath(rel), opts); }

const ALLOWED: Record<string, string> = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
export const MAX_UPLOAD = 5 * 1024 * 1024;

/** Valida tipo (pela assinatura do ficheiro, não só pela extensão) e tamanho; grava em uploads/<kind>/. */
export async function saveUpload(kind: 'payments' | 'submissions', file: File): Promise<{ path: string; mime: string }> {
  if (file.size === 0) throw new Error('The file is empty.');
  if (file.size > MAX_UPLOAD) throw new Error('The file is larger than 5 MB.');
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniff(buf);
  if (!mime || !ALLOWED[mime]) throw new Error('Format not accepted. Upload a PDF, JPG, PNG or WebP.');
  const rel = join('uploads', kind, `${randomUUID()}${ALLOWED[mime]}`);
  await fs.mkdir(safePath(join('uploads', kind, 'x')).replace(/x$/, ''), { recursive: true });
  await fs.writeFile(safePath(rel), buf, { mode: 0o600 });
  return { path: rel, mime };
}

const AUDIO: Record<string, string> = { 'audio/webm': '.webm', 'audio/ogg': '.ogg', 'audio/mp4': '.m4a', 'audio/wav': '.wav' };
export const MAX_AUDIO = 4 * 1024 * 1024;
/** Gravação de voz do aluno (tarefa final falada): valida a assinatura do ficheiro e o tamanho; grava em uploads/oral/. */
export async function saveAudio(file: File): Promise<{ path: string; mime: string }> {
  if (file.size === 0) throw Object.assign(new Error('The recording is empty.'), { status: 400 });
  if (file.size > MAX_AUDIO) throw Object.assign(new Error('The recording is too long.'), { status: 400 });
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniffAudio(buf);
  if (!mime) throw Object.assign(new Error('Audio format not accepted.'), { status: 400 });
  const rel = join('uploads', 'oral', `${randomUUID()}${AUDIO[mime]}`);
  await fs.mkdir(safePath(join('uploads', 'oral', 'x')).replace(/x$/, ''), { recursive: true });
  await fs.writeFile(safePath(rel), buf, { mode: 0o600 });
  return { path: rel, mime };
}
function sniffAudio(b: Buffer): string | null {
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return 'audio/webm';
  if (b.subarray(0, 4).toString() === 'OggS') return 'audio/ogg';
  if (b.subarray(4, 8).toString() === 'ftyp') return 'audio/mp4';
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WAVE') return 'audio/wav';
  return null;
}

function sniff(b: Buffer): string | null {
  if (b.subarray(0, 4).toString() === '%PDF') return 'application/pdf';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}

export function mimeFor(rel: string) {
  return ({ '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webp': 'image/webp', '.vtt': 'text/vtt; charset=utf-8', '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.png': 'image/png', '.webm': 'audio/webm', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.wav': 'audio/wav' } as Record<string, string>)[extname(rel)] ?? 'application/octet-stream';
}
