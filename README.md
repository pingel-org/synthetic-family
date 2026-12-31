# Family History Demo Dataset

[![CI](https://github.com/pingel-org/synthetic-family/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/pingel-org/synthetic-family/actions/workflows/ci.yml?query=branch%3Amain)
[![License](https://img.shields.io/github/license/pingel-org/synthetic-family)](https://github.com/pingel-org/synthetic-family/blob/main/LICENSE)

Synthetic family history documents created for demonstration purposes — designed for annotation, entity recognition, and knowledge extraction.

## About This Dataset

This repository contains **synthetic family history documents** with fictional but historically plausible names, dates, locations, and events representative of typical American family histories from the mid-19th to early 20th centuries.

- **Biographies** (`bios/`) — the lives of four fictional members of the Turner family, each a dated list of events
- **Photographs** (`photos/`) — two images of the kind a family collection holds
- **Background articles** (`generated/`) — two short articles, on Iowa and on the grasshopper plague of the 1870s

All eight are already in the knowledge base, whose record (`.xyno/`) is part of this repository, with some of their people, places and events marked.

The stories reflect real historical experiences: Civil War service, westward expansion under the Homestead Act, the 1870s locust plagues, the transition from agricultural to industrial economies, and small-town American life in the late 1800s and early 1900s.

This corpus is well-suited for entity recognition across people, places, dates, and events; mapping relationships between family members; temporal annotation and timeline construction; and showing how historical context can enrich family narratives.

All content is fictional and should not be used as actual historical references.

## Skills

This repo ships eleven skills that build a layered family / local-history KB on top of the Xynolog SDK. See [AGENTS.md](AGENTS.md) for the full design discussion.

They are written for a corpus that `ingest-corpus` has loaded, and this one was loaded before that skill existed:

- **Do not run `ingest-corpus` here.** It does not look for what is already loaded, and would add every file a second time.
- **Most of the others find nothing here by themselves.** They look for resources with a type such as `Biography`, and the biographies here have none. `mark-people`, `mark-places-and-events`, `assess-historical-anchors` and `comment-life-context` can be given a resource's id instead.
- **The knowledge base has only the nine entity types it started with.** `xynoros browse --entity-types` lists them. A skill that marks with any other is refused until `xynoros frame --entity-type <name>` adds it.

| Skill | What it does |
|---|---|
| [`ingest-corpus`](skills/ingest-corpus/SKILL.md) | Walk the repo's biographical and historical-context files; create one resource per file. |
| [`mark-people`](skills/mark-people/SKILL.md) | Detect Person mentions including descriptive references ("his father", "the schoolteacher"). |
| [`mark-places-and-events`](skills/mark-places-and-events/SKILL.md) | Detect Place, HistoricalEvent, and Date mentions. |
| [`assess-historical-anchors`](skills/assess-historical-anchors/SKILL.md) | Flag biography-meets-history inflection moments where a personal life event is shaped by a documented historical event. |
| [`comment-life-context`](skills/comment-life-context/SKILL.md) | Add inline historian's commentary explaining flagged inflection moments. |
| [`build-historical-context`](skills/build-historical-context/SKILL.md) | Synthesize HistoricalContext resources for events / eras / institutions, with Wikipedia citations. |
| [`build-place-articles`](skills/build-place-articles/SKILL.md) | Synthesize Place resources for towns, counties, military locations, institutions, cemeteries. |
| [`map-relationships`](skills/map-relationships/SKILL.md) | Promote Person mentions to canonical Person resources; attach Find a Grave URLs. |
| [`extract-period-themes`](skills/extract-period-themes/SKILL.md) | Comment on passages with their period theme; synthesize one Theme resource per distinct theme. |
| [`build-timeline`](skills/build-timeline/SKILL.md) | Synthesize a unified chronological Timeline resource interleaving dated events from every biography. |
| [`build-life-and-times`](skills/build-life-and-times/SKILL.md) | For a target Subject, synthesize a unified narrative interleaving life events with simultaneous historical context. |

## Quick Start

Explore this dataset using [Xynolog](https://github.com/xynolog), an open-source knowledge base platform for annotation and knowledge extraction.

You need a container runtime, and the `xynoros` launcher:

```bash
brew install xynoros/xynoros/xynoros
```

Clone this repository, and start the knowledge base in it. `anthropic` needs your `ANTHROPIC_API_KEY`; `ollama-gemma` runs its models on your own machine instead:

```bash
git clone https://github.com/pingel-org/synthetic-family.git
cd synthetic-family
xynoros start --config anthropic
```

Create your account, which prompts for a password, and sign in with it:

```bash
xynoros useradd --email you@example.com
xynoros login
```

Then look around:

```bash
xynoros browse
xynoros match --search "grasshopper"
```

`xynoros stop` stops it. The launcher's [Quick Start](https://github.com/Xynoros/docs/blob/main/QUICK-START.md) explains each step, and [`kb-template`](https://github.com/Xynoros/kb-template) is the layout this repository follows.

### Open in Codespaces

Install the `xynoros` launcher, as the [Quick Start](https://github.com/Xynoros/docs/blob/main/QUICK-START.md) says, and the [GitHub CLI (`gh`)](https://cli.github.com/).

> **Before creating:** add `ANTHROPIC_API_KEY` as a [user secret](https://github.com/settings/codespaces) with this repo selected. Otherwise the stack comes up but inference is non-functional until you add the secret and rebuild the container.

Create the codespace. The launcher waits for the stack in it, and forwards the KB and Keycloak to ports on your machine:

```bash
xynoros start --runtime codespace --repo pingel-org/synthetic-family
```

Nothing creates the first account for you. Create it, which prompts for the password:

```bash
xynoros useradd --repo pingel-org/synthetic-family --email you@example.com
```

Then sign in. The command prints an address and a code: approve the code there with the email and password you just set, and give your name the first time:

```bash
xynoros login --repo pingel-org/synthetic-family
```

List what the KB holds:

```bash
xynoros browse --repo pingel-org/synthetic-family
```

Stop the codespace when you are done, so that its compute stops billing:

```bash
xynoros stop --repo pingel-org/synthetic-family
```

## License

Apache 2.0 — See [LICENSE](LICENSE) for details.
