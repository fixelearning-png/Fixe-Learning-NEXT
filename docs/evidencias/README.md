# Evidências do teste ponta-a-ponta (15/12/2026)

Execução: `npm run e2e` em Chrome 158, perfis Pixel 7 (telemóvel, 412 px) e desktop (1366 px), duração 365 s. Resultado: **37/37 verificações aprovadas**.

| # | Verificação | Resultado | Detalhe |
|---|---|---|---|
| 1 | AC-01 Login bloqueado antes de verificar o e-mail | ✔ |  |
| 2 | AC-01 Ligação de verificação funciona e não pode ser reutilizada | ✔ |  |
| 3 | AC-01 Recuperação por ligação temporária de uso único | ✔ |  |
| 4 | AC-03 Inscrição com preço guardado (cupão 10%) e comprovativo em validação | ✔ | 40500.00 Kz · pending_validation |
| 5 | AC-09 Estudante sem pagamento validado não acede à aula | ✔ |  |
| 6 | AC-02 Administrador publica Aula 1 e Aula 2; Social Club 1 fica em revisão (lacunas) | ✔ | L01:published L02:published SC01:review |
| 7 | AC-02 Administrador cria curso, módulo/unidade e aula e publica a aula | ✔ | {"cs":"draft","ls":"published","acts":1} |
| 8 | AC-03 Pagamento validado, turma atribuída e estudante marcado como testador-piloto | ✔ |  |
| 9 | Notificações no painel (comprovativo recebido, acesso activo) | ✔ | 2 notificações |
| 10 | Feedback por item em «Dialogues B and A» (resposta errada assinalada e solução mostrada) | ✔ |  |
| 11 | Transcrição disponível só depois de responder («Dialogues B and A») | ✔ |  |
| 12 | AC-04 Posição do vídeo guardada no servidor | ✔ | posição 14.01s |
| 13 | Retoma: depois de sair e entrar noutro dispositivo abre a última actividade | ✔ | a=beatriz-mateus |
| 14 | AC-04 Vídeo retoma no ponto anterior (noutro dispositivo) | ✔ |  |
| 15 | Progresso persistente por actividade | ✔ | 20 actividades concluídas antes de sair |
| 16 | Aula 1 concluída (todas as actividades obrigatórias) | ✔ |  |
| 17 | Aula 2 concluída | ✔ |  |
| 18 | SC01 visível ao testador-piloto com aviso «em revisão» | ✔ |  |
| 19 | Feedback por item em «Oral quiz» (resposta errada assinalada e solução mostrada) | ✔ |  |
| 20 | Transcrição disponível só depois de responder («Oral quiz») | ✔ |  |
| 21 | Ficha: correcção campo a campo depois da submissão (Lema → Lima) | ✔ |  |
| 22 | Social Club 1 concluído; extensão bloqueada antes e libertada depois da prática principal | ✔ |  |
| 23 | Extensão: cartões de conversa, uma pergunta de cada vez, modelo depois da tentativa | ✔ |  |
| 24 | Resumo do estudante | ✔ | L01: 26/26 actividades, exercícios 30.00/32.00 · L02: 26/26 actividades, exercícios 46.00/46.00 · SC01: 15/15 actividades, exercícios 7.00/9.00 |
| 25 | AC-09 Estudante sem inscrição: aula, media (403), API de progresso (403) e /admin (404) bloqueados | ✔ | media 403 · progress 403 · admin 404 |
| 26 | AC-09 Media sem sessão: 401 (sem ligação pública directa) | ✔ |  |
| 27 | AC-09 Professora de outra turma não vê a Turma Piloto (404) | ✔ |  |
| 28 | AC-09 Financeiro: sem edição de conteúdos nem relatórios académicos; com relatório de pagamentos | ✔ | conteúdos 404 · progresso 403 · pagamentos 200 |
| 29 | AUTH-06 Bloqueio após 5 tentativas falhadas e registo de evento de segurança | ✔ |  |
| 30 | AC-05 Professor vê a turma, regista presença e corrige tarefa | ✔ |  |
| 31 | AC-07 Ligação da aula ao vivo visível ao professor da turma | ✔ |  |
| 32 | AC-07 Estudante de outra turma não vê a ligação da Turma Piloto | ✔ |  |
| 33 | AC-08 Relatório de progresso exportado em CSV | ✔ | 9 linhas |
| 34 | AC-08 Relatório «estudantes» exportado | ✔ |  |
| 35 | AC-08 Relatório «presencas» exportado | ✔ |  |
| 36 | AC-08 Relatório «pagamentos» exportado | ✔ |  |
| 37 | ADM-03 Registo de auditoria das operações sensíveis | ✔ | 19 registos |

Capturas de ecrã nesta pasta (prefixo `mobile-` ou `desktop-`). Relatórios CSV exportados: gerados em `tests/e2e/output` a cada execução.
