# Arquitectura, decisões e pressupostos

## Visão geral

```
Navegador (telemóvel/desktop, PWA)
   │  HTML renderizado no servidor + componentes React só onde há interacção (leitor de aulas, formulários)
   ▼
Next.js 15 (App Router, TypeScript) ── Server Actions (formulários) · Route Handlers (/api/*)
   │        └─ autorização no servidor em cada página, acção e API (src/lib/authz.ts)
   ├── PostgreSQL 16 (pg, SQL versionado em db/migrations)
   ├── Armazenamento privado (src/lib/storage.ts → driver local; contrato pronto para S3 + CDN)
   ├── E-mail (src/lib/email.ts → driver «outbox»; SMTP/SES/SendGrid como drivers)
   └── Videoconferência por ligação (Google Meet / Zoom / Teams) guardada na sessão ao vivo
```

| Camada | Escolha | Porquê |
|---|---|---|
| Frontend + backend | Next.js 15 + React 19 + TypeScript | Opção referida no caderno; SSR rápido em redes móveis; um só repositório. |
| Base de dados | PostgreSQL 16, SQL puro (`pg`) | Recomendado no caderno; migrações legíveis e reversíveis sem dependências binárias. |
| Autenticação | Implementação local segura (bcrypt 12, sessões opacas em BD, tokens de uso único) atrás de `src/lib/auth.ts` | Nenhum serviço de autenticação aprovado foi encontrado nas pastas da Fixe Learning; a interface permite trocar por Auth.js/Supabase/Cognito sem mudar páginas. |
| Media | Ficheiros privados servidos por `/api/media/<id>` com verificação de acesso e suporte a *Range* | Sem ligação pública directa; retoma e avanço de áudio/vídeo. |
| UI | CSS próprio com tokens da marca (azul #002D7C / #091629, laranja #FF6800) | Sem bibliotecas pesadas: primeira carga ≈ 103–120 KB de JS. |

## Modelo de dados (resumo)

`users` (papel, estado, preferências) · `sessions` · `auth_tokens` · `consents` · `security_events` · `audit_log`
`programmes → courses → units → lessons → activities` (+ `activity_versions`) · `media` (cada ficheiro ligado à aula que controla o acesso)
`enrolments` (preço e cupão guardados no momento) · `payments` (comprovativo, estado, revisor)
`classes`, `class_members`, `live_sessions`, `attendance`, `assignments`, `submissions`
`activity_progress` (estado, nota, tentativas, estado da actividade), `attempts` (histórico com versão da actividade), `lesson_progress` (última actividade, conclusão), `media_progress` (posição), `learning_events`
`notifications`, `email_templates`, `email_outbox`, `settings` (marca, termos, pagamentos, cupões)

Estado de publicação (`lessons.status`) e acesso do estudante (`enrolments.status`) são independentes. Nada académico ou financeiro é apagado pela interface: arquiva-se.

## Leitor de aulas

Cada sessão é uma sequência de actividades com etapa pedagógica (objectivos → contexto → compreensão → modelo → prática → revisão → extensão). Há 18 tipos de actividade (`src/lib/content-types.ts`). O conteúdo é JSON versionado, editável na administração.

- **Correcção no servidor**: as respostas das actividades pontuadas são removidas antes de enviar o conteúdo ao navegador; a correcção (`src/lib/grading.ts`) devolve o feedback por item.
- **Conclusão vs. pontuação**: actividades pontuadas concluem-se ao submeter (com a nota registada); as restantes ao terminar o fluxo. Speaking e escrita livre não têm nota automática. A conclusão da sessão = todas as actividades obrigatórias concluídas.
- **Retoma**: cada visita guarda a última actividade; vídeo/áudio guardam a posição a cada 5 s e na pausa (`media_progress`), sincronizado entre dispositivos. Em ligações instáveis, os pedidos falhados ficam numa fila local e são reenviados.
- **Role-play sem parceiro**: o áudio aprovado de cada diálogo tem marcas de início/fim por fala; a aplicação toca as falas do outro papel, pára na fala do estudante e só depois mostra o modelo. Os dois papéis são obrigatórios para concluir.
- **Primeira escuta**: transcrições escondidas até à resposta; depois ficam disponíveis a pedido.

## Decisões (registo)

| # | Decisão | Alternativas | Motivo |
|---|---|---|---|
| D1 | Usar o pacote **SC01 v8 aprovado (14/12/2026)** em vez de reconstruir a partir do PPTX «Analised» + ZIPs | Aplicar revisão e extensão ao PPTX base | A v8 já incorpora a revisão e a extensão (61 diapositivos vs. 19 do base); evita duplicações, como pedido. |
| D2 | Nomes dos convidados da v8 (Daniel **Pires**, Paulo **Melo**) | Daniel Silva / Paulo Santos (sugestão do ZIP de revisão) | O ZIP pedia confirmação dos perfis existentes; a versão aprovada fixou Pires/Melo. |
| D3 | Sessões em «Revisão pedagógica» visíveis a **testadores-piloto** (flag no utilizador), nunca rascunhos | Publicar tudo / esconder tudo | Permite testar as três sessões sem publicar conteúdo com lacunas. |
| D4 | Marcas das falas por detecção de silêncios (+ 2 ajustes manuais), sem cortar ficheiros | Cortar MP3 por fala / gerar novo áudio | Mantém as vozes e os ficheiros originais; não fabrica media. Marcas a confirmar de ouvido. |
| D5 | Sem legendas onde não há transcrição aprovada (vídeos L01 com som, L02, canção) | Transcrição automática | O relatório de verificação da Aula 1 proíbe citar o vídeo sem confirmação humana. Carregamento de VTT pronto em *Admin → Media*. |
| D6 | Alfabeto do SC01 sem áudio | Síntese de voz | Não existe áudio aprovado; não se fabrica. Lacuna registada; actividade continua realizável (leitura e pronúncia guiada). |
| D7 | Modelos de estrutura dos cartões de conversa escritos pela plataforma a partir dos exemplos das notas do professor | Sem modelos | O MAPA pede modelos após a tentativa; assinalados como propostos, para revisão pedagógica. |
| D8 | Pagamento: só transferência com comprovativo; camada `payments` com estados preparada para gateway | Integrar gateway | Gateway é Fase 2. |
| D9 | E-mail por driver «outbox» em teste | Fornecedor real | Não há credenciais aprovadas; cada envio fica registado e visível. |

## Pressupostos

- Preço do Beginner A1 (45 000 Kz), cupão `PILOTO10`, dados bancários, termos e ligações Meet/Zoom são **fictícios de teste** (editáveis em *Admin → Modelos e marca*).
- Fuso horário por defeito: Africa/Luanda; cada utilizador pode mudar no perfil.
- Personagens: a Unidade 1 usa Alex, Mia e o elenco NEXT conforme os materiais aprovados (incluindo o SC01 aprovado).
- O MVP corre num único servidor; a separação por organização está preparada (`organisations`, `users.organisation_id`).
