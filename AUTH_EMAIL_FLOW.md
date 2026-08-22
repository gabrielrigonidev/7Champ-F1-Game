# Fluxo de Email do Login (Supabase Auth)

Documento de referência sobre como o envio/verificação de email funciona no
sistema de login do 7Champ. Todo o login (email/senha) usa Supabase Auth (o
serviço interno chama-se GoTrue) — este projeto nunca implementa hash de
senha, geração de token ou envio de email por conta própria, só chama a SDK
(`@supabase/ssr` + `@supabase/supabase-js`) e reage ao resultado.

> Google OAuth foi removido de `/login` por enquanto (mostrado como "coming
> in a future update") — as seções abaixo sobre `signInWithOAuth` descrevem
> como o Supabase trataria esse fluxo se/quando ele voltar, não o estado
> atual da tela.

## Onde isso vive no código

- `src/hooks.server.ts` — cria o client Supabase por request, resolve sessão.
- `src/routes/+layout.server.ts` / `+layout.ts` / `src/lib/state/authState.svelte.ts`
  — levam a config (`SUPABASE_URL`/`SUPABASE_ANON_KEY`) até o navegador e
  mantêm `authState.supabase`, `authState.user` atualizados. Esses dois
  valores não vivem mais em `wrangler.jsonc` (sem `vars` nele) — em deploy
  vêm de secrets do GitHub Environment via `.github/workflows/deploy.yml`,
  localmente vêm de `.dev.vars` (gitignored, ver `.dev.vars.example`).
- `src/routes/login/+page.svelte` — chama `signInWithPassword`, `signUp`,
  `resetPasswordForEmail`. Tudo client-side, direto do navegador pro
  Supabase — a senha nunca passa pelo nosso Worker.
- `src/routes/auth/callback/+server.ts` — recebe de volta o resultado de
  qualquer fluxo baseado em email ou OAuth, troca o código/token por uma
  sessão de verdade.
- `src/routes/auth/reset-password/+page.svelte` — formulário de nova senha,
  só funciona se a sessão de recovery (vinda do callback) já existir.

## Os 3 disparos de email que o Supabase controla

Nenhum desses emails é enviado pelo nosso código — é o Supabase que decide
disparar, com base na chamada de API feita:

1. **Confirmação de cadastro** — disparado quando `auth.signUp({ email,
password })` roda e o projeto tem "Confirm email" ligado (padrão). A
   conta fica em estado pendente até o link ser clicado; `data.session`
   volta `null` nesse caso (é assim que `/login` sabe mostrar "Verifique seu
   email" em vez de logar direto).
2. **Reset de senha** — disparado por `auth.resetPasswordForEmail(email,
{...})`, chamado no formulário "Esqueci minha senha" de `/login`.
3. **Magic link / OTP por email** — o Supabase suporta, mas o 7Champ não usa
   esse método hoje (só email+senha). Mencionado aqui porque usa a mesma
   infraestrutura de email por baixo.

## Como o link do email funciona tecnicamente

O link que chega no email não aponta direto pro nosso site — ele aponta pro
próprio Supabase primeiro:

```
https://<projeto>.supabase.co/auth/v1/verify?token=...&type=signup&redirect_to=<nossa-url>
```

1. O usuário clica → bate no `/auth/v1/verify` do Supabase.
2. O Supabase valida o token ali mesmo (existe? não expirou? não foi usado
   ainda?).
3. **Se válido**: o Supabase redireciona pra `redirect_to` (que é o nosso
   `/auth/callback?next=...`) já com um `code` (fluxo PKCE) na query string.
   Nosso `/auth/callback` pega esse `code` e chama
   `exchangeCodeForSession(code)` — é isso que vira sessão de verdade,
   com cookie setado pelo `hooks.server.ts`.
4. **Se inválido/expirado/já usado**: o Supabase redireciona pra mesma
   `redirect_to`, mas com o erro num **fragment** da URL
   (`#error=access_denied&error_code=otp_expired&...`). Fragment nunca é
   enviado pro servidor — então nosso `/auth/callback` não vê nada (nem
   `code` nem `token_hash`), cai no fallback e manda pra
   `/login?error=auth_failed`. O navegador mantém o fragment antigo grudado
   na URL por cima disso, por isso a URL final parece ter duas coisas de
   erro juntas.

Token é **single-use** e tem prazo de validade curto (configurável no
dashboard, Auth → Email → OTP expiration). Clicar duas vezes no mesmo link,
ou um scanner de segurança de email (Gmail/Outlook às vezes pré-abrem links
por segurança) pré-consumindo o link antes do clique manual, resultam
exatamente nesse erro `otp_expired`/`access_denied` — não é bug do app.

### O outro branch do `/auth/callback`: `token_hash` + `type`

`/auth/callback` também sabe lidar com um segundo formato, usado por
recovery de senha quando o **template de email** é customizado pra apontar
direto pro nosso domínio em vez de passar pelo `/verify` do Supabase:

```
{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=...
```

Nesse caso o callback chama `verifyOtp({ type, token_hash })` em vez de
`exchangeCodeForSession`. **Isso só funciona se os templates "Confirm
signup" e "Reset Password" forem editados no dashboard** (Authentication →
Email Templates) pra usar `{{ .TokenHash }}` em vez do
`{{ .ConfirmationURL }}` padrão — enquanto isso não for feito, esse branch
fica sem uso e tudo passa pelo fluxo `code` (PKCE) descrito acima, que já
funciona sem precisar mexer em template nenhum.

## Limite de envio de email ("email rate limit exceeded")

O SMTP padrão do Supabase (o que está ativo até você configurar um
próprio) é **explicitamente só pra teste** — poucos emails por hora,
compartilhado entre todos os projetos gratuitos. Testar cadastro/reset
repetidas vezes em sequência estoura esse limite rápido. Isso é
configuração do Supabase, não é possível "aumentar" sem trocar de provedor
de envio.

Duas saídas:

- **Testar sem precisar de email**: desligar "Confirm email" em
  Authentication → Providers → Email, no dashboard do projeto (dev e/ou
  prod, cada um é independente). Login por senha vira imediato.
- **Uso real (obrigatório antes de lançar pra usuários de verdade)**:
  configurar SMTP próprio em Project Settings → Auth → SMTP Settings —
  Resend, SendGrid, Postmark, ou até Gmail SMTP. Sem isso, confirmação de
  conta e reset de senha em produção vão travar da mesma forma assim que
  passar de poucos emails por hora.

## Dev × Produção: dois projetos Supabase totalmente separados

`development` (Worker `7champ-f1-game-dev`) e `main` (Worker
`7champ-f1-game`) apontam pra projetos Supabase diferentes —
`SUPABASE_URL`/`SUPABASE_ANON_KEY`/`SUPABASE_SERVICE_ROLE_KEY` diferentes por
ambiente (secrets do GitHub Environment em deploy, `.dev.vars` local em
dev — ver `.github/workflows/deploy.yml` e `.dev.vars.example`). Isso
significa:

- `auth.users` é uma tabela por projeto — conta criada em dev não existe em
  prod, e vice-versa.
- Rate limit de email é por projeto — estourar em dev não afeta prod.
- Site URL/Redirect URLs, templates de email, e o toggle "Confirm email"
  precisam ser configurados **separadamente** em cada um dos dois
  dashboards.
- Testar signup/login em dev é seguro — nunca toca dado real de jogador.

## Erros comuns, decodificados

| Erro                                            | O que significa                                                                            | O que fazer                                                                     |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| `otp_expired` / `access_denied`                 | Link de confirmação/reset expirado ou já usado                                             | Pedir um novo (o antigo não serve mais)                                         |
| `email rate limit exceeded`                     | SMTP de teste do Supabase estourou o limite por hora                                       | Esperar, ou desligar "Confirm email" pra testar, ou configurar SMTP próprio     |
| `/login?error=auth_failed` (sem nada depois)    | Nosso `/auth/callback` recebeu a volta do Supabase mas sem `code` nem `token_hash` válidos | Normalmente reflexo do erro acima — o link em si falhou antes de chegar aqui    |
| "Sign-in isn't available right now" em `/login` | `SUPABASE_URL`/`SUPABASE_ANON_KEY` ausentes ou inválidos naquele ambiente                  | Local: conferir `.dev.vars`. Deploy: conferir os secrets do GitHub Environment. |

## Onde configurar cada coisa (checklist do dashboard, por projeto)

1. Authentication → URL Configuration — Site URL + Redirect URLs (produção,
   dev, e `http://localhost:5173` pra teste local).
2. Authentication → Email Templates — só necessário editar se algum dia
   quiser usar o branch `token_hash` direto (ver seção acima); o fluxo
   `code`/PKCE já funciona com o template padrão.
3. Authentication → Providers → Email → "Confirm email" — ligado por padrão;
   desligar acelera teste, mas normalmente fica ligado em produção.
4. Project Settings → Auth → SMTP Settings — obrigatório configurar antes
   de ter usuário real, senão esbarra no rate limit de teste.
