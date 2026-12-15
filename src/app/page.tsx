import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';

export default async function Home() {
  const u = await getCurrentUser();
  if (u) redirect(u.role === 'student' ? '/painel' : u.role === 'teacher' ? '/professor' : '/admin');
  return (
    <div className="stack">
      <section className="hero">
        <img src="/brand/logo-white.png" alt="Fixe Learning" width={160} height={84} />
        <h1 style={{ marginTop: 16 }}>Aprender Inglês é <span className="accent">Fixe!</span></h1>
        <p>Aulas em vídeo, exercícios com correcção imediata, prática de speaking e aulas ao vivo com professores da Fixe Learning. Funciona no telemóvel e com Internet lenta.</p>
        <div className="row"><Link className="btn orange" href="/registar">Criar conta</Link><Link className="btn ghost" href="/entrar">Entrar</Link></div>
      </section>
      <div className="grid three">
        <div className="card"><h3>Estuda ao teu ritmo</h3><p className="small">Cada sessão tem objectivos, contexto, modelos, prática e revisão. O progresso fica guardado: retomas onde paraste.</p></div>
        <div className="card"><h3>Pratica a falar</h3><p className="small">Role-plays com as vozes das personagens: a aplicação diz a outra fala e tu respondes.</p></div>
        <div className="card"><h3>Com professor</h3><p className="small">Turmas, aulas ao vivo e tarefas corrigidas por professores.</p></div>
      </div>
      <p><Link href="/cursos">Ver cursos →</Link></p>
    </div>
  );
}
