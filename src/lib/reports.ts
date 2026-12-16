import 'server-only';
import { q } from './db';
import type { User } from './auth';

export const REPORTS: Record<string, { title: string; roles: string[]; sql: string }> = {
  estudantes: { title: 'Students and enrolments', roles: ['admin', 'coordinator'], sql: `
    SELECT u.name AS student, u.email, u.country AS country, u.status AS account_status, c.title || ' ' || c.level AS course, e.status AS enrolment, e.price_kz AS price_kz, e.coupon AS coupon,
           to_char(e.created_at,'YYYY-MM-DD') AS enrolled_on, to_char(e.activated_at,'YYYY-MM-DD') AS activated_on,
           (SELECT string_agg(k.name, '; ') FROM class_members m JOIN classes k ON k.id=m.class_id WHERE m.user_id=u.id) AS classes
      FROM users u LEFT JOIN enrolments e ON e.user_id=u.id LEFT JOIN courses c ON c.id=e.course_id WHERE u.role='student' ORDER BY u.name` },
  progresso: { title: 'Progress by session', roles: ['admin', 'coordinator'], sql: `
    SELECT u.name AS student, u.email, l.code AS session, l.title AS title,
           count(a.id) FILTER (WHERE a.required) AS required,
           count(p.activity_id) FILTER (WHERE a.required AND p.status='completed') AS completed,
           round(100.0 * count(p.activity_id) FILTER (WHERE a.required AND p.status='completed') / nullif(count(a.id) FILTER (WHERE a.required),0)) AS percent_complete,
           -- Mesma nota que o aluno vê (respostas certas / perguntas com correcção; contam as correcções de «Practise my mistakes»)
           (SELECT round(100.0 * count(*) FILTER (WHERE r.value->>'c'='true' OR p2.state->'retry'->r.key->>'c'='true') / nullif(count(*) FILTER (WHERE r.value->>'c' IN ('true','false')),0))
              FROM activity_progress p2 JOIN activities a2 ON a2.id=p2.activity_id AND a2.required, jsonb_each(coalesce(p2.state->'results','{}'::jsonb)) r WHERE a2.lesson_id=l.id AND p2.user_id=u.id) AS exercise_percent,
           to_char(max(lp.completed_at),'YYYY-MM-DD HH24:MI') AS completed_at, to_char(max(p.updated_at),'YYYY-MM-DD HH24:MI') AS last_activity
      FROM users u JOIN enrolments e ON e.user_id=u.id AND e.status IN ('active','completed')
      JOIN units un ON un.course_id=e.course_id JOIN lessons l ON l.unit_id=un.id JOIN activities a ON a.lesson_id=l.id AND a.status='published'
      LEFT JOIN activity_progress p ON p.activity_id=a.id AND p.user_id=u.id
      LEFT JOIN lesson_progress lp ON lp.lesson_id=l.id AND lp.user_id=u.id
     WHERE u.role='student' GROUP BY u.id, l.id ORDER BY u.name, l.position` },
  presencas: { title: 'Attendance', roles: ['admin', 'coordinator'], sql: `
    SELECT k.name AS class, s.title AS lesson, to_char(s.starts_at,'YYYY-MM-DD HH24:MI') AS date, u.name AS student, coalesce(a.status,'not recorded') AS attendance, a.note AS reason
      FROM live_sessions s JOIN classes k ON k.id=s.class_id JOIN class_members m ON m.class_id=k.id JOIN users u ON u.id=m.user_id
      LEFT JOIN attendance a ON a.live_session_id=s.id AND a.user_id=u.id ORDER BY s.starts_at, u.name` },
  pagamentos: { title: 'Payments', roles: ['admin', 'finance'], sql: `
    SELECT u.name AS student, u.email, c.title || ' ' || c.level AS course, p.amount_kz AS amount_kz, p.method AS method, p.reference AS reference, p.status AS status,
           p.review_note AS note, to_char(p.created_at,'YYYY-MM-DD HH24:MI') AS sent_at, to_char(p.reviewed_at,'YYYY-MM-DD HH24:MI') AS reviewed_at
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
