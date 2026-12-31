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
  "nav.signOutError": "We couldn't sign you out. Try again in a moment.",
  "nav.signInWithGitHub": "Sign in with GitHub",
  "nav.language": "Language",

  slogan: "Made for fun, not for addiction.",
  "footer.icons": "Icons:",

  "privacy.title": "Privacy",
  "privacy.lead":
    "Gitkut is a page made from what is already public on your GitHub, plus what you choose to write here. This is all it sees and keeps.",
  "privacy.hint":
    "We only see what is already public on your GitHub: no private code, no password, and nothing there is changed.",
  "privacy.hint.link": "How we treat your data",
  "privacy.github": "What Gitkut sees on GitHub",
  "privacy.github.reads":
    "Your public profile, with the links you show there, your public repositories, and who you follow and who follows you. We ask GitHub for no extra permission.",
  "privacy.github.never":
    "It cannot see private repositories, private code or your password, and it cannot change anything on your GitHub.",
  "privacy.github.token":
    "The key GitHub gives us when you sign in is used once, to learn who you are. It is not stored, and we ask GitHub to cancel it right after.",
  "privacy.keeps": "What Gitkut keeps",
  "privacy.keeps.github":
    "From GitHub: your account number, username, name, photo, bio, location, when the account was created, and how many repositories, followers and people followed you have.",
  "privacy.keeps.page":
    "From your page: name, bio, mood, links, featured repositories, language and settings.",
  "privacy.keeps.social":
    "What you do here: scraps and which one each reply answers, friendships and requests, compliments, testimonials, blocks and reports. Also whose request you ignored and whose testimonial you declined, so that asking again does not undo your answer.",
  "privacy.keeps.news":
    "The last thing you told your friends about a project: the text, the repository, its site and when. A new one erases it.",
  "privacy.keeps.erased":
    "A scrap you delete loses its text; who wrote to whom, and when, stays. A report keeps a copy of the reported text only until a moderator decides. After that, what stays of a testimonial is a code that cannot be read, so the same text is not reported twice.",
  "privacy.keeps.invites":
    "If someone invites you before you join: your GitHub number, username, name and photo, until you join or they cancel the invite.",
  "privacy.keeps.session":
    "When you signed in, so you stay signed in for up to 30 days. Cookies are only for signing in and for your language.",
  "privacy.who": "Who can see it",
  "privacy.who.everyone":
    "Everyone: your page, your friends list, the scraps, with their replies, the testimonials you accepted, and the average of the compliments you got. Scraps are not private messages.",
  "privacy.who.friends": "Your friends: the news you tell them about a project.",
  "privacy.who.you":
    "Only you, on the site: testimonials waiting for your answer, which whoever wrote them also sees, requests, invites, the people you blocked and the compliments you gave. Whoever gets a compliment is not told who gave it, but can guess when they have few friends here. Moderators see reported scraps and testimonials.",
  "privacy.who.admin":
    "Whoever runs Gitkut, today only Teles, has access to the database and so could read everything in it. That is why it keeps little.",
  "privacy.others": "Who else takes part",
  "privacy.others.cloudflare":
    "Cloudflare hosts the site and the database, and handles the internet address of visitors. We use that address to limit abuse and do not store it.",
  "privacy.others.github":
    "Photos and README pictures come from GitHub, which therefore sees the address of whoever opens a page.",
  "privacy.others.none":
    "Nobody else. No ads, no analytics, and no data is sold or handed over.",
  "privacy.leave": "Take it along, or leave",
  "privacy.leave.export":
    "You can download what Gitkut keeps about you in one file. It leaves out what other people did in silence, such as blocking you, and the text of what others wrote and you reported.",
  "privacy.leave.delete":
    "You can delete your account yourself. Your page, your friendships and the scraps and testimonials you wrote are deleted right away.",
  "privacy.leave.traces":
    "What stays: if someone blocked you, your GitHub account number, so the block keeps working; and reports you made, without your name. Database backups can take up to 30 days to expire.",
  "privacy.contact": "The code is open, so you can check all of this. Questions:",
  "privacy.updated": "Last changed on December 29, 2026.",
  "account.export": "Download my data",
  "account.export.what":
    "A file with your page, your scraps, your friendships and everything else Gitkut keeps about you.",
  "account.export.yes": "Download",
  "landing.title": "Your GitHub, but 2004.",
  "landing.lead":
    "Turn your GitHub into a retro profile with your mood, your favorite repos and a scrapbook. One link to share, and friends can leave you a scrap.",
  "landing.cta": "Create my page with GitHub",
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
  "share.invite.description": (p: { name: string }) =>
    `Sign in with GitHub and be ${p.name}'s friend right away. We only see what is already public.`,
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
  "repos.openSite": "Open site",
  "repos.openSiteOf": (p: { name: string }) => `Open site: ${p.name}`,

  "news.title": "News from friends",
  "news.profileTitle": "News",
  "news.edit": "Edit",
  "news.edit.save": "Save",
  "news.edit.hint":
    "Only the text changes. To tell about another project, delete this one.",
  "news.invite": "Launched something? Your friends will want to see it.",
  "news.tell": "Tell friends",
  "news.telling": "Telling...",
  "news.repo": "Which project?",
  "news.repo.choose": "Choose a repository",
  "news.repo.loading": "Loading your repositories...",
  "news.repo.none": "Your public repositories could not be found right now.",
  "news.repo.site": (p: { url: string }) => `With a button to open ${p.url}`,
  "news.repo.noSite":
    "It has no site on GitHub, so the news will only link to the repository.",
  "news.message": "What's new?",
  "news.message.placeholder": "It's out! Come and see...",
  "news.message.hint": "Only your friends see it. You can tell one a week.",
  "news.scrap": "Leave a scrap",
  "news.mine": "Only your friends see this.",
  "news.next": (p: { date: string }) => `You can tell another from ${p.date}.`,
  "news.deleteConfirm": "Delete this?",
  "news.report.why": "What is wrong with this news?",
  "news.report.hint":
    "You stop seeing it, and we review it. Nobody is told you reported it.",
  "news.reported": "Thank you. The news is hidden and will be reviewed.",
  "news.error.signedOut": "Your session has ended. Sign in again.",
  "news.error.tooSoon": "You already told your friends something this week.",
  "news.error.github": "GitHub did not answer. Try again in a moment.",
  "news.error.generic": "Your friends could not be told. Try again in a moment.",
  "news.error.edit": "The change could not be saved. Try again in a moment.",
  "news.error.delete": "It could not be deleted. Try again in a moment.",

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
  "links.title": "Around the web",
  "links.hint":
    "Your site, your blog, your profiles elsewhere. Any valid address works, and the best-known sites get an icon of their own.",
  "links.address": "Address",
  "links.invalid":
    "This does not look like the address of a site. Try something like dev.to/ana.",
  "links.suggestions": "Already on your GitHub profile:",
  "links.count": (p: { count: number; max: number }) => `${p.count} of ${p.max}`,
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
    "Your reply is posted on their scrapbook, and they can show it on their GitHub. On your own page, it also shows under their scrap.",
  "scraps.inReplyTo": (p: { name: string }) => `In reply to ${p.name}:`,
  "scraps.replied": (p: { name: string }) => `${p.name} replied`,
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

  "blog.title": "The Gitkut blog",
  "blog.lead":
    "What changed, why it changed and what comes next. No algorithm: newest first.",
  "blog.read": "Read the post",
  "blog.draft": "Draft",
  "blog.empty": "Nothing here yet.",
  "blog.error": "The blog could not be loaded. Try again in a moment.",
  "blog.missing": "There is no such post",
  "blog.missing.body": "It may have changed address. The blog has all the others.",
  "blog.about": "About the blog",
  "blog.about.body": "Where Gitkut tells its news, straight from who makes it.",
  "blog.subjects": "Subjects",
  "blog.subject.all": "Everything",
  "blog.subject.news": "What's new",
  "blog.subject.notices": "Announcements",
  "blog.subject.backstage": "Behind the scenes",
  "blog.follow": "Follow along",
  "blog.code": "Code on GitHub",
  "blog.breadcrumb": "Where you are",
  "blog.author": "Makes Gitkut",
  "blog.scrap": (p: { name: string }) => `Leave ${p.name} a scrap`,
  "blog.others": "Other posts",
  "blog.older": "Previous post",
  "blog.newer": "Next post",
  "home.blog": "From the blog:",
  "home.fortune": "Today's fortune:",
  "home.newScraps": (p: { count: number }) => `New scraps (${p.count})`,
  "home.latestScraps": "Latest scraps",
  "home.noScraps": "No scraps yet.",
  "home.noScraps.hint": "Share your page and ask a friend to leave the first one.",
  "home.viewAllScraps": "View all scraps",
  "home.yourPage": "Your page",
  "home.yourPage.hint": "This is the link to share. Anyone can open it.",
  "home.error.title": "We couldn't load your home",
  "page.error.title": "We couldn't load this page",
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
  "account.link": "Account and privacy: blocked people, your data, delete account",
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
  "reports.title": "Reports",
  "reports.none": "Nothing to review. All quiet.",
  "reports.count": (p: { count: number }) =>
    p.count === 1 ? "1 report" : `${p.count} reports`,
  "reports.where": (p: { name: string; slug: string }) =>
    `By ${p.name}, on gitkut.com/${p.slug}.`,
  "reports.whereNews": (p: { name: string; slug: string }) =>
    `By ${p.name} (gitkut.com/${p.slug}), in the news for friends.`,
  "reports.remove": "Remove",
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
  "friendship.loadError": (p: { name: string }) =>
    `We couldn't check if you and ${p.name} are friends`,

  "compliments.title": "What friends say",
  "compliments.leave": "Leave a compliment",
  "compliments.trusty.1": "trusty",
  "compliments.trusty.2": "very trusty",
  "compliments.trusty.3": "super trusty",
  "compliments.trusty.about": "I would approve the PR without reading it.",
  "compliments.cool.1": "cool",
  "compliments.cool.2": "very cool",
  "compliments.cool.3": "super cool",
  "compliments.cool.about": "Great to talk to.",
  "compliments.sexy.1": "sexy code",
  "compliments.sexy.2": "very sexy code",
  "compliments.sexy.3": "super sexy code",
  "compliments.sexy.about": "The compliment is for the code.",
  "compliments.hint": (p: { name: string }) =>
    `The page shows the average of what friends of ${p.name} say, never who said it. Click again to take it back.`,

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
  "friendsPage.sent": (p: { count: number }) => `Requests you sent (${p.count})`,
  "friendsPage.sent.hint":
    "They see your request when they open Gitkut, which sends no email.",
  "friendsPage.sent.since": (p: { date: string }) => `Sent on ${p.date}`,
  "friendsPage.sent.error": "The requests you sent could not be loaded right now.",
  "friendsPage.suggestions.allAsked":
    "Nobody new: you are already in touch with everyone from your GitHub who is here.",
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
  "friendsPage.invite.body": (p: { count: number }) =>
    p.count === 1
      ? "1 person you follow on GitHub is not on Gitkut yet."
      : `${p.count} people you follow on GitHub are not on Gitkut yet.`,
  "invite.title": "Invite a friend",
  "invite.body":
    "For someone with a GitHub account who is not on Gitkut yet. When they come in through your link, you are friends right away.",
  "invite.label": "Their GitHub username",
  "invite.submit": "Invite",
  "invite.sending": "Inviting...",
  "invite.ready": (p: { username: string }) => `The invite for @${p.username} is ready`,
  "invite.ready.hint":
    "Now send them this link. Gitkut does not write to anyone for you.",
  "invite.message": "I am on Gitkut and I saved you a place. Come be my friend there!",
  "invite.open": "Waiting for them",
  "invite.since": (p: { date: string }) => `Invited on ${p.date}`,
  "invite.cancel": "Cancel invite",
  "invite.alreadyHere": "This person is already on Gitkut.",
  "invite.alreadyHere.open": "Open their page",
  "invite.error.username": "Write a GitHub username, such as @octocat.",
  "invite.error.notFound": "There is nobody with that username on GitHub.",
  "invite.error.self": "That is you! Invite someone else.",
  "invite.error.full": "You have too many open invites. Cancel one first.",
  "invite.error.blocked": "You blocked this person. Unblock them to invite them.",
  "invite.error.rateLimited":
    "That is a lot of invites for one day. Try again tomorrow.",
  "invite.error.signedOut": "Your session has ended. Sign in again.",
  "invite.error.generic": "That did not work. Try again in a moment.",
  "invitePage.title": (p: { name: string }) => `${p.name} invited you to Gitkut`,
  "invitePage.accept": "Accept with GitHub",
  "invitePage.hint": (p: { name: string }) =>
    `If ${p.name} invited your GitHub account, you become friends as soon as you sign in.`,
  "invitePage.see": (p: { name: string }) => `See ${p.name}'s page first`,
  "invitePage.own": "This is your invite link",
  "invitePage.own.body":
    "Send it to the people you invited. For them, it opens with your name and your picture.",
  "invitePage.own.back": "Back to my friends",
  "invitePage.notFound": "Whoever invited you no longer has a page at this address.",
  "readmeCard.title": "My README",
  "readmeCard.open": "See on GitHub",
  "readmeCard.more": "Show more",
  "readmeCard.less": "Show less",
  "readmeCard.truncated": "It goes on. The rest is on GitHub.",
  "readmeInvite.title": "Your page can have a README",
  "readmeInvite.body":
    "You write it on GitHub and it shows right here: pictures, lists, links, whatever you like.",
  "readmeInvite.how": "See how, with an example",
  "readmeInvite.step.create":
    "Create the public repository .gitkut and turn on the option to add a README.",
  "readmeInvite.step.paste": "Paste this example in README.md and make it yours.",
  "readmeInvite.example": `### Welcome to my Gitkut! 🌈

**Right now:** tell what you are working on

**Communities I would join on Orkut:**

- I hate waking up early
- It works on my machine
- I open 40 tabs and close none

Passing by? **Leave me a scrap!**
`,
  "readmeInvite.copy": "Copy the example",
  "readmeInvite.copied": "Example copied",
  "readmeInvite.onlyYou": "Only you see this suggestion.",
  "readmeSetup.title": "A README on your page",
  "readmeSetup.body":
    "Create a public repository named .gitkut with a README.md in it. It shows on your page, below your bio, with pictures, lists and links.",
  "readmeSetup.show": "Show the README of my .gitkut repository",
  "readmeSetup.off": "It is off. Gitkut does not look for this README or show it.",
  "readmeSetup.error": "The change was not saved. Try again.",
  "readmeSetup.exists": "The README of your .gitkut repository is on your page.",
  "readmeSetup.delay": "Changes on GitHub take up to 10 minutes to show here.",
  "readmeSetup.create": "Create it on GitHub",
  "readmeSetup.edit": "Edit it on GitHub",
  "welcome.newFriend": (p: { username: string }) =>
    `You and @${p.username} are friends now`,
  "friendsPage.how.title": "How friends work",
  "friendsPage.how.both": "A friendship needs a yes from both sides.",
  "friendsPage.how.silent": "Ignoring a request or removing a friend is silent.",
  "friendsPage.how.public": "Friends lists are public, A to Z. Nothing is ranked.",

  "testimonials.title": "Testimonials",
  "testimonials.of": (p: { name: string }) => `Testimonials about ${p.name}`,
  "testimonials.yours": "Your testimonials",
  "testimonials.write": "Write a testimonial",
  "testimonials.manage": "See and answer",
  "testimonials.empty": "No testimonials yet. Good ones take time.",
  "testimonials.empty.owner":
    "Your friends can write one from your page. It only shows after you accept it.",
  "testimonials.loadError": "The testimonials could not be loaded right now.",
  "testimonials.readAll": "Read it all",
  "testimonials.waiting": (p: { count: number }) => `Waiting for you (${p.count})`,
  "testimonials.waiting.private": "Only you and whoever wrote it can read it here.",
  "testimonials.waiting.none": "Nothing is waiting for you.",
  "testimonials.shown": (p: { count: number }) => `On your page (${p.count})`,
  "testimonials.written": (p: { count: number }) => `You wrote (${p.count})`,
  "testimonials.written.none":
    "You have not written any yet. Open a friend's page to start.",
  "testimonials.about": (p: { name: string }) => `About ${p.name}`,
  "testimonials.status.waiting": (p: { name: string }) => `Waiting for ${p.name}`,
  "testimonials.status.shown": (p: { name: string }) => `On ${p.name}'s page`,
  "testimonials.accept": "Accept",
  "testimonials.accept.confirm":
    "Everyone will be able to read this on your page. Is it not a secret?",
  "testimonials.accept.yes": "Yes, show it",
  "testimonials.decline": "Decline",
  "testimonials.decline.confirm": "Decline it? Whoever wrote it is not told.",
  "testimonials.takeOff": "Take off my page",
  "testimonials.takeOff.confirm": "Take it off your page?",
  "testimonials.edit": "Edit",
  "testimonials.delete.confirm": "Delete this testimonial?",
  "testimonials.report.why": "What is wrong with this testimonial?",
  "testimonials.report.hint":
    "You stop seeing it, and we review it. Nobody is told you reported it.",
  "testimonials.reported": "Thank you. The testimonial is hidden and will be reviewed.",
  "testimonial.title": (p: { name: string }) => `A testimonial for ${p.name}`,
  "testimonial.start": "How do you want to write it?",
  "testimonial.start.own": "In my own way",
  "testimonial.start.own.hint": "An empty box, all yours. No format to follow.",
  "testimonial.start.help": "With a little help",
  "testimonial.start.help.hint":
    "Five quick questions to bring back memories. The words are still yours.",
  "testimonial.start.switch": "You can change your mind at any time and lose nothing.",
  "testimonial.yours": "Your testimonial",
  "testimonial.placeholder": (p: { name: string }) =>
    `What would you like people to know about ${p.name}?`,
  "testimonial.draft.empty": "Your answers show up here, as you write them.",
  "testimonial.toHelp": "I could use a little help",
  "testimonial.toOwn": "I know what to say, let me just write",
  "testimonial.step": (p: { page: number; pages: number }) =>
    `Question ${p.page} of ${p.pages}`,
  "testimonial.back": "Back",
  "testimonial.skip": "Skip",
  "testimonial.next": "Next",
  "testimonial.finish": "See how it looks",
  "testimonial.opener.label": "If you want a way to start:",
  "testimonial.opener.none": "My own start",
  "testimonial.answer": "Your answer",
  "testimonial.place": (p: { name: string }) => `Where do you know ${p.name} from?`,
  "testimonial.place.work": "Work",
  "testimonial.place.code": "Open source",
  "testimonial.place.study": "School or university",
  "testimonial.place.life": "Life",
  "testimonial.met": "How did you two meet?",
  "testimonial.trait": (p: { name: string }) => `Which one is most like ${p.name}?`,
  "testimonial.trait.friday": "Fixes it on a Friday night",
  "testimonial.trait.explains": "Explains without making you feel dumb",
  "testimonial.trait.bug": "Finds the bug nobody saw",
  "testimonial.trait.meeting": "Makes the meeting funnier",
  "testimonial.trait.review": "Reviews your code with patience",
  "testimonial.trait.docs": "Writes the docs nobody writes",
  "testimonial.trait.answers": "Answers the question from three years ago",
  "testimonial.trait.alive": "Keeps the project alive",
  "testimonial.trait.notes": "Shares the notes before the exam",
  "testimonial.trait.group": "Carries the group project",
  "testimonial.trait.deadline": "Finishes one minute before the deadline",
  "testimonial.trait.laugh": "Makes everybody laugh",
  "testimonial.trait.listens": "Always has time to listen",
  "testimonial.trait.late": "Arrives late, with the best story",
  "testimonial.trait.food": "Knows where to eat",
  "testimonial.trait.other": "None of these",
  "testimonial.story": "Tell us about one time that happened",
  "testimonial.story.any": "Tell a story only you can tell",
  "testimonial.story.hint": "A small story says more than a big compliment.",
  "testimonial.last": "How do you want to finish?",
  "testimonial.memory": "To jog your memory",
  "testimonial.memory.since": (p: { date: string }) =>
    `Friends on Gitkut since ${p.date}.`,
  "testimonial.memory.scrap": (p: { name: string }) =>
    `The last scrap, from ${p.name}:`,
  "testimonial.opener.met": (p: { name: string }) => `I met ${p.name} when`,
  "testimonial.opener.firstTime": (p: { name: string }) =>
    `The first time I talked to ${p.name},`,
  "testimonial.opener.neverForget": (p: { name: string }) =>
    `I will never forget the day ${p.name}`,
  "testimonial.opener.stuck": (p: { name: string }) =>
    `Nobody knew what to do, and ${p.name}`,
  "testimonial.opener.workWith": (p: { name: string }) =>
    `If you ever get to work with ${p.name},`,
  "testimonial.opener.everybody": (p: { name: string }) =>
    `Everybody should have someone like ${p.name},`,
  "testimonial.opener.thanks": (p: { name: string }) => `Thank you, ${p.name}, for`,
  "testimonial.cliche": (p: { label: string }) =>
    `"${p.label}" how? One example says it better.`,
  "testimonial.cliche.ignore": "Leave it",
  "testimonial.preview": "How it will look",
  "testimonial.reads": (p: { name: string }) =>
    `${p.name} reads it first. It only shows on the page after a yes.`,
  "testimonial.rewrites": (p: { name: string }) =>
    `This one is on ${p.name}'s page. If you change it, it leaves the page until ${p.name} accepts it again.`,
  "testimonial.shy": "Feeling shy? People enjoy these more than the writer expects.",
  "testimonial.send": (p: { name: string }) => `Send to ${p.name}`,
  "testimonial.sending": "Sending...",
  "testimonial.copy": "Copy text",
  "testimonial.copied": "Copied",
  "testimonial.copy.hint":
    "To use it on LinkedIn too, paste it in a recommendation there.",
  "testimonial.sent": (p: { name: string }) => `Sent! Now it is up to ${p.name}.`,
  "testimonial.sent.hint":
    "It shows on the page after it is accepted. You can edit or delete it at any time.",
  "testimonial.sent.back": (p: { name: string }) => `Back to ${p.name}'s page`,
  "testimonial.friendsOnly": (p: { name: string }) =>
    `Only friends of ${p.name} can write a testimonial`,
  "testimonial.friendsOnly.hint": "Once you are friends, you can write one.",
  "testimonial.signIn": "Sign in to write a testimonial",
  "testimonial.error.signedOut":
    "Your session has ended. Copy your text, sign in again and paste it here.",
  "testimonial.error.friendsOnly": "Only friends can write testimonials.",
  "testimonial.error.changed":
    "The text has changed. Read the new one before you accept it.",
  "testimonial.error.generic": "That did not work. Try again in a moment.",
  "home.testimonials": (p: { count: number }) =>
    p.count === 1
      ? "1 testimonial is waiting for you."
      : `${p.count} testimonials are waiting for you.`,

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

  "errorPage.broken": "Something broke on our side, not yours.",
  "errorPage.broken.body": "Give it a moment and try again.",
  "errorPage.missing": "No donuts here.",
  "errorPage.missing.body":
    "This page does not exist, or someone ate it before you got here.",
  "errorPage.home": "Go to the home page",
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
  "nav.signOutError": "Não deu para sair. Tente de novo daqui a pouco.",
  "nav.signInWithGitHub": "Entrar com o GitHub",
  "nav.language": "Idioma",

  slogan: "Feito para divertir, não para viciar.",
  "footer.icons": "Ícones:",

  "privacy.title": "Privacidade",
  "privacy.lead":
    "O Gitkut é uma página feita com o que já é público no seu GitHub, mais o que você escolhe escrever aqui. Isto é tudo o que ele vê e guarda.",
  "privacy.hint":
    "Só vemos o que já é público no seu GitHub: nada de código privado nem senha, e nada muda por lá.",
  "privacy.hint.link": "Como cuidamos dos seus dados",
  "privacy.github": "O que o Gitkut vê no GitHub",
  "privacy.github.reads":
    "Seu perfil público, com os links que você mostra lá, seus repositórios públicos, quem você segue e quem segue você. Não pedimos nenhuma permissão extra ao GitHub.",
  "privacy.github.never":
    "Ele não vê repositórios privados, código privado nem sua senha, e não consegue mudar nada no seu GitHub.",
  "privacy.github.token":
    "A chave que o GitHub nos dá no login é usada uma vez, para saber quem você é. Ela não é guardada, e pedimos ao GitHub que a cancele logo em seguida.",
  "privacy.keeps": "O que o Gitkut guarda",
  "privacy.keeps.github":
    "Do GitHub: número da conta, usuário, nome, foto, bio, localização, data de criação da conta e quantos repositórios, seguidores e pessoas seguidas você tem.",
  "privacy.keeps.page":
    "Da sua página: nome, bio, humor, links, repositórios em destaque, idioma e configurações.",
  "privacy.keeps.social":
    "O que você faz aqui: recados e a qual deles cada resposta se refere, amizades e pedidos, elogios, depoimentos, bloqueios e denúncias. Também de quem você ignorou o pedido e de quem recusou o depoimento, para que pedir de novo não desfaça a sua resposta.",
  "privacy.keeps.news":
    "A última novidade que você contou aos amigos: o texto, o repositório, o site dele e quando. Uma nova apaga a anterior.",
  "privacy.keeps.erased":
    "Um recado que você apaga perde o texto; fica quem escreveu para quem, e quando. Uma denúncia guarda uma cópia do texto denunciado só até um moderador decidir. Depois disso, o que fica de um depoimento é um código que não dá para ler, para o mesmo texto não ser denunciado duas vezes.",
  "privacy.keeps.invites":
    "Se alguém convidar você antes de você entrar: seu número, usuário, nome e foto do GitHub, até você entrar ou a pessoa cancelar o convite.",
  "privacy.keeps.session":
    "Quando você entrou, para manter o login por até 30 dias. Os cookies servem só para o login e para o idioma.",
  "privacy.who": "Quem pode ver",
  "privacy.who.everyone":
    "Todo mundo: sua página, sua lista de amigos, os recados, com as respostas, os depoimentos que você aceitou e a média dos elogios que você recebeu. Recado não é mensagem privada.",
  "privacy.who.friends": "Seus amigos: a novidade que você conta sobre um projeto.",
  "privacy.who.you":
    "Só você, no site: depoimentos esperando sua resposta, que quem escreveu também vê, pedidos, convites, as pessoas que você bloqueou e os elogios que você deu. Quem recebe um elogio não fica sabendo de quem veio, mas pode adivinhar quando tem poucos amigos aqui. Moderadores veem os recados e depoimentos denunciados.",
  "privacy.who.admin":
    "Quem administra o Gitkut, hoje só Teles, tem acesso ao banco de dados e poderia ler tudo o que está nele. Por isso guardamos pouco.",
  "privacy.others": "Quem mais participa",
  "privacy.others.cloudflare":
    "A Cloudflare hospeda o site e o banco de dados e recebe o endereço de internet de quem visita. Usamos esse endereço para limitar abusos e não o guardamos.",
  "privacy.others.github":
    "As fotos e as imagens de README vêm do GitHub, que por isso vê o endereço de quem abre uma página.",
  "privacy.others.none":
    "Mais ninguém. Sem anúncios, sem ferramentas de análise, e nenhum dado é vendido ou repassado.",
  "privacy.leave": "Levar seus dados ou sair",
  "privacy.leave.export":
    "Você pode baixar num arquivo o que o Gitkut guarda sobre você. Ficam de fora o que outras pessoas fizeram em silêncio, como bloquear você, e o texto do que outros escreveram e você denunciou.",
  "privacy.leave.delete":
    "Você mesmo pode excluir sua conta. Sua página, suas amizades e os recados e depoimentos que você escreveu são apagados na hora.",
  "privacy.leave.traces":
    "O que fica: se alguém bloqueou você, o número da sua conta do GitHub, para o bloqueio continuar valendo; e as denúncias que você fez, sem o seu nome. As cópias de segurança do banco podem levar até 30 dias para expirar.",
  "privacy.contact": "O código é aberto, então dá para conferir tudo isto. Dúvidas:",
  "privacy.updated": "Última mudança em 29 de dezembro de 2026.",
  "account.export": "Baixar meus dados",
  "account.export.what":
    "Um arquivo com sua página, seus recados, suas amizades e tudo mais que o Gitkut guarda sobre você.",
  "account.export.yes": "Baixar",
  "landing.title": "Seu GitHub, mas em 2004.",
  "landing.lead":
    "Transforme seu GitHub num perfil retrô com seu humor, seus repositórios favoritos e seus recados. É um link para compartilhar, e quem é seu amigo pode deixar um recado.",
  "landing.cta": "Criar minha página com o GitHub",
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
  "share.invite.description": (p) =>
    `Entre com o GitHub e já faça parte dos amigos de ${p.name}. Só vemos o que já é público.`,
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
  "repos.openSite": "Abrir o site",
  "repos.openSiteOf": (p) => `Abrir o site: ${p.name}`,

  "news.title": "Novidades dos amigos",
  "news.profileTitle": "Novidade",
  "news.edit": "Editar",
  "news.edit.save": "Salvar",
  "news.edit.hint":
    "Só o texto muda. Para contar sobre outro projeto, apague esta novidade.",
  "news.invite": "Lançou alguma coisa? Seus amigos vão querer ver.",
  "news.tell": "Contar para os amigos",
  "news.telling": "Contando...",
  "news.repo": "Qual projeto?",
  "news.repo.choose": "Escolha um repositório",
  "news.repo.loading": "Carregando seus repositórios...",
  "news.repo.none": "Não deu para achar seus repositórios públicos agora.",
  "news.repo.site": (p) => `Com um botão para abrir ${p.url}`,
  "news.repo.noSite":
    "Ele não tem site no GitHub, então a novidade só leva ao repositório.",
  "news.message": "O que tem de novo?",
  "news.message.placeholder": "Saiu do forno! Vem ver...",
  "news.message.hint": "Só seus amigos veem. Dá para contar uma por semana.",
  "news.scrap": "Deixar um recado",
  "news.mine": "Só seus amigos veem isto.",
  "news.next": (p) => `Você pode contar outra a partir de ${p.date}.`,
  "news.deleteConfirm": "Apagar esta novidade?",
  "news.report.why": "O que há de errado com esta novidade?",
  "news.report.hint":
    "Você deixa de ver, e nós vamos revisar. Ninguém fica sabendo que foi você.",
  "news.reported": "Obrigado. A novidade foi escondida e vai ser revisada.",
  "news.error.signedOut": "Sua sessão terminou. Entre de novo.",
  "news.error.tooSoon": "Você já contou uma novidade para os amigos nesta semana.",
  "news.error.github": "O GitHub não respondeu. Tente de novo daqui a pouco.",
  "news.error.generic": "Não deu para contar aos amigos. Tente de novo daqui a pouco.",
  "news.error.edit": "Não deu para salvar a mudança. Tente de novo daqui a pouco.",
  "news.error.delete": "Não deu para apagar. Tente de novo daqui a pouco.",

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
  "links.title": "Pela web",
  "links.hint":
    "Seu site, seu blog, seus perfis por aí. Vale qualquer endereço válido, e os sites mais conhecidos ganham um ícone próprio.",
  "links.address": "Endereço",
  "links.invalid": "Isto não parece o endereço de um site. Tente algo como dev.to/ana.",
  "links.suggestions": "Já estão no seu perfil do GitHub:",
  "links.count": (p) => `${p.count} de ${p.max}`,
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
    "Sua resposta vai para os recados da outra pessoa, que pode mostrá-la no GitHub. Na sua própria página, ela também aparece abaixo do recado.",
  "scraps.inReplyTo": (p) => `Em resposta a ${p.name}:`,
  "scraps.replied": (p) => `${p.name} respondeu`,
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

  "blog.title": "Blog do Gitkut",
  "blog.lead":
    "O que mudou, por que mudou e o que vem por aí. Sem algoritmo: do mais novo para o mais antigo.",
  "blog.read": "Ler o post",
  "blog.draft": "Rascunho",
  "blog.empty": "Nada por aqui ainda.",
  "blog.error": "Não deu para carregar o blog. Tente de novo daqui a pouco.",
  "blog.missing": "Esse post não existe",
  "blog.missing.body":
    "Ele pode ter mudado de endereço. No blog estão todos os outros.",
  "blog.about": "Sobre o blog",
  "blog.about.body": "O espaço oficial do Gitkut, direto de quem faz.",
  "blog.subjects": "Assuntos",
  "blog.subject.all": "Tudo",
  "blog.subject.news": "Novidades",
  "blog.subject.notices": "Comunicados",
  "blog.subject.backstage": "Bastidores",
  "blog.follow": "Acompanhe",
  "blog.code": "Código no GitHub",
  "blog.breadcrumb": "Onde você está",
  "blog.author": "Faz o Gitkut",
  "blog.scrap": (p) => `Deixe um recado para ${p.name}`,
  "blog.others": "Outros posts",
  "blog.older": "Post anterior",
  "blog.newer": "Próximo post",
  "home.blog": "No blog:",
  "home.fortune": "Sorte de hoje:",
  "home.newScraps": (p) => `Recados novos (${p.count})`,
  "home.latestScraps": "Últimos recados",
  "home.noScraps": "Nenhum recado ainda.",
  "home.noScraps.hint": "Mostre sua página para alguém e peça o primeiro.",
  "home.viewAllScraps": "Ver todos os recados",
  "home.yourPage": "Sua página",
  "home.yourPage.hint": "Este é o link para compartilhar. Qualquer pessoa pode abrir.",
  "home.error.title": "Não deu para carregar o seu início",
  "page.error.title": "Não deu para carregar esta página",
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
  "account.link": "Conta e privacidade: pessoas bloqueadas, seus dados, excluir conta",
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
  "reports.title": "Denúncias",
  "reports.none": "Nada para revisar. Tudo tranquilo.",
  "reports.count": (p) => (p.count === 1 ? "1 denúncia" : `${p.count} denúncias`),
  "reports.where": (p) => `De ${p.name}, em gitkut.com/${p.slug}.`,
  "reports.whereNews": (p) =>
    `De ${p.name} (gitkut.com/${p.slug}), nas novidades para os amigos.`,
  "reports.remove": "Remover",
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
  "friendship.loadError": (p) => `Não deu para ver se você e ${p.name} são amigos`,

  "compliments.title": "O que os amigos dizem",
  "compliments.leave": "Deixe um elogio",
  "compliments.trusty.1": "confiável",
  "compliments.trusty.2": "muito confiável",
  "compliments.trusty.3": "super confiável",
  "compliments.trusty.about": "Eu aprovaria o PR sem ler.",
  "compliments.cool.1": "legal",
  "compliments.cool.2": "muito legal",
  "compliments.cool.3": "super legal",
  "compliments.cool.about": "Ótima companhia para conversar.",
  "compliments.sexy.1": "código sexy",
  "compliments.sexy.2": "código muito sexy",
  "compliments.sexy.3": "código super sexy",
  "compliments.sexy.about": "O elogio é para o código.",
  "compliments.hint": (p) =>
    `A página mostra a média do que os amigos de ${p.name} dizem, nunca quem disse. Clique de novo para tirar.`,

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
  "friendsPage.sent": (p) => `Pedidos enviados (${p.count})`,
  "friendsPage.sent.hint":
    "A pessoa vê o pedido quando abre o Gitkut, que não manda e-mail.",
  "friendsPage.sent.since": (p) => `Enviado em ${p.date}`,
  "friendsPage.sent.error": "Não deu para carregar os pedidos que você enviou.",
  "friendsPage.suggestions.allAsked":
    "Ninguém novo: você já está em contato com todo mundo do seu GitHub que está aqui.",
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
  "friendsPage.invite.body": (p) =>
    p.count === 1
      ? "1 pessoa que você segue no GitHub ainda não está no Gitkut."
      : `${p.count} pessoas que você segue no GitHub ainda não estão no Gitkut.`,
  "invite.title": "Convide um amigo",
  "invite.body":
    "Para quem tem conta no GitHub e ainda não está no Gitkut. Quando a pessoa entrar pelo seu link, vocês já viram amigos.",
  "invite.label": "Usuário da pessoa no GitHub",
  "invite.submit": "Convidar",
  "invite.sending": "Convidando...",
  "invite.ready": (p) => `O convite para @${p.username} está pronto`,
  "invite.ready.hint":
    "Agora mande este link para a pessoa. O Gitkut não escreve para ninguém por você.",
  "invite.message":
    "Estou no Gitkut e guardei um lugar para você. Vem ser meu amigo lá!",
  "invite.open": "Esperando a pessoa entrar",
  "invite.since": (p) => `Convite de ${p.date}`,
  "invite.cancel": "Cancelar convite",
  "invite.alreadyHere": "Essa pessoa já está no Gitkut.",
  "invite.alreadyHere.open": "Abrir a página dela",
  "invite.error.username": "Escreva um usuário do GitHub, como @octocat.",
  "invite.error.notFound": "Não existe ninguém com esse usuário no GitHub.",
  "invite.error.self": "Essa pessoa é você! Convide outra.",
  "invite.error.full": "Você tem convites demais em aberto. Cancele um antes.",
  "invite.error.blocked": "Você bloqueou essa pessoa. Desbloqueie para convidar.",
  "invite.error.rateLimited": "Foram muitos convites para um dia só. Tente amanhã.",
  "invite.error.signedOut": "Sua sessão terminou. Entre de novo.",
  "invite.error.generic": "Não deu certo. Tente de novo daqui a pouco.",
  "invitePage.title": (p) => `${p.name} te convidou para o Gitkut`,
  "invitePage.accept": "Aceitar com o GitHub",
  "invitePage.hint": (p) =>
    `Se ${p.name} convidou a sua conta do GitHub, vocês viram amigos assim que você entrar.`,
  "invitePage.see": (p) => `Ver a página de ${p.name} antes`,
  "invitePage.own": "Este é o seu link de convite",
  "invitePage.own.body":
    "Mande para quem você convidou. Para essas pessoas, ele abre com o seu nome e a sua foto.",
  "invitePage.own.back": "Voltar para meus amigos",
  "invitePage.notFound": "Quem te convidou não tem mais uma página neste endereço.",
  "readmeCard.title": "Meu README",
  "readmeCard.open": "Ver no GitHub",
  "readmeCard.more": "Ver mais",
  "readmeCard.less": "Ver menos",
  "readmeCard.truncated": "Ele continua. O resto está no GitHub.",
  "readmeInvite.title": "Sua página pode ter um README",
  "readmeInvite.body":
    "Você escreve no GitHub e ele aparece bem aqui: imagens, listas, links, o que quiser.",
  "readmeInvite.how": "Ver como, com um exemplo",
  "readmeInvite.step.create":
    "Crie o repositório público .gitkut e ligue a opção de adicionar um README.",
  "readmeInvite.step.paste": "Cole este exemplo no README.md e deixe com a sua cara.",
  "readmeInvite.example": `### Bem-vindo ao meu Gitkut! 🌈

**Agora:** conte no que você está mexendo

**Comunidades que eu teria no Orkut:**

- Eu odeio acordar cedo
- Funciona na minha máquina
- Eu abro 40 abas e não fecho nenhuma

Passou por aqui? **Deixa um recado!**
`,
  "readmeInvite.copy": "Copiar o exemplo",
  "readmeInvite.copied": "Exemplo copiado",
  "readmeInvite.onlyYou": "Só você vê esta sugestão.",
  "readmeSetup.title": "Um README na sua página",
  "readmeSetup.body":
    "Crie um repositório público chamado .gitkut com um README.md. Ele aparece na sua página, abaixo da bio, com imagens, listas e links.",
  "readmeSetup.show": "Mostrar o README do meu repositório .gitkut",
  "readmeSetup.off": "Está desligado. O Gitkut não busca nem mostra esse README.",
  "readmeSetup.error": "A mudança não foi salva. Tente de novo.",
  "readmeSetup.exists": "O README do seu repositório .gitkut está na sua página.",
  "readmeSetup.delay":
    "O que você muda no GitHub leva até 10 minutos para aparecer aqui.",
  "readmeSetup.create": "Criar no GitHub",
  "readmeSetup.edit": "Editar no GitHub",
  "welcome.newFriend": (p) => `Você e @${p.username} agora são amigos`,
  "friendsPage.how.title": "Como funciona",
  "friendsPage.how.both": "Uma amizade precisa do sim dos dois lados.",
  "friendsPage.how.silent": "Ignorar um pedido ou desfazer uma amizade é silencioso.",
  "friendsPage.how.public":
    "As listas de amigos são públicas, de A a Z. Nada é ranqueado.",

  "testimonials.title": "Depoimentos",
  "testimonials.of": (p) => `Depoimentos sobre ${p.name}`,
  "testimonials.yours": "Seus depoimentos",
  "testimonials.write": "Escrever um depoimento",
  "testimonials.manage": "Ver e responder",
  "testimonials.empty": "Nenhum depoimento ainda. Os bons levam tempo.",
  "testimonials.empty.owner":
    "Seus amigos podem escrever na sua página. Só aparece depois que você aceita.",
  "testimonials.loadError": "Não deu para carregar os depoimentos agora.",
  "testimonials.readAll": "Ler tudo",
  "testimonials.waiting": (p) => `Esperando você (${p.count})`,
  "testimonials.waiting.private": "Só você e quem escreveu podem ler aqui.",
  "testimonials.waiting.none": "Nada esperando você.",
  "testimonials.shown": (p) => `Na sua página (${p.count})`,
  "testimonials.written": (p) => `Você escreveu (${p.count})`,
  "testimonials.written.none":
    "Você ainda não escreveu nenhum. Abra a página de um amigo para começar.",
  "testimonials.about": (p) => `Sobre ${p.name}`,
  "testimonials.status.waiting": (p) => `Esperando ${p.name}`,
  "testimonials.status.shown": (p) => `Na página de ${p.name}`,
  "testimonials.accept": "Aceitar",
  "testimonials.accept.confirm":
    "Todo mundo vai poder ler isto na sua página. Não é segredo?",
  "testimonials.accept.yes": "Pode mostrar",
  "testimonials.decline": "Recusar",
  "testimonials.decline.confirm": "Recusar? Quem escreveu não fica sabendo.",
  "testimonials.takeOff": "Tirar da minha página",
  "testimonials.takeOff.confirm": "Tirar da sua página?",
  "testimonials.edit": "Editar",
  "testimonials.delete.confirm": "Apagar este depoimento?",
  "testimonials.report.why": "O que há de errado com este depoimento?",
  "testimonials.report.hint":
    "Você deixa de ver, e nós vamos revisar. Ninguém fica sabendo que foi você.",
  "testimonials.reported": "Obrigado. O depoimento foi escondido e vai ser revisado.",
  "testimonial.title": (p) => `Um depoimento para ${p.name}`,
  "testimonial.start": "Como você quer escrever?",
  "testimonial.start.own": "Do meu jeito",
  "testimonial.start.own.hint": "Uma caixa em branco, só sua. Sem formato para seguir.",
  "testimonial.start.help": "Com uma ajudinha",
  "testimonial.start.help.hint":
    "Cinco perguntas rápidas para puxar pela memória. As palavras continuam suas.",
  "testimonial.start.switch":
    "Dá para mudar de ideia a qualquer momento, sem perder nada.",
  "testimonial.yours": "Seu depoimento",
  "testimonial.placeholder": (p) => `O que você quer que saibam sobre ${p.name}?`,
  "testimonial.draft.empty":
    "Suas respostas aparecem aqui, do jeito que você escrever.",
  "testimonial.toHelp": "Quero uma ajudinha",
  "testimonial.toOwn": "Já sei o que dizer, quero só escrever",
  "testimonial.step": (p) => `Pergunta ${p.page} de ${p.pages}`,
  "testimonial.back": "Voltar",
  "testimonial.skip": "Pular",
  "testimonial.next": "Próxima",
  "testimonial.finish": "Ver como ficou",
  "testimonial.opener.label": "Se quiser um começo:",
  "testimonial.opener.none": "Começar do meu jeito",
  "testimonial.answer": "Sua resposta",
  "testimonial.place": (p) => `De onde você conhece ${p.name}?`,
  "testimonial.place.work": "Trabalho",
  "testimonial.place.code": "Open source, código aberto",
  "testimonial.place.study": "Escola ou faculdade",
  "testimonial.place.life": "Da vida",
  "testimonial.met": "Como vocês se conheceram?",
  "testimonial.trait": (p) => `Qual destas é a cara de ${p.name}?`,
  "testimonial.trait.friday": "Resolve na sexta à noite",
  "testimonial.trait.explains": "Explica sem fazer você se sentir burro",
  "testimonial.trait.bug": "Acha o bug que ninguém viu",
  "testimonial.trait.meeting": "Deixa a reunião mais engraçada",
  "testimonial.trait.review": "Revisa seu código com paciência",
  "testimonial.trait.docs": "Escreve a documentação que ninguém escreve",
  "testimonial.trait.answers": "Responde a pergunta de três anos atrás",
  "testimonial.trait.alive": "Mantém o projeto vivo",
  "testimonial.trait.notes": "Passa o resumo antes da prova",
  "testimonial.trait.group": "Carrega o trabalho em grupo",
  "testimonial.trait.deadline": "Entrega um minuto antes do prazo",
  "testimonial.trait.laugh": "Faz todo mundo rir",
  "testimonial.trait.listens": "Sempre tem tempo para ouvir",
  "testimonial.trait.late": "Chega depois, com a melhor história",
  "testimonial.trait.food": "Sabe onde comer bem",
  "testimonial.trait.other": "Nenhuma destas",
  "testimonial.story": "Conte uma vez em que isso aconteceu",
  "testimonial.story.any": "Conte uma história que só você conta",
  "testimonial.story.hint": "Uma história pequena diz mais do que um elogio grande.",
  "testimonial.last": "Como você quer terminar?",
  "testimonial.memory": "Para puxar pela memória",
  "testimonial.memory.since": (p) => `Vocês são amigos no Gitkut desde ${p.date}.`,
  "testimonial.memory.scrap": (p) => `O último recado, de ${p.name}:`,
  "testimonial.opener.met": (p) => `Conheci ${p.name} quando`,
  "testimonial.opener.firstTime": (p) => `Na primeira vez que falei com ${p.name},`,
  "testimonial.opener.neverForget": (p) => `Nunca vou esquecer o dia em que ${p.name}`,
  "testimonial.opener.stuck": (p) => `Ninguém sabia o que fazer, e ${p.name}`,
  "testimonial.opener.workWith": (p) => `Se um dia você puder trabalhar com ${p.name},`,
  "testimonial.opener.everybody": (p) =>
    `Todo mundo deveria ter alguém como ${p.name},`,
  "testimonial.opener.thanks": (p) => `Valeu, ${p.name}, por`,
  "testimonial.cliche": (p) => `"${p.label}" como? Um exemplo diz melhor.`,
  "testimonial.cliche.ignore": "Deixa assim",
  "testimonial.preview": "Como vai aparecer",
  "testimonial.reads": (p) =>
    `${p.name} lê primeiro. Só aparece na página depois de aceitar.`,
  "testimonial.rewrites": (p) =>
    `Este está na página de ${p.name}. Se você mudar, ele sai de lá até ${p.name} aceitar de novo.`,
  "testimonial.shy":
    "Deu vergonha? Quem recebe gosta mais do que quem escreve imagina.",
  "testimonial.send": (p) => `Enviar para ${p.name}`,
  "testimonial.sending": "Enviando...",
  "testimonial.copy": "Copiar texto",
  "testimonial.copied": "Copiado",
  "testimonial.copy.hint":
    "Para usar no LinkedIn também, cole numa recomendação por lá.",
  "testimonial.sent": (p) => `Enviado! Agora é com ${p.name}.`,
  "testimonial.sent.hint":
    "Ele aparece na página depois de aceito. Dá para editar ou apagar quando quiser.",
  "testimonial.sent.back": (p) => `Voltar para a página de ${p.name}`,
  "testimonial.friendsOnly": (p) =>
    `Só amigos de ${p.name} podem escrever um depoimento`,
  "testimonial.friendsOnly.hint": "Quando vocês forem amigos, você pode escrever.",
  "testimonial.signIn": "Entre para escrever um depoimento",
  "testimonial.error.signedOut":
    "Sua sessão terminou. Copie o texto, entre de novo e cole aqui.",
  "testimonial.error.friendsOnly": "Só amigos podem escrever depoimentos.",
  "testimonial.error.changed": "O texto mudou. Leia o novo antes de aceitar.",
  "testimonial.error.generic": "Não deu certo. Tente de novo daqui a pouco.",
  "home.testimonials": (p) =>
    p.count === 1
      ? "1 depoimento está esperando você."
      : `${p.count} depoimentos estão esperando você.`,

  "profilePage.eyebrow": "perfil público",
  "profilePage.loading": "Carregando o perfil...",
  "profilePage.notFound": "Perfil não encontrado",
  "profilePage.notFound.missing": (p) => `Não existe perfil no Gitkut em /${p.slug}.`,
  "profilePage.notFound.reserved": "Este endereço é reservado pelo Gitkut.",
  "profilePage.error": "Não deu para carregar este perfil",
  "profilePage.error.body":
    "O Gitkut teve um problema para falar com a própria API. Tente de novo daqui a pouco.",
  "profilePage.reservedTitle": "Endereço reservado",

  "errorPage.broken": "Algo quebrou do nosso lado, não do seu.",
  "errorPage.broken.body": "Espere um pouquinho e tente de novo.",
  "errorPage.missing": "Nenhum donut por aqui.",
  "errorPage.missing.body":
    "Esta página não existe, ou alguém comeu antes de você chegar.",
  "errorPage.home": "Ir para o início",
};

export const messages = {
  en,
  "pt-BR": ptBR,
} satisfies Record<string, Translation>;

export type Locale = keyof typeof messages;
