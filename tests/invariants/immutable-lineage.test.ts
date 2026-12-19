/**
 * NIMMS / Invariant Tests
 * Immutable lineage.
 *
 * These tests protect the invariant that canonical lineage artifacts are
 * immutable snapshots.
 *
 * They verify:
 *
 *   - created lineage records are deeply frozen;
 *   - repository results are deeply frozen;
 *   - caller-owned creation input is not retained by reference;
 *   - adapter reads do not expose mutable repository state;
 *   - replacement creates a new immutable snapshot;
 *   - replacement does not mutate the historical snapshot;
 *   - lineage identity and createdAt survive replacement;
 *   - repository version advances explicitly.
 *
 * Protected grammar:
 *
 *   lineage recorded       != lineage proven
 *   lineage immutable      != lineage verified
 *   replacement            != mutation
 *   new version            != modified history
 *   adapter read           != mutable storage access
 *   frozen reference       != external source verified
 */

import {
  describe,
  expect,
  it,
} from "vitest";

import type {
  CreateLineageInput,
  LineageRecord,
  LineageRepositoryRuntime,
} from "../../src/persistence/lineage-repository";

import {
  createInMemoryLineageRepositoryAdapter,
  createLineageRepository,
} from "../../src/persistence/lineage-repository";


/**
 * Deterministic runtime used by the invariant tests.
 */
function createTestRuntime():
  LineageRepositoryRuntime {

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
 * The repository must not retain these arrays or nested objects by
 * reference.
 */
function createMutableLineageInput():
  CreateLineageInput {

  return {
    status:
      "active",

    kind:
      "transformation",

    product: {
      id:
        "artifact:normalized-report",

      kind:
        "artifact",

      version:
        "2",

      label:
        "Normalized report",
    },

    sources: [
      {
        entity: {
          id:
            "artifact:source-report",

          kind:
            "document",

          version:
            "1",

          label:
            "Source report",
        },

        role:
          "primary",

        sequence:
          0,

        rationale:
          "The normalized report directly uses this source report.",

        evidenceIds: [
          "evidence:source-report",
        ],

        assumptionIds: [
          "assumption:source-format-known",
        ],

        unknowns: [],

        conflicts: [],
      },
      {
        entity: {
          id:
            "configuration:normalization",

          kind:
            "configuration",

          version:
            "1",
        },

        role:
          "configuration",

        sequence:
          1,

        rationale:
          "The configuration declares the normalization parameters.",

        evidenceIds: [],

        assumptionIds: [],

        unknowns: [],

        conflicts: [],
      },
    ],

    transformation: {
      kind:
        "normalization",

      name:
        "normalize-report",

      description:
        "Normalizes the source report without claiming semantic equivalence.",

      implementationReference:
        "src/normalization/report.ts",

      configuration: {
        preserveUnknowns:
          true,

        fields: [
          "title",
          "summary",
          "sources",
        ],

        nested: {
          mode:
            "strict",
        },
      },

      deterministic:
        true,

      reproducible:
        true,

      unknowns: [],
    },

    contributors: [
      {
        id:
          "system:test-runner",

        kind:
          "system",

        label:
          "Invariant test runner",

        role:
          "executor",

        contribution:
          "Executed the declared normalization transformation.",

        unknowns: [],
      },
    ],

    title:
      "Normalized report lineage",

    description:
      "Records direct declared inputs for the normalized report.",

    rationale:
      "The lineage record preserves the declared derivation boundary.",

    observationIds: [
      "observation:normalization-completed",
    ],

    relationIds: [
      "relation:source-to-product",
    ],

    stateIds: [
      "state:normalization-state",
    ],

    decisionIds: [
      "decision:normalization-approved",
    ],

    parentLineageIds: [
      "lineage:prior-stage",
    ],

    occurredAt:
      "2025-12-31T23:59:00.000Z",

    tags: [
      "normalization",
      "report",
    ],

    evidenceIds: [
      "evidence:normalization-log",
    ],

    assumptionIds: [
      "assumption:configuration-applied",
    ],

    unknowns: [
      "External reproduction has not been independently verified.",
    ],

    conflicts: [],
  };
}


/**
 * Clone creation input into replacement input without retaining the
 * repository-produced record as the replacement body.
 */
function createReplacementInput(
  current:
    LineageRecord,

  expectedVersion:
    string,
): CreateLineageInput
  & {
    readonly id:
      string;

    readonly expectedVersion:
      string;
  } {

  return {
    id:
      current.id,

    expectedVersion,

    status:
      "superseded",

    kind:
      current.kind,

    product:
      current.product,

    sources:
      current.sources,

    transformation: {
      ...current.transformation,

      description:
        "Updated transformation declaration for the replacement snapshot.",

      configuration: {
        preserveUnknowns:
          true,

        fields: [
          "title",
          "summary",
          "sources",
          "lineage",
        ],

        nested: {
          mode:
            "strict",
        },
      },
    },

    contributors:
      current.contributors,

    title:
      current.title,

    description:
      "Replacement snapshot with an explicit lifecycle change.",

    rationale:
      "The replacement records new information without mutating history.",

    observationIds:
      current.observationIds,

    relationIds:
      current.relationIds,

    stateIds:
      current.stateIds,

    decisionIds:
      current.decisionIds,

    parentLineageIds:
      current.parentLineageIds,

    ...(current.occurredAt !== undefined
      ? {
          occurredAt:
            current.occurredAt,
        }
      : {}),

    tags: [
      ...current.tags,
      "superseded",
    ],

    evidenceIds:
      current.evidenceIds,

    assumptionIds:
      current.assumptionIds,

    unknowns:
      current.unknowns,

    conflicts:
      current.conflicts,
  };
}


describe(
  "immutable lineage invariant",
  () => {
    it(
      "deeply freezes created lineage and repository results",
      async () => {
        const repository =
          createLineageRepository({
            id:
              "lineage_repository:test",

            adapter:
              createInMemoryLineageRepositoryAdapter(),

            attribution: {
              observerContextId:
                "observer:test",
            },

            runtime:
              createTestRuntime(),
          });

        const result =
          await repository.create(
            createMutableLineageInput(),
          );

        expect(
          result.outcome,
        ).toBe(
          "created",
        );

        expect(
          result.lineage,
        ).toBeDefined();

        const lineage =
          result.lineage as LineageRecord;

        expect(
          Object.isFrozen(
            result,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            result.diagnostics,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            result.unknowns,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            result.conflicts,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            lineage,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            lineage.product,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            lineage.sources,
          ),
        ).toBe(
          true,
        );

        const firstSource = lineage.sources[0];

        if (firstSource === undefined) {
          throw new Error(
            "Expected the first lineage source to exist.",
          );
        }

        expect(
          Object.isFrozen(
            lineage.sources[0],
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            firstSource.entity,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            firstSource.evidenceIds,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            lineage.transformation,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            lineage.transformation.configuration,
          ),
        ).toBe(
          true,
        );

        const configuration =
          lineage.transformation
            .configuration as {
              readonly fields:
                readonly string[];

              readonly nested:
                {
                  readonly mode:
                    string;
                };
            };

        expect(
          Object.isFrozen(
            configuration.fields,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            configuration.nested,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            lineage.contributors,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            lineage.contributors[0],
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            lineage.tags,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            lineage.attribution,
          ),
        ).toBe(
          true,
        );

        expect(
          Reflect.set(
            lineage,
            "title",
            "mutated title",
          ),
        ).toBe(
          false,
        );

        expect(
          Reflect.set(
            lineage.product,
            "id",
            "artifact:mutated",
          ),
        ).toBe(
          false,
        );

        expect(
          Reflect.set(
            lineage.sources,
            0,
            lineage.sources[1],
          ),
        ).toBe(
          false,
        );

        expect(
          Reflect.set(
            configuration.nested,
            "mode",
            "permissive",
          ),
        ).toBe(
          false,
        );

        expect(
          lineage.title,
        ).toBe(
          "Normalized report lineage",
        );

        expect(
          lineage.product.id,
        ).toBe(
          "artifact:normalized-report",
        );

        expect(
          configuration.nested.mode,
        ).toBe(
          "strict",
        );
      },
    );


    it(
      "does not retain mutable creation input by reference",
      async () => {
        const repository =
          createLineageRepository({
            adapter:
              createInMemoryLineageRepositoryAdapter(),

            attribution: {
              observerContextId:
                "observer:test",
            },

            runtime:
              createTestRuntime(),
          });

        const input =
          createMutableLineageInput();

        const result =
          await repository.create(
            input,
          );

        expect(
          result.outcome,
        ).toBe(
          "created",
        );

        expect(
          result.lineage,
        ).toBeDefined();

        const lineage =
          result.lineage as LineageRecord;

        const source =
          input.sources[0];

        if (source === undefined) {
          throw new Error(
            "Expected the mutable lineage source to exist.",
          );
        }

        const configuration =
          input.transformation
            .configuration as {
              preserveUnknowns:
                boolean;

              fields:
                string[];

              nested:
                {
                  mode:
                    string;
                };
            };

        const mutableTags =
          input.tags as string[];

        const mutableEvidenceIds =
          source.evidenceIds as string[];

        mutableTags.push(
          "caller-mutation",
        );

        mutableEvidenceIds.push(
          "evidence:caller-mutation",
        );

        configuration.preserveUnknowns =
          false;

        configuration.fields.push(
          "caller-only-field",
        );

        configuration.nested.mode =
          "permissive";

        expect(
          lineage.tags,
        ).toEqual([
          "normalization",
          "report",
        ]);

        const storedSource = lineage.sources[0];

        if (storedSource === undefined) {
          throw new Error(
            "Expected the stored lineage source to exist.",
          );
        }

        expect(
          storedSource.evidenceIds,
        ).toEqual([
          "evidence:source-report",
        ]);

        expect(
          lineage.transformation
            .configuration,
        ).toEqual({
          preserveUnknowns:
            true,

          fields: [
            "title",
            "summary",
            "sources",
          ],

          nested: {
            mode:
              "strict",
          },
        });
      },
    );


    it(
      "returns immutable adapter reads without exposing mutable storage",
      async () => {
        const repository =
          createLineageRepository({
            adapter:
              createInMemoryLineageRepositoryAdapter(),

            attribution: {
              observerContextId:
                "observer:test",
            },

            runtime:
              createTestRuntime(),
          });

        const created =
          await repository.create(
            createMutableLineageInput(),
          );

        expect(
          created.lineageId,
        ).toBeDefined();

        const lineageId =
          created.lineageId as string;

        const firstRead =
          await repository.get(
            lineageId,
          );

        expect(
          firstRead.outcome,
        ).toBe(
          "loaded",
        );

        expect(
          firstRead.lineage,
        ).toBeDefined();

      const firstLineage =
        firstRead.lineage as LineageRecord;

        expect(
          Reflect.set(
            firstLineage,
            "description",
            "mutated through adapter read",
          ),
        ).toBe(
          false,
        );

        expect(
          Reflect.set(
            firstLineage.tags,
            0,
            "mutated-tag",
          ),
        ).toBe(
          false,
        );

        const secondRead =
          await repository.get(
            lineageId,
          );

        expect(
          secondRead.outcome,
        ).toBe(
          "loaded",
        );

        expect(
          secondRead.lineage
            ?.description,
        ).toBe(
          "Records direct declared inputs for the normalized report.",
        );

        expect(
          secondRead.lineage
            ?.tags,
        ).toEqual([
          "normalization",
          "report",
        ]);
      },
    );


    it(
      "replaces lineage with a new immutable snapshot without mutating history",
      async () => {
        const repository =
          createLineageRepository({
            adapter:
              createInMemoryLineageRepositoryAdapter(),

            attribution: {
              observerContextId:
                "observer:test",
            },

            runtime:
              createTestRuntime(),
          });

        const created =
          await repository.create(
            createMutableLineageInput(),
          );

        expect(
          created.outcome,
        ).toBe(
          "created",
        );

        expect(
          created.lineage,
        ).toBeDefined();

        expect(
          created.version,
        ).toBeDefined();

        const original =
          created.lineage as LineageRecord;

        const originalVersion =
          created.version as string;

        const replaced =
          await repository.replace(
            createReplacementInput(
              original,
              originalVersion,
            ),
          );

        expect(
          replaced.outcome,
        ).toBe(
          "replaced",
        );

        expect(
          replaced.lineage,
        ).toBeDefined();

        expect(
          replaced.version,
        ).toBeDefined();

	const replacement =
	  replaced.lineage as LineageRecord;

        expect(
          replacement,
        ).not.toBe(
          original,
        );

        expect(
          replacement.id,
        ).toBe(
          original.id,
        );

        expect(
          replacement.createdAt,
        ).toBe(
          original.createdAt,
        );

        expect(
          replacement.updatedAt,
        ).not.toBe(
          original.updatedAt,
        );

        expect(
          replaced.version,
        ).not.toBe(
          originalVersion,
        );

        expect(
          Object.isFrozen(
            replacement,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            replacement.transformation
              .configuration,
          ),
        ).toBe(
          true,
        );

        expect(
          original.status,
        ).toBe(
          "active",
        );

        expect(
          original.description,
        ).toBe(
          "Records direct declared inputs for the normalized report.",
        );

        expect(
          original.tags,
        ).toEqual([
          "normalization",
          "report",
        ]);

        expect(
          replacement.status,
        ).toBe(
          "superseded",
        );

        expect(
          replacement.description,
        ).toBe(
          "Replacement snapshot with an explicit lifecycle change.",
        );

        expect(
          replacement.tags,
        ).toEqual([
          "normalization",
          "report",
          "superseded",
        ]);

        const originalConfiguration =
          original.transformation
            .configuration as {
              readonly fields:
                readonly string[];
            };

        const replacementConfiguration =
          replacement.transformation
            .configuration as {
              readonly fields:
                readonly string[];
            };

        expect(
          originalConfiguration.fields,
        ).toEqual([
          "title",
          "summary",
          "sources",
        ]);

        expect(
          replacementConfiguration.fields,
        ).toEqual([
          "title",
          "summary",
          "sources",
          "lineage",
        ]);
      },
    );


    it(
      "rejects stale replacement without altering the stored snapshot",
      async () => {
        const repository =
          createLineageRepository({
            adapter:
              createInMemoryLineageRepositoryAdapter(),

            attribution: {
              observerContextId:
                "observer:test",
            },

            runtime:
              createTestRuntime(),
          });

        const created =
          await repository.create(
            createMutableLineageInput(),
          );

        expect(
          created.lineage,
        ).toBeDefined();

	const original =
	  created.lineage as LineageRecord;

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
          staleReplacement.lineage,
        ).toBeUndefined();

        expect(
          staleReplacement.conflicts,
        ).toHaveLength(
          1,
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
          loaded.lineage
            ?.status,
        ).toBe(
          "active",
        );

        expect(
          loaded.lineage
            ?.description,
        ).toBe(
          "Records direct declared inputs for the normalized report.",
        );

        expect(
          loaded.version,
        ).toBe(
          created.version,
        );
      },
    );
  },
);
