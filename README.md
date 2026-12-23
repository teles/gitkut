# Gitkut

Gitkut e uma pagina social retro para devs, usando dados publicos do GitHub.

Esta implementacao inicial roda localmente com:

- `api/`: Cloudflare Worker + Hono + TypeScript + Wrangler, OAuth com GitHub e cookies `httpOnly`
- `web/`: Nuxt, tela de login e pagina retro do perfil

## Estrutura

```text
gitkut/
├─ api/
└─ web/
```

## Criar OAuth App no GitHub

1. Acesse GitHub > Settings > Developer settings > OAuth Apps.
2. Clique em "New OAuth App".
3. Use estes valores para desenvolvimento local:
   - Application name: `Gitkut Local`
   - Homepage URL: `http://localhost:5173`
   - Authorization callback URL: `http://localhost:8787/auth/github/callback`
4. Copie o `Client ID`.
5. Gere um `Client secret`.

Para producao, use outro OAuth App ou atualize o app de producao com:

- Application name: `Gitkut`
- Homepage URL: `https://gitkut.com`
- Authorization callback URL: `https://api.gitkut.com/auth/github/callback`

GitHub OAuth Apps aceitam apenas uma callback URL cadastrada. Por isso, o fluxo
mais simples e ter um OAuth App para local e outro OAuth App para producao. Se o
GitHub mostrar que o `redirect_uri` nao esta associado ao app, confira se o
`Client ID` usado no Cloudflare pertence ao app cuja callback URL e
`https://api.gitkut.com/auth/github/callback`.

## Configurar ambiente

Backend:

```bash
cd api
cp .env.example .env
```

Edite `api/.env`:

```env
GITHUB_CLIENT_ID="seu_client_id"
GITHUB_CLIENT_SECRET="seu_client_secret"
GITHUB_CALLBACK_URL="http://localhost:8787/auth/github/callback"
FRONTEND_URL="http://localhost:5173"
CORS_ALLOWED_ORIGINS="http://localhost:5173,http://127.0.0.1:5173"
COOKIE_SECURE="false"
COOKIE_SAME_SITE="Lax"
```

O backend usa somente `api/.env` no desenvolvimento local. Nao mantenha um
segundo arquivo `api/.dev.vars`, para evitar configuracoes divergentes.
`CORS_ALLOWED_ORIGINS` aceita uma lista separada por virgula quando houver
mais de uma origem web autorizada a chamar a API com cookies. As origens
localhost so entram automaticamente quando `FRONTEND_URL` e um endereco local;
em producao elas precisam estar nessa lista.

Frontend:

```bash
cd web
cp .env.example .env
```

O front usa apenas a URL publica da API local:

```env
NUXT_PUBLIC_API_URL=http://localhost:8787
NUXT_PUBLIC_USE_MSW=false
```

## Instalar dependencias

Na raiz do projeto:

```bash
pnpm install
```

Isso instala as dependencias de `api/` e `web/`.

Se preferir instalar separadamente:

```bash
pnpm --dir api install
pnpm --dir web install
```

## Rodar localmente

Terminal 1:

```bash
pnpm dev:api
```

API local: `http://localhost:8787`

Terminal 2:

```bash
pnpm dev:web
```

Web local: `http://localhost:5173`

Depois abra `http://localhost:5173` e clique em "Entrar com GitHub".

## Frontend tooling

O frontend usa Nuxt no Cloudflare Pages e todas as paginas sao renderizadas com
SSR na edge: a landing (`/`), o inicio de quem esta logado (`/dashboard`), a
pagina de amigos de quem esta logado (`/friends`), a edicao do proprio perfil
(`/profile/edit`), os perfis publicos
(`/teles`), os recados de cada perfil (`/teles/scrapbook`) e os amigos de cada
perfil (`/teles/friends`).

### Idiomas

A interface existe em ingles e em portugues do Brasil. Os textos ficam em
`web/src/i18n/messages.ts`: o ingles e a referencia, e o TypeScript recusa uma
traducao que deixe de fora uma chave ou um parametro. Todo texto novo de
interface entra ali, nas duas linguas, e e lido com `useGitkutI18n()`.

O idioma e escolhido no servidor: primeiro o cookie `gitkut_lang`, gravado pelo
seletor "EN | PT" do topo, depois o `Accept-Language` do navegador, e por fim
ingles.

Storybook:

```bash
pnpm storybook:web
```

Storybook local: `http://localhost:6006`

Build do frontend:

```bash
pnpm build:web
```

Build do Storybook:

```bash
pnpm build-storybook:web
```

Qualidade:

```bash
pnpm format:check
pnpm test:web
pnpm typecheck:web
```

Para simular a API no frontend local com MSW:

```bash
cd web
NUXT_PUBLIC_USE_MSW=true pnpm dev
```

Os testes do web usam os mesmos mocks (`web/src/mocks/handlers.ts`), e uma requisicao
sem mock faz o teste falhar.

Sem `NUXT_PUBLIC_USE_MSW=true`, o frontend continua usando a API real em
`NUXT_PUBLIC_API_URL`.

## Backend Worker

O backend roda como Cloudflare Worker local via Wrangler.

Healthcheck:

```bash
curl http://localhost:8787/health
```

Typecheck:

```bash
pnpm typecheck:api
```

Testes:

```bash
pnpm test:api
```

D1 migrations:

```bash
pnpm db:migrations:local
pnpm db:migrations:remote
```

O deploy nao aplica migrations. Quando uma versao traz uma migration nova,
rode `pnpm db:migrations:remote` antes de publicar o Worker.

Deploy futuro:

```bash
pnpm deploy:api
```

Quando o Worker estiver conectado ao GitHub pelo Cloudflare Builds usando a
raiz do monorepo, configure o comando de deploy como:

```bash
pnpm run deploy
```

ou:

```bash
pnpm deploy:api
```

Nao use `npx wrangler deploy` na raiz do repositorio: o Wrangler nao consegue
detectar qual aplicacao do workspace deve ser publicada. Tambem evite
`pnpm deploy` sem `run`, porque esse e um comando nativo do pnpm, nao o script
do projeto. Se preferir configurar o root directory do build como `api/`, use
`pnpm deploy` dentro desse diretorio.

Deploy do frontend no Cloudflare Pages:

```bash
pnpm build:web:prod
pnpm deploy:web
```

O build Nuxt para Cloudflare Pages gera a saida em `web/dist`, que e o
diretorio publicado no deploy direto. Headers de seguranca para assets
estaticos ficam em `web/public/_headers`; respostas SSR tambem recebem esses
headers por `web/server/middleware/security-headers.ts`.

URLs atuais:

- Frontend: `https://gitkut.com`
- Perfil publico exemplo: `https://gitkut.com/teles`
- Backend Worker: `https://api.gitkut.com`
- Callback OAuth de producao: `https://api.gitkut.com/auth/github/callback`

Em producao, configure as variaveis no Cloudflare e use secrets para valores
sensiveis:

```bash
cd api
pnpm wrangler secret put GITHUB_CLIENT_ID
pnpm wrangler secret put GITHUB_CLIENT_SECRET
```

Veja tambem `api/README.md` para os detalhes do Worker.

## Banco D1

O backend usa um banco Cloudflare D1 chamado `gitkut-db`, exposto no Worker
pelo binding `DB`.

A primeira migration cria a base social do Gitkut:

- `users`: vinculo local com o usuario do GitHub.
- `profiles`: dados editaveis do perfil Gitkut.
- `featured_repos`: repositorios fixados pelo usuario.
- `scraps`: recados entre perfis.
- `communities` e `user_communities`: comunidades e participacao.
- `badges` e `user_badges`: trofeus e conquistas.
- `profile_views_daily`: views agregadas por dia.

Durante o callback OAuth, o Worker sincroniza o usuario autenticado em
`users` e cria um `profiles` inicial quando ainda nao existir.

A quarta migration cria `friendships` (um registro por par de pessoas, com quem
pediu e se o pedido esta pendente, ignorado ou aceito), `friend_request_log`
(pedidos enviados no ultimo dia, para o limite diario) e a coluna
`profiles.scraps_policy` (quem pode escrever nos recados).

A quinta migration cria `profiles.locale`, o idioma de cada pessoa.

## Perfis publicos

Cada perfil publico usa o `slug` salvo em `profiles.slug`.

Exemplo:

```text
https://gitkut.com/teles
```

O frontend trata URLs com um unico segmento como perfil publico, exceto slugs
reservados do produto como `api`, `auth`, `settings`, `communities`,
`friends`, `profile`, `repos`, `privacy` e `terms`.

Com SSR habilitado no Nuxt, essas rotas publicas sao atendidas pelas proprias
rotas `web/src/pages/[slug]/index.vue` (perfil) e
`web/src/pages/[slug]/scrapbook.vue` (recados, com `?page=N`) e
`web/src/pages/[slug]/friends.vue` (amigos, com `?page=N`), sem fallback de SPA
em `_redirects`.

## Editar o perfil

Em `/profile/edit` a pessoa escolhe o que a pagina dela diz:

- Nome (ate 60 caracteres) e bio (ate 500). Em branco, valem os do GitHub.
- Humor (ate 40) e "mexendo agora em" (ate 60). Em branco, nao aparecem.
- Ate 6 repositorios publicos em destaque, na ordem que quiser. Sem escolha, o
  perfil mostra os 4 atualizados mais recentemente.

O perfil so mostra dados reais. Estrelas e linguagem principal somam todos os
repositorios publicos (ate 300) e somem quando o GitHub nao responde.

## Primeiros passos

No primeiro login, a API manda a pessoa para `/profile/welcome` em vez de
`/dashboard`: ela escolhe humor e repositorios (ou pula) e termina vendo o cartao
do proprio link, com os botoes de compartilhar e copiar. "Compartilhar" abre o
menu do aparelho e so aparece nos navegadores que tem um.

## Icones

Os momentos sociais (recados, amigos, humor, sorte) usam os icones Silk, em
`web/public/icons/silk`, com a licenca ao lado e o credito no rodape. Botoes e
controles usam Lucide.

## Link compartilhado

Quem cola `gitkut.com/teles` num aplicativo de conversa ve um cartao com foto,
nome, humor e ate 3 repositorios em destaque. A API desenha a imagem (PNG de
1200x630) e guarda uma copia por conteudo, entao so redesenha quando algo muda.

O cartao sai no idioma do dono do perfil: o do navegador na primeira visita
logada e, depois, o ultimo escolhido no seletor "EN | PT". Emojis nao aparecem
no cartao, e um nome em alfabeto que a fonte nao cobre vira o nome de usuario.

## Recados

Recados (scraps) sao mensagens publicas deixadas no perfil de alguem.

- Qualquer pessoa le; para escrever e preciso estar logado.
- A lista e sempre cronologica, do mais recente para o mais antigo, em paginas
  de 10. Nao ha outra ordenacao.
- Texto puro de ate 500 caracteres. Responder a um recado escreve na pagina de
  quem o enviou, como no Orkut.
- Quem escreveu e o dono da pagina podem apagar um recado.
- O dono ve no topo quantos recados chegaram desde a ultima vez que abriu a
  propria pagina de recados. Nao ha e-mail nem outra notificacao.
- O dono escolhe quem pode escrever: qualquer pessoa logada ou so os amigos.
  O proprio dono sempre pode escrever.

## Amigos

Amizade e como no Orkut: alguem pede, a outra pessoa aceita.

- O botao fica no perfil de quem voce visita: adicionar, pedido enviado (com
  cancelar), aceitar ou ignorar, e amigos (com desfazer, depois de confirmar).
- Ignorar um pedido e desfazer uma amizade sao silenciosos. Quem pediu continua
  vendo "pedido enviado". Pedir de volta aceita o pedido.
- A lista de amigos de cada perfil e publica, de A a Z, em `/teles/friends`. O
  perfil mostra os 9 primeiros e, para quem visita, os amigos em comum.
- `/friends` mostra os pedidos recebidos, as sugestoes e os seus amigos. O topo
  mostra quantos pedidos estao esperando resposta. Nao ha e-mail.
- As sugestoes vem so do GitHub: pessoas no Gitkut que voce segue la, que
  seguem voce, ou as duas coisas. Cada sugestao diz o motivo. Nenhum outro
  criterio escolhe quem aparece.
- Cada pessoa pode enviar 50 pedidos novos por dia.

## Rotas da API

- `GET /health`: retorna `{ "ok": true }`.
- `GET /auth/github`: redireciona para o login do GitHub.
- `GET /auth/github/callback`: recebe o `code`, troca por `access_token`, usa o token uma unica vez para saber quem entrou, pede ao GitHub que o revogue, cria uma sessao no D1 e volta para o front com o cookie `httpOnly` `gitkut_session`. O token do GitHub nao e guardado nem enviado ao navegador.
- `POST /auth/logout`: apaga a sessao no D1 e remove o cookie. Exige o header `Origin` de uma origem autorizada.
- `GET /api/me`: retorna dados basicos do usuario autenticado, lidos do D1, com o `slug` da pagina dele, `newScraps` (recados novos), `friendRequests` (pedidos de amizade esperando resposta) e `whoCanWrite`.
- `GET /api/profile`: retorna o perfil Gitkut salvo no D1 para o usuario autenticado, com os repositorios em destaque.
- `POST /api/profile`: salva nome, bio, humor, "mexendo agora em" e repositorios em destaque, tudo de uma vez.
- `GET /api/profiles/:slug`: retorna um perfil publico salvo no D1 os repos em destaque, os 12 mais recentes do GitHub e os totais de todos os repos.
- `GET /api/profiles/:slug/badge.svg` e `badge-card.svg`: selo e cartao em SVG para o README do GitHub, no idioma do dono do perfil ou no de `?lang=en` e `?lang=pt-BR`.
- `POST /api/scraps/:id/report`: denuncia um recado (`reason`: `spam`, `abuse` ou `other`).
- `POST` e `DELETE /api/scraps/:id/readme`: poe ou tira um recado do cartao do README (ate 3).
- `GET /api/profiles/:slug/badge-scraps.svg`: o cartao com esses recados.
- `GET /api/profiles/:slug/readme`: o README do repositorio publico `.gitkut` da pessoa, ja filtrado.
- `GET` e `POST /api/invites`, `DELETE /api/invites/:username`: convites para contas do GitHub que
  ainda nao estao no Gitkut. O link e `/invite/<slug>`; quem entra por ele vira amigo.
- `GET /api/account/export`: baixa um arquivo com tudo o que o Gitkut guarda sobre quem esta logado.
- `GET /api/blocks`, `POST` e `DELETE /api/blocks/:username`: pessoas bloqueadas.
- `DELETE /api/account`: exclui a conta; `confirm` precisa ser o nome de usuario.
- `GET /api/moderation/reports` e `POST /api/moderation/scraps/:id` (`action`: `remove` ou
  `keep`): so para os ids do GitHub em `MODERATOR_GITHUB_IDS`.
- `GET /api/profiles/:slug/card.png`: a imagem que aparece quando o perfil e compartilhado.
- `GET /api/profiles/:slug/invite.png`: a imagem que aparece quando o link de convite e compartilhado.
- `POST /api/profile/language`: guarda o idioma do usuario autenticado (`en` ou `pt-BR`), usado nessa imagem.
- `GET /api/repos`: retorna os repositorios publicos (ate 300) do usuario autenticado, pelo mesmo cache do perfil publico.
- `GET /api/profiles/:slug/scraps?page=1`: lista os recados de um perfil publico, do mais recente para o mais antigo.
- `POST /api/profiles/:slug/scraps`: escreve um recado como o usuario autenticado. Limite de 5 por minuto e 100 por dia por pessoa.
- `DELETE /api/scraps/:id`: apaga um recado. Vale para quem escreveu e para o dono da pagina.
- `POST /api/scrapbook/seen`: marca os recados do usuario autenticado como vistos, o que zera o contador.
- `POST /api/scrapbook/settings`: escolhe quem pode escrever nos recados do usuario autenticado (`anyone` ou `friends`).
- `GET /api/profiles/:slug/friends?page=1`: lista os amigos de um perfil publico, de A a Z.
- `GET /api/profiles/:slug/friendship`: diz onde o usuario autenticado esta com o dono do perfil (`none`, `sent`, `received`, `friends`) e os amigos em comum.
- `POST /api/profiles/:slug/friendship`: pede amizade, ou aceita quando a outra pessoa ja tinha pedido.
- `DELETE /api/profiles/:slug/friendship`: cancela um pedido enviado, ignora um recebido ou desfaz a amizade.
- `GET /api/friends`, `GET /api/friends/requests`, `GET /api/friends/requests/sent`, `GET /api/friends/suggestions`: os amigos, os pedidos recebidos, os pedidos enviados (um pedido ignorado continua aparecendo como enviado) e as sugestoes do GitHub do usuario autenticado.

Os dados do GitHub (usuario e repositorios) sao uma copia renovada a cada 10
minutos. `GET /api/me?refresh=1` e `GET /api/repos?refresh=1`, usados pelo botao
Refresh do dashboard, forcam a releitura, no maximo uma vez por minuto.

O `GITHUB_CLIENT_SECRET` fica somente no backend. O frontend nunca recebe nem envia esse valor.
