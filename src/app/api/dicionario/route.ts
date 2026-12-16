// Dicionário para palavras que não estão na aula: significado em inglês simples, tradução para português
// e pronúncia britânica gravada (quando existe). Primeiro procura no vocabulário da unidade.
import { getCurrentUser } from '@/lib/auth';
import { GLOSSARY } from '@/lib/glossary';
import { phraseUrl } from '@/lib/phrases';

export const dynamic = 'force-dynamic';
const AUDIO_HOST = 'https://api.dictionaryapi.dev/media/pronunciations/';
const timed = (url: string, ms = 5000) => fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'user-agent': 'FixeLearning/1.0' } });

export async function GET(req: Request) {
  const u = await getCurrentUser();
  if (!u) return new Response('Sign-in required', { status: 401 });
  const sp = new URL(req.url).searchParams;

  // Pronúncia: só reencaminha ficheiros do serviço de dicionário (mantém a política de segurança do site).
  const audio = sp.get('audio');
  if (audio) {
    if (!audio.startsWith(AUDIO_HOST) || !/\.mp3$/.test(audio)) return new Response('Not found', { status: 404 });
    try {
      const r = await timed(audio);
      if (!r.ok) return new Response('Not found', { status: 404 });
      return new Response(await r.arrayBuffer(), { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'public, max-age=86400' } });
    } catch { return new Response('Not found', { status: 404 }); }
  }

  const q = (sp.get('q') ?? '').trim().toLowerCase().replace(/[^a-z' -]/g, '').slice(0, 40);
  if (!q) return Response.json({ results: [] });
  const local = GLOSSARY.filter(([en]) => en.toLowerCase().split(/[\s/·=,]+/).includes(q) || en.toLowerCase() === q)
    .map(([en, pt]) => ({ word: en, pt, audio: phraseUrl(en.replace(/ = .*/, '')) ?? phraseUrl(en.split(/ \/ | · | = /).find((x) => x.toLowerCase().includes(q)) ?? '') ?? null, source: 'unit' as const }));
  if (local.length) return Response.json({ results: local });

  let meaning: string | null = null, phonetic: string | null = null, audioUrl: string | null = null, pos: string | null = null;
  try {
    const r = await timed(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(q)}`);
    if (r.ok) {
      const j: any[] = await r.json();
      const e = j[0];
      phonetic = e?.phonetic ?? e?.phonetics?.find((p: any) => p.text)?.text ?? null;
      const ph = j.flatMap((x) => x.phonetics ?? []).filter((p: any) => p.audio);
      audioUrl = (ph.find((p: any) => /-uk\.mp3$/.test(p.audio)) ?? ph[0])?.audio ?? null;
      const m = e?.meanings?.[0]; pos = m?.partOfSpeech ?? null; meaning = m?.definitions?.[0]?.definition ?? null;
    }
  } catch {}
  let pt: string | null = null;
  try {
    const r = await timed(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=en|pt-PT`);
    if (r.ok) { const j = await r.json(); const t = j?.responseData?.translatedText; if (t && t.toLowerCase() !== q) pt = String(t).slice(0, 80); }
  } catch {}
  if (!meaning && !pt) return Response.json({ results: [] });
  return Response.json({ results: [{ word: q, pt, meaning, phonetic, pos, audio: audioUrl?.startsWith(AUDIO_HOST) ? `/api/dicionario?audio=${encodeURIComponent(audioUrl)}` : null, source: 'web' }] });
}
