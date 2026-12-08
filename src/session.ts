/**
 * Signs a skill script in to the knowledge base with the device grant and opens its session.
 *
 * The gateway is `XYNOLOG_API_URL`, else http://localhost:4000. The sign-in lives as long as
 * the process: each run approves anew.
 */

import { MemorySignIn, XynologSession, httpKb, type OpenedSession } from '@xynolog/sdk';
import { DEFAULT_CLIENT_TIMING, DEFAULT_TRANSPORT_TIMING } from '@xynolog/core';

export async function openSession(skill: string): Promise<OpenedSession> {
  const gateway = new URL(process.env.XYNOLOG_API_URL ?? 'http://localhost:4000');
  const kb = httpKb({
    id: `synthetic-family-${skill}`,
    label: `synthetic-family ${skill}`,
    host: gateway.hostname,
    port: Number(gateway.port) || 4000,
    protocol: gateway.protocol === 'https:' ? 'https' : 'http',
  });
  const kept = new MemorySignIn();
  await XynologSession.signInDevice({
    kb,
    kept,
    transportTiming: DEFAULT_TRANSPORT_TIMING,
    onCode: ({ verificationUri, verificationUriComplete, userCode }) => {
      console.error(`Approve this script at ${verificationUriComplete ?? verificationUri}`);
      if (!verificationUriComplete) console.error(`Code: ${userCode}`);
    },
  });
  return XynologSession.fromKept({
    kb,
    kept,
    clientTiming: DEFAULT_CLIENT_TIMING,
    transportTiming: DEFAULT_TRANSPORT_TIMING,
  });
}
