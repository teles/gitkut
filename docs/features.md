# Features

How each part of Gitkut behaves, and its limits. The routes behind them are in the
[API reference](../api/README.md).

## Profile

Each person has a public page at `gitkut.com/<username>`. In **Edit profile** they choose:

- Name (up to 60 characters) and bio (up to 500). Left empty, the ones from GitHub are shown.
- Mood (up to 40) and "Hacking on" (up to 60). Left empty, they don't appear.
- Up to 6 public repositories, in any order. With none chosen, the page shows the 4 updated most
  recently. A repository with a site on GitHub has a button to open it.

Only real data is shown. Stars and main language add up all public repositories (up to 300), and
disappear when GitHub does not answer.

### A README on the page

The README of a public repository named `.gitkut` shows on its owner's profile. Changes take up to 10
minutes, or appear right away when the owner opens "Edit profile". Only a list of allowed elements is
kept, and very long READMEs are cut. An owner who has none sees a suggestion there, with an example to copy.
It is on by default, and the owner can turn it off in "Edit profile". While it is off, GitHub is not asked for it.

### Links

Up to 6 addresses on the page, in the order the owner chose.

- Any valid `https` address works. The best-known sites, listed in `web/src/utils/linkSites.ts`, show their
  icon and name. The others show their address and a globe.
- The label comes from where the link leads and cannot be typed, so no link can pretend to be another site.
- The edit page offers the links the person already shows on GitHub. None goes on the page by itself.
- Gitkut does not check that an account belongs to the person, and does not say that it did.

### First steps

The first sign-in leads to `/profile/welcome`: choose a mood and repositories, or skip, and see the card
of your own link with buttons to share and copy it. "Share" opens the menu of the device, and only
appears in browsers that have one.

## Scraps

Scraps are public messages left on someone's page.

- Anyone can read them. Writing needs an account.
- The list is newest first, in pages of 10. There is no other order.
- Plain text, up to 500 characters. Replying writes on the page of whoever sent the scrap, as on Orkut.
- A reply quotes the scrap it answers. What the owner of a page answered also shows there, under the scrap.
- The author and the owner of the page can delete a scrap.
- The owner sees how many arrived since the last visit. There is no e-mail or other notification.
- The owner chooses who can write: anyone signed in, or only friends.
- Limits: 5 a minute and 100 a day for each person.

## Friends

One person asks, the other accepts.

- Ignoring a request and ending a friendship are silent. Whoever asked still sees the request as sent.
  Asking back accepts it.
- Ignoring holds: a request that is cancelled and sent again stays ignored, and still looks sent, until
  the one who ignored it asks.
- Each person's list of friends is public, from A to Z. A profile shows the first 9 and, to visitors, the
  friends in common.
- `/friends` has the requests received and sent, invites, suggestions and your friends.
- Suggestions come only from GitHub: people on Gitkut whom you follow there, or who follow you. Each
  one says why it is there.
- Limit: 50 new requests a day.

## Compliments

What friends think of someone, after Orkut's karma: **trusty**, **cool** and **sexy code** (the compliment is
for the code).

- Only friends can leave them, from one to three icons for each. They can change it or take it back.
- The page shows the average, rounded: trusty, very trusty or super trusty. A friend who left a quality empty
  does not pull it down, and a quality nobody spoke of does not show.
- Nobody is told who said what, not even the owner. With very few friends it can still be guessed.
- They go away with the friendship: when it ends, on a block or when an account is deleted.

## Testimonials

What a friend writes about someone, as on Orkut. Up to 1000 characters, one from each friend.

- It shows on the page only after the owner accepts it, and accepting asks for a confirmation: until then
  only the two of them can read it, and people used that to exchange secrets on Orkut.
- Declining is silent. Whoever wrote it still sees it as waiting.
- Declining holds for 30 days: until then, whatever the same friend rewrites or sends again stays
  declined, and still looks like it waits.
- A changed text leaves the page and waits for a new yes. The owner only accepts the text they have read.
- The page shows the last 3 accepted. The others are at `/<slug>/testimonials`.
- They go away with the friendship, like compliments.

The writing page first asks how the person wants to write: in their own way, in an empty box, or with a
little help. Neither is the default, and changing between them keeps the text.

- The help is five questions, one at a time, and any of them can be skipped. **It asks and does not
  write:** the options only choose the next question, and the only ready words are ways to start a sentence.
- To jog the memory, it shows since when the two are friends and the last scrap between them.
- A tip points out worn-out words such as "dedicated". It runs in the browser, and the text goes nowhere
  until it is sent.
- "Copy text" is there for whoever wants to use it on LinkedIn too. No account is connected.

## News from friends

On their home, a person can pick one of their public repositories and tell their friends about it.

- Only friends see it: on their own home, with the 5 latest, newest first, and on the page of whoever told it.
  Anyone else who opens that page sees nothing there. Nothing is posted by itself.
- The text can be edited. The project, the date and the wait for another stay the same, and a report keeps the
  text that was reported.
- Up to 200 characters. The repository comes with it, and its site when GitHub has one.
- One for each person, and one a week: a new one takes the place of the last. Deleting it makes room for another.
- The answer is a scrap. There are no likes and no view counter.
- It goes out of sight with the friendship.
- A friend can report it: they stop seeing it, and a moderator reads the text and its links.

## Invites

For someone who has a GitHub account and is not on Gitkut yet.

- You type their GitHub username and send them your link, `gitkut.com/invite/<you>`. Gitkut sends
  nothing to anyone.
- When an invited person joins, you are friends right away.
- Up to 100 open invites. Cancelling one makes room.

## Shared links

A profile or invite pasted in a chat shows its own image, drawn by the API (PNG, 1200 × 630). It uses the
language of the owner: the one of their browser on the first signed-in visit, then the last one chosen
in the "EN | PT" selector. Emojis are left out, and a name in an alphabet the font does not have becomes
the username.

## Cards for a GitHub README

| Image | What it shows |
| --- | --- |
| `badge.svg` | A small badge that asks for a scrap |
| `badge-card.svg` | The profile card |
| `badge-scraps.svg` | Up to 3 scraps chosen by the owner |

They live at `https://api.gitkut.com/api/profiles/<username>/`. `?lang=en` or `?lang=pt-BR` fixes the
language. The scraps card is a quote with one scrap, a conversation with two or three, and an invitation
to write with none. A scrap leaves the card when it is deleted or moderated, or when its author is
blocked or deletes their account. GitHub keeps its own copy of images, so changes can take a while. A photo
changed on GitHub can take a day to show on a card.

## Blog

News and announcements about Gitkut, at `/blog`, in both languages. Newest first, with three subjects: what's
new, announcements and behind the scenes. There is an RSS feed for each language, and the home of whoever is
signed in links to the latest post. A link with `?lang=` opens in that language. How to write a post is in
[development.md](development.md#writing-a-blog-post).

## Safety

- **Block:** the two people can no longer interact.
- **Report:** a scrap, a testimonial or news can be reported as spam, abuse or other, up to 30 a day of each. A moderator removes or
  keeps it. The report keeps a copy of the text only until then.
- **Download your data:** one file with everything stored about you, except what others did in silence,
  such as blocking you, and the text of what other people wrote and you reported.
- **Delete your account:** asks for your username to confirm.

## When something goes wrong

- **Something broke on our side:** a guilty server next to a donut, and Orkut's "Bad, bad server. No donut for
  you.", in English in both languages. Under it, what did not load and a button to try again.
- **Nothing at that address:** the same server, lost before an empty plate.

## Icons

Social moments (scraps, friends, mood) use Silk icons, in `web/public/icons/silk`, with the license next
to them and credit in the footer. Buttons and controls use Lucide.
