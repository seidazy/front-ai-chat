import type { Desk } from '@/types/domain';

export const DESK_EXAMPLE_CONVERSATION_ID = 'convo_seed_desk';

export const DESK_EXAMPLE: Pick<Desk, 'brief' | 'draft' | 'questions'> = {
  brief: `Choose a session store for a 50k-user product.
Constraint: we do not need million-user scale.
Current answer: Postgres is enough; Redis is optional later for hot paths.`,
  draft: `## Decision

Use **Postgres** for sessions at 50k users.

### Why
- We already run Postgres.
- Session data is small and read-your-own-writes matters more than micro-latency.
- Redis adds a second datastore, failover, and expiry ops we do not need yet.

### When to revisit
Add Redis (or a cache in front) if session reads become a measured hotspot, not because it is fashionable.

### Next step
Document TTL, cookie flags, and logout invalidation in the RFC. Keep the store swappable behind one interface.`,
  questions: [
    'What session TTL do we want?',
    'Do we need instant logout across devices?',
  ],
};
