'use client';
// Barra de estudo por baixo da aula, em azul-marinho (faz moldura ao cartão): os meus erros, palavras, frases,
// gramática da aula, ajuda e tradução. Cada botão abre um painel por cima da barra.
import { useEffect, useState } from 'react';
import { GLOSSARY } from '@/lib/glossary';
import { Tr, useLang } from '@/components/i18n';
import Sticker, { TASKS, type StickerName } from '@/components/Sticker';
import { hasPhrase } from '@/lib/phrases';
import { useAudio } from './media';

type Mistake = { question: string; given: string; expected: string; act: string };
export type GrammarNote = { title?: string; rows: string[] };
type Tab = 'mistakes' | 'words' | 'phrases' | 'dict' | 'grammar' | 'help';
type DictHit = { word: string; pt: string | null; meaning?: string | null; phonetic?: string | null; pos?: string | null; audio: string | null; source: 'unit' | 'web' };

const isPhrase = (en: string) => !en.includes(' = ') && (/[.?!…]$/.test(en.trim()) || (/^(I|You|He|She|It|What|Where|Who|How|Are|Is|Can|Come|Thank|Yes|No|Nice|My|This)\b/.test(en) && en.split(' ').length > 2));
const WORDS = GLOSSARY.filter(([en]) => !isPhrase(en));
const PHRASES = GLOSSARY.filter(([en]) => isPhrase(en));

/** Entradas com várias formas («hello / hi», «Angola · Angolan»): cada forma tem o seu áudio. */
function HearAll({ en }: { en: string }) {
  const parts = en.replace(/ = .*/, '').split(/ \/ | · /);
  return <span className="hearall">{parts.map((x, i) => <Hear key={i} t={x.trim()}><b>{x.trim()}</b></Hear>)}{/ = /.test(en) && <span className="muted"> {en.replace(/^.*? = /, '= ')}</span>}</span>;
}

function Hear({ t, children }: { t: string; children: React.ReactNode }) {
  const { say, playing } = useAudio();
  if (!hasPhrase(t)) return <span className="hear off">{children}</span>;
  return <button type="button" className={`hear ${playing === `tts:${t}` ? 'on' : ''}`} lang="en-GB" onClick={() => say(t, t)}>{children}<Sticker name="audio" size={26} tone="line" /></button>;
}

export default function Toolbar({ lessonId, refreshKey, grammar }: { lessonId: string; refreshKey: number; grammar: GrammarNote[] }) {
  const [tab, setTab] = useState<Tab | null>(null);
  const [mistakes, setMistakes] = useState<Mistake[] | null>(null);
  const [qy, setQy] = useState('');
  const [open, setOpen] = useState(false); // telemóvel: botão que abre/fecha a barra
  // O botão das ferramentas no telemóvel está na barra de cima do cartão (ao lado do ☰): nunca tapa o microfone.
  useEffect(() => { const t = () => setOpen((o) => !o); window.addEventListener('fl-dock-toggle', t); return () => window.removeEventListener('fl-dock-toggle', t); }, []);
  const [dq, setDq] = useState(''); const [hits, setHits] = useState<DictHit[] | null>(null); const [busy, setBusy] = useState(false);
  const { support, on, toggle } = useLang();
  const { slow, toggleSlow, playUrl } = useAudio();
  const lookUp = async (e?: React.FormEvent) => {
    e?.preventDefault(); if (!dq.trim()) return;
    setBusy(true); setHits(null);
    try { const r = await fetch(`/api/dicionario?q=${encodeURIComponent(dq.trim())}`); setHits((await r.json()).results ?? []); } catch { setHits([]); }
    setBusy(false);
  };

  useEffect(() => {
    fetch(`/api/aula/${lessonId}/relatorio?format=json`).then((r) => r.json()).then((r) => {
      setMistakes(r.activities.flatMap((a: any) => a.items.filter((i: any) => i.correct === false).map((i: any) => ({ ...i, act: a.title }))));
    }).catch(() => setMistakes([]));
  }, [lessonId, refreshKey]);
  useEffect(() => { setQy(''); }, [tab]);

  const n = qy.trim().toLowerCase();
  const filter = (l: [string, string][]) => (n ? l.filter(([en, pt]) => en.toLowerCase().includes(n) || pt.toLowerCase().includes(n)) : l);
  useEffect(() => { window.dispatchEvent(new CustomEvent('fl-dock-state', { detail: { open, mistakes: mistakes?.length ?? 0 } })); }, [open, mistakes]);
  const btn = (k: Tab, icon: StickerName, label: string, badge?: number) => (
    <button type="button" className={`lbtn ${tab === k ? 'on' : ''}`} aria-expanded={tab === k} onClick={() => { setTab(tab === k ? null : k); setOpen(false); }}>
      <Sticker name={icon} size={36} tone={tab === k ? 'orange' : 'light'} />
      <span>{label}</span>
      {!!badge && <b className="lbadge">{badge}</b>}
    </button>
  );

  return (
    <>
      {tab && <div className="sheet-scrim" onClick={() => setTab(null)} aria-hidden />}
      {tab && (
        <section className="sheet" aria-label={tab}>
          <div className="sheet-head">
            <h2>{{ mistakes: 'My mistakes', words: 'Words', phrases: 'Phrases', dict: 'Dictionary', grammar: 'Grammar', help: 'Help' }[tab]}</h2>
            <button type="button" className="sheet-close" onClick={() => setTab(null)} aria-label="Close"><Sticker name="cross" size={34} tone="line" /></button>
          </div>
          <div className="sheet-body">
            {(tab === 'words' || tab === 'phrases') && <input type="search" placeholder="Search…" aria-label="Search" value={qy} onChange={(e) => setQy(e.target.value)} />}
            {tab === 'mistakes' && (mistakes === null ? <span className="loading" aria-hidden /> : mistakes.length === 0
              ? <p className="muted"><Tr en="No mistakes yet. Keep going!" pt="Ainda não há erros. Continua!" /></p>
              : <ul className="mlist">{mistakes.map((m, i) => (
                <li key={i}>
                  <div className="small muted">{m.act} · {m.question}</div>
                  <div className="mrow"><span className="mwrong"><Sticker name="cross" size={22} tone="bad" /><s lang="en-GB">{m.given}</s></span>
                    <span className="mright"><Sticker name="tick" size={22} tone="ok" /><Hear t={m.expected}><b>{m.expected}</b></Hear></span></div>
                </li>))}</ul>)}
            {tab === 'words' && <ul className="wlist">{filter(WORDS).map(([en, pt]) => <li key={en}><HearAll en={en} /><span lang="pt-PT">{pt}</span></li>)}</ul>}
            {tab === 'phrases' && <ul className="plist">{filter(PHRASES).map(([en, pt]) => <li key={en}><HearAll en={en} /><span lang="pt-PT">{pt}</span></li>)}</ul>}
            {tab === 'dict' && (
              <div>
                <form className="dictform" onSubmit={lookUp}><input type="search" placeholder="Type an English word…" aria-label="English word" value={dq} onChange={(e) => setDq(e.target.value)} autoFocus />
                  <button className="btn orange" disabled={busy || !dq.trim()}>{busy ? <span className="loading" aria-hidden /> : 'Search'}</button></form>
                {hits && !hits.length && <p className="muted"><Tr en="Word not found. Check the spelling." pt="Palavra não encontrada. Confirma a ortografia." /></p>}
                {hits?.map((h) => (
                  <div key={h.word} className="dicthit">
                    <div className="row"><b className="dictword" lang="en-GB">{h.word}</b>{h.phonetic && <span className="muted">{h.phonetic}</span>}
                      {h.audio && <button type="button" className="hear" aria-label="Listen" onClick={() => { playUrl(h.audio!, `dict:${h.word}`); }}><Sticker name="audio" size={30} tone="line" /></button>}</div>
                    {h.pt && <div className="dictpt" lang="pt-PT">{h.pt}</div>}
                    {h.meaning && <p className="small muted" lang="en-GB">{h.pos && <i>{h.pos} · </i>}{h.meaning}</p>}
                    {h.source === 'web' && <p className="small muted"><Tr en="This word is not in your lessons yet." pt="Esta palavra ainda não está nas tuas aulas." /></p>}
                  </div>))}
              </div>)}
            {tab === 'grammar' && (grammar.length ? grammar.map((g, i) => (
              <div key={i} className="gnote">{g.title && <h3 lang="en-GB">{g.title}</h3>}{g.rows.map((r) => <div key={r} className="gline" lang="en-GB">{r}</div>)}</div>))
              : <p className="muted"><Tr en="No grammar in this lesson." pt="Esta aula não tem gramática." /></p>)}
            {tab === 'help' && (
              <div className="help" lang="pt-PT">
                <p><b>Como funciona a aula</b></p>
                <p>Cada ecrã tem uma só tarefa. Toca na resposta: fica <b className="ok-text">verde</b> se está certa e <b style={{ color: 'var(--bad)' }}>vermelha</b> se está errada (a certa aparece a verde). Ouves sempre a frase completa e certa.</p>
                <p>Toca em qualquer frase sublinhada para a ouvir outra vez.</p>
                <ul className="legend">{Object.entries(TASKS).filter(([k]) => ['listen', 'look', 'repeat', 'write', 'watch', 'complete'].includes(k)).map(([k, t]) => <li key={k}><Sticker name={t.icon} size={34} /><span><b lang="en-GB">{t.en}</b> {t.pt}</span></li>)}</ul>
              </div>)}
          </div>
        </section>
      )}
      <button type="button" className={`dockfab ${open ? 'on' : ''}`} aria-expanded={open} aria-label={open ? 'Close study tools' : 'Open study tools'} onClick={() => setOpen(!open)}>
        <Sticker name={open ? 'cross' : 'book'} size={52} tone={open ? 'orange' : 'navy'} />{!!mistakes?.length && !open && <b className="lbadge">{mistakes.length}</b>}
      </button>
      <nav className={`lessonbar dock ${open ? 'open' : ''}`} aria-label="Study tools">
        {btn('mistakes', 'mistakes', 'My mistakes', mistakes?.length)}
        {btn('words', 'words', 'Words')}
        {btn('phrases', 'phrases', 'Phrases')}
        {btn('dict', 'book', 'Dictionary')}
        {btn('grammar', 'grammar', 'Grammar')}
        {btn('help', 'help', 'Help')}
        <button type="button" className={`lbtn ${slow ? 'on' : ''}`} aria-pressed={slow} onClick={toggleSlow} title="Slower audio">
          <Sticker name="slow" size={36} tone={slow ? 'orange' : 'light'} /><span>{slow ? 'Slow: on' : 'Slow audio'}</span></button>
        {support && <button type="button" className={`lbtn ${on ? 'on' : ''}`} aria-pressed={on} onClick={toggle}>
          <Sticker name="translate" size={36} tone={on ? 'orange' : 'light'} /><span>{support.toUpperCase()}</span></button>}
      </nav>
    </>
  );
}
