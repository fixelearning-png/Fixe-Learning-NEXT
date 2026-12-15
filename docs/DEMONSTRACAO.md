# Guião da demonstração de teste (≈ 25 min)

Pré-requisitos: aplicação a correr (`npm start`), base com seed, `DEMO_PASSWORD` definido, `ALLOW_DEV_MAILBOX=1`. Abrir dois navegadores: um em modo telemóvel (DevTools → Pixel 7) e outro em desktop. O teste automático `npm run e2e` executa este guião completo e guarda as capturas em `tests/e2e/output` (versão de 15/12/2026 em `docs/evidencias/`).

## 1. Estudante novo (telemóvel)
1. `/registar` → criar conta, aceitar termos.
2. Tentar entrar → mensagem «Confirme primeiro o seu e-mail».
3. `/dev/mailbox` → abrir a ligação de verificação → conta activa. Abrir a mesma ligação outra vez → «expirou ou já foi utilizada».
4. (Opcional) `/recuperar` → nova palavra-passe pela ligação do e-mail.
5. `Cursos → Beginner A1` → cupão `PILOTO10` → *Inscrever-me* → enviar um PDF ou foto como comprovativo.
6. Abrir uma aula pelo endereço → «Sem acesso a esta aula».

## 2. Administração (desktop) — `admin@demo.fixelearning.test`
1. *Conteúdos*: ver as três sessões em «Revisão pedagógica» com as lacunas. Publicar **L01** e **L02**. Manter **SC01** em revisão.
2. (AC-02) *+ Novo curso* → *+ Nova unidade* → *+ Nova aula* → editar a actividade → publicar.
3. *Pagamentos*: ver comprovativo → *Validar* com a «Turma Piloto».
4. *Utilizadores*: marcar o estudante como **piloto** (vê sessões em revisão).

## 3. Estudar sozinho (telemóvel)
1. *Painel*: a Unidade 1 aparece com as três sessões.
2. Aula 1: vídeo sem som (numerar lugares), excerto com som, «Dialogues B and A» — errar uma resposta para ver o feedback e a transcrição que só aparece depois de responder.
3. «At the classroom door» e «At the welcome desk»: role-play com as vozes originais nos dois papéis.
4. **Sair** a meio. Entrar no desktop → *Continuar de onde ficou* abre a última actividade; o vídeo retoma no ponto guardado.
5. Terminar a Aula 1 e a Aula 2 (notificação «Concluiu…»).
6. Social Club 1 (aviso «versão em revisão»): ouvir LIMA/LEMA, soletrar com cartões privados, ficha de convidado (escrever «Lema» para ver a correcção por campo), trocar de papel, apresentar o convidado, desafio final. A **extensão** só abre depois: cartões A/B, C/D, E/F, uma pergunta de cada vez.

## 4. Professor — `professor@demo.fixelearning.test`
Turma Piloto: progresso por sessão e alerta «em risco», presenças na aula ao vivo, correcção da tarefa «My profile».

## 5. Controlo de acesso
- `aluno.sem.curso@…`: aula, media e /admin bloqueados.
- `professora2@…`: a Turma Piloto devolve 404.
- `financeiro@…`: vê pagamentos, não vê conteúdos nem relatórios académicos.
- 5 palavras-passe erradas → conta bloqueada 15 min (registada em *Auditoria*).

## 6. Relatórios e auditoria
*Relatórios*: estudantes, progresso, assiduidade, pagamentos → *Exportar CSV*. *Auditoria*: publicação, validação, presenças e correcções registadas.
