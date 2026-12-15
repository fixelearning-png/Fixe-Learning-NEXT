'use client';
// Interface em inglês com tradução de apoio na língua escolhida pelo aluno (ex.: Português).
// <Tr en="…" /> mostra o inglês e, com a tradução ligada, a versão na língua de apoio por baixo.
import { createContext, useCallback, useContext, useState } from 'react';
import { DICT, type SupportLang } from '@/lib/i18n';

type Ctx = { support: SupportLang | null; on: boolean; toggle: () => void };
const LangCtx = createContext<Ctx>({ support: null, on: false, toggle: () => {} });
export const useLang = () => useContext(LangCtx);

export function LangProvider({ support, initialOn, children }: { support: SupportLang | null; initialOn: boolean; children: React.ReactNode }) {
  const [on, setOn] = useState(initialOn && !!support);
  const toggle = useCallback(() => {
    setOn((v) => {
      const n = !v;
      document.cookie = `fl_tr=${n ? 1 : 0}; path=/; max-age=31536000; samesite=lax`;
      return n;
    });
  }, []);
  return <LangCtx.Provider value={{ support, on: on && !!support, toggle }}>{children}</LangCtx.Provider>;
}

/** Tradução de um texto inglês (dicionário da interface) ou o texto de apoio fornecido. */
export function useT() {
  const { support } = useLang();
  return useCallback((en: string, given?: string) => (support ? given ?? DICT[support]?.[en] : undefined), [support]);
}

/** Texto em inglês + tradução de apoio (quando ligada). `block` coloca a tradução numa linha própria. */
export function Tr({ en, pt, block, className }: { en: string; pt?: string; block?: boolean; className?: string }) {
  const { on } = useLang();
  const t = useT();
  const tr = on ? t(en, pt) : undefined;
  return (
    <>
      <span lang="en-GB" className={className}>{en}</span>
      {tr && tr !== en && (block ? <span className="tr block" lang="pt-PT">{tr}</span> : <span className="tr" lang="pt-PT"> · {tr}</span>)}
    </>
  );
}

/** Botão do cabeçalho para ligar/desligar a tradução. */
export function TranslateToggle() {
  const { support, on, toggle } = useLang();
  if (!support) return null;
  return (
    <button type="button" className={`trtoggle ${on ? 'on' : ''}`} aria-pressed={on} onClick={toggle}
      title={on ? 'Hide translation' : 'Show translation'}>
      <span aria-hidden>文A</span> {support.toUpperCase()}
      <span className="sr-only">{on ? ' — translation on' : ' — translation off'}</span>
    </button>
  );
}
