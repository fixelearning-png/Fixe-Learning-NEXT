// Áudios gravados (ElevenLabs, vozes britânicas aprovadas) para palavras e frases que não vêm das gravações das aulas.
// O manifesto liga o texto normalizado ao ficheiro MP3 em /public/audio/phrases. A voz do navegador não é usada:
// se uma frase não tiver gravação, simplesmente não toca.
import manifest from '../../content/audio/phrases.json';

export const phraseKey = (t: string) =>
  t.replace(/[’‘´`]/g, "'").replace(/[“”]/g, '"').toLowerCase().replace(/[_…]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[\s"'¿¡]+|[\s.!?,;:"]+$/g, '');

const M = manifest as Record<string, string>;
export type Voice = 'M' | 'F';
/** Voz de cada personagem: homens com a voz masculina (Hartley), mulheres com a feminina (Virginia). */
const MEN = new Set(['alex', 'carlos', 'teacher carlos', 'teacher', 'mateus', 'samuel', 'paulo', 'daniel', 'rufino', 'pedro', 'joão', 'joao']);
const WOMEN = new Set(['mia', 'nia', 'beatriz', 'joana', 'sara', 'carla', 'rita', 'maria', 'ana', 'inês', 'ines', 'partner', 'host', 'receptionist']);
export function voiceFor(speaker?: string): Voice | undefined {
  const s = (speaker ?? '').toLowerCase().trim();
  return MEN.has(s) ? 'M' : WOMEN.has(s) ? 'F' : undefined;
}
/** URL do MP3 gravado para este texto (ou undefined). Com voz: a gravação dessa voz, se existir. */
export function phraseUrl(text?: string, voice?: Voice): string | undefined {
  if (!text) return undefined;
  const k = phraseKey(text);
  const f = (voice && M[`${voice.toLowerCase()}|${k}`]) || M[k];
  return f ? `/audio/phrases/${f}` : undefined;
}
export const hasPhrase = (text?: string) => !!phraseUrl(text);
