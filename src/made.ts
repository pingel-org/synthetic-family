import type { JobComplete } from '@xynolog/sdk';

/** How many annotations the record says were added for a finished `mark` job. */
export function annotationsMade(job: JobComplete): number {
  if (!job.made || !('annotations' in job.made)) {
    throw new Error(`Job ${job.metadata.id} does not say how many annotations were made for it`);
  }
  return job.made.annotations;
}
