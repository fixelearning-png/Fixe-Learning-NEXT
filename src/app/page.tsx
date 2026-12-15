import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { Tr } from '@/components/i18n';

export default async function Home() {
  const u = await getCurrentUser();
  if (u) redirect(u.role === 'student' ? '/painel' : u.role === 'teacher' ? '/professor' : '/admin');
  return (
    <div className="stack">
      <section className="hero">
        <img src="/brand/logo-white.png" alt="Fixe Learning" width={160} height={84} />
        <h1 style={{ marginTop: 16 }}>Learning English is <span className="accent">Fixe!</span></h1>
        <p><Tr en="Video lessons, exercises with instant feedback, speaking practice and live classes with Fixe Learning teachers. Works on your phone and on slow connections." block /></p>
        <div className="row"><Link className="btn orange" href="/registar">Create account</Link><Link className="btn ghost" href="/entrar">Sign in</Link></div>
      </section>
      <div className="grid three">
        <div className="card"><h3>Study at your own pace</h3><p className="small"><Tr en="Every session has goals, context, models, practice and review. Your progress is saved, so you continue where you stopped." block /></p></div>
        <div className="card"><h3>Practise speaking</h3><p className="small"><Tr en="Role-plays with the characters’ voices: the app says the other line and you answer." block /></p></div>
        <div className="card"><h3>With a teacher</h3><p className="small"><Tr en="Classes, live lessons and assignments marked by teachers." block /></p></div>
      </div>
      <p><Link href="/cursos">See courses →</Link></p>
    </div>
  );
}
