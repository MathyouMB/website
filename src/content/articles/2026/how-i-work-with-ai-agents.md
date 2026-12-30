---
title: "How I'm Using AI Day to Day Heading Into 2027"
description: My tools, how I start projects, when I still read the code, how I review it, and the rules for agents acting for me.
date: 2026-12-27
image: "/images/articles/2026/how-i-work-with-ai-agents/cover.svg"
slug: "how-i-work-with-ai-agents"
draft: false
featured: false
template: "ArticleV2"
---

2026 has been a crazy year for AI.

If it feels hard to keep up, or you don't quite get how some people are getting so much done with it, **you're not alone.**

Over the last year, I've gone from writing most of my code to mostly reviewing it. Agents do the typing now, and my job is more about deciding what gets built and making sure it's right.

This post is a snapshot of how I work as of December 2026, from the tools I use day to day to how I think about [software factories](#software-factories).

None of it is a universal recipe. Like a terminal config, everyone's setup ends up shaped by the work they do. But there are some **table stakes** things in here I think would help anyone technical working with AI.

<br/>

## Agent Control Planes

An agent control plane is one app where you run and steer all of your agents. Instead of juggling a pile of terminal tabs or a ton of IDE windows trying to remember which agent is doing what, every thread lives side by side in one place, whether it's running Claude Code, Codex, or something else.

![Side by side: on the left, before, a messy stack of overlapping terminal and editor windows full of tabs and small orange and red alerts, including one asking which one was the auth fix; on the right, after, a single Agents window that lists threads by project with their status, such as running, done or needs you, next to the selected thread's diff summary and a reply box.](/images/articles/2026/how-i-work-with-ai-agents/control-plane-before-after.webp)

At this point, it's where almost all of my technical work happens. I kick off tasks there and review the diffs right inside the thread.

My control plane of choice is [T3 Code](https://t3.codes), but there are plenty of other options out there like [Conductor](https://www.conductor.build) and even VS Code's own [Agents window](https://code.visualstudio.com/docs/copilot/agents/agents-window). They all have slightly different takes on it, so it's worth trying a few and seeing which one fits how you work.

### From Problem to Mergeable Code

Here's roughly what taking a problem to a mergeable change looks like for me:

1. I start a new thread in the control plane with the problem and whatever context the agent needs, like the issue, a design doc, or the prompt from my [planning chat](#how-i-start-projects).
2. The agent works through it on its own branch, writing the code and running the tests.
3. When it's done, I review the diff right in the thread, the same way I'd review a teammate's PR.
4. If something's off, I reply in the thread and the agent makes the changes. We go back and forth until I'm happy with it, which sometimes includes breaking the change up into a few smaller PRs.
5. Once it looks good, the agent pushes and opens the PR (or PRs) for the rest of the team.

I'm rarely writing the code myself anymore. The first time I see the code for a change is usually as a reviewer, reading the diff in the control plane.

![A left-to-right flow of five steps: I describe the problem and context, the agent builds it by writing code and running tests, I review the diff like a PR, the agent revises until I'm happy, and the agent opens one or a few PRs. Review is highlighted as the first time I see the code, with a small loop arrow showing feedback in the thread going from Revise back to Review.](/images/articles/2026/how-i-work-with-ai-agents/problem-to-pr.webp)

### What Happened to Editors and IDEs?

VS Code used to be my default. If I was doing anything technical, it was open.

Now I mainly look at the diffs for each change right in the control plane, the same way you would review a pull request on GitHub.

Sometimes that means I'll open VS Code to get a broader sense of the code in that area and how a whole part of the system fits together, or to dig around somewhere I don't know well yet. But if I already know what's going on there, I don't bother.

![Decision tree titled which-tool.md that starts at What am I doing? and sends starting or steering a task to the control plane (T3 Code), then splits reviewing a change on whether I know the area well: yes goes to the control plane to read the diff like a PR, no goes to VS Code to explore the code around it, with each box showing that tool's logo.](/images/articles/2026/how-i-work-with-ai-agents/control-plane-or-ide.webp)

<br/>

## Which Model I Use for What

This part probably won't age well, since the models change every few months. But today, this is how I split things up.

![Decision tree titled which-model.md, with each outcome showing its logos, that starts at What am I doing? and has three branches: learning goes to ChatGPT with Sol to explain it at my level; writing code asks whether anything is left to figure out, with yes going to Opus or Neon to plan, build and debug and no going to Claude Sonnet to fix nits; and drafting text goes to Sonnet or Haiku for first drafts.](/images/articles/2026/how-i-work-with-ai-agents/which-model.webp)

### For Code

- **Claude Opus and Gemini Neon** for the hard stuff, like planning a change, big features, or a bug I can't figure out.
- **Claude Sonnet** when there's nothing left to decide, like fixing nits on my PRs.

Notably, I don't use Fable or Astra much. The vibe I get is that Fable is for huge, loosely defined problems that run for days, and it's priced like it. I just don't work on many problems like that right now, so Opus handles what I need.

On the problems I do think are hard, I've tried both Opus and Fable with high reasoning, and I've often found Opus does a better job for me. Most of those have been things like "make X faster", though, which maybe isn't what Fable is built for.

I have been using Astra 6.3 to try out building 3D games, though.

### For Learning

For learning, I mostly use ChatGPT with Sol. I'm a huge fan of its [Intelligent UI](https://openai.com/index/gpt-6-for-everyone/), and I've found it's the tool my brain connects with best for picking things up quickly.

I'll often ask it to explain something at whatever level matches how much I already know about it, like "explain this like I'm in junior high", "like I'm in high school", "like I'm an undergrad", or "like I'm a junior developer". If I still don't get it at that level, I take it back a level, get the foundations down, and work my way back up from there.

When I'm skimming a long answer and hit something I don't understand, I stop and ask about it right away, with "what is X?" or "explain X like I'm a Y". Sometimes I branch off the thread to ask, so I don't bury the original answer I was trying to get through.

<br/>

## Hook Your Agents Into Everything

I give Claude, Codex, etc. access to as many of my tools as I can. Sometimes that's an MCP server, sometimes a CLI like `gh` or `kubectl`, and sometimes a small script around an internal API.

This matters most in bigger organizations. There, the story behind a change (why it was built, what was tried before, and who made the call) is spread across issues, Slack threads, design docs and incident reports, and very little of it makes it into the git history.

An agent that can only see the code is missing most of that. Give it access to those tools and it can dig through them the same way it greps a codebase, finding things like:

- the issue where a feature was first proposed
- the thread where the team picked an approach
- the incident that explains a weird line of code
- the logs and metrics that show what happened in production

![A code window for billing/retry.ts highlights the line retries: 7, // why 7?, and blue connector lines run from it to four cards the agent found: an issue saying the payment provider times out under load, a Slack thread agreeing on 7 retries with backoff, an incident about double charges when retries are below 5, and logs showing 3.8s p99 provider latency.](/images/articles/2026/how-i-work-with-ai-agents/context-trace.webp)

[Letting agents act on your behalf](#letting-agents-act-on-my-behalf) also cuts out a lot of friction. Every `git push`, PR or ticket update the agent handles is one less context switch pulling me off the next task.

<br/>

## Agent Slack Workspaces

I also have a Slack workspace that's just for my agents.

I don't think everyone needs this, but I've found it useful for long-running tasks, for example:

- **Feature flag rollouts.** The agent bumps the flag from 1% to 10% to 50%, watches the error rates and dashboards between each step, and posts what it saw before moving on. If something looks off, it stops and pings me instead of pushing ahead.
- **Long-running research experiments.** Training runs and evals that go overnight post a progress update every so often with where things are at and a rough ETA, so I wake up to a summary of what happened.

It's also useful when you want [multiplayer](https://www.figma.com/blog/multiplayer-editing-in-figma/) but a tool doesn't have it yet. A lot of agent tools still don't, so there's no good way to send a coworker a link to a session. A channel, though, I can just invite them to. They can follow along with a rollout, see why an experiment was stopped, or jump into a thread and answer a question the agent is blocked on, without needing access to my machine or my agent setup.

![A Slack-style agents workspace with the #agent-progress channel open: Claude reports rolling the new-checkout flag from 1% to 10% with error rate and latency next to their baselines, Codex posts an overnight eval sweep at 10 of 16 runs with an ETA, and Claude pauses the rollout over a spike in EU payment retries and asks whether to proceed, with 3 thread replies including one from a coworker, Priya.](/images/articles/2026/how-i-work-with-ai-agents/agent-discord.webp)

<br/>

## Skills and "Agentdotfiles"

The same way developers have kept their editor and shell config in a [dotfiles](https://dotfiles.github.io/) repo for years, I keep my agent [skills](https://agentskills.io) in a repo I call _"Agentdotfiles"_.

The repo holds the skills that aren't tied to any one project, like what to include in my PR descriptions, how I want code reviewed, and how I want reports written.

Any time I catch myself explaining the same thing to an agent twice, I turn it into a skill. I don't even have to remember to save it, because my agents are instructed to copy any new skill that isn't project-specific into my Agentdotfiles repo automatically, and every new machine or project picks them up from there.

<br/>

## If I Need a Tool, I Just Build It

If I need a little piece of software that only I'm going to run on my own desktop, I don't bother looking for something that already exists anymore. I just have my agents build it.

A couple of examples:

- **A window layout manager.** I wanted something to put my windows back in their positions and save different layouts as configs. I just had my agents make it, and it never even crossed my mind to check if something like that already existed.
- **A work scheduler for my agents.** It looks at how much of my token usage I have left and how busy my machine's hardware is, and decides when to start the next long-running job, so agents aren't fighting over the GPU or burning through my limits all at once.

Building your own tool used to be the expensive option. Now it's often faster to describe exactly what I want than to dig through a dozen apps that each do 80% of it.

<br/>

## How I Start Projects

For my personal projects, before I write a single prompt for code, I chat with ChatGPT for a while to flesh out the mental picture of what I want.

You could think of it as a weird, chatty version of [spec-driven development](https://github.blog/ai-and-ml/generative-ai/spec-driven-development-with-ai-get-started-with-a-new-open-source-toolkit/).

I start by laying out my requirements, like what it needs to do, who it's for, where it needs to run, and anything I already know I want or don't want. Then I probe it on the limitations ahead of me and what precedent already exists. What do similar projects do? What usually goes wrong? What's harder than it looks?

This is where I find most of the pain points I'm going to hit, and it's way cheaper to find them in a conversation than three days into building.

Once I'm done chatting and feel like I've got a plan that covers everything I want, I ask it to write the prompt for my coding agent.

These prompts end up thorough, often 40 to 100 KB of text, and I use one to kick off the first session in T3 Code. That way the coding agent starts with the whole picture, instead of me trying to retype the entire conversation from memory.

![A chat window where a request for a browser-based co-op puzzle game surfaces highlighted pain points (real-time netcode, desyncs and reconnects), with an arrow labelled 'turn it into a prompt' leading to a prompt.md file that lists running in the browser as a must, the same highlighted pain points under 'Watch out for', and everything else as the agent's call, with a Send to agent button.](/images/articles/2026/how-i-work-with-ai-agents/start-project.webp)

At work, it looks pretty similar, except you're hopefully not starting from just your own head. The key decisions should already have been made and written down in something like [architecture decision records (ADRs)](https://adr.github.io/) or design docs. Those make great context. Feed them into the planning chat and the prompt for your coding agent, so it builds on what the team already agreed on instead of picking its own direction.

<br/>

## Managing Cognitive Load

Running agents in parallel can get mentally draining fast. When agents handle the easy work, what's left for me is mostly the hard stuff.

When I used to write all of my own code, the writing part often acted as a breather. I'd think really hard about how to solve something, but actually typing out the code gave my brain time to reset instead of being under constant strain.

![Before agents, one task at a time: a workday from 9 AM to 6 PM where I do everything myself. Hard thinking like solving a bug or doing a review is followed by writing the fix or the tests myself, so writing code is a breather and my stamina line only dips gently, staying well above the wall, with 5 tasks done.](/images/articles/2026/how-i-work-with-ai-agents/stamina-before.webp)

Now agents do the coding, so my brain is spending almost all of its time on the more cognitively demanding work, like deciding what to build, steering the agent and reviewing what it wrote.

I think of it like a stamina bar. Every task costs some of it, and hard tasks cost a lot more than easy ones. When the bar runs out, I hit a wall and can't do any more demanding work until I recharge. It does refill a little at a time throughout the day, especially when I take a break or work on something easier.

![A workday from 9 AM to 6 PM labelled Crash: three hard tasks at once. In the morning I work on a data model while also steering two agents on hard tasks, a tricky migration and a flaky prod bug, so my stamina drops steeply and hits the wall by noon with nothing finished. Lunch barely refills it, going back to hard work drops it to the wall again, and after a recovery break only easy work like my inbox and Slack is left for the rest of the afternoon.](/images/articles/2026/how-i-work-with-ai-agents/stamina-crash.webp)

So I've changed how I prioritize what I work on. I roughly sort each task as either high or low cognitive load, and I stick to this rule of thumb:

> I only focus on **one, or at most two,** cognitively demanding tasks at a time, with as many small ones running in the background as I want.

For example, my one high-demand task for the morning might be restructuring the data model for a new feature, which takes real thought about how the whole system fits together. While I work through that, other agents handle smaller things in the background. Then, while I'm waiting for my main agent to think, I'll go check on them, like glancing at screenshots of a UI tweak or confirming a small bug fix works.

Some tasks need no input from me at all, like applying review nits, fixing lint errors or the work items my [factory](#software-factories) runs on its own, so they don't cost anything.

![Now, one hard task with the rest in parallel: a workday from 9 AM to 6 PM where I work on a data model, a review and a design with short breaks between them, one agent lane runs easy tasks that need a little input like a UI tweak, a small bug fix and a copy change, and another agent lane plus a factory lane run tasks that need no input from me, like review nits, lint fixes, a dependency bump, a CSV export and an overnight eval. My stamina dips lower but real breaks refill it and it stays above the wall, with 15 tasks done.](/images/articles/2026/how-i-work-with-ai-agents/stamina-now.webp)

Over the past year, I've gotten a lot better at managing parallel threads as they come in. But there's still a context switching tax every time I jump between them, and it's a lot higher when both of them need real thought.

<br/>

## Do I Look at the Code?

It depends.

You'll see a lot of people online say they hardly look at the code anymore. That works for smaller projects, but if you're working on a critical platform that a lot of people depend on, there are cases where you definitely still need to read it.

Whether I read it comes down to how risky the change is, and I ask myself two questions to figure that out:

1. **Could it break live behavior that customers rely on?** Bugs happen everywhere, but the ones that matter are the ones that cost real money or trust. A bug in a payments platform can double-charge thousands of customers. A bug in my personal utility software only ever hits me.
2. **Will it spread bad patterns?** Agents copy whatever is already in the codebase. If a messy workaround gets merged, it can show up in ten more places before anyone notices.

For personal utility software, like the [window layout manager or work scheduler](#if-i-need-a-tool-i-just-build-it) from earlier, both risks are low, so I don't look at the code.

Anthropic's talk [Vibe coding in prod](https://www.youtube.com/watch?v=fHWFF_pnqDk) suggests focusing your vibe coding on the "leaf nodes" of your codebase, the parts nothing else depends on, so any tech debt stays contained. The core architecture underneath is where you should stay closely involved.

A good example of a trunk would be Auth. Almost every other feature depends on it, and if it's wrong, it's wrong for everything at once. The agent can still write it, but that's where I slow down, actually read the diff, and make sure someone who knows that system reviews it too.

![A codebase drawn as a tree: a trunk of Database, Auth and Core API at the bottom, labelled 'Everything depends on these' and 'Changes here break everything', branches into Users, Reports and Admin, which end in blue leaf dots labelled Settings page, Onboarding tips, Export CSV, Admin dashboard and Usage charts. A legend reads 'Leaf: Lighter review — little depends on it' and 'Trunk: Slow down and review it closely'.](/images/articles/2026/how-i-work-with-ai-agents/leaf-nodes.webp)

Another place I slow down is any interface that acts as a contract with someone else, like public APIs, SDKs, database schemas, event formats, and the APIs my internal platform exposes to other teams.

You can change the code behind an interface whenever you want, but once other people build on the interface itself, changing it gets expensive. Change a public API carelessly and you might be stuck with a six-month deprecation window while customers migrate off the old version.

If an agent makes an internal platform API more powerful than it needs to be, other teams will happily use that power, and you end up supporting patterns you never wanted. Once they depend on it, taking it back means another migration.

So when an agent touches an interface, I review the shape of it myself, even if I barely skim the implementation underneath.

<br/>

## Putting Code Up for Review

Yes, human code reviews still exist. But the etiquette and culture around them have definitely changed.

### Slop Grenades Are an Anti-Pattern

Look, we've all seen it. You get assigned to a PR with a 5,000+ line diff, and you just feel annoyed.

More and more people are opening mega PRs like that, thousands of lines generated by an agent in one go, and tossing them at a reviewer, or as Shopify's CEO Tobi Lütke [calls them](https://fortune.com/2026/09/17/shopify-tobias-lutke-ai-slop-grenades/), "slop grenades".

As [Simon Willison](https://simonwillison.net/guides/agentic-engineering-patterns/anti-patterns/) puts it: _"Don't file pull requests with code you haven't reviewed yourself."_ Opening a giant PR you haven't read hands the actual work over to your reviewer.

### Have Your Agent Break It Up

It's just as easy to tell your agent to break the work up as it is to let it dump everything into one PR.

Ask it to split the change into small, focused PRs that each make sense on their own, and it will. I still review each one myself before anyone else sees it.

Sure, there's a time and a place for dropping 10,000 lines in at once, like when a project is brand new and most of it is boilerplate. But if you're changing something with customer or platform impact, merging incrementally is about reducing risk. Small PRs are easier to review and way easier to roll back when something breaks.

Agents have made writing code cheap, but they haven't made reviewing it cheap. Small PRs (or [stacked pull requests](https://www.stacking.dev/)) keep that cost down for whoever's reviewing.

How big your PRs can be should come down to your business's risk tolerance. If it's my own project and I'm the only one who has to deal with it? Then sure, merge the giant PR.

![Side by side: one mega PR, 'Add multiplayer', +4,812 −1,209 across 87 files, with a review requested 6 days ago still waiting; next to a stack of four small PRs (Add lobby model, Lobby API, Lobby UI, Wire up matchmaking), each a couple hundred lines, two merged and two approved.](/images/articles/2026/how-i-work-with-ai-agents/mega-vs-stacked.webp)

### Every PR Should Prove It Works

Agents can now gather proof that a change works with almost no effort, so I think every PR should include it.

My agent skills add these to my PRs automatically:

- **Before and after screenshots** for any UI-facing change, dropped right into the PR description.
- **A video of the change** when the agent thinks it makes sense, like for an animation or a multi-step flow.
- **Local validation steps**, the scripts or commands a reviewer needs to check the change themselves.

All of this runs from a skill I call `/prepare-draft-for-review`. It adds the verification to the PR, and it also runs my personal `/code-review` skill, which has a lot of the preferences I still check for when someone asks me to review their code.

### Letting an LLM Decide What Needs a Human Review

Another trend I'm seeing is using an LLM as a judge to rate how risky a PR is, and using that rating to decide whether it needs a human reviewer at all.

If I'm just fixing a typo, I don't want to be blocked waiting on someone to approve it. But if I'm changing something in our auth system that the whole company depends on, I should want someone with real domain expertise in that system looking at it before it merges.

It's the same risk question from earlier, just automated. I think it's a good idea as long as the judge only gets to say "this is safe to skip review" for genuinely low-risk changes, and anything it's unsure about defaults to a human.

<br/>

## Reviewing Other People's Code

When a human wrote every line, reviews caught a bit of everything, from typos and naming to bugs and design. Now that agents write most of the code, I think a lot of that doesn't belong in a review anymore.

### I Don't Care About Nits Anymore

I don't care about nit-level stuff anymore.

If there is a nit, a linting rule should have stopped the agent from doing that in the first place, and it's not the author's fault.

The better fix is a quick follow-up that adds a general linting rule. It's a minimal change, and it fixes it for every future PR too, instead of fixing it once in one PR and leaving the same comment again next week.

![On the left, a faded, struck-through review comment says 'nit: use const instead of let here' with a '×12 across PRs' badge. A blue arrow points right to a follow-up PR that adds 'prefer-const': 'error' to eslint.config.js (+1 −0), so lint now catches it on every PR.](/images/articles/2026/how-i-work-with-ai-agents/nit-to-lint.webp)

### What I Do Care About

Now I only care about two things:

- Verifying that the behavior is correct
- Making sure the change doesn't plant any weeds

By weeds, I mean patterns I don't want spreading. Agents learn from whatever is already in the codebase, so I'm always asking myself, will other agents see something in this change and replicate a bad pattern? One weird workaround that gets merged today can show up in ten more PRs next month, because an agent found it and assumed that's how we do things.

![Two panels: on the left, today, PR #412 to api/user.ts is merged with a highlighted line returning res as any, a small weed sprouting beside it, to skip the types and get CI green; on the right, next month, a search for as any finds 10 new copies across files like orders.ts, billing.ts and cart.ts, each with its own weed, because agents assumed that's how we do it.](/images/articles/2026/how-i-work-with-ai-agents/weeds.webp)

Lauren Tan covers this in her talk [All Code Is Slop (Except Mine)](https://www.youtube.com/watch?v=O_zcc6Xl12g). She describes the codebase as a garden, and since it's the biggest input your agents have, any anti-patterns in it get copied. Her advice is to keep it pristine, and to turn the corrections you keep making into automated checks like lint rules instead of more lines in a rules file.

The hard part is knowing what counts as a weed. A lot of a team's direction is still undecided or only lives vaguely in people's heads, which makes it hard to validate, and even harder to get agents to stick to.

But stopping someone's PR because it doesn't match a pattern nobody ever wrote down isn't fair to them either.

If a pattern matters enough to block a PR over, it matters enough to write down. Once it's written somewhere, your teammates can read it, and so can their agents, which means the next PR is much more likely to get it right.

### Turn Repeated Feedback Into Rules

If you're on a platform team, or you look after a codebase as a whole, your old code reviews are full of rules waiting to be written.

Have an agent go through your team's past reviews and look for feedback that keeps coming up. If the same comment shows up on PR after PR, it probably never needed a human in the first place.

Each of those repeated comments can become an automated check, like a lint rule or CI check, or an instruction your agents follow. Once it's a rule, nobody has to leave that comment again, and agents stop making the mistake before the PR even exists.

### Big Decisions Shouldn't Be Made in Code Review

On a team, a big new decision shouldn't show up for the first time in a PR that's meant to be merged. If a change introduces something the whole team or org will have to live with, it needs to be talked about before then. For example:

- Adding a new database, queue or other piece of infrastructure
- Swapping out a core library or framework the team builds on
- Changing an API contract other teams or services rely on

A PR usually has one author and a reviewer or two, which isn't enough people to sign off on decisions like these. They should be agreed on first, in a proposal, design doc or issue with sign-off from the people affected, and the PR just links back to it.

Everyone else on the team needs to know about the decision too, because they'll be the ones reviewing and building on code shaped by it later. If it only ever lived in one PR thread, they'll be reviewing changes that follow a decision they never knew was made.

And once the code exists, a review comment saying _"we should do this completely differently"_ means a painful rewrite for the author.

A draft PR meant as a demo is different. Code is cheap now, so a quick proof of concept is often the fastest way to kick off that design conversation. Just make it clear it's a demo so nobody thinks you want it approved.

<br/>

## Letting Agents Act on My Behalf

How much I let an agent do on its own comes down to two questions: who is on the other end, and what can go wrong.

My agents follow these rules:

![Flowchart: an incoming message splits into two questions. For a reply, 'Who is on the other end?' sends real humans to 'Agent drafts, Matthew approves' and agents or AI-marked messages to 'Agent replies on its own' with a robot disclosure. For a code suggestion, 'Does it change behaviour?' sends Yes to 'Needs Matthew's explicit approval' and No (a nit) to 'Agent auto-fixes'.](/images/articles/2026/how-i-work-with-ai-agents/reply-rules.webp)

### 1. Real Humans Get My Explicit Approval

When replying directly to a real human, the agent drafts the message and it needs my explicit approval before it gets sent.

If someone took the time to write to me personally, they deserve a response that actually came from me.

### 2. Agents Can Talk to Agents

When replying to other agents, or to humans who have marked their messages as written by an agent, I let my agents reply on their own.

If the other side isn't personally reviewing every message, it doesn't make much sense for me to be the bottleneck either.

### 3. Code Suggestions Get Risk-Categorized

If it's a code suggestion, I have the agent categorize the risk first:

- If it's a nit (i.e. no behavior impact), the agent can fix it.
- If it's not a nit, it needs my explicit approval before the agent applies it.

### 4. Always Disclose It

When my agents reply on my behalf without my approval, they are explicitly instructed to end their messages with:

```text
- 🤖 posted without human review
```

People deserve to know whether they're talking to me or my agent, so they can decide how much weight to give it and whether to ping me directly.

![A code review thread where Sam asks to rename fetchAll to fetchUsers, and Matthew's agent, tagged 'written by an agent', replies that it renamed it in commit 3f2a9c1 and signs off with '- 🤖 posted without human review'.](/images/articles/2026/how-i-work-with-ai-agents/disclosure-comment.webp)

### My Distilled Agent Voice

A common complaint is that AI writing always sounds a bit off, and yeah, I get it. By default an agent has no idea how you actually talk, so everything comes out sounding like a generic corporate email.

So I taught my agents to reply like me, using years of my own writing.

When I worked at GitLab, I wrote a few thousand public comments and a few hundred public code reviews, so I had Claude dig through all of it and group my messages into a handful of types, like approving something, asking a clarifying question, flagging a blocker, or pushing back with a different approach.

My agents now use that as a reference whenever they write something for me. The drafts still aren't perfect, but they sound way more like me, and I spend a lot less time rewriting them.

<br/>

## "Software Factories"

You'll probably hear the term "software factory" a lot heading into 2027.

To me, a software factory is a system that can take a problem all the way to a finished change without a human stepping in to modify the code.

I'll probably write a dedicated post on software factories at some point. It's a loaded topic, and "software factory" has been thrown around so much that everyone seems to have their own definition of it.

### Before You Can Use a Factory

For agents to finish changes without a human stepping in, they need to be able to fully verify their own work. That takes things like:

- Reliable tests with real coverage
- Type checking and linting that fail loudly
- A way to run and click through the app, and capture screenshots
- One-command setup and isolated environments
- CI that blocks merges when anything fails
- Access to logs and errors
- Written-down conventions (e.g. rules files and skills)
- Scoped permissions and an easy way to roll back

Without those, the codebase will slowly break down under the hood as you send more requests through it.

With personal projects, this is easy to have from day one. But at a larger company with decades of tech debt and systems built around humans verifying changes, you probably can't fully automate changes end to end tomorrow.

### How My Factory Works

I've tried to make my factory feel like an actual factory line. These are the parts that have worked well for me:

- **It pulls from a backlog.** Each work item gets assessed for what it needs before it runs, like whether a human has to verify the result (e.g. UI changes) or whether it needs my machine's hardware (e.g. benchmarks and ML experiments). Work items can also depend on each other, so the scheduler won't start one until the work it depends on is done. I can prioritize items, and I can keep adding work even after I hit my token limit, so it's queued up and ready to go once my usage resets. My backlog lives in a local SQLite database, but it could just as easily be hooked up to something like GitHub Issues or Linear.
- **It schedules around my limits.** The scheduler takes all of those needs into account when deciding what to run next. For example, it won't run two benchmarks at the same time, since they'd skew each other's results. It also balances work against my Anthropic usage, so long jobs run overnight and I'm making the most of my five-hour usage resets while I'm asleep. Over the week, it paces work to keep me on track with my weekly token usage, so I don't run out early or leave usage on the table.
- **It forces estimates.** It wraps T3 Code so every long-running thread has to report progress and an estimate of when it'll finish, every 30 minutes. Those estimates also feed back into the scheduler, so it knows when the GPU or my usage will free up for the next job.

This might all sound like a lot, but honestly it only took me a few hours of playing around with Claude to build.

Here's a simplified version of what my factory's dashboard looks like right now:

![A simplified sketch of my factory dashboard: an Add work item button; the scheduler switched on, with 3 running, 1 queued, 31 finished today and an All clear badge; a 'Finishing next' timeline placing a literature refresh at about 38 minutes, a just-added usage charts work item queued for about an hour, an Android sync app at 2 to 5 hours and an RLVR eval queue, a background job, at about a day; an Allowance panel showing how much of my Claude and Codex usage limits is used; and a This Mac panel showing CPU, memory and a GPU at 99% busy from the eval queue.](/images/articles/2026/how-i-work-with-ai-agents/factory-dashboard-simple.webp)

<details>
<summary>See the real screenshot</summary>

![My factory dashboard in Agent Manager: 3 active sessions across 3 projects and 31 completed today, a 'Finishing next' timeline that places each running session by its estimated completion time, an empty 'Needs attention' panel reading 'All clear', and a table of active sessions with their status, latest activity, remaining-time estimate, and CPU and memory use.](/images/articles/2026/how-i-work-with-ai-agents/factory-dashboard.webp)

</details>

It's worth noting that I stopped using my [agent Slack workspace](#agent-slack-workspaces) after I built the factory. Long-running work already reports its progress and ETA to the dashboard, so the channel stopped telling me anything new.

### My Factory Workflow

Every work item goes through the same steps:

1. I add a work item to the backlog.
2. The factory schedules it based on what it needs and what else is running.
3. When its turn comes, T3 Code picks it up and completes it.
4. If it's marked for human verification, I get a phone notification and review it. The factory shows me the verification screenshots automatically, so if I'm feeling lazy, I don't even have to open the app myself.
5. If it isn't marked for verification, it merges on its own without me ever seeing the code.

![My software factory: I add a work item, the factory schedules it, and T3 Code builds it, then a decision on whether it is marked for human verification sends it either to a phone notification and my review of auto-shown screenshots before merging, or straight to auto-merge where I never see the code.](/images/articles/2026/how-i-work-with-ai-agents/my-factory.webp)

### Using a Factory vs. a Control Plane

My factory doesn't replace my control plane. It runs on top of it, since every work item ends up as a T3 Code thread anyway. The difference is how involved I am.

![Three nested boxes: my factory, labelled hands off, holds a backlog of work items and wraps T3 Code; T3 Code, the control plane labelled in the loop, lists each work item as a thread and wraps VS Code; VS Code, the editor labelled hands on, shows a few lines of code. A strip along the bottom reads 'Less involved as you go out', from VS Code to T3 Code to Factory.](/images/articles/2026/how-i-work-with-ai-agents/factory-layers.webp)

I use the control plane when I need to be in the loop. If the work is ambiguous or risky, or I don't know what the right answer is yet, I want to be steering the agent, reading the diff, and going back and forth with it until it's right.

I use the factory when I already know exactly what done looks like. If a work item is clear enough that I could hand it off and walk away, it goes into the backlog and runs whenever the scheduler gets to it. That's usually lower-risk work, like the [leaf nodes](#do-i-look-at-the-code) from earlier, or changes that are easy to check from a screenshot.

<br/>

## Conclusion

That's everything that's working for me right now. Some of it will probably look outdated in a few months, and maybe I'll write a follow-up when it does.

If you've found tips or practices that work for you, I'd love to hear them!
