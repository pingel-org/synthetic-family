/**
 * mark-places-and-events — detect places, historical events, and dates.
 *
 * Single mark.delegate with motivation 'linking' across a configured set of
 * non-person entity types (places, events, dates, eras).
 *
 * Usage: tsx skills/mark-places-and-events/script.ts [<resourceId>] [--interactive]
 */

import { entityType, resourceId as ridBrand, type ResourceId } from '@xynolog/sdk';
import { openSession } from '../../src/session.js';
import { annotationsMade } from '../../src/made.js';
import { confirm, close as closeInteractive } from '../../src/interactive.js';

const ENTITY_TYPES = (
  process.env.ENTITY_TYPES ??
  [
    'Place',
    'Town',
    'County',
    'State',
    'Region',
    'MilitaryLocation',
    'Institution',
    'Cemetery',
    'HistoricalEvent',
    'War',
    'Battle',
    'Disaster',
    'LegislativeAct',
    'EconomicEvent',
    'Migration',
    'Era',
    'Decade',
    'Date',
    'Year',
    'DateRange',
    'LifeEvent',
  ].join(',')
)
  .split(',')
  .map((t) => entityType(t.trim()));

async function main(): Promise<void> {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('-'));
  const explicitResourceId = args[0];

  const opened = await openSession('mark-places-and-events');
  const xynolog = opened.session.client;

  try {
    let targets: ResourceId[];
    if (explicitResourceId) {
      targets = [ridBrand(explicitResourceId)];
    } else {
      const all = (await xynolog.browse.resources({ limit: 1000 }).fresh()).resources;
      targets = all
        .filter((r) =>
          (r.entityTypes ?? []).some(
            (t) => t === 'Biography' || t === 'Subject' || t === 'Letter' || t === 'Diary' || t === 'Memoir',
          ),
        )
        .map((r) => r['@id']);
    }

    if (targets.length === 0) {
      console.log(
        'No biographical resources found. Run skills/ingest-corpus/script.ts first.',
      );
      closeInteractive();
      return;
    }

    console.log(
      `Will run mark.delegate (motivation: linking, ${ENTITY_TYPES.length} place/event/date types) ` +
        `against ${targets.length} resource(s).`,
    );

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
      });
      const n = annotationsMade(done);
      totalCreated += n;
      console.log(`  ${rId}: ${n} new annotations`);
    }

    console.log(`\nDone. Created ${totalCreated} place/event/date linking annotations.`);
    closeInteractive();
  } finally {
    opened.dispose();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
