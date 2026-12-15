// Áudios gravados (ElevenLabs, vozes britânicas aprovadas) para palavras e frases que não vêm das gravações das aulas.
// O manifesto liga o texto normalizado ao ficheiro MP3 em /public/audio/phrases. A voz do navegador não é usada:
// se uma frase não tiver gravação, simplesmente não toca.
import manifest from '../../content/audio/phrases.json';

export const phraseKey = (t: string) =>
  t.replace(/[’‘´`]/g, "'").replace(/[“”]/g, '"').toLowerCase().replace(/[_…]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[\s"'¿¡]+|[\s.!?,;:"]+$/g, '');

const M = manifest as Record<string, string>;
/** URL do MP3 gravado para este texto (ou undefined). */
export function phraseUrl(text?: string): string | undefined {
  if (!text) return undefined;
  const f = M[phraseKey(text)];
  return f ? `/audio/phrases/${f}` : undefined;
}
export const hasPhrase = (text?: string) => !!phraseUrl(text);
