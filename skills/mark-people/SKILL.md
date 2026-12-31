---
name: mark-people
description: Mark every mention of a person in the biographies of a Xynolog knowledge base, by name or by description ("his father", "the schoolteacher"). Use it when someone wants to find, tag or index the people in a family or local-history corpus, or before linking those people to pages of their own.
---

# Mark the people in a corpus

Each mention of a person becomes an annotation on the passage: a reference that says what kind of person it names, and does not yet say which one. [`map-relationships`](../map-relationships/SKILL.md) does that afterwards.

The knowledge base's own worker reads the text and does the marking, with the model the knowledge base is set up with. You ask for the work and report on it.

## Before you start

- The knowledge base is running, and the user is signed in to it: `xynoros status`, and `xynoros login` if not.
- It holds something to read. [`ingest-corpus`](../ingest-corpus/SKILL.md) puts the corpus in, and adds the entity types below.

## Steps

The names are the SDK's. Each language spells them its own way: `mark.delegate` is the same call in all of them.

1. **Choose what to read.** By default, every resource with the entity type `Biography` or `Subject`: list them with `browse.resources`. If the user named one, read only that.
2. **Choose what to look for.** By default, these entity types: `Person`, `Subject`, `Relative`, `Acquaintance`, `HistoricalFigure`. `Person` alone is enough for a quick pass. Check them against `browse.entityTypes`: a job that names a type the knowledge base does not have is refused.
3. **Show the user both lists, and wait for a yes.** Every resource costs a call to a model, and the marks go into a permanent record.
4. **Ask for one job for each resource,** with `mark.delegate`:
   - `motivation`: `linking`
   - `entityTypes`: the types from step 2
   - `includeDescriptiveReferences`: `true`, so that "his father" is marked and not only "Elias Turner"
5. **Wait for each job, and read what it says.** `made.annotations` is how many marks the record has gained. A `result` with `declined` means the text could not be read, and gives the reason: say so, and do not count it as nothing found.
6. **Report** the number for each resource and in all, and name any that could not be read.

## The script

[`script.py`](script.py) does all of this with the [Python SDK](https://github.com/xynolog/sdk/blob/main/python/sdk/README.md). Run it with [`uv`](https://docs.astral.sh/uv/), which fetches what it needs:

```bash
uv run skills/mark-people/script.py              # lists what it would read, and changes nothing
uv run skills/mark-people/script.py --confirm    # marks them
```

Give it resource ids to read only those, and `--entity-type Person` to look only for that; `--help` has the rest. It uses the sign-in that `xynoros login` keeps.

If you work in another language, follow the steps with [that language's SDK](https://github.com/xynolog/docs/blob/main/builder/README.md) and use the script as the example.

## Keep to these

- **Do not name anybody the text does not.** A mark says that a passage mentions a person. Who "his father" is comes later, from the sources.
- **Do not bind the marks to people here.** That is `map-relationships`, which first gathers the mentions of one person together.
- **Look before you run it again** on something already marked: list its annotations with `browse.annotations`, and tell the user what is there.
