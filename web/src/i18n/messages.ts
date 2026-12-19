// Every piece of interface text, in English and in Brazilian Portuguese.
// English is the reference: its keys and parameters define what the other
// language has to provide, and the compiler refuses a translation that misses
// one. Text that depends on a value is a function of that value.

export const en = {
  "meta.description":
    "A retro social profile for developers, powered by public GitHub data.",

  "nav.sections": "Gitkut sections",
  "nav.home": "Home",
  "nav.profile": "Profile",
  "nav.scrapbook": "Scrapbook",
  "nav.newScraps": (p: { count: number }) =>
    p.count === 1 ? "1 new scrap" : `${p.count} new scraps`,
  "nav.friends": "Friends",
  "nav.friendRequests": (p: { count: number }) =>
    p.count === 1 ? "1 friend request" : `${p.count} friend requests`,
  "nav.refresh": "Refresh",
  "nav.signIn": "Sign in",
  "nav.signOut": "Sign out",
  "nav.signInWithGitHub": "Sign in with GitHub",
  "nav.language": "Language",

  "footer.tagline": "Built for the early-web dreamers.",

  "landing.title": "Your GitHub, but 2004.",
  "landing.lead":
    "Connect your GitHub and build a nostalgic social profile to share with friends. Import repos, get scraps, and join communities.",
  "landing.heroAlt": "A vintage desktop computer setup with code on the screen",
  "landing.loginError": "The GitHub sign-in did not finish. Please try again.",
  "landing.profiles.title": "Retro Profiles",
  "landing.profiles.body":
    "Display your repos and stats with early-web polish. Customize your page to reflect your unique developer identity.",
  "landing.scrapbook.title": "The Scrapbook",
  "landing.scrapbook.body":
    "Receive testimonials and “scraps” from other developers. Build a public wall of camaraderie and shared memories.",
  "landing.communities.title": "Webrings & Communities",
  "landing.communities.body":
    "Join tech communities and nostalgic webrings. Discover new projects and connect with like-minded creators.",

  "profile.avatarAlt": (p: { name: string }) => `${p.name}'s avatar`,
  "profile.hackingOn": (p: { project: string }) => `Currently hacking on: ${p.project}`,
  "profile.noBio": "This profile is still waiting for a retro bio.",
  "profile.githubSince": (p: { year: string }) => `GitHub since ${p.year}`,
  "profile.githubSinceUnknown": "On GitHub for a while",
  "profile.mood": "Gitkut Mood:",
  "profile.views": "Profile Views:",
  "profile.copyLink": "Copy link",
  "profile.linkCopied": "Link copied",
  "profile.scrapbook": "Scrapbook",

  "about.title": "About Me",
  "about.intro": (p: { name: string }) =>
    `Welcome to ${p.name}'s Gitkut page, assembled from public GitHub profile data and wrapped in a friendly retro shell.`,
  "about.noBio": "No public bio yet. The guestbook is still open.",

  "repos.title": "Featured Repositories",
  "repos.empty": "No public repositories imported yet.",
  "repos.noDescription": "No description yet. Mystery repo energy.",
  "repos.fork": "Fork",

  "stats.title": "Git Stats",
  "stats.eyebrow": "profile pulse",
  "stats.followers": "Followers",
  "stats.following": "Following",
  "stats.repos": "Repos",
  "stats.stars": "Stars",
  "stats.mainLanguage": "Main language",
  "stats.noLanguage": "None yet",
  "stats.forks": "Forks seen",

  "mood.title": "Mood",
  "mood.eyebrow": "status",
  "mood.label": "Gitkut mood",
  "mood.hackingOn": "Currently hacking on",

  "communities.title": "Developer Communities",
  "communities.empty": "No communities joined yet.",
  "communities.members": (p: { count: string }) => `${p.count} members`,

  "trophies.title": "Trophy Case",
  "trophies.eyebrow": "git trophies",
  "trophies.empty": "No trophies yet.",

  "octoRing.title": "Octo-Ring",
  "octoRing.eyebrow": "profile ring",
  "octoRing.body": (p: { username: string }) =>
    `A tiny webring placeholder for @${p.username} and future public pages.`,
  "octoRing.prev": "Prev",
  "octoRing.home": "Home",
  "octoRing.next": "Next",

  "devVibes.title": "Dev Vibes",
  "devVibes.technical": "Technical",
  "devVibes.creative": "Creative",
  "devVibes.teamPlayer": "Team Player",
  "devVibes.level": (p: { label: string; value: number; max: number }) =>
    `${p.label}: ${p.value} of ${p.max}`,

  "scraps.recentTitle": "Recent Scraps",
  "scraps.viewAll": (p: { count: number }) => `View all (${p.count})`,
  "scraps.empty": "No scraps yet. Early-2000s silence, but make it peaceful.",
  "scraps.loadError": "The scraps could not be loaded right now.",
  "scraps.messageLabel": "Your scrap",
  "scraps.placeholder": (p: { username: string }) =>
    `Leave a scrap for @${p.username}...`,
  "scraps.placeholderOwn": "Leave a note on your own scrapbook...",
  "scraps.replyPlaceholder": (p: { username: string }) =>
    `Write on @${p.username}'s scrapbook...`,
  "scraps.post": "Post scrap",
  "scraps.posting": "Posting...",
  "scraps.cancel": "Cancel",
  "scraps.counter": (p: { count: number; max: number }) => `${p.count}/${p.max}`,
  "scraps.signInToWrite": "Sign in with GitHub to leave a scrap",
  "scraps.reply": "Reply",
  "scraps.replyHint": "Your reply is posted on their scrapbook.",
  "scraps.replySent": (p: { username: string }) =>
    `Posted on @${p.username}'s scrapbook.`,
  "scraps.seeIt": "See it there",
  "scraps.delete": "Delete",
  "scraps.deleteConfirm": "Delete this scrap?",
  "scraps.deleteYes": "Yes, delete",
  "scraps.deleting": "Deleting...",
  "scraps.new": "new",
  "scraps.error.rateLimited":
    "You are writing scraps too fast. Wait a minute and try again.",
  "scraps.error.signedOut": "Your session has ended. Sign in again to write.",
  "scraps.error.generic": "The scrap could not be posted. Try again in a moment.",
  "scraps.error.delete": "The scrap could not be deleted. Try again in a moment.",
  "scraps.error.friendsOnly": "Only their friends can write on that scrapbook.",
  "scraps.friendsOnly": (p: { name: string }) =>
    `Only ${p.name}'s friends can leave scraps.`,
  "scraps.friendsOnly.hint": "Once you are friends, you can write here.",

  "scrapbook.title": (p: { name: string }) => `${p.name}'s scrapbook`,
  "scrapbook.newestFirst": "Newest first",
  "scrapbook.newSinceVisit": (p: { count: number }) =>
    p.count === 1
      ? "1 new since your last visit"
      : `${p.count} new since your last visit`,
  "scrapbook.rules.title": "Scrapbook rules",
  "scrapbook.rules.public": "Scraps are public: anyone can read them.",
  "scrapbook.rules.delete":
    "You can delete what you wrote, and anything left on your own page.",
  "scrapbook.rules.order": "Newest first, always. Nothing here is ranked.",
  "scrapbook.rules.friendsOnly": (p: { name: string }) =>
    `Only ${p.name}'s friends can write here.`,
  "scrapbook.who.title": "Who can leave scraps",
  "scrapbook.who.anyone": "Anyone signed in with GitHub",
  "scrapbook.who.friends": "Only my friends",
  "scrapbook.who.hint": "You can always write here yourself.",
  "scrapbook.who.saving": "Saving...",
  "scrapbook.who.error": "The setting could not be saved. Try again in a moment.",
  "scrapbook.backToProfile": (p: { name: string }) => `Back to ${p.name}'s profile`,

  "pagination.label": "Pages",
  "pagination.first": "first",
  "pagination.previous": "< previous",
  "pagination.next": "next >",
  "pagination.last": "last",
  "pagination.page": (p: { page: number; pages: number }) =>
    `page ${p.page} of ${p.pages}`,
  "pagination.showing": (p: { from: number; to: number; total: number }) =>
    `showing ${p.from}-${p.to} of ${p.total}`,

  "home.fortune": "Today's fortune:",
  "home.newScraps": (p: { count: number }) => `New scraps (${p.count})`,
  "home.latestScraps": "Latest scraps",
  "home.noScraps": "No scraps yet.",
  "home.noScraps.hint": "Share your page and ask a friend to leave the first one.",
  "home.viewAllScraps": "View all scraps",
  "home.yourPage": "Your page",
  "home.yourPage.hint": "This is the link to share. Anyone can open it.",
  "home.error.title": "We couldn't load your home",
  "home.error.body": "Gitkut had trouble reaching its API. Try again in a moment.",
  "home.error.retry": "Try again",
  "home.friendRequests": (p: { count: number }) =>
    p.count === 1
      ? "1 friend request is waiting for you."
      : `${p.count} friend requests are waiting for you.`,
  "home.friendRequests.see": "See requests",

  "friendship.add": "Add as friend",
  "friendship.signInToAdd": "Sign in to add as friend",
  "friendship.sent": "Request sent",
  "friendship.sent.hint": (p: { name: string }) => `Waiting for ${p.name} to answer.`,
  "friendship.cancel": "Cancel request",
  "friendship.received": (p: { name: string }) =>
    `${p.name} sent you a friend request.`,
  "friendship.accept": "Accept",
  "friendship.ignore": "Ignore",
  "friendship.ignore.hint": "Ignoring is silent: they are not told.",
  "friendship.friends": "Friends",
  "friendship.since": (p: { date: string }) => `Friends since ${p.date}`,
  "friendship.remove": "Remove friend",
  "friendship.remove.confirm": (p: { name: string }) =>
    `Remove ${p.name} from your friends? They are not told.`,
  "friendship.remove.yes": "Yes, remove",
  "friendship.remove.keep": "Keep",
  "friendship.working": "One moment...",
  "friendship.error.signedOut": "Your session has ended. Sign in again.",
  "friendship.error.rateLimited":
    "You have sent many friend requests today. Try again tomorrow.",
  "friendship.error.generic": "That did not work. Try again in a moment.",

  "friends.title": (p: { count: number }) => `Friends (${p.count})`,
  "friends.viewAll": "View all",
  "friends.empty": "No friends here yet.",
  "friends.loadError": "The friends could not be loaded right now.",
  "friends.inCommon": (p: { count: number; names: string }) =>
    p.count === 1
      ? `1 friend in common: ${p.names}`
      : `${p.count} friends in common: ${p.names}`,
  "friends.and": "and",
  "friends.more": (p: { count: number }) => `${p.count} more`,
  "friends.scrap": "Leave a scrap",
  "friends.privateProfile": "Private profile",
  "friends.aToZ": "A to Z",
  "friends.ofPerson": (p: { name: string }) => `${p.name}'s friends`,

  "friendsPage.requests": (p: { count: number }) => `Friend requests (${p.count})`,
  "friendsPage.requests.empty": "No requests waiting for you.",
  "friendsPage.requests.inCommon": (p: { count: number }) =>
    p.count === 1 ? "1 friend in common" : `${p.count} friends in common`,
  "friendsPage.requests.asked": (p: { date: string }) => `Asked on ${p.date}`,
  "friendsPage.suggestions": "From your GitHub",
  "friendsPage.suggestions.hint":
    "People on Gitkut whom you follow on GitHub, or who follow you. Nothing else picks them.",
  "friendsPage.suggestions.loading": "Looking at who you follow on GitHub...",
  "friendsPage.suggestions.empty": "Nobody new from your GitHub right now.",
  "friendsPage.suggestions.unavailable":
    "GitHub did not answer just now, so there are no suggestions. Try again later.",
  "friendsPage.reason.mutual": "You follow each other on GitHub",
  "friendsPage.reason.following": "You follow them on GitHub",
  "friendsPage.reason.follower": "Follows you on GitHub",
  "friendsPage.mine": (p: { count: number }) => `My friends (${p.count})`,
  "friendsPage.mine.empty":
    "No friends yet. Add someone you know, or accept a request when one arrives.",
  "friendsPage.invite.title": "Invite from GitHub",
  "friendsPage.invite.body": (p: { count: number }) =>
    p.count === 1
      ? "1 person you follow on GitHub is not on Gitkut yet. Send them your link."
      : `${p.count} people you follow on GitHub are not on Gitkut yet. Send them your link.`,
  "friendsPage.how.title": "How friends work",
  "friendsPage.how.both": "A friendship needs a yes from both sides.",
  "friendsPage.how.silent": "Ignoring a request or removing a friend is silent.",
  "friendsPage.how.public": "Friends lists are public, A to Z. Nothing is ranked.",

  "profilePage.eyebrow": "public profile",
  "profilePage.loading": "Loading Gitkut profile...",
  "profilePage.notFound": "Profile not found",
  "profilePage.notFound.missing": (p: { slug: string }) =>
    `No Gitkut profile found for /${p.slug}.`,
  "profilePage.notFound.reserved": "This route is reserved by Gitkut.",
  "profilePage.error": "We couldn't load this profile",
  "profilePage.error.body":
    "Gitkut had trouble reaching its API. Try again in a moment.",
  "profilePage.reservedTitle": "Reserved route",
};

export type Messages = typeof en;
export type MessageKey = keyof Messages;
export type MessageParams<K extends MessageKey> = Messages[K] extends (
  params: infer P,
) => string
  ? [params: P]
  : [];

type Translation = {
  [K in MessageKey]: Messages[K] extends (params: infer P) => string
    ? (params: P) => string
    : string;
};

// Vocabulary follows the Portuguese Orkut: a scrap is a "recado".
export const ptBR: Translation = {
  "meta.description":
    "Um perfil social retrô para quem programa, feito com os dados públicos do GitHub.",

  "nav.sections": "Seções do Gitkut",
  "nav.home": "Início",
  "nav.profile": "Perfil",
  "nav.scrapbook": "Recados",
  "nav.newScraps": (p) =>
    p.count === 1 ? "1 recado novo" : `${p.count} recados novos`,
  "nav.friends": "Amigos",
  "nav.friendRequests": (p) =>
    p.count === 1 ? "1 pedido de amizade" : `${p.count} pedidos de amizade`,
  "nav.refresh": "Atualizar",
  "nav.signIn": "Entrar",
  "nav.signOut": "Sair",
  "nav.signInWithGitHub": "Entrar com o GitHub",
  "nav.language": "Idioma",

  "footer.tagline": "Feito para quem sonhava com a web de antigamente.",

  "landing.title": "Seu GitHub, mas em 2004.",
  "landing.lead":
    "Conecte seu GitHub e monte um perfil social nostálgico para mostrar aos amigos. Traga seus repositórios, receba recados e participe de comunidades.",
  "landing.heroAlt": "Um computador antigo com código na tela",
  "landing.loginError": "O login com o GitHub não foi concluído. Tente de novo.",
  "landing.profiles.title": "Perfis retrô",
  "landing.profiles.body":
    "Mostre seus repositórios e números com o capricho da web de antigamente. Deixe a página com a sua cara.",
  "landing.scrapbook.title": "Os recados",
  "landing.scrapbook.body":
    "Receba depoimentos e recados de outras pessoas que programam. Um mural público de camaradagem e boas lembranças.",
  "landing.communities.title": "Webrings e comunidades",
  "landing.communities.body":
    "Participe de comunidades de tecnologia e de webrings nostálgicos. Descubra projetos e encontre gente parecida com você.",

  "profile.avatarAlt": (p) => `Foto de ${p.name}`,
  "profile.hackingOn": (p) => `Mexendo agora em: ${p.project}`,
  "profile.noBio": "Este perfil ainda está esperando uma bio retrô.",
  "profile.githubSince": (p) => `No GitHub desde ${p.year}`,
  "profile.githubSinceUnknown": "No GitHub faz tempo",
  "profile.mood": "Humor no Gitkut:",
  "profile.views": "Visitas ao perfil:",
  "profile.copyLink": "Copiar link",
  "profile.linkCopied": "Link copiado",
  "profile.scrapbook": "Recados",

  "about.title": "Sobre mim",
  "about.intro": (p) =>
    `Esta é a página de ${p.name} no Gitkut, montada com os dados públicos do GitHub e embrulhada num visual retrô simpático.`,
  "about.noBio": "Ainda sem bio pública. Os recados continuam abertos.",

  "repos.title": "Repositórios em destaque",
  "repos.empty": "Nenhum repositório público importado ainda.",
  "repos.noDescription": "Sem descrição ainda. Repositório misterioso.",
  "repos.fork": "Fork",

  "stats.title": "Números do Git",
  "stats.eyebrow": "pulso do perfil",
  "stats.followers": "Seguidores",
  "stats.following": "Seguindo",
  "stats.repos": "Repositórios",
  "stats.stars": "Estrelas",
  "stats.mainLanguage": "Linguagem principal",
  "stats.noLanguage": "Nenhuma ainda",
  "stats.forks": "Forks recebidos",

  "mood.title": "Humor",
  "mood.eyebrow": "status",
  "mood.label": "Humor no Gitkut",
  "mood.hackingOn": "Mexendo agora em",

  "communities.title": "Comunidades",
  "communities.empty": "Ainda não participa de nenhuma comunidade.",
  "communities.members": (p) => `${p.count} membros`,

  "trophies.title": "Troféus",
  "trophies.eyebrow": "troféus do git",
  "trophies.empty": "Nenhum troféu ainda.",

  "octoRing.title": "Octo-Ring",
  "octoRing.eyebrow": "anel de perfis",
  "octoRing.body": (p) =>
    `Um webring pequenininho, reservado para @${p.username} e para as próximas páginas públicas.`,
  "octoRing.prev": "Anterior",
  "octoRing.home": "Início",
  "octoRing.next": "Próximo",

  "devVibes.title": "Dev Vibes",
  "devVibes.technical": "Técnica",
  "devVibes.creative": "Criatividade",
  "devVibes.teamPlayer": "Trabalho em equipe",
  "devVibes.level": (p) => `${p.label}: ${p.value} de ${p.max}`,

  "scraps.recentTitle": "Recados recentes",
  "scraps.viewAll": (p) => `Ver todos (${p.count})`,
  "scraps.empty": "Nenhum recado ainda. Um silêncio de 2004, só que tranquilo.",
  "scraps.loadError": "Não deu para carregar os recados agora.",
  "scraps.messageLabel": "Seu recado",
  "scraps.placeholder": (p) => `Deixe um recado para @${p.username}...`,
  "scraps.placeholderOwn": "Deixe uma anotação nos seus próprios recados...",
  "scraps.replyPlaceholder": (p) => `Escreva nos recados de @${p.username}...`,
  "scraps.post": "Enviar recado",
  "scraps.posting": "Enviando...",
  "scraps.cancel": "Cancelar",
  "scraps.counter": (p) => `${p.count}/${p.max}`,
  "scraps.signInToWrite": "Entre com o GitHub para deixar um recado",
  "scraps.reply": "Responder",
  "scraps.replyHint": "Sua resposta vai para os recados da outra pessoa.",
  "scraps.replySent": (p) => `Enviado para os recados de @${p.username}.`,
  "scraps.seeIt": "Ver lá",
  "scraps.delete": "Apagar",
  "scraps.deleteConfirm": "Apagar este recado?",
  "scraps.deleteYes": "Sim, apagar",
  "scraps.deleting": "Apagando...",
  "scraps.new": "novo",
  "scraps.error.rateLimited":
    "Você está mandando recados rápido demais. Espere um minuto e tente de novo.",
  "scraps.error.signedOut": "Sua sessão terminou. Entre de novo para escrever.",
  "scraps.error.generic": "Não deu para enviar o recado. Tente de novo daqui a pouco.",
  "scraps.error.delete": "Não deu para apagar o recado. Tente de novo daqui a pouco.",
  "scraps.error.friendsOnly":
    "Só os amigos dessa pessoa podem escrever nesses recados.",
  "scraps.friendsOnly": (p) => `Só os amigos de ${p.name} podem deixar recados.`,
  "scraps.friendsOnly.hint": "Quando vocês forem amigos, você pode escrever aqui.",

  "scrapbook.title": (p) => `Recados de ${p.name}`,
  "scrapbook.newestFirst": "Mais recentes primeiro",
  "scrapbook.newSinceVisit": (p) =>
    p.count === 1
      ? "1 novo desde a sua última visita"
      : `${p.count} novos desde a sua última visita`,
  "scrapbook.rules.title": "Como funcionam os recados",
  "scrapbook.rules.public": "Recados são públicos: qualquer pessoa pode ler.",
  "scrapbook.rules.delete":
    "Você pode apagar o que escreveu e tudo o que deixarem na sua página.",
  "scrapbook.rules.order": "Sempre os mais recentes primeiro. Nada aqui é ranqueado.",
  "scrapbook.rules.friendsOnly": (p) =>
    `Só os amigos de ${p.name} podem escrever aqui.`,
  "scrapbook.who.title": "Quem pode deixar recados",
  "scrapbook.who.anyone": "Qualquer pessoa que entrou com o GitHub",
  "scrapbook.who.friends": "Só meus amigos",
  "scrapbook.who.hint": "Você sempre pode escrever aqui.",
  "scrapbook.who.saving": "Salvando...",
  "scrapbook.who.error": "Não deu para salvar. Tente de novo daqui a pouco.",
  "scrapbook.backToProfile": (p) => `Voltar ao perfil de ${p.name}`,

  "pagination.label": "Páginas",
  "pagination.first": "primeira",
  "pagination.previous": "< anterior",
  "pagination.next": "próxima >",
  "pagination.last": "última",
  "pagination.page": (p) => `página ${p.page} de ${p.pages}`,
  "pagination.showing": (p) => `mostrando ${p.from}-${p.to} de ${p.total}`,

  "home.fortune": "Sorte de hoje:",
  "home.newScraps": (p) => `Recados novos (${p.count})`,
  "home.latestScraps": "Últimos recados",
  "home.noScraps": "Nenhum recado ainda.",
  "home.noScraps.hint": "Mostre sua página para alguém e peça o primeiro.",
  "home.viewAllScraps": "Ver todos os recados",
  "home.yourPage": "Sua página",
  "home.yourPage.hint": "Este é o link para compartilhar. Qualquer pessoa pode abrir.",
  "home.error.title": "Não deu para carregar o seu início",
  "home.error.body":
    "O Gitkut teve um problema para falar com a própria API. Tente de novo daqui a pouco.",
  "home.error.retry": "Tentar de novo",
  "home.friendRequests": (p) =>
    p.count === 1
      ? "1 pedido de amizade está esperando você."
      : `${p.count} pedidos de amizade estão esperando você.`,
  "home.friendRequests.see": "Ver pedidos",

  "friendship.add": "Adicionar como amigo",
  "friendship.signInToAdd": "Entre para adicionar como amigo",
  "friendship.sent": "Pedido enviado",
  "friendship.sent.hint": (p) => `Esperando ${p.name} responder.`,
  "friendship.cancel": "Cancelar pedido",
  "friendship.received": (p) => `${p.name} enviou um pedido de amizade.`,
  "friendship.accept": "Aceitar",
  "friendship.ignore": "Ignorar",
  "friendship.ignore.hint": "Ignorar é silencioso: a pessoa não fica sabendo.",
  "friendship.friends": "Amigos",
  "friendship.since": (p) => `Amigos desde ${p.date}`,
  "friendship.remove": "Desfazer amizade",
  "friendship.remove.confirm": (p) =>
    `Desfazer a amizade com ${p.name}? A pessoa não fica sabendo.`,
  "friendship.remove.yes": "Sim, desfazer",
  "friendship.remove.keep": "Manter",
  "friendship.working": "Um momento...",
  "friendship.error.signedOut": "Sua sessão terminou. Entre de novo.",
  "friendship.error.rateLimited":
    "Você mandou muitos pedidos de amizade hoje. Tente de novo amanhã.",
  "friendship.error.generic": "Não deu certo. Tente de novo daqui a pouco.",

  "friends.title": (p) => `Amigos (${p.count})`,
  "friends.viewAll": "Ver todos",
  "friends.empty": "Nenhum amigo por aqui ainda.",
  "friends.loadError": "Não deu para carregar os amigos agora.",
  "friends.inCommon": (p) =>
    p.count === 1
      ? `1 amigo em comum: ${p.names}`
      : `${p.count} amigos em comum: ${p.names}`,
  "friends.and": "e",
  "friends.more": (p) => (p.count === 1 ? "mais 1" : `mais ${p.count}`),
  "friends.scrap": "Deixar recado",
  "friends.privateProfile": "Perfil privado",
  "friends.aToZ": "De A a Z",
  "friends.ofPerson": (p) => `Amigos de ${p.name}`,

  "friendsPage.requests": (p) => `Pedidos de amizade (${p.count})`,
  "friendsPage.requests.empty": "Nenhum pedido esperando por você.",
  "friendsPage.requests.inCommon": (p) =>
    p.count === 1 ? "1 amigo em comum" : `${p.count} amigos em comum`,
  "friendsPage.requests.asked": (p) => `Pediu em ${p.date}`,
  "friendsPage.suggestions": "Do seu GitHub",
  "friendsPage.suggestions.hint":
    "Gente no Gitkut que você segue no GitHub ou que segue você. Nada além disso escolhe quem aparece.",
  "friendsPage.suggestions.loading": "Olhando quem você segue no GitHub...",
  "friendsPage.suggestions.empty": "Ninguém novo do seu GitHub por enquanto.",
  "friendsPage.suggestions.unavailable":
    "O GitHub não respondeu agora, então não há sugestões. Tente mais tarde.",
  "friendsPage.reason.mutual": "Vocês se seguem no GitHub",
  "friendsPage.reason.following": "Você segue no GitHub",
  "friendsPage.reason.follower": "Segue você no GitHub",
  "friendsPage.mine": (p) => `Meus amigos (${p.count})`,
  "friendsPage.mine.empty":
    "Nenhum amigo ainda. Adicione alguém que você conhece ou aceite um pedido quando chegar.",
  "friendsPage.invite.title": "Convide do GitHub",
  "friendsPage.invite.body": (p) =>
    p.count === 1
      ? "1 pessoa que você segue no GitHub ainda não está no Gitkut. Mande seu link para ela."
      : `${p.count} pessoas que você segue no GitHub ainda não estão no Gitkut. Mande seu link para elas.`,
  "friendsPage.how.title": "Como funciona",
  "friendsPage.how.both": "Uma amizade precisa do sim dos dois lados.",
  "friendsPage.how.silent": "Ignorar um pedido ou desfazer uma amizade é silencioso.",
  "friendsPage.how.public":
    "As listas de amigos são públicas, de A a Z. Nada é ranqueado.",

  "profilePage.eyebrow": "perfil público",
  "profilePage.loading": "Carregando o perfil...",
  "profilePage.notFound": "Perfil não encontrado",
  "profilePage.notFound.missing": (p) => `Não existe perfil no Gitkut em /${p.slug}.`,
  "profilePage.notFound.reserved": "Este endereço é reservado pelo Gitkut.",
  "profilePage.error": "Não deu para carregar este perfil",
  "profilePage.error.body":
    "O Gitkut teve um problema para falar com a própria API. Tente de novo daqui a pouco.",
  "profilePage.reservedTitle": "Endereço reservado",
};

export const messages = {
  en,
  "pt-BR": ptBR,
} satisfies Record<string, Translation>;

export type Locale = keyof typeof messages;
