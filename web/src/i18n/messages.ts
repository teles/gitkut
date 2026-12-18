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
