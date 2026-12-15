# Segurança, privacidade e continuidade (etapa 1)

## Modelo de ameaças (resumo)

| Activo | Ameaça | Controlo adoptado |
|---|---|---|
| Contas | Força bruta, enumeração | bcrypt (custo 12); bloqueio de 15 min após 5 falhas; mensagens iguais e tempo semelhante para e-mails inexistentes; eventos de segurança |
| Sessões | Roubo de cookie, CSRF | Cookie `httpOnly`, `SameSite=Lax`, `Secure` em produção; token opaco guardado como SHA-256; expiração; terminar em todos os dispositivos; verificação de origem nas APIs; Server Actions com verificação de origem do Next.js |
| Conteúdos e media pagos | Ligação directa / partilha | Fora de `public/`; `/api/media/<id>` verifica sessão e acesso à aula (401/403); IDs não adivinháveis |
| Respostas dos exercícios | Ver respostas no navegador | Respostas removidas antes do envio; correcção no servidor |
| Comprovativos e trabalhos | Acesso indevido, ficheiros maliciosos | Armazenamento privado; dono, financeiro/admin ou professor da turma; validação pela assinatura (PDF/JPG/PNG/WebP), máx. 5 MB, nome aleatório |
| Dados por papel | Escalada de privilégios | `requireUser`/`apiUser` em cada página/acção/API; âmbito do professor por turma; testes E2E de acesso |
| Operações sensíveis | Repúdio | `audit_log` (utilizador, data, acção, objecto, detalhes) |
| Injecção / XSS | | Consultas parametrizadas; React escapa saídas; CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` |
| Segredos | Fuga | Só em variáveis de ambiente; `.env*.local` no `.gitignore`; contas demo só com `DEMO_PASSWORD` local |

## Checklist OWASP Top 10 (2021)

| Risco | Estado |
|---|---|
| A01 Controlo de acesso | Verificado no servidor e testado (AC-09) |
| A02 Falhas criptográficas | bcrypt; SHA-256 de tokens; TLS a configurar no alojamento; backups com AES-256 opcional |
| A03 Injecção | SQL parametrizado; validação com zod |
| A04 Design inseguro | Tokens de uso único com expiração; preço guardado na matrícula |
| A05 Configuração | Cabeçalhos de segurança; `/dev/mailbox` desactivado salvo flag explícita |
| A06 Componentes vulneráveis | Poucas dependências; `npm audit` a incluir no CI (pendente) |
| A07 Autenticação | Bloqueio, política de palavra-passe (≥10, letras e números); MFA pendente (etapa 2) |
| A08 Integridade | Migrações versionadas; CI |
| A09 Registo e monitorização | Auditoria e eventos; alertas pendentes |
| A10 SSRF | Sem pedidos a URLs fornecidos pelo utilizador; ligações de reunião só https de domínios conhecidos |

## Backups e recuperação
`npm run backup` (pg_dump + uploads; `BACKUP_PASSPHRASE` encripta) e `npm run restore:test` (restaura numa base temporária e compara contagens). Ensaio de 15/12/2026: `docs/evidencias-restauro.txt` (sucesso). RPO/RTO a acordar; proposta inicial: backup diário (RPO 24 h), RTO 4 h.

## Pendentes
MFA para administração, limitação de pedidos ao nível do proxy, antivírus nos uploads, alertas, teste de intrusão, exportação/eliminação de dados pessoais, relatório de dependências e licenças.
