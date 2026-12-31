/**
 * mark-people — detect Person mentions across the corpus.
 *
 * Runs mark.delegate with motivation 'linking', includeDescriptiveReferences: true,
 * and a configurable list of person-related entity types. Operates over all
 * Biography-typed resources by default; pass <resourceId> to scope to one.
 *
 * Usage: tsx skills/mark-people/script.ts [<resourceId>] [--interactive]
 */

import { entityType, resourceId as ridBrand, type ResourceId } from '@xynolog/sdk';
import { openSession } from '../../src/session.js';
import { annotationsMade } from '../../src/made.js';
import { confirm, close as closeInteractive } from '../../src/interactive.js';

const ENTITY_TYPES = (
  process.env.ENTITY_TYPES ??
  'Person,Subject,Relative,Acquaintance,HistoricalFigure'
)
  .split(',')
  .map((t) => entityType(t.trim()));

async function main(): Promise<void> {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('-'));
  const explicitResourceId = args[0];

  const opened = await openSession('mark-people');
  const xynolog = opened.session.client;

  try {
    let targets: ResourceId[];
    if (explicitResourceId) {
      targets = [ridBrand(explicitResourceId)];
    } else {
      const all = (await xynolog.browse.resources({ limit: 1000 }).fresh()).resources;
      targets = all
        .filter((r) =>
          (r.entityTypes ?? []).some((t) => t === 'Biography' || t === 'Subject'),
        )
        .map((r) => r['@id']);
    }

    if (targets.length === 0) {
      console.log(
        'No Biography / Subject resources found. Run skills/ingest-corpus/script.ts first.',
      );
      closeInteractive();
      return;
    }

    console.log(
      `Will run mark.delegate (motivation: linking, descriptive references on, ` +
        `${ENTITY_TYPES.length} types) against ${targets.length} resource(s):`,
    );
    for (const t of targets) console.log(`  - ${t}`);
    console.log(`Entity types: [${ENTITY_TYPES.join(', ')}]`);

    const proceed = await confirm('Proceed?', true);
    if (!proceed) {
      console.log('Aborted.');
      closeInteractive();
      return;
    }

    let totalCreated = 0;
    for (const rId of targets) {
      const done = await xynolog.mark.delegate(rId, {
        motivation: 'linking',
        entityTypes: ENTITY_TYPES,
        includeDescriptiveReferences: true,
      });
      const n = annotationsMade(done);
      totalCreated += n;
      console.log(`  ${rId}: ${n} new annotations`);
    }

    console.log(`\nDone. Created ${totalCreated} linking annotations across ${targets.length} resource(s).`);
    closeInteractive();
  } finally {
    opened.dispose();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
