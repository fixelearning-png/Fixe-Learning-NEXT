// Gera docs/MAPA_SLIDES.md e docs/INVENTARIO_MEDIA.md a partir do conteúdo, do índice dos PPTX e do manifesto de media.
// Falha (exit 1) se algum diapositivo aprovado ficar sem correspondência na plataforma.
import { readFileSync, writeFileSync } from 'node:fs';
import { lesson01 } from '../../content/unit1/lesson01';
import { lesson02 } from '../../content/unit1/lesson02';
import { socialClub01 } from '../../content/unit1/socialclub01';
import type { LessonSeed } from '../../src/lib/content-types';

const decks = JSON.parse(readFileSync('scripts/media/decks.json', 'utf8'));
const manifest = JSON.parse(readFileSync('storage/media/unit1/manifest.json', 'utf8'));
const cues = JSON.parse(readFileSync('scripts/media/cues.json', 'utf8'));
const FILES: Record<string, string> = { L01: 'Final_Lesson_01/01_Slides/L01_Slides_Final.pptx', L02: 'Final_Lesson_02/01_Slides/L02_Slides.pptx', SC01: 'Final_Social_Club_01/01_Slides/SC01_Could_You_Spell_That.pptx' };
const TYPE_PT: Record<string, string> = {
  intro: 'Objectivos', reveal: 'Revelar (Who is this?)', speak: 'Falar: modelo + a tua vez', video: 'Vídeo + perguntas', choice: 'Escolha com correcção', gapfill: 'Lacunas com correcção',
  typed: 'Resposta escrita com correcção', listen_repeat: 'Ouvir e repetir', dialogue: 'Diálogo + role-play', grammar: 'Gramática', flashcards: 'Cartões', form: 'Ficha com correcção por campo',
  spell_cards: 'Soletrar com cartões privados', speaking_cards: 'Cartões de conversa', checklist: 'Auto-avaliação', review: 'Revisão', guess: 'Jogo de adivinhar', write: 'Escrita livre',
};

function nums(spec: string): { main: number[]; transcript: number[] } {
  const parse = (s: string) => {
    const out: number[] = [];
    for (const m of s.matchAll(/(\d+)\s*[–-]\s*(\d+)|(\d+)/g)) {
      if (m[1]) for (let i = Number(m[1]); i <= Number(m[2]); i++) out.push(i); else out.push(Number(m[3]));
    }
    return out;
  };
  const paren = spec.match(/\(([^)]*)\)/)?.[1] ?? '';
  const main = parse(spec.replace(/\(.*\)/, ''));
  const extra = parse(paren);
  return { main: /transcri|guião|ocultos/.test(paren) ? main : [...main, ...extra], transcript: /transcri|guião/.test(paren) ? extra : [] };
}

function mediaOf(c: unknown): string[] {
  const s = new Set<string>();
  const walk = (o: any) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === 'audio' || k === 'video') s.add(String(v)); else walk(v); } };
  walk(c);
  return [...s];
}

let md = `# Mapa diapositivo → ecrã / actividade (Unidade 1)\n\nGerado por \`npm run docs\` a partir do conteúdo da plataforma (\`content/unit1\`) e do índice dos PPTX finais aprovados. Cada diapositivo tem de ter correspondência; o gerador falha se algum ficar sem destino.\n\n`;
let missing = 0;
const usage: Record<string, string[]> = {};
for (const l of [lesson01, lesson02, socialClub01] as LessonSeed[]) {
  const slides = decks[l.code] as { n: number; hidden: boolean; title: string; media: string[] }[];
  md += `## ${l.code} · ${l.title}\n\nFonte: \`${FILES[l.code]}\` (${l.source_ref}) — ${slides.length} diapositivos (${slides.filter((s) => s.hidden).length} ocultos). Estado na plataforma: **${l.status === 'review' ? 'em revisão' : l.status}**.\n\n`;
  md += `| Diapositivo | Título no PPTX | Ecrã / actividade na plataforma | Tipo | Media (vozes originais) | Respostas / notas |\n|---|---|---|---|---|---|\n`;
  const covered = new Map<number, string>();
  for (const [i, a] of l.activities.entries()) {
    const { main, transcript } = nums(a.slides);
    const med = mediaOf(a.content);
    for (const m of med) (usage[m] ??= []).push(`${l.code} · ${a.title}`);
    for (const n of main) covered.set(n, `${i + 1}. **${a.title}** (\`${a.slug}\`)${a.required === false ? ' · opcional' : ''}|${TYPE_PT[a.content.type]}|${med.join(', ') || '—'}|${a.content.type === 'video' || ['choice', 'gapfill', 'typed', 'form'].includes(a.content.type) ? 'correcção automática; respostas no conteúdo' : a.content.type === 'speak' || a.content.type === 'speaking_cards' ? 'speaking sem avaliação automática; modelo para comparar' : 'conclusão'}`);
    for (const n of transcript) if (!covered.has(n)) covered.set(n, `Painel «Transcrição» de **${a.title}**|Transcrição a pedido|${med.join(', ') || '—'}|oculta na 1.ª escuta`);
  }
  for (const sm of l.slideMap) for (const n of nums(sm.slide).main) if (!covered.has(n)) covered.set(n, `${sm.target}|Navegação|—|—`);
  for (const s of slides) {
    const c = covered.get(s.n);
    if (!c) missing++;
    const [a, b, m, r] = (c ?? '⚠ SEM CORRESPONDÊNCIA|||').split('|');
    md += `| ${s.n}${s.hidden ? ' (oculto)' : ''} | ${s.title.replace(/\|/g, '/')} | ${a} | ${b} | ${m} | ${r} |\n`;
  }
  md += `\n`;
}
writeFileSync('docs/MAPA_SLIDES.md', md);

// Inventário de media
let inv = `# Inventário de media (Unidade 1)\n\nGerado por \`npm run docs\`. Todos os ficheiros vêm das pastas finais aprovadas e estão em armazenamento privado (\`storage/media/unit1\`, fora de \`public/\`), servidos apenas por \`/api/media/<id>\` a utilizadores com acesso à aula.\n\n**Verificação de origem (15/12/2026):** os 26 áudios das pastas \`05_Media\` têm conteúdo sonoro idêntico (PCM) ao áudio embutido nos PPTX aprovados; os vídeos têm imagem idêntica (PSNR ∞) e som idêntico; as imagens foram extraídas dos próprios PPTX. Não foi criado nem sintetizado nenhum ficheiro de áudio ou vídeo.\n\n`;
inv += `## Áudio (${manifest.audio.length})\n\n| Chave | Ficheiro aprovado | Duração | Falas (marcas) | Original / poupança | Usado em | Estado das marcas |\n|---|---|---|---|---|---|---|\n`;
for (const a of manifest.audio) inv += `| ${a.key} | \`${a.source}\` | ${a.duration}s | ${cues[a.key].cues.length} | ${Math.round(a.original_bytes / 1024)} KB / ${Math.round(a.low_bytes / 1024)} KB | ${(usage[a.key] ?? ['—']).join('; ')} | ${a.cue_method}; **confirmar de ouvido** |\n`;
inv += `\n## Vídeo (${manifest.video.length})\n\n| Chave | Ficheiro aprovado | Duração | 540p / 360p | Legendas | Usado em |\n|---|---|---|---|---|---|\n`;
for (const v of manifest.video) inv += `| ${v.key} | \`${v.source}\` | ${v.duration}s | ${Math.round(v.renditions['540p'].bytes / 1024)} KB / ${Math.round(v.renditions['360p'].bytes / 1024)} KB | ${v.has_audio ? '**em falta** (sem transcrição aprovada)' : 'não aplicável (sem som)'} | ${(usage[v.key] ?? ['—']).join('; ')} |\n`;
inv += `\n## Imagens (${manifest.images.length}) e cartões privados (${manifest.cards.length})\n\nWebP em duas larguras (640 px para poupança de dados e 1280 px). Cartões: PNG aprovados de \`Final_Social_Club_01/07_Printables/Digital_Cards\`.\n\n| Chave | Origem | 640 px | 1280 px |\n|---|---|---|---|\n`;
for (const i of manifest.images) inv += `| ${i.lesson}/${i.key} | ${i.source} | ${Math.round(i.sm.bytes / 1024)} KB | ${Math.round(i.lg.bytes / 1024)} KB |\n`;
for (const c of manifest.cards) inv += `| card:${c.key} | \`${c.source}\` | ${Math.round(c.bytes / 1024)} KB | — |\n`;
const total = [...manifest.audio.map((a: any) => a.original_bytes), ...manifest.video.map((v: any) => v.renditions['540p'].bytes), ...manifest.images.map((i: any) => i.lg.bytes)].reduce((x, y) => x + y, 0);
inv += `\n**Total servido (qualidade normal):** ${(total / 1048576).toFixed(1)} MB.\n`;
writeFileSync('docs/INVENTARIO_MEDIA.md', inv);
console.log(`docs gerados; diapositivos sem correspondência: ${missing}`);
if (missing) process.exit(1);
