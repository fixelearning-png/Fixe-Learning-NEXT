// Línguas de apoio (tradução opcional da interface, que é sempre em inglês).
// Para acrescentar uma língua: juntar o código a SUPPORT_LANGS e um dicionário em ./i18n/<código>.ts.
import { PT } from './i18n/pt';

export type SupportLang = 'pt';
export const SUPPORT_LANGS: { code: SupportLang; label: string }[] = [{ code: 'pt', label: 'Português' }];
export const DICT: Record<SupportLang, Record<string, string>> = { pt: PT };

export function supportLangOf(prefs: Record<string, any> | null | undefined): SupportLang | null {
  const v = prefs?.support_lang;
  if (v === 'none') return null;
  return SUPPORT_LANGS.some((l) => l.code === v) ? v : 'pt'; // demo: português por defeito
}
