# Roteiro de implementação

| Etapa | Âmbito | Estado |
|---|---|---|
| **1 · Primeira demonstração** | Autenticação, inscrição de teste com comprovativo, gestão e publicação da Unidade 1, leitor de aulas com retoma, exercícios com feedback, progresso, turmas, aulas ao vivo por ligação, assiduidade, tarefas, notificações, relatórios CSV, auditoria | **Entregue para revisão** (15/12/2026) |
| 2 · Segurança e operação | MFA admin, alojamento staging/produção, fornecedor de e-mail, armazenamento S3 + CDN com URLs assinadas, monitorização e alertas, backups agendados, `npm audit` no CI, testes Safari/Firefox/Edge e dispositivos reais | Pendente |
| 3 · Académico | Pré-requisitos entre aulas, regras de aprovação configuráveis (nota, progresso, assiduidade), certificado com código, banco de perguntas, teste de enquadramento, matrícula em lote e importação CSV, calendário, conflitos de horário | Pendente |
| 4 · Comunicação e gestão | Avisos de vencimento e planos mensais, mensagens estudante–equipa, centro de ajuda, pedidos de suporte, XLSX/PDF nativos, filtros por curso/turma/empresa, permissões granulares, fotografia de perfil | Pendente |
| Conteúdo | Unidades 2–12 do Beginner com o mesmo modelo; fechar lacunas G1–G7 da Unidade 1 | Pendente |
| **Fase 2** (caderno) | Reconhecimento de voz e feedback de pronúncia, conversação com IA, exercícios adaptativos, gamificação, portal empresarial B2B, materiais físicos, gateway de pagamento local e internacional, modo offline parcial, aplicações nativas | Fora do MVP |

O desenho já prepara a Fase 2: gravação opcional no navegador (hoje só local, sem avaliação), camada de pagamentos com estados, drivers de e-mail/armazenamento, `organisations` para multi-organização e `learning_events` para recomendações.
