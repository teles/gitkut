---
title: "Why I am building an old school social network"
summary: "Social media used to be fun. Why I am building Gitkut, a social network with no opaque algorithm or ads, for people on GitHub."
image: /images/blog/why-gitkut-en.png
subject: backstage
---

My strongest memory of Orkut is a feature people used the wrong way.

Orkut had testimonials: a friend wrote something nice about you, and it only showed on your profile after you accepted it. So we used them to send secret messages. You wrote "don't accept this one", then the gossip. Nobody designed that. There was room to use the place for something it was not made for.

I also miss the photo albums. Space was limited, so you had to choose. The photos were technically worse, and we picked them better.

Years later I opened the screen time page on Instagram. Two, sometimes three hours a day. I tried to remember one thing I had seen in those hours, and I couldn't.

Gitkut started somewhere between those two memories. It is a small, open source social network that gives your GitHub profile a page like the ones we had in 2004, with your mood, scraps, friends and compliments.

## Orkut was a Brazilian thing

If you are not from Brazil or India, you may never have used Orkut. In Brazil it was close to being the internet itself. In 2008 it had more than 40 million Brazilian users, [about three in every four](https://www.tecmundo.com.br/internet/290146-dez-anos-orkut-decada-fim-rede-social-favorita-do-brasil.htm) people online in the country. That same year, Google handed the whole network over to its Brazilian office.

It was made in California by a Turkish engineer, and we moved in as if it had been built for us. Facebook passed it here in 2011, and Google shut it down in 2014. Even then, more than half of the people still visiting were Brazilian.

![Bar chart. Orkut visitors in 2014: Brazil 51.7%, India 13.3%, everyone else 35.0%.](/images/blog/orkut-visitors-en.svg#480x264)

_Data: [TecMundo](https://www.tecmundo.com.br/internet/290146-dez-anos-orkut-decada-fim-rede-social-favorita-do-brasil.htm), in Portuguese._

So when a Brazilian programmer builds something that looks like 2004, this is where it comes from.

> **To be clear:** Gitkut has no connection with Orkut, its founder, Google or GitHub. It does not speak for Orkut and is not trying to replace it. It is a tribute from someone who had a good time there.

## Where did it go wrong?

I don't have the answer. I do have a suspect: how these companies make money.

In 2025, about 98% of [Meta's revenue](https://s21.q4cdn.com/399680738/files/doc_news/Meta-Reports-Fourth-Quarter-and-Full-Year-2025-Results-2026.pdf) came from ads. Ads need attention, and attention is measured in time. That year Meta [told investors](https://s21.q4cdn.com/399680738/files/doc_financials/2025/q1/META-Q1-2025-Earnings-Call-Transcript1.pdf) that six months of better recommendations had raised the time people spend on Facebook by 7%, and on Instagram by 6%. It was presented as good news. For that business, it is.

![Bar split in two. Meta's revenue in 2025: 98% from ads, $196.2 billion, and $4.8 billion from everything else.](/images/blog/meta-revenue-en.svg#480x188)

_Data: Meta's results for 2025._

Jaron Lanier opens [_Ten Arguments for Deleting Your Social Media Accounts Right Now_](https://lawliberty.org/?p=8322) with cats. Dogs were bred to obey. Cats moved in with us and stayed in charge of themselves, and he hopes we can be like that online.

I want Gitkut to be a good place for cats. So every feature has to answer one question: does it serve the person using it, or someone who wants to train them?

And what holds our attention is not always what we want. [Researchers compared](https://arxiv.org/abs/2305.16941) Twitter's ranked feed with a chronological one. The ranking pushed up angrier posts, and people did not prefer the political tweets it picked for them.

The philosopher Byung-Chul Han says that what we have now is ["communication without community"](https://www.noemamag.com/all-that-is-solid-melts-into-information/). That is a good name for the hours I could not remember.

## What I mean by old school

- **No opaque recommendation algorithm.** Scraps are listed from newest to oldest, and that is the whole algorithm.
- **No AI trained to keep you on the screen.** If you are done in five minutes, great.
- **No depending on ads.** Once ads pay the bills, screen time becomes the goal.

Orkut was no saint. It also gave you reasons to come back: a new scrap, or friends voting on how trusty, cool and sexy you were. Gitkut borrows both. The difference is what was waiting for you. It was something a friend had done, and once you had seen it, it was over. Today's feeds learn from everything you do, and they never end.

Maybe that says more about the time than about good intentions. Orkut belonged to Google, and we will never know what it would have become.

## Why GitHub?

Because programmers are people too, and our work profiles rarely show it.

LinkedIn is where we are supposed to talk about work, and it has become very serious and strangely uniform. [One study](https://originality.ai/blog/ai-content-published-linkedin) classified 81% of 5,000 long LinkedIn posts from July 2026 as likely written with AI, up from [54% in October 2024](https://www.wired.com/story/linkedin-ai-generated-influencers/). The company behind it sells AI detection, and detectors make mistakes, so take the number with some care. Still, I doubt it surprises anyone who has scrolled there lately.

![Bar chart. Long LinkedIn posts classified as likely AI: 54% in October 2024, 81% in July 2026.](/images/blog/linkedin-ai-en.svg#480x206)

_Data: Originality.ai. Public posts of 100 words or more, found by search._

I wanted a place where your repositories sit next to your mood, and where a friend can say your code is sexy.

![Compliments on a Gitkut profile: three smileys, super trusty; two ice cubes, very cool; two hearts, very sexy code.](/images/blog/compliments-en.png#344x168)

_Compliments on Gitkut, borrowed from Orkut with love._

## What I don't know

**Whether this fixes anything.** In a [large experiment](https://dare.uva.nl/id/d481168f-5e57-4e41-bfe0-c447851bde8b) during the 2020 US election, people moved to a chronological feed on Facebook and Instagram spent much less time there. Their political attitudes barely changed. Removing the algorithm is not magic.

**How to pay for it if it grows.** Today Gitkut runs on Cloudflare's free tier. That works while it is small. I don't have a plan for after that, and I would rather say so now than surprise you later.

**What success looks like.** It is probably not a chart of time spent. If you have a better idea, I want to hear it.

## A manifesto, to keep me honest

Good intentions are easy when nobody is paying the bill. So the next step is to turn these values into a short manifesto, and keep it in Gitkut's [public repository](https://github.com/teles/gitkut), where every change to it leaves a trace. If Gitkut ever breaks a promise, you will be able to point at the line.

What should be in it? Leave me [a scrap](/teles/scrapbook). You can also use it for something I didn't plan.
