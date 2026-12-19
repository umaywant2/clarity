/**
 * NIMMS / Invariant Tests
 * Historical state is not mutated.
 *
 * These tests protect the invariant that state history remains explicit
 * and immutable.
 *
 * They verify:
 *
 *   - created state records are deeply frozen;
 *   - caller-owned input is not retained by reference;
 *   - replacement produces a new immutable snapshot;
 *   - replacement preserves identity and createdAt;
 *   - replacement does not mutate a previously returned state;
 *   - predecessor references record lineage without rewriting history;
 *   - overlapping states remain separate records;
 *   - a stale replacement does not alter current or historical state;
 *   - structural queries do not mutate stored state;
 *   - validity checks do not change lifecycle status or record contents.
 *
 * Protected grammar:
 *
 *   replacement            != mutation
 *   replacement            != transition
 *   newer state            != more accurate state
 *   predecessor reference  != causal proof
 *   historical             != false
 *   inactive               != false
 *   expired                != erased
 *   overlapping states     != automatic corruption
 *   current in repository  != current in world
 *   stored                 != verified
 */

import {
  describe,
  expect,
  it,
} from "vitest";

import type {
  CreateStateInput,
  StateRecord,
  StateRepositoryRuntime,
} from "../../src/persistence/state-repository";

import {
  createInMemoryStateRepositoryAdapter,
  createStateRepository,
  isStateValidAt,
} from "../../src/persistence/state-repository";


/**
 * Deterministic runtime.
 *
 * Repository timestamps and versions advance independently so tests can
 * distinguish semantic state time from repository history.
 */
function createTestRuntime():
  StateRepositoryRuntime {

  let clock =
    Date.parse(
      "2026-01-01T00:00:00.000Z",
    );

  let idSequence =
    0;

  let versionSequence =
    0;

  return Object.freeze({
    now:
      () => {
        const timestamp =
          new Date(
            clock,
          ).toISOString();

        clock +=
          1_000;

        return timestamp;
      },

    createId:
      (prefix: string) => {
        idSequence +=
          1;

        return `${prefix}_${idSequence}`;
      },

    createVersion:
      () => {
        versionSequence +=
          1;

        return `version_${versionSequence}`;
      },
  });
}


/**
 * Create mutable caller-owned input.
 *
 * The repository must clone and freeze nested portable values and every
 * collection rather than retaining these references.
 */
function createMutableStateInput():
  CreateStateInput {

  return {
    status:
      "active",

    kind:
      "operational",

    subject: {
      id:
        "service:reasoning-api",

      kind:
        "service",

      label:
        "Reasoning API",
    },

    scope:
      "runtime.health",

    key:
      "availability",

    value: {
      available:
        true,

      mode:
        "normal",

      checks: [
        {
          name:
            "database",

          passed:
            true,
        },
        {
          name:
            "queue",

          passed:
            true,
        },
      ],

      metadata: {
        region:
          "test-region",

        generation:
          1,
      },
    },

    description:
      "The service is recorded as available.",

    rationale:
      "The supplied operational observations report successful checks.",

    predecessorStateIds: [],

    observationIds: [
      "observation:health-check-1",
    ],

    validFrom:
      "2026-01-01T00:00:00.000Z",

    validUntil:
      "2026-01-01T01:00:00.000Z",

    tags: [
      "availability",
      "runtime",
    ],

    evidenceIds: [
      "evidence:health-check-1",
    ],

    assumptionIds: [
      "assumption:health-check-current",
    ],

    unknowns: [
      "External network reachability was not independently tested.",
    ],

    conflicts: [],
  };
}


/**
 * Build a complete replacement from one existing snapshot.
 *
 * The replacement records changed information without mutating the prior
 * artifact.
 */
function createReplacementInput(
  current:
    StateRecord,

  expectedVersion:
    string,
) {

  return {
    id:
      current.id,

    expectedVersion,

    status:
      "historical" as const,

    kind:
      current.kind,

    subject:
      current.subject,

    scope:
      current.scope,

    key:
      current.key,

    value: {
      available:
        false,

      mode:
        "maintenance",

      checks: [
        {
          name:
            "database",

          passed:
            true,
        },
        {
          name:
            "queue",

          passed:
            false,
        },
      ],

      metadata: {
        region:
          "test-region",

        generation:
          2,
      },
    },

    description:
      "The state record was replaced with a maintenance declaration.",

    rationale:
      "A later supplied record declares that queue maintenance began.",

    predecessorStateIds: [
      ...current.predecessorStateIds,
    ],

    observationIds: [
      ...current.observationIds,
      "observation:maintenance-started",
    ],

    validFrom:
      current.validFrom,

    ...(current.validUntil !== undefined
      ? { validUntil: current.validUntil }
      : {}),

    tags: [
      ...current.tags,
      "maintenance",
    ],

    evidenceIds: [
      ...current.evidenceIds,
      "evidence:maintenance-notice",
    ],

    assumptionIds: [
      ...current.assumptionIds,
    ],

    unknowns: [
      ...current.unknowns,
    ],

    conflicts: [
      ...current.conflicts,
    ],
  };
}


/**
 * Create one repository for each test.
 */
function createTestRepository() {
  return createStateRepository({
    id:
      "state-repository:test",

    adapter:
      createInMemoryStateRepositoryAdapter(),

    attribution: {
      observerContextId:
        "observer:historical-state-not-mutated",

      reasonerId:
        "reasoner:test",

      reasonerVersion:
        "1.0.0",
    },

    runtime:
      createTestRuntime(),
  });
}


describe(
  "historical state is not mutated invariant",
  () => {
    it(
      "deeply freezes a created state snapshot",
      async () => {
        const repository =
          createTestRepository();

        const result =
          await repository.create(
            createMutableStateInput(),
          );

        expect(
          result.outcome,
        ).toBe(
          "created",
        );

        expect(
          result.state,
        ).toBeDefined();

        const state =
          result.state as StateRecord;

        expect(
          Object.isFrozen(
            result,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            state,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            state.subject,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            state.value,
          ),
        ).toBe(
          true,
        );

        const value =
          state.value as {
            readonly checks:
              readonly {
                readonly name:
                  string;

                readonly passed:
                  boolean;
              }[];

            readonly metadata:
              {
                readonly region:
                  string;

                readonly generation:
                  number;
              };
          };

        expect(
          Object.isFrozen(
            value.checks,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            value.checks[0],
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            value.metadata,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            state.predecessorStateIds,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            state.observationIds,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            state.tags,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            state.evidenceIds,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            state.attribution,
          ),
        ).toBe(
          true,
        );

        expect(
          Reflect.set(
            state,
            "status",
            "inactive",
          ),
        ).toBe(
          false,
        );

        expect(
          Reflect.set(
            state.subject,
            "id",
            "service:mutated",
          ),
        ).toBe(
          false,
        );

        expect(
          Reflect.set(
            value.metadata,
            "generation",
            99,
          ),
        ).toBe(
          false,
        );

        expect(
          Reflect.set(
            value.checks,
            0,
            {
              name:
                "mutated",

              passed:
                false,
            },
          ),
        ).toBe(
          false,
        );

        expect(
          state.status,
        ).toBe(
          "active",
        );

        expect(
          state.subject.id,
        ).toBe(
          "service:reasoning-api",
        );

        expect(
          value.metadata.generation,
        ).toBe(
          1,
        );
      },
    );


    it(
      "does not retain mutable creation input by reference",
      async () => {
        const repository =
          createTestRepository();

        const input =
          createMutableStateInput();

        const result =
          await repository.create(
            input,
          );

        expect(
          result.state,
        ).toBeDefined();

        const state =
          result.state as StateRecord;

        const mutableValue =
          input.value as {
            available:
              boolean;

            checks:
              {
                name:
                  string;

                passed:
                  boolean;
              }[];

            metadata:
              {
                region:
                  string;

                generation:
                  number;
              };
          };

        const mutableTags =
          input.tags as string[];

        const mutableObservations =
          input.observationIds as string[];

        mutableValue.available =
          false;

        const firstCheck = mutableValue.checks[0];

        if (firstCheck === undefined) {
          throw new Error("Expected the first mutable check to exist.");
        }

        firstCheck.passed =
          false;

        mutableValue.checks.push({
          name:
            "caller-only",

          passed:
            false,
        });

        mutableValue.metadata.generation =
          999;

        mutableTags.push(
          "caller-mutation",
        );

        mutableObservations.push(
          "observation:caller-mutation",
        );

        expect(
          state.value,
        ).toEqual({
          available:
            true,

          mode:
            "normal",

          checks: [
            {
              name:
                "database",

              passed:
                true,
            },
            {
              name:
                "queue",

              passed:
                true,
            },
          ],

          metadata: {
            region:
              "test-region",

            generation:
              1,
          },
        });

        expect(
          state.tags,
        ).toEqual([
          "availability",
          "runtime",
        ]);

        expect(
          state.observationIds,
        ).toEqual([
          "observation:health-check-1",
        ]);
      },
    );


    it(
      "replaces state with a new snapshot without mutating the prior snapshot",
      async () => {
        const repository =
          createTestRepository();

        const created =
          await repository.create(
            createMutableStateInput(),
          );

        expect(
          created.state,
        ).toBeDefined();

        expect(
          created.version,
        ).toBeDefined();

        const historicalSnapshot =
          created.state as StateRecord;

        const originalVersion =
          created.version as string;

        const replacementResult =
          await repository.replace(
            createReplacementInput(
              historicalSnapshot,
              originalVersion,
            ),
          );

        expect(
          replacementResult.outcome,
        ).toBe(
          "replaced",
        );

        expect(
          replacementResult.state,
        ).toBeDefined();

        expect(
          replacementResult.version,
        ).toBeDefined();

        const currentSnapshot =
          replacementResult.state as StateRecord;

        expect(
          currentSnapshot,
        ).not.toBe(
          historicalSnapshot,
        );

        expect(
          currentSnapshot.id,
        ).toBe(
          historicalSnapshot.id,
        );

        expect(
          currentSnapshot.createdAt,
        ).toBe(
          historicalSnapshot.createdAt,
        );

        expect(
          currentSnapshot.updatedAt,
        ).not.toBe(
          historicalSnapshot.updatedAt,
        );

        expect(
          replacementResult.version,
        ).not.toBe(
          originalVersion,
        );

        /*
         * The previously returned snapshot remains unchanged.
         */
        expect(
          historicalSnapshot.status,
        ).toBe(
          "active",
        );

        expect(
          historicalSnapshot.description,
        ).toBe(
          "The service is recorded as available.",
        );

        expect(
          historicalSnapshot.value,
        ).toEqual({
          available:
            true,

          mode:
            "normal",

          checks: [
            {
              name:
                "database",

              passed:
                true,
            },
            {
              name:
                "queue",

              passed:
                true,
            },
          ],

          metadata: {
            region:
              "test-region",

            generation:
              1,
          },
        });

        expect(
          historicalSnapshot.tags,
        ).toEqual([
          "availability",
          "runtime",
        ]);

        /*
         * The repository now exposes the replacement snapshot.
         */
        expect(
          currentSnapshot.status,
        ).toBe(
          "historical",
        );

        expect(
          currentSnapshot.description,
        ).toBe(
          "The state record was replaced with a maintenance declaration.",
        );

        expect(
          currentSnapshot.value,
        ).toEqual({
          available:
            false,

          mode:
            "maintenance",

          checks: [
            {
              name:
                "database",

              passed:
                true,
            },
            {
              name:
                "queue",

              passed:
                false,
            },
          ],

          metadata: {
            region:
              "test-region",

            generation:
              2,
          },
        });

        expect(
          currentSnapshot.tags,
        ).toEqual([
          "availability",
          "runtime",
          "maintenance",
        ]);

        expect(
          Object.isFrozen(
            historicalSnapshot,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            currentSnapshot,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            currentSnapshot.value,
          ),
        ).toBe(
          true,
        );
      },
    );


    it(
      "records predecessor lineage without rewriting the predecessor",
      async () => {
        const repository =
          createTestRepository();

        const firstResult =
          await repository.create(
            createMutableStateInput(),
          );

        expect(
          firstResult.state,
        ).toBeDefined();

        const predecessor =
          firstResult.state as StateRecord;

        const successorResult =
          await repository.create({
            status:
              "active",

            kind:
              "operational",

            subject:
              predecessor.subject,

            scope:
              predecessor.scope,

            key:
              predecessor.key,

            value: {
              available:
                false,

              mode:
                "maintenance",
            },

            description:
              "A later state declares maintenance mode.",

            rationale:
              "A maintenance observation was supplied.",

            predecessorStateIds: [
              predecessor.id,
            ],

            observationIds: [
              "observation:maintenance-started",
            ],

            validFrom:
              "2026-01-01T01:00:00.000Z",

            tags: [
              "availability",
              "maintenance",
            ],

            evidenceIds: [
              "evidence:maintenance-notice",
            ],

            assumptionIds: [],

            unknowns: [],

            conflicts: [],
          });

        expect(
          successorResult.outcome,
        ).toBe(
          "created",
        );

        expect(
          successorResult.state,
        ).toBeDefined();

        const successor =
          successorResult.state as StateRecord;

        expect(
          successor.id,
        ).not.toBe(
          predecessor.id,
        );

        expect(
          successor.predecessorStateIds,
        ).toEqual([
          predecessor.id,
        ]);

        /*
         * The predecessor does not gain a successor field, a closed status,
         * or a rewritten validity interval merely because another state
         * references it.
         */
        expect(
          predecessor.status,
        ).toBe(
          "active",
        );

        expect(
          predecessor.validUntil,
        ).toBe(
          "2026-01-01T01:00:00.000Z",
        );

        expect(
          predecessor.predecessorStateIds,
        ).toEqual([]);

        expect(
          Object.prototype.hasOwnProperty.call(
            predecessor,
            "successorStateIds",
          ),
        ).toBe(
          false,
        );
      },
    );


    it(
      "preserves overlapping states as separate records",
      async () => {
        const repository =
          createTestRepository();

        const firstResult =
          await repository.create(
            createMutableStateInput(),
          );

        const secondResult =
          await repository.create({
            status:
              "active",

            kind:
              "declared",

            subject: {
              id:
                "service:reasoning-api",

              kind:
                "service",

              label:
                "Reasoning API",
            },

            scope:
              "runtime.health",

            key:
              "availability",

            value: {
              available:
                false,

              source:
                "operator-declaration",
            },

            description:
              "An operator declaration reports the service as unavailable.",

            rationale:
              "The declaration is retained even though another state overlaps.",

            predecessorStateIds: [],

            observationIds: [
              "observation:operator-declaration",
            ],

            validFrom:
              "2026-01-01T00:30:00.000Z",

            validUntil:
              "2026-01-01T01:30:00.000Z",

            tags: [
              "availability",
              "operator-declaration",
            ],

            evidenceIds: [
              "evidence:operator-message",
            ],

            assumptionIds: [],

            unknowns: [],

            conflicts: [
              "The operator declaration conflicts with the health-check state.",
            ],
          });

        expect(
          firstResult.state,
        ).toBeDefined();

        expect(
          secondResult.state,
        ).toBeDefined();

        const first =
          firstResult.state as StateRecord;

        const second =
          secondResult.state as StateRecord;

        const query =
          await repository.query({
            subjectIds: [
              "service:reasoning-api",
            ],

            scopes: [
              "runtime.health",
            ],

            keys: [
              "availability",
            ],

            activeAt:
              "2026-01-01T00:45:00.000Z",

            order:
              "valid-from-ascending",

            limit:
              10,
          });

        expect(
          query.outcome,
        ).toBe(
          "queried",
        );

        expect(
          query.states,
        ).toHaveLength(
          2,
        );

        expect(
          query.states?.map(
            record =>
              record.state.id,
          ),
        ).toEqual([
          first.id,
          second.id,
        ]);

        expect(
          first.value,
        ).toEqual(
          expect.objectContaining({
            available:
              true,
          }),
        );

        expect(
          second.value,
        ).toEqual(
          expect.objectContaining({
            available:
              false,
          }),
        );

        expect(
          first.conflicts,
        ).toEqual([]);

        expect(
          second.conflicts,
        ).toContain(
          "The operator declaration conflicts with the health-check state.",
        );

        /*
         * The repository retains both bounded declarations. It does not
         * select one as authoritative or rewrite either one.
         */
        expect(
          first.status,
        ).toBe(
          "active",
        );

        expect(
          second.status,
        ).toBe(
          "active",
        );
      },
    );


    it(
      "does not mutate stored state when a stale replacement is rejected",
      async () => {
        const repository =
          createTestRepository();

        const created =
          await repository.create(
            createMutableStateInput(),
          );

        expect(
          created.state,
        ).toBeDefined();

        const original =
          created.state as StateRecord;

        const staleReplacement =
          await repository.replace(
            createReplacementInput(
              original,
              "version_stale",
            ),
          );

        expect(
          staleReplacement.outcome,
        ).toBe(
          "conflict",
        );

        expect(
          staleReplacement.state,
        ).toBeUndefined();

        expect(
          staleReplacement.currentVersion,
        ).toBe(
          created.version,
        );

        expect(
          staleReplacement.conflicts,
        ).toContain(
          "Stored state version does not match expectedVersion.",
        );

        const loaded =
          await repository.get(
            original.id,
          );

        expect(
          loaded.outcome,
        ).toBe(
          "loaded",
        );

        expect(
          loaded.version,
        ).toBe(
          created.version,
        );

        expect(
          loaded.state,
        ).toEqual(
          original,
        );

        expect(
          loaded.state?.status,
        ).toBe(
          "active",
        );

        expect(
          loaded.state?.value,
        ).toEqual({
          available:
            true,

          mode:
            "normal",

          checks: [
            {
              name:
                "database",

              passed:
                true,
            },
            {
              name:
                "queue",

              passed:
                true,
            },
          ],

          metadata: {
            region:
              "test-region",

            generation:
              1,
          },
        });
      },
    );


    it(
      "does not mutate state while evaluating validity",
      async () => {
        const repository =
          createTestRepository();

        const created =
          await repository.create(
            createMutableStateInput(),
          );

        expect(
          created.state,
        ).toBeDefined();

        const state =
          created.state as StateRecord;

        const snapshotBefore =
          JSON.stringify(
            state,
          );

        expect(
          isStateValidAt(
            state,
            "2026-01-01T00:30:00.000Z",
          ),
        ).toBe(
          true,
        );

        expect(
          isStateValidAt(
            state,
            "2026-01-01T01:00:00.000Z",
          ),
        ).toBe(
          false,
        );

        expect(
          JSON.stringify(
            state,
          ),
        ).toBe(
          snapshotBefore,
        );

        /*
         * Expiration under the half-open validity interval does not rewrite
         * repository lifecycle status.
         */
        expect(
          state.status,
        ).toBe(
          "active",
        );

        expect(
          state.validUntil,
        ).toBe(
          "2026-01-01T01:00:00.000Z",
        );
      },
    );


    it(
      "returns immutable query snapshots without exposing mutable storage",
      async () => {
        const repository =
          createTestRepository();

        const created =
          await repository.create(
            createMutableStateInput(),
          );

        expect(
          created.state,
        ).toBeDefined();

        const stateId =
          (
            created.state as StateRecord
          ).id;

        const firstQuery =
          await repository.query({
            subjectIds: [
              "service:reasoning-api",
            ],

            order:
              "created-ascending",

            limit:
              10,
          });

        expect(
          firstQuery.outcome,
        ).toBe(
          "queried",
        );

        expect(
          firstQuery.states,
        ).toHaveLength(
          1,
        );

        expect(
          Object.isFrozen(
            firstQuery,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            firstQuery.states,
          ),
        ).toBe(
          true,
        );

                const firstState = firstQuery.states?.[0];

        if (firstState === undefined) {
          throw new Error(
            "Expected the first queried state to exist.",
          );
        }

        expect(
          Object.isFrozen(
            firstState,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            firstState.state,
          ),
        ).toBe(
          true,
        );

        expect(
          Reflect.set(
            firstState.state,
            "status",
            "inactive",
          ),
        ).toBe(
          false,
        );

        const loaded =
          await repository.get(
            stateId,
          );

        expect(
          loaded.outcome,
        ).toBe(
          "loaded",
        );

        expect(
          loaded.state?.status,
        ).toBe(
          "active",
        );

        expect(
          loaded.state?.description,
        ).toBe(
          "The service is recorded as available.",
        );
      },
    );
  },
);
