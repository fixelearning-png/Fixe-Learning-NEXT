# Matriz de requisitos e critérios de aceitação

Referência: Caderno de Requisitos v1.0 (confidencial, não incluído no repositório). Estado a 15/12/2026, etapa 1.

**Legenda** — ✅ **Entregue**: implementado e verificado no teste E2E · 🧪 **Em teste**: implementado, com verificação parcial ou manual, ou com parte em falta indicada · ⏳ **Pendente**: planeado para as etapas 2–4 do MVP · 🔭 **Fase 2**: fora do MVP, no roteiro do caderno.

## Critérios de aceitação do MVP

| ID | Critério | Estado | Evidência / o que falta |
|---|---|---|---|
| AC-01 | Criar conta, validar e-mail, recuperar acesso | ✅ | E2E: registo com termos → login bloqueado → verificação (ligação de uso único) → recuperação (30 min, uso único, termina outras sessões). Falta fornecedor de e-mail real (driver «outbox»). |
| AC-02 | Administrador cria curso, módulo, aula e publica | ✅ | E2E: cria curso, unidade e aula e publica; publica Aula 1 e Aula 2. Edição de actividades (JSON versionado) e media disponíveis. |
| AC-03 | Inscrição, comprovativo e acesso após validação | ✅ | E2E: inscrição com cupão (preço guardado 40 500 Kz), PDF validado pela assinatura do ficheiro, sem acesso antes da validação, validação com turma, notificações. |
| AC-04 | Vídeo reproduz em telemóvel, guarda progresso e retoma | ✅ | E2E em emulação Pixel 7: posição guardada no servidor (14 s) e retomada noutro dispositivo; retoma da última actividade após sair. Falta ensaio em telemóvel físico. |
| AC-05 | Professor vê turma, regista presença e corrige tarefa | ✅ | E2E: progresso por sessão, presença/atraso, nota 0–20 com comentário e notificação ao estudante. |
| AC-06 | Quiz calcula resultado e actualiza progresso | ✅ | E2E: notas por actividade (ex.: L01 30/32, L02 46/46, SC01 7/9) e conclusão das sessões; 20 testes unitários da correcção. |
| AC-07 | Aula ao vivo só para participantes autorizados | ✅ | E2E: ligação visível ao professor e membros da turma; estudante de outra turma não a vê. Integração por API (criação automática da reunião, presença do Zoom) pendente. |
| AC-08 | Relatórios de estudantes, progresso, presença e pagamentos | ✅ | E2E: 4 exportações CSV (Excel). XLSX nativo e PDF dedicado pendentes (PDF por impressão do navegador). |
| AC-09 | Papéis sem acesso fora da permissão | ✅ | E2E: estudante sem inscrição (aula, media 403, API 403, /admin 404); media sem sessão 401; professora de outra turma 404; financeiro sem conteúdos/relatórios académicos. |
| AC-10 | Backups, logs, monitorização e recuperação | 🧪 | Backup (pg_dump + uploads, encriptação opcional) e ensaio de restauro com contagens iguais (`docs/evidencias-restauro.txt`); auditoria e eventos de segurança; `/api/health`. Falta monitorização/alertas no ambiente de alojamento. |
| AC-11 | Fluxos críticos passam em mobile e desktop | 🧪 | 37/37 verificações E2E em Chrome (telemóvel e desktop). Faltam Safari, Firefox, Edge e dispositivos reais. |
| AC-12 | Código, documentação, credenciais e ambientes entregues | 🧪 | Código, migrações, seed, documentação e CI entregues. Faltam repositório Git da Fixe Learning, ambientes de staging/produção e credenciais por ambiente. |

## Requisitos funcionais

| ID | Prioridade | Estado | Notas |
|---|---|---|---|
| AUTH-01 | MUST | ✅ | Registo, termos (versão guardada), verificação por e-mail |
| AUTH-02 | MUST | ✅ | Sessões opacas com expiração (72 h configurável); «terminar em todos os dispositivos» no perfil |
| AUTH-03 | MUST | ✅ | Ligação temporária de uso único |
| AUTH-04 | COULD | ⏳ | Autenticação social |
| AUTH-05 | SHOULD | ⏳ | MFA para administração (etapa 2) |
| AUTH-06 | MUST | ✅ | Bloqueio 15 min após 5 falhas; eventos de segurança; tempo constante para e-mails inexistentes |
| USR-01 | MUST | 🧪 | Nome, telefone, país, fuso, preferências (poupar dados, legendas). Fotografia pendente |
| USR-02 | MUST | ✅ | Activo/pendente/suspenso/arquivado; suspender termina sessões; histórico mantido |
| USR-03 | SHOULD | ⏳ | Importação CSV |
| USR-04 | MUST | 🧪 | Consentimento associado à versão dos termos; alterações em `audit_log` |
| USR-05 | MUST | 🧪 | Pesquisa por nome/e-mail, filtros papel/estado, paginação, exportação. Filtros por curso/turma/empresa pendentes |
| CRS-01 | MUST | ✅ | Nível, modalidade, duração, preço, idioma; rascunho/revisão/publicado/arquivado |
| CRS-02 | MUST | 🧪 | Aulas e actividades ordenáveis na interface; ordenação de unidades pendente |
| CRS-03 | MUST | 🧪 | Vídeo, áudio, texto e imagem; PDF/apresentação/ligações como tipo de recurso pendentes |
| CRS-04 | SHOULD | 🧪 | Disponibilidade por data; extensão liberta após a prática principal; pré-requisitos entre aulas pendentes |
| CRS-05 | MUST | ✅ | Retoma de vídeo e da última actividade, sincronizada entre dispositivos |
| CRS-06 | SHOULD | 🧪 | Transcrições e legendas VTT do áudio; carregamento de legendas de vídeo pronto; legendas dos vídeos com som em falta (sem transcrição aprovada) |
| CRS-07 | MUST* | ✅ | Versões das actividades; tentativas guardam a versão; nova publicação incrementa a versão da aula |
| CRS-08 | SHOULD | 🧪 | Biblioteca de media reutilizável entre actividades; ligação a vários cursos pendente |
| CLS-01 | MUST | 🧪 | Datas, vagas (bloqueia turma cheia), horário, professor. Detecção de conflitos de horário pendente |
| CLS-02 | MUST | 🧪 | Matrícula individual (ao validar pagamento ou por e-mail). Em lote pendente |
| CLS-03 | MUST | 🧪 | Sessões no painel e notificação/e-mail ao agendar. Vista de calendário pendente |
| CLS-04 | MUST | ✅ | Ligação Meet/Zoom/Teams (https validado) só para participantes; integração API pendente |
| CLS-05 | MUST | ✅ | Presença, atraso, falta, justificação; relatório de assiduidade |
| CLS-06 | COULD | ⏳ | Gravação com consentimento |
| ASM-01 | MUST | ✅ | Escolha (simples e múltipla), sim/não, lacunas, resposta escrita, ficha; correcção no servidor, feedback por item |
| ASM-02 | SHOULD | ⏳ | Banco de perguntas |
| ASM-03 | MUST | ✅ | Tarefa com texto/ficheiro, nota, comentário, estado |
| ASM-04 | SHOULD | ⏳ | Teste de enquadramento |
| ASM-05 | MUST | 🧪 | Conclusão auditável por actividades obrigatórias; regras configuráveis por nota e assiduidade pendentes |
| ASM-06 | SHOULD | ⏳ | Certificado com código de validação |
| PAY-01 | MUST | 🧪 | Preço final e cupão guardados na matrícula; planos mensais pendentes |
| PAY-02 | MUST | ✅ | Validar, rejeitar, pedir correcção (com nota) |
| PAY-03 | MUST | ✅ | Histórico para estudante e financeiro |
| PAY-04 | SHOULD | ⏳ | Avisos de vencimento |
| PAY-05 | SHOULD | ⏳ | Camada de estados pronta; gateway na Fase 2 |
| PAY-06 | COULD | 🔭 | Material físico |
| COM-01 | MUST | ✅ | Notificações no painel com histórico; e-mail por fornecedor substituível |
| COM-02 | MUST | ✅ | Modelos editáveis sem programação |
| COM-03 / 04 / 05 | SHOULD | ⏳ | Mensagens, centro de ajuda, pedidos de suporte |
| ADM-01 | MUST | 🧪 | Dashboard com período; filtro por unidade pendente |
| ADM-02 | MUST | 🧪 | CSV por perfil; XLSX/PDF nativos pendentes |
| ADM-03 | MUST | ✅ | Utilizador, data, acção, objecto, detalhes |
| ADM-04 | MUST | ✅ | Marca, contactos, termos, pagamentos, cupões, modelos sem novo deploy |
| ADM-05 | MUST | 🧪 | Papéis verificados no backend e testados; permissões granulares configuráveis pendentes |
| ADM-06 | MUST | ✅ | Arquivar mantém resultados e relatórios |

\* CRS-07 é SHOULD no caderno.

## Requisitos não funcionais

| ID | Estado | Notas |
|---|---|---|
| NFR-01 Desempenho | 🧪 | JS inicial 103–120 KB; imagens WebP 640/1280 px; vídeo 360p/540p; áudio 48 kbps em «poupar dados» |
| NFR-02 Disponibilidade | ⏳ | Depende do alojamento |
| NFR-03 Escalabilidade | 🧪 | Armazenamento e e-mail por driver; sem estado no servidor web |
| NFR-04 Responsividade | ✅ | Testado em 412 px e 1366 px |
| NFR-05 Acessibilidade | 🧪 | Teclado, foco visível, «saltar para o conteúdo», rótulos, `lang`, transcrições. Auditoria WCAG formal pendente |
| NFR-06 Compatibilidade | 🧪 | Chrome testado; restantes pendentes |
| NFR-07 Segurança | 🧪 | Ver `docs/SEGURANCA.md` |
| NFR-08 Backups | 🧪 | Scripts e ensaio de restauro; agendamento no alojamento pendente |
| NFR-09 Privacidade | 🧪 | Gravações de voz ficam no dispositivo; exportação/eliminação de dados pendente |
| NFR-10 Observabilidade | 🧪 | Auditoria, eventos de aprendizagem e segurança, `/api/health`; métricas e alertas pendentes |
| NFR-11 Localização | ✅ | PT-PT na navegação, EN-GB no conteúdo, fuso por utilizador |
| NFR-12 Manutenibilidade | 🧪 | TypeScript estrito, testes, CI (GitHub Actions); revisão por pull request a configurar |

## Unidade 1 — requisitos do pedido

| Requisito | Estado |
|---|---|
| Três sessões com objectivos, contexto, compreensão, modelos, prática, feedback e revisão | ✅ |
| Progresso por actividade e utilizador; conclusão separada da pontuação | ✅ |
| Role-play: a aplicação diz a fala do outro papel, pausa, modelo depois, troca de papel | ✅ |
| Registo de convidado com dados revelados pela fala; correcção por campo após submissão | ✅ |
| Cartões A/B, C/D, E/F: uma pergunta de cada vez, modelo depois, gravação opcional, sem nota automática, 8 perguntas por cartão | ✅ |
| Extensão separada da conclusão e libertada após a prática principal | ✅ |
| Transcrições a pedido, escondidas na primeira escuta | ✅ |
| Nenhuma actividade obrigatória depende de microfone, câmara, professor, colega ou IA | ✅ (teste unitário) |
| Mapa diapositivo → actividade completo | ✅ 173/173 diapositivos (`docs/MAPA_SLIDES.md`) |
| Legendas de todos os vídeos com som | ⏳ Sem transcrição aprovada (lacuna) |
