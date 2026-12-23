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

  slogan: "Made for fun, not for addiction.",
  "footer.icons": "Icons:",

  "landing.title": "Your GitHub, but 2004.",
  "landing.lead":
    "Turn your GitHub into a retro profile with your mood, your favorite repos and a scrapbook. One link to share, and friends can leave you a scrap.",
  "landing.cta": "Create my page with GitHub",
  "landing.cta.hint": "Free. We only read your public GitHub data.",
  "landing.loginError": "The GitHub sign-in did not finish. Please try again.",
  "landing.example": "An example of a Gitkut page",
  "landing.example.mood": "Debugging with coffee",
  "landing.example.repo1": "My first repository on GitHub",
  "landing.example.repo2": "A little bit of everything",
  "landing.example.scrap": "Love the new page! It brings back good memories.",
  "landing.example.message": "Look at my page:",
  "landing.how.title": "How it works",
  "landing.how.signIn": "Sign in with GitHub",
  "landing.how.signIn.body": "Your photo, name and repos come along.",
  "landing.how.edit": "Make it yours",
  "landing.how.edit.body": "Write your mood and bio, and pick up to 6 repos.",
  "landing.how.share": "Share the link",
  "landing.how.share.body": "Friends sign in and leave you scraps.",
  "landing.card.title": "Looks good wherever you paste it",
  "landing.card.body":
    "Your link comes with its own card, made from what you wrote on your page.",
  "landing.card.invite": "Leave me a scrap at gitkut.com/octocat",
  "landing.noTricks.title": "No tricks",
  "landing.noTricks.order": "Scraps are always newest first.",
  "landing.noTricks.feed": "No feed, no ranking, no ads.",
  "landing.noTricks.real": "Every number on a profile is real.",
  "landing.final.title": "Your page is one click away.",
  "landing.goHome": "Go to my home",

  "share.description": (p: { name: string }) =>
    `See ${p.name}'s page on Gitkut and leave a scrap.`,
  "readme.title": "In your GitHub README",
  "readme.hint": "Copy one and paste it in your README. It follows your profile.",
  "readme.language": "Badge language",
  "readme.card": "Card",
  "readme.small": "Badge",
  "readme.scraps": "Scraps",
  "readme.scraps.hint":
    'Shows up to three scraps, the ones you choose with "Show on my README" on your scrapbook.',
  "readme.alt": "Leave me a scrap on Gitkut",
  "readme.copy": (p: { name: string }) => `Copy code: ${p.name}`,
  "readme.copied": "Code copied",
  "readme.link": "Put it in my README",
  "share.button": "Share",
  "share.mine": "This is my page on Gitkut. Leave me a scrap!",
  "welcome.eyebrow": "First steps",
  "welcome.title": (p: { name: string }) => `Welcome to Gitkut, ${p.name}`,
  "welcome.intro": "Your page already exists. Two quick things make it yours.",
  "welcome.mood": "How are you today?",
  "welcome.skip": "Skip for now",
  "welcome.save": "Save and continue",
  "welcome.later": "You can change all of this later in Edit profile.",
  "welcome.ready": "Your page is ready",
  "welcome.ready.hint":
    "This is how your link looks when you paste it in a chat. Send it to someone and ask for the first scrap.",
  "welcome.openPage": "Open my page",
  "welcome.findFriends": "Find people I know",
  "share.imageAlt": (p: { name: string }) => `${p.name}'s Gitkut card`,

  "profile.avatarAlt": (p: { name: string }) => `${p.name}'s avatar`,
  "profile.hackingOn": (p: { project: string }) => `Hacking on: ${p.project}`,
  "profile.githubSince": (p: { year: string }) => `GitHub since ${p.year}`,
  "profile.githubSinceUnknown": "On GitHub for a while",
  "profile.mood": (p: { mood: string }) => `Mood: ${p.mood}`,
  "profile.edit": "Edit profile",
  "profile.copyLink": "Copy link",
  "profile.linkCopied": "Link copied",
  "profile.scrapbook": "Scrapbook",

  "about.title": "About Me",
  "about.edit": "Edit",
  "about.noBio": "No public bio yet. The guestbook is still open.",

  "repos.title": "Featured Repositories",
  "repos.pickedBy": (p: { name: string }) => `Picked by ${p.name}`,
  "repos.recent": "Most recently updated",
  "repos.edit": "Choose",
  "repos.empty": "No public repositories imported yet.",
  "repos.noDescription": "No description yet. Mystery repo energy.",
  "repos.fork": "Fork",

  "stats.title": "GitHub stats",
  "stats.eyebrow": "from public GitHub data",
  "stats.followers": "Followers",
  "stats.following": "Following",
  "stats.repos": "Repos",
  "stats.stars": "Stars",
  "stats.mainLanguage": "Main language",
  "stats.noLanguage": "None yet",

  "editProfile.title": "Edit your profile",
  "editProfile.back": "Back to my page",
  "editProfile.about": "About you",
  "editProfile.displayName": "Display name",
  "editProfile.displayName.hint": "Leave it empty to show your GitHub name.",
  "editProfile.bio": "About me",
  "editProfile.bio.hint": "Leave it empty to show your GitHub bio.",
  "editProfile.bio.useGitHub": "Use my GitHub bio",
  "editProfile.now": "Right now",
  "editProfile.mood": "Mood",
  "editProfile.mood.hint": "Write your own or pick one. Leave it empty to hide it.",
  "editProfile.mood.suggestions": "Mood suggestions",
  "editProfile.mood.1": "Hacking",
  "editProfile.mood.2": "Debugging with coffee",
  "editProfile.mood.3": "In the flow",
  "editProfile.mood.4": "Reviewing PRs",
  "editProfile.mood.5": "Fighting CSS",
  "editProfile.mood.6": "On vacation",
  "editProfile.hackingOn": "Hacking on",
  "editProfile.hackingOn.hint":
    "A project, a language, anything. Leave it empty to hide it.",
  "editProfile.repos": "Featured repositories",
  "editProfile.repos.chosen": (p: { count: number; max: number }) =>
    `${p.count} of ${p.max} chosen`,
  "editProfile.repos.none":
    "None chosen: your page shows your most recently updated ones.",
  "editProfile.repos.search": "Find one of your public repositories",
  "editProfile.repos.noResults": "No other public repository matches.",
  "editProfile.repos.full": "You have chosen the maximum. Remove one to add another.",
  "editProfile.repos.unavailable":
    "GitHub did not answer just now, so your repositories cannot be listed. Your current choices are kept.",
  "editProfile.repos.add": "Add",
  "editProfile.repos.addNamed": (p: { name: string }) => `Add ${p.name}`,
  "editProfile.repos.remove": "Remove",
  "editProfile.repos.removeNamed": (p: { name: string }) => `Remove ${p.name}`,
  "editProfile.repos.up": (p: { name: string }) => `Move ${p.name} up`,
  "editProfile.repos.down": (p: { name: string }) => `Move ${p.name} down`,
  "editProfile.github": "From GitHub",
  "editProfile.github.followers": (p: { count: string }) => `${p.count} followers`,
  "editProfile.github.body":
    "These come from GitHub. Change them there and they are updated here too.",
  "editProfile.github.open": "Open GitHub settings",
  "editProfile.save": "Save changes",
  "editProfile.saving": "Saving...",
  "editProfile.cancel": "Cancel",
  "editProfile.unsaved": "You have unsaved changes",
  "editProfile.preview": "Preview",
  "editProfile.preview.eyebrow": "as visitors see it",
  "editProfile.error.signedOut": "Your session has ended. Sign in again to save.",
  "editProfile.error.github":
    "GitHub did not answer, so the new repositories could not be checked. Try again in a moment.",
  "editProfile.error.generic":
    "Your changes could not be saved. Try again in a moment.",
  "editProfile.loadError.title": "We couldn't load your profile",

  "communities.title": "Developer Communities",
  "communities.empty": "No communities joined yet.",
  "communities.members": (p: { count: string }) => `${p.count} members`,

  "trophies.title": "Trophy Case",
  "trophies.eyebrow": "git trophies",
  "trophies.empty": "No trophies yet.",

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
  "scraps.replyHint":
    "Your reply is posted on their scrapbook, and they can show it on their GitHub.",
  "scraps.replySent": (p: { username: string }) =>
    `Posted on @${p.username}'s scrapbook.`,
  "scraps.seeIt": "See it there",
  "scraps.delete": "Delete",
  "scraps.deleteConfirm": "Delete this scrap?",
  "scraps.deleteYes": "Yes, delete",
  "scraps.deleting": "Deleting...",
  "scraps.new": "new",
  "scraps.readme.show": "Show on my README",
  "scraps.readme.hide": "Take off my README",
  "scraps.readme.shown": "It is on the card for your GitHub README.",
  "scraps.readme.getCode": "Get the code",
  "scraps.readme.full": "The card holds three scraps. Take one off first.",
  "scraps.readme.error": "That could not be saved. Try again in a moment.",
  "scraps.readme.note":
    "Scraps are public, and the owner of the page can show yours on their GitHub.",
  "scraps.error.rateLimited":
    "You are writing scraps too fast. Wait a minute and try again.",
  "scraps.error.signedOut": "Your session has ended. Sign in again to write.",
  "scraps.error.notAllowed": "You cannot write on that scrapbook.",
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
  "scrapbook.rules.readme":
    "The owner of the page can show a scrap on their GitHub README.",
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

  "block.action": "Block",
  "block.confirm": (p: { name: string }) => `Block ${p.name}?`,
  "block.explain":
    "They cannot write to you or ask to be friends, and their scraps are hidden from your page. They are not told.",
  "block.yes": "Yes, block",
  "block.no": "Cancel",
  "block.blocked": "You blocked this person",
  "block.undo": "Unblock",
  "block.cannotWrite": "To write here, unblock them first.",
  "report.action": "Report",
  "report.why": "What is wrong with this scrap?",
  "report.hint": "You stop seeing it, and we review it. Nobody is told it was you.",
  "report.hint.own":
    "It is removed from your page, and we review it. Nobody is told it was you.",
  "report.spam": "Spam",
  "report.abuse": "Offensive or threatening",
  "report.other": "Something else",
  "report.done": "Thank you. The scrap is hidden and will be reviewed.",
  "report.error": "The report could not be sent. Try again in a moment.",
  "account.title": "Account and privacy",
  "account.link": "Account and privacy: blocked people, delete account",
  "account.back": "Back to editing",
  "account.reports": "Review reported scraps",
  "account.blocked": "Blocked people",
  "account.blocked.none": "You have not blocked anyone.",
  "account.blocked.error": "The list could not be loaded right now.",
  "account.delete": "Delete account",
  "account.delete.what": "This happens right away and cannot be undone. It deletes:",
  "account.delete.page": "Your page, your friendships and the scraps on your page.",
  "account.delete.scraps": "The scraps you wrote on other people's pages.",
  "account.delete.github": "Nothing on GitHub: your account there stays as it is.",
  "account.delete.confirm": (p: { username: string }) =>
    `To confirm, type your username: ${p.username}`,
  "account.delete.yes": "Delete my account",
  "account.delete.working": "Deleting...",
  "account.delete.error": "The account could not be deleted. Try again in a moment.",
  "reports.title": "Reported scraps",
  "reports.none": "Nothing to review. All quiet.",
  "reports.count": (p: { count: number }) =>
    p.count === 1 ? "1 report" : `${p.count} reports`,
  "reports.where": (p: { name: string; slug: string }) =>
    `By ${p.name}, on gitkut.com/${p.slug}.`,
  "reports.remove": "Remove scrap",
  "reports.keep": "Keep it",
  "reports.deleted": "Already deleted from the page.",
  "reports.close": "Close",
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
  "friendship.error.notAllowed": "You cannot do this on that page.",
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

  slogan: "Feito para divertir, não para viciar.",
  "footer.icons": "Ícones:",

  "landing.title": "Seu GitHub, mas em 2004.",
  "landing.lead":
    "Transforme seu GitHub num perfil retrô com seu humor, seus repositórios favoritos e seus recados. É um link para compartilhar, e quem é seu amigo pode deixar um recado.",
  "landing.cta": "Criar minha página com o GitHub",
  "landing.cta.hint": "De graça. Só lemos seus dados públicos do GitHub.",
  "landing.loginError": "O login com o GitHub não foi concluído. Tente de novo.",
  "landing.example": "Um exemplo de página no Gitkut",
  "landing.example.mood": "Debugando com café",
  "landing.example.repo1": "Meu primeiro repositório no GitHub",
  "landing.example.repo2": "Um pouco de tudo",
  "landing.example.scrap": "Adorei a página nova! Me trouxe boas lembranças.",
  "landing.example.message": "Olha a minha página:",
  "landing.how.title": "Como funciona",
  "landing.how.signIn": "Entre com o GitHub",
  "landing.how.signIn.body": "Sua foto, seu nome e seus repositórios vêm junto.",
  "landing.how.edit": "Deixe com a sua cara",
  "landing.how.edit.body": "Escreva seu humor e sua bio e escolha até 6 repositórios.",
  "landing.how.share": "Compartilhe o link",
  "landing.how.share.body": "Seus amigos entram e deixam recados.",
  "landing.card.title": "Fica bonito onde você colar",
  "landing.card.body":
    "Seu link vem com um cartão próprio, feito com o que você escreveu na sua página.",
  "landing.card.invite": "Deixe um recado em gitkut.com/octocat",
  "landing.noTricks.title": "Sem truques",
  "landing.noTricks.order": "Recados sempre do mais novo para o mais antigo.",
  "landing.noTricks.feed": "Sem feed, sem ranking, sem anúncios.",
  "landing.noTricks.real": "Todo número num perfil é de verdade.",
  "landing.final.title": "Sua página está a um clique.",
  "landing.goHome": "Ir para o meu início",

  "share.description": (p) => `Veja a página de ${p.name} no Gitkut e deixe um recado.`,
  "readme.title": "No seu README do GitHub",
  "readme.hint": "Copie um e cole no seu README. Ele acompanha o seu perfil.",
  "readme.language": "Idioma do selo",
  "readme.card": "Cartão",
  "readme.small": "Selo",
  "readme.scraps": "Recados",
  "readme.scraps.hint":
    'Mostra até três recados: os que você escolher em "Mostrar no README", na sua página de recados.',
  "readme.alt": "Deixe um recado para mim no Gitkut",
  "readme.copy": (p) => `Copiar código: ${p.name}`,
  "readme.copied": "Código copiado",
  "readme.link": "Colocar no meu README",
  "share.button": "Compartilhar",
  "share.mine": "Esta é a minha página no Gitkut. Me deixa um recado!",
  "welcome.eyebrow": "Primeiros passos",
  "welcome.title": (p) => `Boas-vindas ao Gitkut, ${p.name}`,
  "welcome.intro":
    "Sua página já existe. Duas coisas rápidas deixam ela com a sua cara.",
  "welcome.mood": "Como você está hoje?",
  "welcome.skip": "Pular por agora",
  "welcome.save": "Salvar e continuar",
  "welcome.later": "Dá para mudar tudo isso depois em Editar perfil.",
  "welcome.ready": "Sua página está pronta",
  "welcome.ready.hint":
    "É assim que o seu link aparece quando você cola numa conversa. Mande para alguém e peça o primeiro recado.",
  "welcome.openPage": "Abrir minha página",
  "welcome.findFriends": "Encontrar quem eu conheço",
  "share.imageAlt": (p) => `Cartão de ${p.name} no Gitkut`,

  "profile.avatarAlt": (p) => `Foto de ${p.name}`,
  "profile.hackingOn": (p) => `Mexendo agora em: ${p.project}`,
  "profile.githubSince": (p) => `No GitHub desde ${p.year}`,
  "profile.githubSinceUnknown": "No GitHub faz tempo",
  "profile.mood": (p) => `Humor: ${p.mood}`,
  "profile.edit": "Editar perfil",
  "profile.copyLink": "Copiar link",
  "profile.linkCopied": "Link copiado",
  "profile.scrapbook": "Recados",

  "about.title": "Sobre mim",
  "about.edit": "Editar",
  "about.noBio": "Ainda sem bio pública. Os recados continuam abertos.",

  "repos.title": "Repositórios em destaque",
  "repos.pickedBy": (p) => `Escolha de ${p.name}`,
  "repos.recent": "Atualizados mais recentemente",
  "repos.edit": "Escolher",
  "repos.empty": "Nenhum repositório público importado ainda.",
  "repos.noDescription": "Sem descrição ainda. Repositório misterioso.",
  "repos.fork": "Fork",

  "stats.title": "Números do GitHub",
  "stats.eyebrow": "dados públicos do GitHub",
  "stats.followers": "Seguidores",
  "stats.following": "Seguindo",
  "stats.repos": "Repositórios",
  "stats.stars": "Estrelas",
  "stats.mainLanguage": "Linguagem principal",
  "stats.noLanguage": "Nenhuma ainda",

  "editProfile.title": "Editar seu perfil",
  "editProfile.back": "Voltar para a minha página",
  "editProfile.about": "Sobre você",
  "editProfile.displayName": "Nome",
  "editProfile.displayName.hint": "Deixe em branco para mostrar o nome do GitHub.",
  "editProfile.bio": "Sobre mim",
  "editProfile.bio.hint": "Deixe em branco para mostrar a bio do GitHub.",
  "editProfile.bio.useGitHub": "Usar a bio do GitHub",
  "editProfile.now": "Agora",
  "editProfile.mood": "Humor",
  "editProfile.mood.hint":
    "Escreva o seu ou escolha um. Deixe em branco para esconder.",
  "editProfile.mood.suggestions": "Sugestões de humor",
  "editProfile.mood.1": "Programando",
  "editProfile.mood.2": "Debugando com café",
  "editProfile.mood.3": "No embalo",
  "editProfile.mood.4": "Revisando PRs",
  "editProfile.mood.5": "Brigando com o CSS",
  "editProfile.mood.6": "De férias",
  "editProfile.hackingOn": "Mexendo agora em",
  "editProfile.hackingOn.hint":
    "Um projeto, uma linguagem, qualquer coisa. Deixe em branco para esconder.",
  "editProfile.repos": "Repositórios em destaque",
  "editProfile.repos.chosen": (p) => `${p.count} de ${p.max} escolhidos`,
  "editProfile.repos.none":
    "Nenhum escolhido: sua página mostra os atualizados mais recentemente.",
  "editProfile.repos.search": "Busque um dos seus repositórios públicos",
  "editProfile.repos.noResults": "Nenhum outro repositório público encontrado.",
  "editProfile.repos.full":
    "Você já escolheu o máximo. Remova um para adicionar outro.",
  "editProfile.repos.unavailable":
    "O GitHub não respondeu agora, então não dá para listar seus repositórios. Suas escolhas atuais continuam valendo.",
  "editProfile.repos.add": "Adicionar",
  "editProfile.repos.addNamed": (p) => `Adicionar ${p.name}`,
  "editProfile.repos.remove": "Remover",
  "editProfile.repos.removeNamed": (p) => `Remover ${p.name}`,
  "editProfile.repos.up": (p) => `Mover ${p.name} para cima`,
  "editProfile.repos.down": (p) => `Mover ${p.name} para baixo`,
  "editProfile.github": "Do GitHub",
  "editProfile.github.followers": (p) => `${p.count} seguidores`,
  "editProfile.github.body":
    "Estes dados vêm do GitHub. Mude por lá e eles são atualizados aqui também.",
  "editProfile.github.open": "Abrir configurações do GitHub",
  "editProfile.save": "Salvar alterações",
  "editProfile.saving": "Salvando...",
  "editProfile.cancel": "Cancelar",
  "editProfile.unsaved": "Há alterações não salvas",
  "editProfile.preview": "Prévia",
  "editProfile.preview.eyebrow": "como as visitas veem",
  "editProfile.error.signedOut": "Sua sessão terminou. Entre de novo para salvar.",
  "editProfile.error.github":
    "O GitHub não respondeu, então não deu para conferir os repositórios novos. Tente de novo daqui a pouco.",
  "editProfile.error.generic":
    "Não foi possível salvar as alterações. Tente de novo daqui a pouco.",
  "editProfile.loadError.title": "Não foi possível carregar seu perfil",

  "communities.title": "Comunidades",
  "communities.empty": "Ainda não participa de nenhuma comunidade.",
  "communities.members": (p) => `${p.count} membros`,

  "trophies.title": "Troféus",
  "trophies.eyebrow": "troféus do git",
  "trophies.empty": "Nenhum troféu ainda.",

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
  "scraps.replyHint":
    "Sua resposta vai para os recados da outra pessoa, que pode mostrá-la no GitHub.",
  "scraps.replySent": (p) => `Enviado para os recados de @${p.username}.`,
  "scraps.seeIt": "Ver lá",
  "scraps.delete": "Apagar",
  "scraps.deleteConfirm": "Apagar este recado?",
  "scraps.deleteYes": "Sim, apagar",
  "scraps.deleting": "Apagando...",
  "scraps.new": "novo",
  "scraps.readme.show": "Mostrar no README",
  "scraps.readme.hide": "Tirar do README",
  "scraps.readme.shown": "Está no cartão do seu README do GitHub.",
  "scraps.readme.getCode": "Pegar o código",
  "scraps.readme.full": "O cartão leva três recados. Tire um antes.",
  "scraps.readme.error": "Não deu para salvar. Tente de novo daqui a pouco.",
  "scraps.readme.note":
    "Recados são públicos, e quem recebe pode mostrar o seu no GitHub.",
  "scraps.error.rateLimited":
    "Você está mandando recados rápido demais. Espere um minuto e tente de novo.",
  "scraps.error.signedOut": "Sua sessão terminou. Entre de novo para escrever.",
  "scraps.error.notAllowed": "Você não pode escrever nesses recados.",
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
  "scrapbook.rules.readme":
    "Quem recebe pode mostrar um recado no próprio README do GitHub.",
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

  "block.action": "Bloquear",
  "block.confirm": (p) => `Bloquear ${p.name}?`,
  "block.explain":
    "A pessoa não pode escrever para você nem pedir amizade, e os recados dela somem da sua página. Ela não é avisada.",
  "block.yes": "Sim, bloquear",
  "block.no": "Cancelar",
  "block.blocked": "Você bloqueou esta pessoa",
  "block.undo": "Desbloquear",
  "block.cannotWrite": "Para escrever aqui, desbloqueie a pessoa primeiro.",
  "report.action": "Denunciar",
  "report.why": "O que há de errado com este recado?",
  "report.hint":
    "Você deixa de ver o recado, e nós vamos revisar. Ninguém fica sabendo que foi você.",
  "report.hint.own":
    "Ele sai da sua página, e nós vamos revisar. Ninguém fica sabendo que foi você.",
  "report.spam": "Propaganda",
  "report.abuse": "Ofensa ou ameaça",
  "report.other": "Outro motivo",
  "report.done": "Obrigado. O recado foi escondido e vai ser revisado.",
  "report.error": "Não deu para enviar a denúncia. Tente de novo daqui a pouco.",
  "account.title": "Conta e privacidade",
  "account.link": "Conta e privacidade: pessoas bloqueadas, excluir conta",
  "account.back": "Voltar para a edição",
  "account.reports": "Revisar recados denunciados",
  "account.blocked": "Pessoas bloqueadas",
  "account.blocked.none": "Você não bloqueou ninguém.",
  "account.blocked.error": "Não deu para carregar a lista agora.",
  "account.delete": "Excluir conta",
  "account.delete.what": "Acontece na hora e não dá para desfazer. São apagados:",
  "account.delete.page": "Sua página, suas amizades e os recados da sua página.",
  "account.delete.scraps": "Os recados que você escreveu na página de outras pessoas.",
  "account.delete.github": "Nada no GitHub: sua conta lá continua como está.",
  "account.delete.confirm": (p) =>
    `Para confirmar, digite seu nome de usuário: ${p.username}`,
  "account.delete.yes": "Excluir minha conta",
  "account.delete.working": "Excluindo...",
  "account.delete.error": "Não deu para excluir a conta. Tente de novo daqui a pouco.",
  "reports.title": "Recados denunciados",
  "reports.none": "Nada para revisar. Tudo tranquilo.",
  "reports.count": (p) => (p.count === 1 ? "1 denúncia" : `${p.count} denúncias`),
  "reports.where": (p) => `De ${p.name}, em gitkut.com/${p.slug}.`,
  "reports.remove": "Remover recado",
  "reports.keep": "Manter",
  "reports.deleted": "Já foi apagado da página.",
  "reports.close": "Encerrar",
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
  "friendship.error.notAllowed": "Você não pode fazer isso nesta página.",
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
