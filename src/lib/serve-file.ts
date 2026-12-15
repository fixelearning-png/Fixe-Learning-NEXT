import 'server-only';
import { Readable } from 'node:stream';
import { stat, stream, mimeFor } from './storage';

/** Resposta com suporte a pedidos Range (necessário para avançar/retomar áudio e vídeo). */
export async function serveFile(req: Request, rel: string, mime?: string) {
  const st = await stat(rel);
  const type = mime ?? mimeFor(rel);
  const size = st.size;
  const range = req.headers.get('range');
  const base = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' };
  if (range) {
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    let start = m && m[1] ? Number(m[1]) : 0;
    let end = m && m[2] ? Number(m[2]) : size - 1;
    if (m && !m[1] && m[2]) { start = Math.max(0, size - Number(m[2])); end = size - 1; }
    if (start >= size || end >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    const body = Readable.toWeb(stream(rel, { start, end })) as ReadableStream;
    return new Response(body, { status: 206, headers: { ...base, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1) } });
  }
  const body = Readable.toWeb(stream(rel, { start: 0, end: size - 1 })) as ReadableStream;
  return new Response(body, { status: 200, headers: { ...base, 'Content-Length': String(size) } });
}
