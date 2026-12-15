import 'server-only';
import { q } from './db';
import type { User } from './auth';

export const REPORTS: Record<string, { title: string; roles: string[]; sql: string }> = {
  estudantes: { title: 'Estudantes e matrículas', roles: ['admin', 'coordinator'], sql: `
    SELECT u.name AS estudante, u.email, u.country AS pais, u.status AS estado_conta, c.title || ' ' || c.level AS curso, e.status AS matricula, e.price_kz AS preco_kz, e.coupon AS cupao,
           to_char(e.created_at,'YYYY-MM-DD') AS inscrito_em, to_char(e.activated_at,'YYYY-MM-DD') AS activado_em,
           (SELECT string_agg(k.name, '; ') FROM class_members m JOIN classes k ON k.id=m.class_id WHERE m.user_id=u.id) AS turmas
      FROM users u LEFT JOIN enrolments e ON e.user_id=u.id LEFT JOIN courses c ON c.id=e.course_id WHERE u.role='student' ORDER BY u.name` },
  progresso: { title: 'Progresso por sessão', roles: ['admin', 'coordinator'], sql: `
    SELECT u.name AS estudante, u.email, l.code AS sessao, l.title AS titulo,
           count(a.id) FILTER (WHERE a.required) AS obrigatorias,
           count(p.activity_id) FILTER (WHERE a.required AND p.status='completed') AS concluidas,
           round(100.0 * count(p.activity_id) FILTER (WHERE a.required AND p.status='completed') / nullif(count(a.id) FILTER (WHERE a.required),0)) AS percent_conclusao,
           round(100.0 * sum(p.score) FILTER (WHERE a.scored) / nullif(sum(p.max_score) FILTER (WHERE a.scored),0)) AS percent_exercicios,
           to_char(max(lp.completed_at),'YYYY-MM-DD HH24:MI') AS concluida_em, to_char(max(p.updated_at),'YYYY-MM-DD HH24:MI') AS ultima_actividade
      FROM users u JOIN enrolments e ON e.user_id=u.id AND e.status IN ('active','completed')
      JOIN units un ON un.course_id=e.course_id JOIN lessons l ON l.unit_id=un.id JOIN activities a ON a.lesson_id=l.id AND a.status='published'
      LEFT JOIN activity_progress p ON p.activity_id=a.id AND p.user_id=u.id
      LEFT JOIN lesson_progress lp ON lp.lesson_id=l.id AND lp.user_id=u.id
     WHERE u.role='student' GROUP BY u.id, l.id ORDER BY u.name, l.position` },
  presencas: { title: 'Assiduidade', roles: ['admin', 'coordinator'], sql: `
    SELECT k.name AS turma, s.title AS aula, to_char(s.starts_at,'YYYY-MM-DD HH24:MI') AS data, u.name AS estudante, coalesce(a.status,'por registar') AS presenca, a.note AS justificacao
      FROM live_sessions s JOIN classes k ON k.id=s.class_id JOIN class_members m ON m.class_id=k.id JOIN users u ON u.id=m.user_id
      LEFT JOIN attendance a ON a.live_session_id=s.id AND a.user_id=u.id ORDER BY s.starts_at, u.name` },
  pagamentos: { title: 'Pagamentos', roles: ['admin', 'finance'], sql: `
    SELECT u.name AS estudante, u.email, c.title || ' ' || c.level AS curso, p.amount_kz AS valor_kz, p.method AS metodo, p.reference AS referencia, p.status AS estado,
           p.review_note AS nota, to_char(p.created_at,'YYYY-MM-DD HH24:MI') AS enviado_em, to_char(p.reviewed_at,'YYYY-MM-DD HH24:MI') AS analisado_em
      FROM payments p JOIN enrolments e ON e.id=p.enrolment_id JOIN users u ON u.id=e.user_id JOIN courses c ON c.id=e.course_id ORDER BY p.created_at DESC` },
};

export async function runReport(u: User, tipo: string) {
  const r = REPORTS[tipo];
  if (!r || !r.roles.includes(u.role)) return null;
  return { title: r.title, rows: await q<any>(r.sql) };
}

export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return '﻿';
  const head = Object.keys(rows[0]);
  const esc = (v: unknown) => { const s = v === null || v === undefined ? '' : String(v); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '﻿' + [head.join(';'), ...rows.map((r) => head.map((h) => esc(r[h])).join(';'))].join('\r\n');
}
