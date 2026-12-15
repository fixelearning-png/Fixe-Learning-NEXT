import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import PDFDocument from 'pdfkit';
import { getCurrentUser } from '@/lib/auth';
import { canAccessLesson, teacherHasStudent } from '@/lib/authz';
import { lessonReport, type LessonReport } from '@/lib/report';

// Relatório da sessão do próprio aluno: JSON (lista de erros) ou PDF no formato Fixe Learning.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const u = await getCurrentUser();
  if (!u) return new Response('Sign-in required', { status: 401 });
  if (!/^[0-9a-f-]{36}$/.test(id) || !(await canAccessLesson(u, id))) return new Response('Not found', { status: 404 });
  // Professor (só alunos das suas turmas) e coordenação podem descarregar o relatório de um aluno.
  const sid = new URL(req.url).searchParams.get('student');
  let who = u.id;
  if (sid && sid !== u.id) {
    if (!/^[0-9a-f-]{36}$/.test(sid)) return new Response('Not found', { status: 404 });
    const ok = u.role === 'admin' || u.role === 'coordinator' || (u.role === 'teacher' && (await teacherHasStudent(u.id, sid)));
    if (!ok) return new Response('Not found', { status: 404 });
    who = sid;
  }
  const r = await lessonReport(who, id);
  if (!r) return new Response('Not found', { status: 404 });
  if (new URL(req.url).searchParams.get('format') === 'json') return Response.json(r, { headers: { 'cache-control': 'no-store' } });
  const pdf = await renderPdf(r, u.timezone);
  const name = `Fixe-Learning-${r.lesson.code}-${r.student.name.split(' ')[0] || 'student'}.pdf`.replace(/[^\w.-]/g, '_');
  return new Response(new Uint8Array(pdf), { headers: { 'content-type': 'application/pdf', 'content-disposition': `attachment; filename="${name}"`, 'cache-control': 'no-store' } });
}

const NAVY = '#002D7C', DEEP = '#091629', ORANGE = '#FF6800', OK = '#17803D', BAD = '#B42318', MUTED = '#4A5672', LINE = '#D7DEEA';
const F = (f: string) => join(process.cwd(), 'assets/fonts', f);

function renderPdf(r: LessonReport, tz: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margins: { top: 40, bottom: 60, left: 48, right: 48 }, bufferPages: true, info: { Title: `${r.lesson.title} — ${r.student.name}`, Author: 'Fixe Learning' } });
    const chunks: Buffer[] = [];
    doc.on('data', (c) => chunks.push(c)); doc.on('end', () => resolve(Buffer.concat(chunks))); doc.on('error', reject);
    doc.registerFont('R', F('Inter-Regular.otf')); doc.registerFont('B', F('Inter-Bold.otf')); doc.registerFont('S', F('Inter-SemiBold.otf')); doc.registerFont('I', F('Inter-Italic.otf'));
    const W = doc.page.width, L = 48, CW = W - 96;
    const logo = readFileSync(join(process.cwd(), 'public/brand/logo-white.png'));

    // Cabeçalho (faixa azul da Fixe Learning)
    doc.rect(0, 0, W, 132).fill(DEEP);
    doc.rect(0, 132, W, 5).fill(ORANGE);
    doc.image(logo, L, 24, { height: 52 });
    doc.fillColor('#fff').font('B').fontSize(22).text('Lesson report', L + 130, 30, { width: CW - 130 });
    doc.font('I').fontSize(11).fillColor('#C8D3E8').text('Relatório da aula', L + 130, 58);
    doc.font('R').fontSize(11).fillColor('#fff').text(`${r.student.name}  ·  ${r.lesson.course}`, L + 130, 82, { width: CW - 130 });
    doc.text(`${r.lesson.title}  ·  ${new Date().toLocaleDateString('en-GB', { timeZone: tz, day: '2-digit', month: 'long', year: 'numeric' })}`, L + 130, 100, { width: CW - 130 });

    // Resumo: nota final
    let y = 160;
    const col = r.pct >= 80 ? OK : r.pct >= 50 ? ORANGE : BAD;
    doc.circle(L + 45, y + 45, 45).lineWidth(6).stroke(col);
    doc.fillColor(col).font('B').fontSize(26).text(`${r.pct}%`, L, y + 32, { width: 90, align: 'center' });
    doc.fillColor(DEEP).font('B').fontSize(16).text(r.completedAt ? 'Session completed — well done!' : 'Session in progress', L + 115, y + 8);
    doc.font('I').fontSize(10).fillColor(MUTED).text(r.completedAt ? 'Sessão concluída — parabéns!' : 'Sessão em curso', L + 115, y + 28);
    doc.font('R').fontSize(11).fillColor(DEEP)
      .text(`Correct answers: ${r.correct} / ${r.total}`, L + 115, y + 50)
      .text(`Activities completed: ${r.activitiesDone} / ${r.activitiesRequired}`, L + 115, y + 66);
    y += 115;

    const ensure = (h: number) => { if (y + h > doc.page.height - 70) { doc.addPage(); y = 50; } };
    const section = (title: string, sub: string) => {
      ensure(50);
      doc.rect(L, y, CW, 26).fill('#E8F0FC');
      doc.fillColor(NAVY).font('B').fontSize(12).text(title, L + 10, y + 7);
      doc.font('I').fontSize(9).fillColor(MUTED).text(sub, L + 10, y + 7, { width: CW - 20, align: 'right' });
      y += 34;
    };

    section('Your activities', 'As tuas actividades');
    for (const a of r.activities.filter((x) => x.required || x.done)) {
      const graded = a.items.filter((i) => i.correct !== null || i.expected);
      ensure(40);
      const pc = a.pct;
      doc.fillColor(DEEP).font('S').fontSize(11.5).text(a.title + (a.required ? '' : '  (optional)'), L, y, { width: CW - 80 });
      const pcol = pc === null ? MUTED : pc >= 80 ? OK : pc >= 50 ? ORANGE : BAD;
      doc.roundedRect(L + CW - 62, y - 2, 62, 18, 9).fill(pcol);
      doc.fillColor('#fff').font('B').fontSize(10).text(pc === null ? '—' : `${pc}%`, L + CW - 62, y + 2, { width: 62, align: 'center' });
      y = Math.max(doc.y, y + 16) + 4;
      if (!a.started) { doc.fillColor(MUTED).font('I').fontSize(9.5).text('Not started yet.', L + 22, y); y += 18; continue; }
      for (const it of graded) {
        const mark = it.correct === null ? '–' : it.correct ? '✓' : '✗';
        const mcol = it.correct === null ? MUTED : it.correct ? OK : BAD;
        const lineH = Math.max(doc.font('R').fontSize(9.5).heightOfString(it.question, { width: CW - 210 }), 12);
        ensure(lineH + 18);
        doc.fillColor(mcol).font('B').fontSize(11).text(mark, L + 4, y);
        doc.fillColor(DEEP).font('R').fontSize(9.5).text(it.question, L + 22, y, { width: CW - 232 });
        doc.fillColor(it.correct === false ? BAD : MUTED).font(it.correct === false ? 'S' : 'R').text(it.given || (it.correct === null ? '(not answered)' : ''), L + CW - 205, y, { width: 100 });
        if (it.correct === false || it.correct === null) doc.fillColor(OK).font('S').text(it.expected, L + CW - 100, y, { width: 100 });
        y += lineH + 7;
        doc.moveTo(L + 22, y - 3).lineTo(L + CW, y - 3).lineWidth(0.5).stroke(LINE);
      }
      y += 8;
    }

    // Prática: só os erros, com a forma certa (para imprimir e treinar)
    const mistakes = r.activities.flatMap((a) => a.items.filter((i) => i.correct === false).map((i) => ({ ...i, act: a.title })));
    if (mistakes.length) {
      doc.addPage(); y = 50;
      section('Practise again', 'Pratica outra vez');
      doc.font('I').fontSize(10).fillColor(MUTED).text('Read each correct answer out loud three times. Then cover it and say it again.', L, y, { width: CW });
      y = doc.y + 10;
      mistakes.forEach((m, i) => {
        ensure(50);
        doc.fillColor(ORANGE).font('B').fontSize(11).text(`${i + 1}.`, L, y);
        doc.fillColor(DEEP).font('R').fontSize(10).text(m.question, L + 22, y, { width: CW - 22 });
        y = doc.y + 2;
        doc.fillColor(OK).font('B').fontSize(12).text(m.expected, L + 22, y, { width: CW - 22 });
        y = doc.y + 2;
        doc.fillColor(MUTED).font('R').fontSize(9).text(`You wrote / chose: ${m.given}  ·  ${m.act}`, L + 22, y, { width: CW - 22 });
        y = doc.y + 10;
      });
    }

    // Rodapé em todas as páginas
    const pages = doc.bufferedPageRange();
    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(i);
      doc.page.margins.bottom = 0; // o rodapé fica fora da área de texto
      const fy = doc.page.height - 42;
      doc.rect(0, fy - 10, W, 52).fill(DEEP);
      doc.fillColor('#fff').font('R').fontSize(8.5).text('Fixe Learning · Learning English is Fixe! · www.fixelearning.com · info@fixelearning.com', L, fy + 2, { width: CW - 60, lineBreak: false });
      doc.fillColor(ORANGE).font('B').text(`${i + 1} / ${pages.count}`, L + CW - 50, fy + 2, { width: 50, align: 'right', lineBreak: false });
    }
    doc.end();
  });
}
