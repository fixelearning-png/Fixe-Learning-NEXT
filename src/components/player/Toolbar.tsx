'use client';
// Barra de ferramentas por baixo da aula: os meus erros, dicionário da unidade e PDF da aula.
import { useEffect, useState } from 'react';
import { GLOSSARY } from '@/lib/glossary';
import { Tr } from '@/components/i18n';
import { useAudio } from './media';

type Mistake = { question: string; given: string; expected: string; act: string };

export default function Toolbar({ lessonId, refreshKey }: { lessonId: string; refreshKey: number }) {
  const [tab, setTab] = useState<'mistakes' | 'dict' | null>(null);
  const [mistakes, setMistakes] = useState<Mistake[] | null>(null);
  const [qy, setQy] = useState('');
  const { say } = useAudio();

  useEffect(() => {
    if (tab !== 'mistakes') return;
    setMistakes(null);
    fetch(`/api/aula/${lessonId}/relatorio?format=json`).then((r) => r.json()).then((r) => {
      setMistakes(r.activities.flatMap((a: any) => a.items.filter((i: any) => i.correct === false).map((i: any) => ({ ...i, act: a.title }))));
    }).catch(() => setMistakes([]));
  }, [tab, lessonId, refreshKey]);

  const n = qy.trim().toLowerCase();
  const words = n ? GLOSSARY.filter(([en, pt]) => en.toLowerCase().includes(n) || pt.toLowerCase().includes(n)) : GLOSSARY;

  return (
    <section className="toolbar" aria-label="Learning tools">
      <div className="toolbar-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'mistakes'} className={tab === 'mistakes' ? 'on' : ''} onClick={() => setTab(tab === 'mistakes' ? null : 'mistakes')}><span aria-hidden>🔁</span> My mistakes</button>
        <button role="tab" aria-selected={tab === 'dict'} className={tab === 'dict' ? 'on' : ''} onClick={() => setTab(tab === 'dict' ? null : 'dict')}><span aria-hidden>📖</span> Dictionary</button>
        <a className="toolbtn" href={`/api/aula/${lessonId}/relatorio`} download><span aria-hidden>📄</span> My lesson (PDF)</a>
      </div>
      {tab === 'mistakes' && (
        <div className="toolbar-panel">
          {mistakes === null ? <span className="loading" aria-hidden /> : mistakes.length === 0
            ? <p className="muted"><Tr en="No mistakes yet. Keep going!" /></p>
            : <ul className="mistakes">{mistakes.map((m, i) => (
              <li key={i}>
                <div className="small muted">{m.act} · {m.question}</div>
                <button className="say big" lang="en-GB" onClick={() => say(m.expected, m.expected)}>{m.expected} <span className="saydot" aria-hidden>🔈</span></button>
                <div className="small"><Tr en="You answered:" /> <s lang="en-GB">{m.given}</s></div>
              </li>))}</ul>}
        </div>
      )}
      {tab === 'dict' && (
        <div className="toolbar-panel">
          <input type="search" placeholder="Search a word…" aria-label="Search a word" value={qy} onChange={(e) => setQy(e.target.value)} />
          <ul className="dict">{words.map(([en, pt]) => (
            <li key={en}><button className="say" lang="en-GB" onClick={() => say(en.replace(/ = .*/, ''), en)}><b>{en}</b> <span className="saydot" aria-hidden>🔈</span></button><span className="muted" lang="pt-PT">{pt}</span></li>
          ))}</ul>
          {!words.length && <p className="muted"><Tr en="Not in this unit’s dictionary yet." /></p>}
        </div>
      )}
    </section>
  );
}
