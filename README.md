# Fixe Learning NEXT — plataforma de aprendizagem (MVP · etapa 1)

Plataforma web *mobile-first* da Fixe Learning: estudo autónomo com vídeo, áudio com as vozes originais, exercícios com correcção imediata, role-play, progresso e retoma; turmas, aulas ao vivo, assiduidade, tarefas, pagamentos por transferência com comprovativo, notificações, relatórios e administração de conteúdos.

Conteúdo carregado: **Inglês Geral → Beginner (A1) → Unit 1** — Aula 1 *First Day, First Hello*, Aula 2 *Where Are You From?* e Social Club 1 *Could You Spell That?* (87 actividades, 130 ficheiros de media aprovados).

> Navegação em português (PT-PT); conteúdos pedagógicos em inglês britânico.
> O Caderno de Requisitos é confidencial e **não** faz parte deste repositório.

## Estado

| | |
|---|---|
| Etapa | 1 de 4 (primeira demonstração do MVP) — ver `docs/ROTEIRO.md` |
| Testes | 20 testes unitários · 36 verificações ponta-a-ponta (telemóvel + desktop) aprovadas a 15/12/2026 — `docs/evidencias/` |
| Publicação | Aula 1 e Aula 2 publicáveis em teste; Social Club 1 **em revisão** (lacunas em `docs/INVENTARIO_FONTES.md`). **Não publicar em produção sem aprovação.** |
| Requisitos | Estado de cada requisito e de AC-01 a AC-12 em `docs/MATRIZ_REQUISITOS.md` |

## Instalação local

**Pacote de entrega:** extraia `fixe-learning-next-codigo.zip` e, na mesma pasta, os quatro `fixe-learning-next-media-*.zip` (L01, L02, L02-video, SC01). Todos criam a pasta `fixe-learning-next/`; a media fica em `storage/media/unit1/`. Para versionar: `git init && git add -A && git commit -m "MVP etapa 1"`.


Requisitos: Node.js 22, PostgreSQL 16, Python 3 (só para reprocessar media) e, para os testes E2E, Google Chrome.

```bash
npm ci
cp .env.example .env.local        # editar DATABASE_URL e definir DEMO_PASSWORD (só local)
# Windows PowerShell: Copy-Item .env.example .env.local
createdb fixe_next                 # ou: CREATE DATABASE fixe_next;
npm run db:migrate                 # migrações versionadas (db/migrations, com «down»)
npm run db:seed                    # catálogo, Unidade 1, media, modelos e contas de demonstração
npm run build && npm start         # http://localhost:3000
```

Alternativa com Docker: `DEMO_PASSWORD=… docker compose up --build`, depois `docker compose exec app npx tsx scripts/seed.ts`.

A media aprovada já processada está em `storage/media/unit1` (privada, fora de `public/`). Para a regenerar a partir das pastas finais: `npm run media:prepare -- <media extraída dos PPTX> <pasta Fixe_Learning_Lesson_01_English_Revision_v3> scripts/media/cues.json`.

## Contas de demonstração (dados fictícios)

Criadas pelo seed **só se `DEMO_PASSWORD` estiver definido**; todas usam essa palavra-passe. Nenhum segredo está no repositório.

| Papel | E-mail | Para que serve |
|---|---|---|
| Administração | admin@demo.fixelearning.test | Conteúdos, publicação, pagamentos, turmas, relatórios, modelos, auditoria |
| Coordenação | coordenacao@demo.fixelearning.test | Conteúdos e turmas (sem pagamentos) |
| Financeiro | financeiro@demo.fixelearning.test | Validação de comprovativos e relatório de pagamentos |
| Professor | professor@demo.fixelearning.test | Turma Piloto: progresso, presenças, tarefas |
| Professora (outra turma) | professora2@demo.fixelearning.test | Prova de que não vê a Turma Piloto |
| Estudante piloto | aluna.piloto@demo.fixelearning.test | Já inscrita; vê sessões em revisão (testadora) |
| Estudante sem curso | aluno.sem.curso@demo.fixelearning.test | Prova de controlo de acesso |

Os e-mails (verificação, recuperação, notificações) ficam na tabela `email_outbox`; em teste local com `ALLOW_DEV_MAILBOX=1` aparecem em `/dev/mailbox`. Guião completo: `docs/DEMONSTRACAO.md`.

## Comandos

| Comando | Faz |
|---|---|
| `npm run dev` | Desenvolvimento |
| `npm test` | Testes unitários (correcção automática, integridade do conteúdo e das referências a media) |
| `npm run e2e` | Percurso completo em Chrome (telemóvel Pixel 7 + desktop) com capturas em `tests/e2e/output` |
| `npm run docs` | Regenera `docs/MAPA_SLIDES.md` e `docs/INVENTARIO_MEDIA.md`; falha se algum diapositivo ficar sem correspondência |
| `npm run db:rollback` / `db:reset` | Reverte a última migração / repõe a base e o seed |
| `npm run backup` / `restore:test` | Cópia de segurança (opcionalmente encriptada) e ensaio de restauro |

## Documentação

- `docs/ARQUITECTURA.md` — arquitectura, decisões e pressupostos
- `docs/MATRIZ_REQUISITOS.md` — requisitos do caderno e AC-01…AC-12: entregue / em teste / pendente / fase 2
- `docs/MAPA_SLIDES.md` — cada diapositivo aprovado → ecrã/actividade, media e respostas
- `docs/INVENTARIO_MEDIA.md` — origem, verificação e uso de cada ficheiro
- `docs/INVENTARIO_FONTES.md` — versões confirmadas e lacunas
- `docs/DEMONSTRACAO.md` — guião da demonstração de teste
- `docs/SEGURANCA.md` — modelo de ameaças, checklist OWASP, backups
- `docs/ROTEIRO.md` — etapas seguintes e Fase 2

## Interface em inglês com tradução de apoio (Dez 2026)
- Toda a plataforma está em inglês (en-GB). Cada utilizador escolhe uma **língua de apoio** no registo ou no perfil (Português na demo, ou «English only»).
- O botão **文A PT** no topo liga/desliga a tradução: as instruções, mensagens e explicações mostram a versão PT por baixo, em itálico.
- Conteúdos: cada campo de texto tem `*_en` (mostrado) e `*_pt` (tradução). Instruções das actividades: `instructions_en` + `instructions_pt` (migração 002).
- Dicionário da interface: `src/lib/i18n/pt.ts`. Para outra língua: acrescentar o código em `src/lib/i18n.ts` e um dicionário.
- Leitor: actividades concluem-se automaticamente quando o requisito é cumprido; o botão «Next» fica laranja quando a actividade está feita; a lista de actividades recolhe/abre com ☰ / ⟨ (gaveta no telemóvel); letra dos conteúdos maior.

## Leitor estilo Duolingo (cartões)
- `src/lib/cards.ts` converte cada actividade numa sequência de cartões curtos (uma pergunta por ecrã). As respostas ficam no servidor; cada toque é verificado em `/api/progress` (acção `check`).
- Escolha: o botão escolhido fica verde (certo) ou vermelho (errado) e o certo fica verde; avança sozinho (≈1,3 s certo, ≈2,8 s errado). No fim da actividade passa à seguinte automaticamente.
- Escrita: o aluno escreve a frase (ex.: «Hi, I am Carlos»); a aplicação aceita variações e, se estiver errada, mostra a forma certa com o nome do aluno.
- Diálogos: ouvir (as falas aparecem com o áudio) e depois escolher cada fala da personagem.
- Ouvir e repetir: toca, pausa para repetir e avança sozinho.
