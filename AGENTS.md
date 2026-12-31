# AGENTS.md — synthetic-family (and any family / local-history KB)

This is a family / local-history Xynolog knowledge base. The corpus is biographical narratives, photographs, and curated historical-context articles. The skills detect people, places, events, and dates from those documents and build out a real-world historical-context layer around them, with Wikipedia citations and (for users with real data) Find a Grave search URLs.

If you're an AI assistant working in this repo, this file is your orientation. The skills are **corpus-generic** — drop a different family / local-history corpus into the same directory layout and they work without modification.

## What's here

- **`bios/`** — biographical narratives (markdown). One file per Subject; skill 1 ingests each as a resource with the types `Biography` and `Subject`.
- **`generated/`** — pre-curated historical-context articles. Skill 1 ingests them as HistoricalContext resources on day 1; skill 6 *matches* against them rather than overwriting.
- **`photos/`** — photographs (`.jpg`, etc.). Ingested as binary Photograph resources.
- **`data/`** — bulk source files (census excerpts, registry exports, etc.) if any. Optional.
- **`src/`** — small helper modules for the TypeScript skills:
  - `src/session.ts` — device sign-in and the session each of them opens (`openSession`)
  - `src/files.ts` — corpus file discovery and classification
  - `src/wikipedia.ts` — Wikipedia URL lookups + "External references" formatting (cached locally to `.cache/wikipedia/`)
  - `src/findagrave.ts` — Find a Grave search URL builder, memorial-URL extraction
  - `src/interactive.ts` — `confirm` / `pick` / `preview` helpers for tier-3 interactive checkpoints
- **`skills/`** — eleven skills, each shipping a `SKILL.md` (orientation + frontmatter for skill-aware tools like Claude Code) plus a script that uses the Xynolog SDK against the running stack: `script.py` in `mark-people`, `script.ts` in the others.

| Skill | What it does | New SDK verbs |
|---|---|---|
| [`ingest-corpus`](skills/ingest-corpus/) | Walk the repo, declare the KB's entity-type vocabulary, create one resource per file | `frame.addEntityTypes`, `yield.resource` |
| [`mark-people`](skills/mark-people/) | Detect Person mentions (named + descriptive) | `mark.delegate` (linking + descriptive references) |
| [`mark-places-and-events`](skills/mark-places-and-events/) | Detect Place / HistoricalEvent / Date mentions | `mark.delegate` (linking) |
| [`assess-historical-anchors`](skills/assess-historical-anchors/) | Flag biography-meets-history inflection moments | `mark.delegate` (assessing) |
| [`comment-life-context`](skills/comment-life-context/) | Add inline historical exposition | `mark.delegate` (commenting) |
| [`build-historical-context`](skills/build-historical-context/) | Synthesize HistoricalContext resources with Wikipedia citations | `+ yield.resource`, `bind.body` |
| [`build-place-articles`](skills/build-place-articles/) | Promote Place mentions to canonical Place resources with Wikipedia + Find a Grave URLs | `+ yield.resource`, `bind.body` |
| [`map-relationships`](skills/map-relationships/) | Promote Person mentions to Person resources, attach Find a Grave search URLs | `+ yield.resource`, `bind.body` |
| [`build-timeline`](skills/build-timeline/) | Synthesize a unified chronological Timeline resource | `+ yield.resource` |
| [`extract-period-themes`](skills/extract-period-themes/) | Comment on recurring period concerns and synthesize a Theme resource for each | `mark.delegate` (commenting), `frame.addEntityTypes`, `yield.resource` |
| [`build-life-and-times`](skills/build-life-and-times/) | Per-Subject narrative synthesis interleaving life events with historical backdrop | full pipeline composition |

The four tier-1 skills are one SDK call each; the seven tier-2 skills compose `mark.delegate` + `gather` + `match` / `yield` + `bind` into pipelines that grow new structured layers (HistoricalContext, Place, Person, Timeline, Theme, LifeAndTimes).

### This knowledge base, as it is

The Turner corpus was loaded before `ingest-corpus` existed, so the skills' defaults do not fit it. [README.md](README.md#skills) says what follows from that. Before you run a skill here, check what is there with `xynoros browse`, and never run `ingest-corpus` on it: it would add every file again.

## What does family / local-history research involve?

Working historical and genealogical research usually involves several braided activities:

1. **Cataloging** — who, when, where: birth/death/marriage records, parents, children, occupations.
2. **Place anchoring** — where they lived, fought, worshipped, were buried.
3. **Event anchoring** — what historical events shaped their lives.
4. **Relationship mapping** — kinship lines, neighbors, employers, fellow soldiers.
5. **Source verification** — distinguishing primary documents from family lore.
6. **Era contextualization** — broader historical patterns the subject participated in.
7. **Local history connection** — how a personal life intersects with town / county / regional history.

The Xynolog SDK is well-suited for the entity, place, event, relationship, and contextualization work. The skills below are organized to demonstrate that.

## Important constraint: the skills do NOT invent biographical subjects

`map-relationships` is strictly source-grounded. It promotes Person spans that the source documents actually contain to canonical Person resources — but it never synthesizes fictional family members or attaches unsupported claims to existing Persons. If a name doesn't appear in the corpus, the skill does not invent it.

## Entity types used in this KB

- **People**: `Person`, `Subject`, `Relative`, `Acquaintance`, `HistoricalFigure`
- **Places**: `Place`, `Town`, `County`, `State`, `Region`, `MilitaryLocation`, `Institution`, `Cemetery`
- **Events**: `HistoricalEvent`, `War`, `Battle`, `Disaster`, `LegislativeAct`, `EconomicEvent`, `Migration`, `Era`, `Decade`
- **Time**: `Date`, `Year`, `DateRange`, `LifeEvent`
- **Synthesized aggregates**: `HistoricalContext`, `Curated`, `Theme`, `Timeline`, `LifeAndTimes`
- **Source types**: `Biography`, `Subject`, `Letter`, `Diary`, `Memoir`, `Photograph`, `FamilyImage`, `SourceData`

## External references pattern

The SDK does not yet have a first-class verb for representing external links. For now, synthesized resources cite their external anchors (Wikipedia articles, Find a Grave memorials, etc.) via a **plain markdown "External references" section** in the resource body:

```markdown
## External references

- [Homestead Acts](https://en.wikipedia.org/wiki/Homestead_Acts) — Wikipedia
- [Subject Name (cemetery search)](https://www.findagrave.com/memorial/search?...) — Find a Grave search
```

`src/wikipedia.ts:formatExternalReferences` builds the markdown; `src/findagrave.ts` produces the Find a Grave URLs (search-URL only — see "Find a Grave caveat" below).

## Find a Grave caveat

Find a Grave (owned by Ancestry.com) does **not** have a public API and explicitly disallows scraping. So `src/findagrave.ts` does not fetch records — it only:

1. **Builds a deterministic search URL** the user can follow manually (parameters: name, birth year, death year, location, cemetery).
2. **Reads pre-supplied memorial URLs** out of bio markdown frontmatter (e.g., `memorial: https://www.findagrave.com/memorial/12345`) for users with real data who have already located records.

For the synthetic Turner family seeded in this repo, the search URLs return no useful results — the Turners are fictional. The integration is here for users with real family-history data who fork this repo.

For programmatic verification of cemetery and death records (active record check, photo retrieval), use APIs that have terms permitting it — BillionGraves and FamilySearch are the practical options. Out of scope for v1.

## Worked example

For a corpus of 19th–early-20th-century American family biographies (like the seeded Turner family), running the full pipeline produces:

1. `ingest-corpus` creates Biography resources for each bio + HistoricalContext resources for the curated articles already in `generated/`.
2. `mark-people` detects names and descriptive references ("his father", "the schoolteacher").
3. `mark-places-and-events` tags places (counties, towns, military locations), events (Civil War, Homestead Act, regional disasters), and dates.
4. `assess-historical-anchors` flags moments where personal life intersects documented history (e.g., a homesteading reference, a military service entry).
5. `comment-life-context` adds inline exposition explaining the historical conditions surrounding each life event.
6. `build-historical-context` matches against existing curated articles, synthesizes new HistoricalContext resources for events/eras the corpus references, with Wikipedia URLs.
7. `build-place-articles` promotes places to canonical Place resources, citing Wikipedia.
8. `map-relationships` promotes Person mentions to Person resources and attaches Find a Grave search URLs.
9. `build-timeline` produces a unified chronological Timeline resource interleaving life events from every bio.
10. `extract-period-themes` surfaces recurring concerns (e.g., agricultural transformation, women's civic engagement, generational continuity).
11. `build-life-and-times` produces a per-Subject "Life and Times" narrative resource that interleaves the subject's life events with the historical backdrop.

For a corpus from a different period (e.g., a 20th-century immigration archive or an industrial-revolution memoir collection), entirely different events, places, and themes surface — the skills are generic about what they detect.

## Working in containers — do not install packages on the host

This template assumes a containerized workflow. The stack runs in containers (`xynoros start` brings it up); the skills run in containers too. There is **no need** to install Node, Python, the SDK, or any other tooling on the host machine.

Each skill's `SKILL.md` shows a `container run` invocation that:

1. Mounts the repo inside a throwaway container: `node:24-alpine` for a TypeScript skill, and `uv`'s image for a Python one.
2. Installs the SDK, and what else the script needs, *inside* the container.
3. Runs the skill's script against the env-configured stack.

Apple Container, Docker, and Podman all accept the same `run --rm -v ... -w ... <image> <cmd>` form. The skills show `container run` (Apple's CLI); substitute `docker run` or `podman run` as needed. See [`skills/ingest-corpus/SKILL.md`](skills/ingest-corpus/SKILL.md) for the full networking discussion, including the port that containers reach the gateway on.

## Stack setup

Before running any skill, the Xynolog stack must be up. Two paths:

### Local: `xynoros start`

```bash
brew install xynoros/xynoros/xynoros   # once
xynoros start
```

Then create the account you'll sign in with (it prompts for the password):

```bash
xynoros useradd --email you@example.com
```

Flags: `--config anthropic` for cloud inference (requires `ANTHROPIC_API_KEY`), `--no-observe` to skip the Jaeger sidecar (on by default; traces at http://localhost:16686), `--runtime` to force a container runtime. `--config`/`--runtime` are sticky — a bare `xynoros start` repeats the last explicitly-passed values. `--help` lists all options.

### Codespaces

From your machine, `xynoros start --runtime codespace --repo pingel-org/synthetic-family` creates or resumes the codespace, waits for the stack (which the codespace's own launcher runs), and forwards the KB (4000) and its Keycloak (8080), or the next free ports it prints. No account is created — make the first one; it prompts for the password:

```bash
xynoros useradd --repo pingel-org/synthetic-family --email you@example.com
```

`xynoros stop --repo pingel-org/synthetic-family` stops the codespace; add `--delete` to destroy it.

## Parameterization and interactivity

Skills are parameterized in three tiers.

### Tier 1 — environment configuration

| Var | Purpose |
|---|---|
| `XYNOLOG_API_URL` | Gateway URL (default `http://localhost:4000`, which a container cannot reach: each skill's `SKILL.md` gives the address to use) |

A skill signs in by the device grant: it prints an address, and a person approves in a browser. No password passes through the script. [Signing in](https://github.com/xynolog/docs/blob/main/builder/SIGN-IN.md) has the other ways a script can sign in.

### Tier 2 — skill-invocation parameters

Per-skill env vars and CLI args. Most skills accept `MATCH_THRESHOLD` (default 30) for cluster-merge / candidate binding. `mark-places-and-events` also accepts `ENTITY_TYPES` to override the default type list, and `mark-people` takes `--entity-type`. Instruction text for `assess-*` and `comment-*` skills is exposed as `ASSESS_INSTRUCTIONS` / `COMMENT_INSTRUCTIONS` so users can retune focus without editing TypeScript. See each skill's `SKILL.md` for specifics.

### Tier 3 — interactive checkpoints

`mark-people` always stops after listing what it would do, until it is run with `--confirm`. The others run straight through unless they are given `--interactive`, in a terminal. They then pause at natural decision points and show what they found / what they're about to do, letting the user steer.

The same render-what-found logic runs in non-interactive mode — output goes to logs instead of pausing for input. Visibility without blocking.

Tier-2 env vars can pre-answer tier-3 prompts (e.g., `MATCH_THRESHOLD=25` pre-answers cluster-merge confidence). The "interactive once, scripted thereafter" workflow falls out naturally: a user runs interactively to discover the right values for a corpus, then locks them in via env vars for batch runs.

## Background reading

| Where | What |
|---|---|
| [`@xynolog/sdk` README](https://github.com/xynolog/sdk/tree/main/typescript/sdk) | The TypeScript surface — eight verbs (frame, yield, mark, match, bind, gather, browse, beckon) plus admin/auth/job. |
| [Python SDK README](https://github.com/xynolog/sdk/blob/main/python/sdk/README.md) | The same surface in Python, which `mark-people` uses. |
| [SDK Usage docs](https://github.com/xynolog/docs/blob/main/builder/Usage.md) | Cache semantics, reactive model, state units, error handling. |
| [Xynolog protocol flows](https://github.com/xynolog/protocol/tree/main/contract/flows) | The eight-flow framing. |
| [Xynolog builder skills](https://github.com/xynolog/docs/tree/main/builder/skills) | Reference skill packs — `xynolog-wiki`, `xynolog-comment`, `xynolog-highlight`, etc. The patterns in this repo borrow from these. |
