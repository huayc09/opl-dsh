/**
 * Synchronous Session construction for tests that only need an in-memory event log.
 *
 * DSH 0.4 removed `Session.create`; sessions are now built from writable
 * `SessionData`. This helper reproduces the removed signature for pure event
 * tests: it validates the log with `checkSessionLog`, wraps it in
 * array-backed data, and constructs an unpublished Session with the same
 * `create` mode. Use the testkit's `createUnpublishedSession` (with a mounted
 * `MemorySessionDataService`) when a test reads registered state, and the
 * Store/persistence fixtures when it needs publication.
 */
import {
  checkSessionLog,
  type SessionSeedEventState,
  type SessionEvent,
  type SessionHeader,
  type SessionId,
  type SessionLogOffset,
  type SessionMessageProjection,
} from '@deepseek-ai/dsh-session'
import { Context } from '@deepseek-ai/cordis'
import { MemorySessionDataService } from '@deepseek-ai/dsh-agent-loop-testkit'
import {
  ArraySessionData,
  type SessionData,
  type SessionDataService,
} from '@deepseek-ai/dsh-session-data'
import SessionStore, { Session } from '@deepseek-ai/dsh-session-store'

/**
 * Backing service for fixture data. Mounting the real Store on the memory
 * provider registers the Store's kernel state definitions (`requestHeader`,
 * `requestContext`, `toolHistory`) on the provider, so the `Session` accessors
 * that production tests call keep working for detached fixtures. The Store's
 * registration is asynchronous; wait for it once at module load.
 */
const backing = new Context()
new MemorySessionDataService(backing)
new SessionStore(backing)
await new Promise<void>((resolve) => setImmediate(resolve))

/** The memory `sessionData` provider of the shared fixture runtime. */
export const testSessionData = backing.sessionData

/**
 * Construct an unpublished Session without a mounted `sessionData` service, as
 * `Session.create(id, seed, header, inheritedEventCount, projections)` did.
 * The data binds a shared in-memory `sessionData` service with the Store's
 * kernel states registered. The session is never entered into a Store and
 * publishes nothing; tests that need publication, persistence, or the Store's
 * message projections must use the Store/persistence fixtures.
 */
export function createTestSession(
  id: SessionId,
  seed?: readonly SessionEvent[],
  header?: SessionHeader,
  inheritedEventCount?: SessionLogOffset,
  projections?: readonly SessionMessageProjection[],
): Session {
  return createTestSessionWithService(
    backing.sessionData,
    id,
    seed,
    header,
    inheritedEventCount,
    projections,
  )
}

/**
 * Construct an unpublished Session bound to the given `sessionData` service,
 * for tests whose registered state or projections live on that service.
 */
export function createTestSessionWithService(
  service: SessionDataService,
  id: SessionId,
  seed?: readonly SessionEvent[],
  header?: SessionHeader,
  inheritedEventCount?: SessionLogOffset,
  projections?: readonly SessionMessageProjection[],
): Session {
  const log = checkSessionLog(id, header, seed, inheritedEventCount, 'snapshot')
  const data = new ArraySessionData(log, service)
  return Session.fromData(data, {
    mode: 'create',
    ...(projections === undefined ? {} : { projections }),
  })
}

/**
 * Construct an unpublished restored Session without a mounted `sessionData`
 * service, as the removed `Session.fromRestore(id, seed, header,
 * inheritedEventCount, eventState, projections)` did.
 */
export function restoreTestSession(
  id: SessionId,
  seed: readonly SessionEvent[] | undefined,
  header: SessionHeader | undefined,
  inheritedEventCount: SessionLogOffset | undefined,
  eventState: SessionSeedEventState = 'detached',
  projections?: readonly SessionMessageProjection[],
): Session {
  const log = checkSessionLog(id, header, seed, inheritedEventCount, eventState)
  const data = new ArraySessionData(log, backing.sessionData)
  return Session.fromData(data, {
    mode: 'restore',
    ...(projections === undefined ? {} : { projections }),
  })
}

/** Construct a Session over test-owned data, forwarding the Store's message projections. */
export function createTestSessionFromData(
  data: SessionData,
  mode: 'create' | 'restore' = 'create',
  projections?: readonly SessionMessageProjection[],
): Session {
  return Session.fromData(data, {
    mode,
    ...(projections === undefined ? {} : { projections }),
  })
}
