/**
 * NIMMS / Scripts
 * Canonical lineage integrity check.
 *
 * Exercises the in-memory lineage repository using deterministic lineage
 * records.
 *
 * It checks:
 *
 *   - valid lineage records can be created;
 *   - created records are deeply immutable;
 *   - direct source references remain explicit;
 *   - source-role filtering returns only matching direct sources;
 *   - structural queries return the expected records;
 *   - parent references remain explicit;
 *   - replacement produces a new immutable snapshot;
 *   - replacement does not mutate the previously returned snapshot;
 *   - repository identity and createdAt survive replacement;
 *   - repository versions advance;
 *   - stale replacement is rejected;
 *   - unknown lineage remains explicitly unknown;
 *   - contradictory lineage claims remain separate records;
 *   - no transitive ancestry is inferred.
 *
 * It does NOT:
 *
 *   - prove lineage;
 *   - infer authorship;
 *   - infer derivation from similarity;
 *   - calculate transitive closure;
 *   - validate referenced entities in other repositories;
 *   - persist durable data;
 *   - modify repository files.
 *
 * Core invariants:
 *
 *   lineage recorded       != lineage proven
 *   source referenced      != source verified
 *   direct source          != transitive ancestor
 *   parent referenced      != parent loaded
 *   contributor recorded   != authorship proven
 *   transformation named   != transformation reproduced
 *   replacement            != mutation
 *   conflict recorded      != conflict resolved
 */

import type {
  CreateLineageInput,
  LineageRecord,
  LineageRepository,
  LineageRepositoryRuntime,
  LineageRepositoryVersion,
} from "../src/persistence/lineage-repository";

import {
  createInMemoryLineageRepositoryAdapter,
  createLineageRepository,
  getLineageSourcesByRole,
  hasDirectLineageSource,
} from "../src/persistence/lineage-repository";


/**
 * Check result.
 */
interface LineageCheck {
  readonly name:
    string;

  readonly passed:
    boolean;

  readonly message:
    string;
}


/**
 * Stable identities used by the check.
 */
const IDS =
  Object.freeze({
    rawDocument:
      "document:fixture-raw",

    configuration:
      "configuration:fixture-normalization",

    normalizedDocument:
      "document:fixture-normalized",

    summaryDocument:
      "document:fixture-summary",

    disputedDocument:
      "document:fixture-disputed",

    observation:
      "observation:fixture-normalization",

    relation:
      "relation:fixture-source-product",

    state:
      "state:fixture-processing",

    decision:
      "decision:fixture-normalization-approved",
  } as const);


/**
 * Deterministic runtime.
 */
function createCheckRuntime():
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
        const value =
          new Date(
            clock,
          ).toISOString();

        clock +=
          1_000;

        return value;
      },

    createId:
      (prefix: string) => {
        idSequence +=
          1;

        return `${prefix}_check_${idSequence}`;
      },

    createVersion:
      (prior: LineageRepositoryVersion | undefined) => {
        versionSequence +=
          1;

        return prior === undefined
          ? `version_check_${versionSequence}`
          : `${prior}_next_${versionSequence}`;
      },
  });
}


/**
 * Create the repository used by this check.
 */
function createCheckRepository():
  LineageRepository {

  return createLineageRepository({
    id:
      "lineage_repository:check",

    adapter:
      createInMemoryLineageRepositoryAdapter(),

    attribution: {
      observerContextId:
        "observer:check-lineage",

      operationId:
        "operation:check-lineage",

      reasonerId:
        "script:check-lineage",

      reasonerVersion:
        "1.0.0",
    },

    runtime:
      createCheckRuntime(),
  });
}


/**
 * First lineage stage:
 *
 *   raw document
 *        +
 *   configuration
 *        |
 *        v
 *   normalized document
 */
function createNormalizationInput():
  CreateLineageInput {

  return {
    status:
      "active",

    kind:
      "transformation",

    product: {
      id:
        IDS.normalizedDocument,

      kind:
        "document",

      version:
        "2",

      label:
        "Normalized fixture document",
    },

    sources: [
      {
        entity: {
          id:
            IDS.rawDocument,

          kind:
            "document",

          version:
            "1",

          label:
            "Raw fixture document",
        },

        role:
          "primary",

        sequence:
          0,

        rationale:
          "The normalized document directly uses the raw document.",

        evidenceIds: [
          "evidence:fixture-source-document",
        ],

        assumptionIds: [
          "assumption:fixture-source-complete",
        ],

        unknowns: [],

        conflicts: [],
      },
      {
        entity: {
          id:
            IDS.configuration,

          kind:
            "configuration",

          version:
            "1",

          label:
            "Fixture normalization configuration",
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
        "normalize-fixture-document",

      description:
        "Normalizes the fixture document without claiming semantic equivalence.",

      implementationReference:
        "scripts/check-lineage.ts",

      configuration: {
        preserveUnknowns:
          true,

        fields: [
          "title",
          "summary",
          "sources",
        ],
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
          "system:check-lineage",

        kind:
          "system",

        label:
          "Lineage check",

        role:
          "executor",

        contribution:
          "Executed the deterministic fixture transformation.",

        unknowns: [],
      },
    ],

    title:
      "Normalized document lineage",

    description:
      "Records the direct declared sources of the normalized document.",

    rationale:
      "The check requires a deterministic direct-lineage fixture.",

    observationIds: [
      IDS.observation,
    ],

    relationIds: [
      IDS.relation,
    ],

    stateIds: [
      IDS.state,
    ],

    decisionIds: [
      IDS.decision,
    ],

    parentLineageIds: [],

    occurredAt:
      "2025-12-31T23:59:00.000Z",

    tags: [
      "check",
      "normalization",
      "direct-lineage",
    ],

    evidenceIds: [
      "evidence:fixture-normalization-log",
    ],

    assumptionIds: [
      "assumption:fixture-configuration-applied",
    ],

    unknowns: [
      "External reproduction has not been independently verified.",
    ],

    conflicts: [],
  };
}


/**
 * Second lineage stage:
 *
 *   normalized document
 *        |
 *        v
 *   summary document
 *
 * The raw document is not a direct source of this record.
 */
function createSummaryInput(
  parentLineageId:
    string,
): CreateLineageInput {

  return {
    status:
      "active",

    kind:
      "derivation",

    product: {
      id:
        IDS.summaryDocument,

      kind:
        "document",

      version:
        "1",

      label:
        "Fixture summary document",
    },

    sources: [
      {
        entity: {
          id:
            IDS.normalizedDocument,

          kind:
            "document",

          version:
            "2",
        },

        role:
          "primary",

        sequence:
          0,

        rationale:
          "The summary directly uses the normalized document.",

        evidenceIds: [
          "evidence:fixture-normalized-document",
        ],

        assumptionIds: [],

        unknowns: [],

        conflicts: [],
      },
    ],

    transformation: {
      kind:
        "summarization",

      name:
        "summarize-fixture-document",

      description:
        "Produces a bounded fixture summary.",

      implementationReference:
        "scripts/check-lineage.ts",

      configuration: {
        maximumSections:
          3,

        preserveSourceReferences:
          true,
      },

      deterministic:
        true,

      reproducible:
        true,

      unknowns: [],
    },

    contributors: [],

    title:
      "Summary document lineage",

    description:
      "Records the normalized document as the direct summary source.",

    rationale:
      "The check distinguishes direct lineage from transitive ancestry.",

    observationIds: [],

    relationIds: [],

    stateIds: [],

    decisionIds: [],

    parentLineageIds: [
      parentLineageId,
    ],

    occurredAt:
      "2026-01-01T00:00:00.000Z",

    tags: [
      "check",
      "summary",
      "direct-lineage",
    ],

    evidenceIds: [],

    assumptionIds: [],

    unknowns: [],

    conflicts: [],
  };
}


/**
 * Separate disputed claim.
 *
 * It remains present beside other lineage rather than being selected as
 * authoritative or silently reconciled.
 */
function createDisputedInput():
  CreateLineageInput {

  return {
    status:
      "disputed",

    kind:
      "provenance-claim",

    product: {
      id:
        IDS.disputedDocument,

      kind:
        "document",

      version:
        "1",
    },

    sources: [
      {
        entity: {
          id:
            "document:fixture-unverified-source",

          kind:
            "document",
        },

        role:
          "unknown",

        rationale:
          "A source relationship was reported but its role is unresolved.",

        evidenceIds: [],

        assumptionIds: [],

        unknowns: [
          "The declared source role is unresolved.",
        ],

        conflicts: [
          "Available fixture claims identify different sources.",
        ],
      },
    ],

    transformation: {
      kind:
        "unknown",

      name:
        "unresolved-transformation",

      description:
        "The transformation is not known.",

      configuration:
        null,

      unknowns: [
        "No reproducible transformation description is available.",
      ],
    },

    contributors: [],

    title:
      "Disputed fixture lineage",

    description:
      "Retains a disputed lineage claim without resolution.",

    rationale:
      "The check confirms that conflicting lineage remains explicit.",

    observationIds: [],

    relationIds: [],

    stateIds: [],

    decisionIds: [],

    parentLineageIds: [],

    tags: [
      "check",
      "disputed",
    ],

    evidenceIds: [],

    assumptionIds: [],

    unknowns: [
      "The lineage claim is unresolved.",
    ],

    conflicts: [
      "Available fixture claims identify different direct sources.",
    ],
  };
}


/**
 * Execute the integrity checks.
 */
async function runChecks():
  Promise<
    readonly LineageCheck[]
  > {

  const checks:
    LineageCheck[] =
    [];

  const repository =
    createCheckRepository();

  const normalizationResult =
    await repository.create(
      createNormalizationInput(),
    );

  check(
    checks,
    "create normalization lineage",
    normalizationResult.outcome
      === "created"
      && normalizationResult.lineage
        !== undefined
      && normalizationResult.version
        !== undefined,
    `outcome=${normalizationResult.outcome}`,
  );

  requireCreatedLineage(
    normalizationResult.lineage,
    normalizationResult.version,
    "normalization",
  );

  const normalization =
    normalizationResult.lineage;

  const normalizationVersion =
    normalizationResult.version;

if (normalizationVersion === undefined) {
  throw new Error(
    "Normalization lineage version is required.",
  );
}

  check(
    checks,
    "created lineage is deeply frozen",
    Object.isFrozen(
      normalization,
    )
      && Object.isFrozen(
        normalization.sources,
      )
      && Object.isFrozen(
        normalization.sources[0],
      )
      && Object.isFrozen(
        normalization.transformation,
      )
      && Object.isFrozen(
        normalization.transformation
          .configuration,
      )
      && Object.isFrozen(
        normalization.attribution,
      ),
    "Canonical lineage must be an immutable snapshot.",
  );

  check(
    checks,
    "direct source is detected",
    hasDirectLineageSource(
      normalization,
      IDS.rawDocument,
    ),
    "The raw document should be a direct normalization source.",
  );

  check(
    checks,
    "unlisted source is not inferred",
    !hasDirectLineageSource(
      normalization,
      "document:not-declared",
    ),
    "Lineage inspection must not invent undeclared sources.",
  );

  const configurationSources =
    getLineageSourcesByRole(
      normalization,
      "configuration",
    );

  check(
    checks,
    "source-role filtering is exact",
    configurationSources.length === 1
      && configurationSources[0]?.entity.id
        === IDS.configuration,
    `configurationSources=${configurationSources.length}`,
  );

  const summaryResult =
    await repository.create(
      createSummaryInput(
        normalization.id,
      ),
    );

  check(
    checks,
    "create child lineage",
    summaryResult.outcome
      === "created"
      && summaryResult.lineage
        !== undefined,
    `outcome=${summaryResult.outcome}`,
  );

  requireCreatedLineage(
    summaryResult.lineage,
    summaryResult.version,
    "summary",
  );

  const summary =
    summaryResult.lineage;

  check(
    checks,
    "parent reference is retained",
    summary.parentLineageIds
      .includes(
        normalization.id,
      ),
    "The child lineage should explicitly reference its parent record.",
  );

  check(
    checks,
    "transitive ancestry is not inferred",
    hasDirectLineageSource(
      summary,
      IDS.normalizedDocument,
    )
      && !hasDirectLineageSource(
        summary,
        IDS.rawDocument,
      ),
    "The raw document is an ancestor through another record, not a direct source.",
  );

  const sourceQuery =
    await repository.query({
      sourceIds: [
        IDS.rawDocument,
      ],

      order:
        "occurred-ascending",

      limit:
        10,
    });

  check(
    checks,
    "source query returns only direct matches",
  sourceQuery.outcome
    === "queried"
    && sourceQuery.lineages
      ?.length === 1
    && sourceQuery.lineages[0]?.lineage.id
      === normalization.id,
      `matches=${sourceQuery.lineages?.length ?? 0}`,
  );

  const parentQuery =
    await repository.query({
      parentLineageId:
        normalization.id,

      order:
        "created-ascending",

      limit:
        10,
    });

  check(
    checks,
    "parent query returns explicit children",
  parentQuery.outcome
    === "queried"
    && parentQuery.lineages
      ?.length === 1
    && parentQuery.lineages[0]?.lineage.id
      === summary.id,
    `matches=${parentQuery.lineages?.length ?? 0}`,
  );

  const disputedResult =
    await repository.create(
      createDisputedInput(),
    );

  check(
    checks,
    "disputed lineage remains explicit",
    disputedResult.outcome
      === "created"
      && disputedResult.lineage
        ?.status === "disputed"
      && (
        disputedResult.lineage
          .unknowns.length
        > 0
      )
      && (
        disputedResult.lineage
          .conflicts.length
        > 0
      ),
    `outcome=${disputedResult.outcome}`,
  );

  const historicalSnapshot =
    normalization;

  const replacementResult =
    await repository.replace({
      id:
        normalization.id,

      expectedVersion:
        normalizationVersion,

      status:
        "superseded",

      kind:
        normalization.kind,

      product:
        normalization.product,

      sources:
        normalization.sources,

      transformation: {
        ...normalization.transformation,

        description:
          "Updated declaration retained as a replacement snapshot.",

        configuration: {
          preserveUnknowns:
            true,

          fields: [
            "title",
            "summary",
            "sources",
            "lineage",
          ],
        },
      },

      contributors:
        normalization.contributors,

      title:
        normalization.title,

      description:
        "Replacement lineage snapshot.",

      rationale:
        "A later declaration adds explicit lineage preservation.",

      observationIds:
        normalization.observationIds,

      relationIds:
        normalization.relationIds,

      stateIds:
        normalization.stateIds,

      decisionIds:
        normalization.decisionIds,

      parentLineageIds:
        normalization.parentLineageIds,

      ...(normalization.occurredAt !== undefined
        ? { occurredAt: normalization.occurredAt }
        : {}),

      tags: [
        ...normalization.tags,
        "superseded",
      ],

      evidenceIds:
        normalization.evidenceIds,

      assumptionIds:
        normalization.assumptionIds,

      unknowns:
        normalization.unknowns,

      conflicts:
        normalization.conflicts,
    });

  check(
    checks,
    "replacement creates a new version",
    replacementResult.outcome
      === "replaced"
      && replacementResult.lineage
        !== undefined
      && replacementResult.version
        !== undefined
      && replacementResult.version
        !== normalizationVersion,
    `outcome=${replacementResult.outcome}`,
  );

  requireCreatedLineage(
    replacementResult.lineage,
    replacementResult.version,
    "replacement",
  );

  const replacement =
    replacementResult.lineage;

  check(
    checks,
    "replacement preserves identity and creation time",
    replacement.id
      === historicalSnapshot.id
      && replacement.createdAt
        === historicalSnapshot.createdAt
      && replacement.updatedAt
        !== historicalSnapshot.updatedAt,
    "Replacement must preserve identity while advancing repository time.",
  );

  check(
    checks,
    "historical snapshot is not mutated",
    historicalSnapshot.status
      === "active"
      && historicalSnapshot.description
        === "Records the direct declared sources of the normalized document."
      && !historicalSnapshot.tags
        .includes(
          "superseded",
        )
      && replacement.status
        === "superseded",
    "Previously returned lineage must remain unchanged.",
  );

  const staleReplacement =
    await repository.replace({
      id:
        replacement.id,

      expectedVersion:
        normalizationVersion,

      status:
        replacement.status,

      kind:
        replacement.kind,

      product:
        replacement.product,

      sources:
        replacement.sources,

      transformation:
        replacement.transformation,

      contributors:
        replacement.contributors,

      title:
        replacement.title,

      description:
        replacement.description,

      rationale:
        replacement.rationale,

      observationIds:
        replacement.observationIds,

      relationIds:
        replacement.relationIds,

      stateIds:
        replacement.stateIds,

      decisionIds:
        replacement.decisionIds,

      parentLineageIds:
        replacement.parentLineageIds,

      ...(replacement.occurredAt !== undefined
        ? { occurredAt: replacement.occurredAt }
        : {}),

      tags:
        replacement.tags,

      evidenceIds:
        replacement.evidenceIds,

      assumptionIds:
        replacement.assumptionIds,

      unknowns:
        replacement.unknowns,

      conflicts:
        replacement.conflicts,
    });

  check(
    checks,
    "stale replacement is rejected",
    staleReplacement.outcome
      === "conflict"
      && staleReplacement.currentVersion
        === replacementResult.version
      && staleReplacement.lineage
        === undefined,
    `outcome=${staleReplacement.outcome}`,
  );

  const loaded =
    await repository.get(
      replacement.id,
    );

  check(
    checks,
    "stale write leaves current lineage unchanged",
    loaded.outcome
      === "loaded"
      && loaded.version
        === replacementResult.version
      && loaded.lineage
        ?.status === "superseded"
      && loaded.lineage
        .description
        === "Replacement lineage snapshot.",
    `outcome=${loaded.outcome}`,
  );

  return Object.freeze(
    checks,
  );
}


/**
 * Record one check.
 */
function check(
  checks:
    LineageCheck[],

  name:
    string,

  passed:
    boolean,

  message:
    string,
): void {

  checks.push(
    Object.freeze({
      name,
      passed,
      message,
    }),
  );
}


/**
 * Narrow successful creation/replacement artifacts.
 */
function requireCreatedLineage(
  lineage:
    LineageRecord
    | undefined,

  version:
    string
    | undefined,

  label:
    string,
): asserts lineage is LineageRecord {

  if (
    lineage === undefined
    || version === undefined
  ) {
    throw new Error(
      `Required ${label} lineage was not created.`,
    );
  }
}


/**
 * Print deterministic check output.
 */
function printResults(
  checks:
    readonly LineageCheck[],
): void {

  const failures =
    checks.filter(
      result =>
        !result.passed,
    );

  for (
    const result
    of checks
  ) {
    const status =
      result.passed
        ? "OK"
        : "FAILED";

    console.log(
      `${status.padEnd(7)} ${result.name}`,
    );

    if (
      !result.passed
    ) {
      console.error(
        `          ${result.message}`,
      );
    }
  }

  console.log(
    [
      "",
      `Lineage checks: ${checks.length}`,
      `Passed: ${checks.length - failures.length}`,
      `Failed: ${failures.length}`,
    ].join(
      "\n",
    ),
  );

  if (
    failures.length === 0
  ) {
    console.log(
      "\nCanonical lineage integrity checks passed.",
    );

    console.log(
      "Note: successful checks establish repository behavior, not the truth of lineage claims.",
    );

    return;
  }

  console.error(
    "\nCanonical lineage integrity checks failed.",
  );

  process.exitCode =
    1;
}


/**
 * Execute.
 */
try {
  printResults(
    await runChecks(),
  );
} catch (
  error:
    unknown
) {
  console.error(
    "FAILED  check-lineage",
  );

  console.error(
    error instanceof Error
      ? error.stack
        ?? error.message
      : String(
          error,
        ),
  );

  process.exitCode =
    1;
}
