/**
 * NIMMS / Persistence
 * Canonical lineage repository boundary.
 *
 * A LineageRepository persists explicit derivation and provenance
 * records through an injected storage adapter.
 *
 * It preserves:
 *
 *   - stable lineage identity;
 *   - explicit product and source references;
 *   - directed derivation edges;
 *   - transformation declarations;
 *   - sequence and lifecycle metadata;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - optimistic-concurrency versions;
 *   - immutable repository results;
 *   - bounded structural queries;
 *   - attribution and timestamps.
 *
 * It does NOT:
 *
 *   - infer lineage;
 *   - infer authorship;
 *   - infer causation;
 *   - infer intellectual ownership;
 *   - infer source reliability;
 *   - infer derivation from similarity;
 *   - prove that a transformation occurred;
 *   - resolve conflicting lineage claims;
 *   - calculate transitive closure automatically;
 *   - validate referenced entities against another repository;
 *   - authorize access;
 *   - guarantee durable replication;
 *   - guarantee secure deletion;
 *   - depend on one storage technology;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   lineage recorded       != lineage proven
 *   source referenced      != source verified
 *   derived from           != copied from
 *   similar to             != derived from
 *   earlier                != ancestor
 *   transformation named   != transformation reproduced
 *   sequence recorded      != chronology proven
 *   contributor recorded   != authorship proven
 *   direct lineage         != transitive closure
 *   replacement            != lineage transition
 *   stored                 != verified
 *   deleted                != securely destroyed
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";

import type {
  ObservationId,
  ObservationValue,
} from "./observation-repository";

import type {
  RelationId,
} from "./relation-repository";

import type {
  StateId,
} from "./state-repository";

import type {
  DecisionId,
} from "./decision-repository";


/**
 * Structural discriminators.
 */
export const LINEAGE_RECORD_TYPE =
  "nimms-lineage-record" as const;


export const LINEAGE_REPOSITORY_RESULT_TYPE =
  "nimms-lineage-repository-result" as const;


/**
 * Stable identities.
 */
export type LineageId =
  string;


export type LineageRepositoryId =
  string;


export type LineageRepositoryVersion =
  string;


/**
 * Lineage lifecycle.
 */
export const LINEAGE_STATUSES =
  Object.freeze([
    "active",
    "disputed",
    "superseded",
    "retracted",
    "historical",
    "unknown",
  ] as const);


export type LineageStatus =
  typeof LINEAGE_STATUSES[number];


/**
 * Lineage record kinds.
 */
export const LINEAGE_KINDS =
  Object.freeze([
    "derivation",
    "transformation",
    "revision",
    "aggregation",
    "extraction",
    "translation",
    "adaptation",
    "generation",
    "import",
    "provenance-claim",
    "custom",
    "unknown",
  ] as const);


export type LineageKind =
  typeof LINEAGE_KINDS[number];


/**
 * Referenced entity kinds.
 *
 * References are opaque. The repository does not establish that the
 * referenced entity exists or that its identity is correct.
 */
export const LINEAGE_ENTITY_KINDS =
  Object.freeze([
    "observation",
    "relation",
    "state",
    "decision",
    "lineage",
    "memory-entry",
    "reasoning-result",
    "evaluation-result",
    "acceptance-decision",
    "disqualification-assessment",
    "artifact",
    "document",
    "message",
    "dataset",
    "model",
    "prompt",
    "response",
    "code",
    "configuration",
    "person",
    "agent",
    "system",
    "service",
    "project",
    "event",
    "concept",
    "external",
    "custom",
    "unknown",
  ] as const);


export type LineageEntityKind =
  typeof LINEAGE_ENTITY_KINDS[number];


/**
 * Source roles.
 *
 * A role characterizes how a source is declared to participate in the
 * lineage record. It does not independently establish that role.
 */
export const LINEAGE_SOURCE_ROLES =
  Object.freeze([
    "primary",
    "input",
    "reference",
    "inspiration",
    "evidence",
    "configuration",
    "instruction",
    "context",
    "dependency",
    "contributor",
    "custom",
    "unknown",
  ] as const);


export type LineageSourceRole =
  typeof LINEAGE_SOURCE_ROLES[number];


/**
 * Transformation kinds.
 */
export const LINEAGE_TRANSFORMATION_KINDS =
  Object.freeze([
    "none",
    "manual",
    "automated",
    "algorithmic",
    "model-assisted",
    "summarization",
    "translation",
    "normalization",
    "aggregation",
    "filtering",
    "selection",
    "revision",
    "conversion",
    "custom",
    "unknown",
  ] as const);


export type LineageTransformationKind =
  typeof LINEAGE_TRANSFORMATION_KINDS[number];


/**
 * Contributor kinds.
 */
export const LINEAGE_CONTRIBUTOR_KINDS =
  Object.freeze([
    "user",
    "person",
    "agent",
    "system",
    "organization",
    "service",
    "process",
    "external",
    "custom",
    "unknown",
  ] as const);


export type LineageContributorKind =
  typeof LINEAGE_CONTRIBUTOR_KINDS[number];


/**
 * Explicit attributed entity reference.
 */
export interface LineageEntityReference {
  readonly id:
    string;

  readonly kind:
    LineageEntityKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly version?:
    string;

  readonly label?:
    string;
}


/**
 * One explicit lineage source.
 */
export interface LineageSourceReference {
  readonly entity:
    LineageEntityReference;

  readonly role:
    LineageSourceRole;

  /**
   * Required when role is custom.
   */
  readonly customRole?:
    string;

  readonly sequence?:
    number;

  readonly rationale:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Explicit transformation declaration.
 */
export interface LineageTransformation {
  readonly kind:
    LineageTransformationKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly name:
    string;

  readonly description:
    string;

  readonly implementationReference?:
    string;

  readonly configuration:
    ObservationValue;

  readonly deterministic?:
    boolean;

  readonly reproducible?:
    boolean;

  readonly unknowns:
    readonly string[];
}


/**
 * Attributed contributor.
 *
 * Contributor identity and role are recorded claims. They are not
 * independent proof of authorship, ownership, or authority.
 */
export interface LineageContributor {
  readonly id:
    string;

  readonly kind:
    LineageContributorKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly label?:
    string;

  readonly role:
    string;

  readonly contribution:
    string;

  readonly unknowns:
    readonly string[];
}


/**
 * Canonical persisted lineage record.
 */
export interface LineageRecord {
  readonly id:
    LineageId;

  readonly type:
    typeof LINEAGE_RECORD_TYPE;

  readonly status:
    LineageStatus;

  readonly kind:
    LineageKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  /**
   * Entity whose provenance or derivation is described.
   */
  readonly product:
    LineageEntityReference;

  /**
   * Direct declared sources only.
   *
   * The repository does not calculate transitive ancestry.
   */
  readonly sources:
    readonly LineageSourceReference[];

  readonly transformation:
    LineageTransformation;

  readonly contributors:
    readonly LineageContributor[];

  readonly title:
    string;

  readonly description:
    string;

  readonly rationale:
    string;

  readonly observationIds:
    readonly ObservationId[];

  readonly relationIds:
    readonly RelationId[];

  readonly stateIds:
    readonly StateId[];

  readonly decisionIds:
    readonly DecisionId[];

  readonly parentLineageIds:
    readonly LineageId[];

  /**
   * Time the lineage event is attributed as having occurred.
   */
  readonly occurredAt?:
    string;

  readonly tags:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly createdAt:
    string;

  readonly updatedAt:
    string;
}


/**
 * Lineage creation input.
 */
export interface CreateLineageInput {
  readonly status?:
    LineageStatus;

  readonly kind:
    LineageKind;

  readonly customKind?:
    string;

  readonly product:
    LineageEntityReference;

  readonly sources:
    readonly LineageSourceReference[];

  readonly transformation:
    LineageTransformation;

  readonly contributors?:
    readonly LineageContributor[];

  readonly title:
    string;

  readonly description:
    string;

  readonly rationale:
    string;

  readonly observationIds?:
    readonly ObservationId[];

  readonly relationIds?:
    readonly RelationId[];

  readonly stateIds?:
    readonly StateId[];

  readonly decisionIds?:
    readonly DecisionId[];

  readonly parentLineageIds?:
    readonly LineageId[];

  readonly occurredAt?:
    string;

  readonly tags?:
    readonly string[];

  readonly evidenceIds?:
    readonly string[];

  readonly assumptionIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * Complete lineage replacement.
 *
 * Replacement preserves repository identity. It does not establish a
 * lineage transition or supersession by itself.
 */
export interface ReplaceLineageInput
  extends CreateLineageInput {

  readonly id:
    LineageId;

  readonly expectedVersion:
    LineageRepositoryVersion;
}


/**
 * Stored lineage envelope.
 */
export interface StoredLineage {
  readonly lineage:
    LineageRecord;

  readonly version:
    LineageRepositoryVersion;

  readonly storedAt:
    string;
}


/**
 * Repository operations.
 */
export const LINEAGE_REPOSITORY_OPERATIONS =
  Object.freeze([
    "get",
    "create",
    "replace",
    "delete",
    "query",
  ] as const);


export type LineageRepositoryOperation =
  typeof LINEAGE_REPOSITORY_OPERATIONS[number];


/**
 * Repository outcomes.
 */
export const LINEAGE_REPOSITORY_OUTCOMES =
  Object.freeze([
    "loaded",
    "created",
    "replaced",
    "deleted",
    "queried",
    "not-found",
    "conflict",
    "rejected",
    "failed",
    "not-applicable",
  ] as const);


export type LineageRepositoryOutcome =
  typeof LINEAGE_REPOSITORY_OUTCOMES[number];


/**
 * Query ordering.
 */
export const LINEAGE_QUERY_ORDERS =
  Object.freeze([
    "occurred-ascending",
    "occurred-descending",
    "created-ascending",
    "created-descending",
    "updated-ascending",
    "updated-descending",
  ] as const);


export type LineageQueryOrder =
  typeof LINEAGE_QUERY_ORDERS[number];


/**
 * Bounded structural query.
 */
export interface LineageQuery {
  readonly productIds?:
    readonly string[];

  readonly productKinds?:
    readonly LineageEntityKind[];

  readonly sourceIds?:
    readonly string[];

  readonly sourceKinds?:
    readonly LineageEntityKind[];

  readonly sourceRoles?:
    readonly LineageSourceRole[];

  readonly kinds?:
    readonly LineageKind[];

  readonly statuses?:
    readonly LineageStatus[];

  readonly transformationKinds?:
    readonly LineageTransformationKind[];

  readonly contributorIds?:
    readonly string[];

  readonly parentLineageId?:
    LineageId;

  readonly observationId?:
    ObservationId;

  readonly relationId?:
    RelationId;

  readonly stateId?:
    StateId;

  readonly decisionId?:
    DecisionId;

  readonly tags?:
    readonly string[];

  readonly requireAllTags?:
    boolean;

  readonly occurredFrom?:
    string;

  readonly occurredUntil?:
    string;

  readonly order:
    LineageQueryOrder;

  readonly limit:
    number;

  readonly continuationToken?:
    string;
}


/**
 * Diagnostics.
 */
export const LINEAGE_REPOSITORY_DIAGNOSTIC_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
  ] as const);


export type LineageRepositoryDiagnosticSeverity =
  typeof LINEAGE_REPOSITORY_DIAGNOSTIC_SEVERITIES[number];


export interface LineageRepositoryDiagnostic {
  readonly code:
    string;

  readonly severity:
    LineageRepositoryDiagnosticSeverity;

  readonly message:
    string;
}


/**
 * Canonical operation result.
 */
export interface LineageRepositoryResult {
  readonly type:
    typeof LINEAGE_REPOSITORY_RESULT_TYPE;

  readonly repositoryId:
    LineageRepositoryId;

  readonly operation:
    LineageRepositoryOperation;

  readonly outcome:
    LineageRepositoryOutcome;

  readonly lineageId?:
    LineageId;

  readonly lineage?:
    LineageRecord;

  readonly version?:
    LineageRepositoryVersion;

  readonly currentVersion?:
    LineageRepositoryVersion;

  readonly deletedVersion?:
    LineageRepositoryVersion;

  readonly lineages?:
    readonly StoredLineage[];

  readonly continuationToken?:
    string;

  readonly diagnostics:
    readonly LineageRepositoryDiagnostic[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly completedAt:
    string;
}


/**
 * Adapter results.
 */
export type LineageAdapterReadResult =
  | {
      readonly status:
        "success";

      readonly record:
        StoredLineage;
    }
  | {
      readonly status:
        "not-found";
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly LineageRepositoryDiagnostic[];
    };


export type LineageAdapterWriteResult =
  | {
      readonly status:
        "success";

      readonly record:
        StoredLineage;
    }
  | {
      readonly status:
        "conflict";

      readonly currentVersion?:
        LineageRepositoryVersion;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly LineageRepositoryDiagnostic[];
    };


export type LineageAdapterDeleteResult =
  | {
      readonly status:
        "success";

      readonly deletedVersion:
        LineageRepositoryVersion;
    }
  | {
      readonly status:
        "not-found";
    }
  | {
      readonly status:
        "conflict";

      readonly currentVersion?:
        LineageRepositoryVersion;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly LineageRepositoryDiagnostic[];
    };


export type LineageAdapterQueryResult =
  | {
      readonly status:
        "success";

      readonly records:
        readonly StoredLineage[];

      readonly continuationToken?:
        string;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly LineageRepositoryDiagnostic[];
    };


/**
 * Storage-neutral adapter boundary.
 */
export interface LineageRepositoryAdapter {
  get(
    lineageId:
      LineageId,
  ):
    | LineageAdapterReadResult
    | Promise<
        LineageAdapterReadResult
      >;

  create(
    record:
      StoredLineage,
  ):
    | LineageAdapterWriteResult
    | Promise<
        LineageAdapterWriteResult
      >;

  replace(
    input:
      {
        readonly record:
          StoredLineage;

        readonly expectedVersion:
          LineageRepositoryVersion;
      },
  ):
    | LineageAdapterWriteResult
    | Promise<
        LineageAdapterWriteResult
      >;

  delete(
    input:
      {
        readonly lineageId:
          LineageId;

        readonly expectedVersion?:
          LineageRepositoryVersion;
      },
  ):
    | LineageAdapterDeleteResult
    | Promise<
        LineageAdapterDeleteResult
      >;

  query(
    query:
      LineageQuery,
  ):
    | LineageAdapterQueryResult
    | Promise<
        LineageAdapterQueryResult
      >;
}


/**
 * Runtime.
 */
export interface LineageRepositoryRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;

  readonly createVersion:
    (
      prior:
        LineageRepositoryVersion
        | undefined,
    ) => LineageRepositoryVersion;
}


/**
 * Repository construction options.
 */
export interface CreateLineageRepositoryOptions {
  readonly id?:
    LineageRepositoryId;

  readonly adapter:
    LineageRepositoryAdapter;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      LineageRepositoryRuntime
    >;
}


/**
 * Public lineage repository.
 */
export interface LineageRepository {
  readonly id:
    LineageRepositoryId;

  get(
    lineageId:
      LineageId,
  ): Promise<
    LineageRepositoryResult
  >;

  create(
    input:
      CreateLineageInput,
  ): Promise<
    LineageRepositoryResult
  >;

  replace(
    input:
      ReplaceLineageInput,
  ): Promise<
    LineageRepositoryResult
  >;

  delete(
    lineageId:
      LineageId,

    expectedVersion?:
      LineageRepositoryVersion,
  ): Promise<
    LineageRepositoryResult
  >;

  query(
    query:
      LineageQuery,
  ): Promise<
    LineageRepositoryResult
  >;
}


/**
 * Create the canonical lineage repository.
 */
export function createLineageRepository(
  options:
    CreateLineageRepositoryOptions,
): LineageRepository {
  validateRepositoryOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const attribution =
    freezeAttribution(
      options.attribution,
    );

  const repositoryId =
    options.id
    ?? createRuntimeId(
      runtime,
      "lineage_repository",
    );

  const adapter =
    options.adapter;

  let repository:
    LineageRepository;

  repository = Object.freeze({
    id:
      repositoryId,

    async get(
      lineageId:
        LineageId,
    ): Promise<
      LineageRepositoryResult
    > {
      validateRequiredString(
        lineageId,
        "lineageId",
      );

      try {
        const result =
          await adapter.get(
            lineageId,
          );

        validateReadResult(
          result,
        );

        if (
          result.status === "success"
        ) {
          if (
            result.record.lineage.id
            !== lineageId
          ) {
            return failedResult({
              repositoryId,
              operation:
                "get",
              lineageId,
              diagnostics: [
                errorDiagnostic(
                  "lineage-id-mismatch",
                  "Adapter returned another lineage identity.",
                ),
              ],
              attribution,
              runtime,
            });
          }

          return finalizeResult({
            repositoryId,
            operation:
              "get",
            outcome:
              "loaded",
            lineageId,
            lineage:
              result.record.lineage,
            version:
              result.record.version,
            diagnostics:
              Object.freeze([]),
            unknowns:
              Object.freeze([]),
            conflicts:
              Object.freeze([]),
            attribution,
            runtime,
          });
        }

        if (
          result.status === "not-found"
        ) {
          return finalizeResult({
            repositoryId,
            operation:
              "get",
            outcome:
              "not-found",
            lineageId,
            diagnostics:
              Object.freeze([]),
            unknowns: [
              `Lineage ${lineageId} was not found.`,
            ],
            conflicts:
              Object.freeze([]),
            attribution,
            runtime,
          });
        }

        return adapterFailureResult({
          repositoryId,
          operation:
            "get",
          lineageId,
          status:
            result.status,
          diagnostics:
            result.diagnostics,
          attribution,
          runtime,
        });
      } catch (
        error:
          unknown
      ) {
        return exceptionResult({
          repositoryId,
          operation:
            "get",
          lineageId,
          error,
          attribution,
          runtime,
        });
      }
    },

    async create(
      input:
        CreateLineageInput,
    ): Promise<
      LineageRepositoryResult
    > {
      validateCreateInput(
        input,
      );

      const now =
        runtime.now();

      validateTimestamp(
        now,
        "lineage.createdAt",
      );

      const lineageId =
        createRuntimeId(
          runtime,
          "lineage",
        );

      const lineage =
        materializeLineage({
          id:
            lineageId,
          input,
          attribution,
          createdAt:
            now,
          updatedAt:
            now,
        });

      const record:
        StoredLineage =
        deepFreeze({
          lineage,
          version:
            createRuntimeVersion(
              runtime,
              undefined,
            ),
          storedAt:
            now,
        });

      try {
        const result =
          await adapter.create(
            record,
          );

        validateWriteResult(
          result,
        );

        if (
          result.status === "success"
        ) {
          return successfulWriteResult({
            repositoryId,
            operation:
              "create",
            outcome:
              "created",
            expectedLineageId:
              lineageId,
            result,
            attribution,
            runtime,
          });
        }

        if (
          result.status === "conflict"
        ) {
          return conflictResult({
            repositoryId,
            operation:
              "create",
            lineageId,
            ...(result.currentVersion !== undefined
             ? { currentVersion: result.currentVersion }
             : {}),
            message:
              "Lineage creation encountered a repository conflict.",
            attribution,
            runtime,
          });
        }

        return adapterFailureResult({
          repositoryId,
          operation:
            "create",
          lineageId,
          status:
            result.status,
          diagnostics:
            result.diagnostics,
          attribution,
          runtime,
        });
      } catch (
        error:
          unknown
      ) {
        return exceptionResult({
          repositoryId,
          operation:
            "create",
          lineageId,
          error,
          attribution,
          runtime,
        });
      }
    },

    async replace(
      input:
        ReplaceLineageInput,
    ): Promise<
      LineageRepositoryResult
    > {
      validateReplaceInput(
        input,
      );

      const current =
        await repository.get(
          input.id,
        );

      if (
        current.outcome !== "loaded"
        || current.lineage === undefined
        || current.version === undefined
      ) {
        return current;
      }

      if (
        current.version
        !== input.expectedVersion
      ) {
        return conflictResult({
          repositoryId,
          operation:
            "replace",
          lineageId:
            input.id,
          currentVersion:
            current.version,
          message:
            "Stored lineage version does not match expectedVersion.",
          attribution,
          runtime,
        });
      }

      const updatedAt =
        runtime.now();

      validateTimestamp(
        updatedAt,
        "lineage.updatedAt",
      );

      const lineage =
        materializeLineage({
          id:
            input.id,
          input,
          attribution,
          createdAt:
            current.lineage.createdAt,
          updatedAt,
        });

      const record:
        StoredLineage =
        deepFreeze({
          lineage,
          version:
            createRuntimeVersion(
              runtime,
              current.version,
            ),
          storedAt:
            updatedAt,
        });

      try {
        const result =
          await adapter.replace({
            record,
            expectedVersion:
              current.version,
          });

        validateWriteResult(
          result,
        );

        if (
          result.status === "success"
        ) {
          return successfulWriteResult({
            repositoryId,
            operation:
              "replace",
            outcome:
              "replaced",
            expectedLineageId:
              input.id,
            result,
            attribution,
            runtime,
          });
        }

        if (
          result.status === "conflict"
        ) {
          return conflictResult({
            repositoryId,
            operation:
              "replace",
            lineageId:
              input.id,
            ...(result.currentVersion !== undefined
              ? { currentVersion: result.currentVersion }
              : {}),

            message:
              "Lineage changed before replacement completed.",
            attribution,
            runtime,
          });
        }

        return adapterFailureResult({
          repositoryId,
          operation:
            "replace",
          lineageId:
            input.id,
          status:
            result.status,
          diagnostics:
            result.diagnostics,
          attribution,
          runtime,
        });
      } catch (
        error:
          unknown
      ) {
        return exceptionResult({
          repositoryId,
          operation:
            "replace",
          lineageId:
            input.id,
          error,
          attribution,
          runtime,
        });
      }
    },

    async delete(
      lineageId:
        LineageId,

      expectedVersion?:
        LineageRepositoryVersion,
    ): Promise<
      LineageRepositoryResult
    > {
      validateRequiredString(
        lineageId,
        "lineageId",
      );

      if (
        expectedVersion !== undefined
      ) {
        validateRequiredString(
          expectedVersion,
          "expectedVersion",
        );
      }

      try {
        const result =
          await adapter.delete({
            lineageId,

            ...(expectedVersion
              !== undefined
              ? {
                  expectedVersion,
                }
              : {}),
          });

        validateDeleteResult(
          result,
        );

        if (
          result.status === "success"
        ) {
          return finalizeResult({
            repositoryId,
            operation:
              "delete",
            outcome:
              "deleted",
            lineageId,
            deletedVersion:
              result.deletedVersion,
            diagnostics:
              Object.freeze([]),
            unknowns: [
              "Repository deletion does not independently establish secure destruction of all storage copies.",
            ],
            conflicts:
              Object.freeze([]),
            attribution,
            runtime,
          });
        }

        if (
          result.status === "not-found"
        ) {
          return finalizeResult({
            repositoryId,
            operation:
              "delete",
            outcome:
              "not-found",
            lineageId,
            diagnostics:
              Object.freeze([]),
            unknowns: [
              `Lineage ${lineageId} was not found.`,
            ],
            conflicts:
              Object.freeze([]),
            attribution,
            runtime,
          });
        }

        if (
          result.status === "conflict"
        ) {
          return conflictResult({
            repositoryId,
            operation:
              "delete",
            lineageId,
            ...(result.currentVersion !== undefined
              ? { currentVersion: result.currentVersion }
              : {}),

            message:
              "Lineage deletion encountered an optimistic-concurrency conflict.",
            attribution,
            runtime,
          });
        }

        return adapterFailureResult({
          repositoryId,
          operation:
            "delete",
          lineageId,
          status:
            result.status,
          diagnostics:
            result.diagnostics,
          attribution,
          runtime,
        });
      } catch (
        error:
          unknown
      ) {
        return exceptionResult({
          repositoryId,
          operation:
            "delete",
          lineageId,
          error,
          attribution,
          runtime,
        });
      }
    },

    async query(
      query:
        LineageQuery,
    ): Promise<
      LineageRepositoryResult
    > {
      validateQuery(
        query,
      );

      try {
        const result =
          await adapter.query(
            query,
          );

        validateQueryResult(
          result,
        );

        if (
          result.status !== "success"
        ) {
          return adapterFailureResult({
            repositoryId,
            operation:
              "query",
            status:
              result.status,
            diagnostics:
              result.diagnostics,
            attribution,
            runtime,
          });
        }

        return finalizeResult({
          repositoryId,
          operation:
            "query",
          outcome:
            "queried",
          lineages:
            deepFreeze([
              ...result.records,
            ]),
          ...(result.continuationToken
            !== undefined
            ? {
                continuationToken:
                  result.continuationToken,
              }
            : {}),
          diagnostics:
            Object.freeze([]),
          unknowns:
            Object.freeze([]),
          conflicts:
            Object.freeze([]),
          attribution,
          runtime,
        });
      } catch (
        error:
          unknown
      ) {
        return exceptionResult({
          repositoryId,
          operation:
            "query",
          error,
          attribution,
          runtime,
        });
      }
    },
  });

  return repository;
}


/**
 * Create an in-memory adapter.
 *
 * Intended for tests and local composition. It does not provide durable
 * persistence.
 */
export function createInMemoryLineageRepositoryAdapter():
  LineageRepositoryAdapter {

  const records =
    new Map<
      LineageId,
      StoredLineage
    >();

  return Object.freeze({
    get(
      lineageId:
        LineageId,
    ): LineageAdapterReadResult {
      const record =
        records.get(
          lineageId,
        );

      return record === undefined
        ? {
            status:
              "not-found",
          }
        : {
            status:
              "success",
            record:
              cloneStoredLineage(
                record,
              ),
          };
    },

    create(
      record:
        StoredLineage,
    ): LineageAdapterWriteResult {
      validateStoredLineage(
        record,
      );

      const current =
        records.get(
          record.lineage.id,
        );

      if (
        current !== undefined
      ) {
        return {
          status:
            "conflict",
          currentVersion:
            current.version,
        };
      }

      records.set(
        record.lineage.id,
        cloneStoredLineage(
          record,
        ),
      );

      return {
        status:
          "success",
        record:
          cloneStoredLineage(
            record,
          ),
      };
    },

    replace(
      input:
        {
          readonly record:
            StoredLineage;

          readonly expectedVersion:
            LineageRepositoryVersion;
        },
    ): LineageAdapterWriteResult {
      validateStoredLineage(
        input.record,
      );

      const current =
        records.get(
          input.record.lineage.id,
        );

      if (
        current === undefined
        || current.version
          !== input.expectedVersion
      ) {
        return {
          status:
            "conflict",

          ...(current !== undefined
            ? {
                currentVersion:
                  current.version,
              }
            : {}),
        };
      }

      records.set(
        input.record.lineage.id,
        cloneStoredLineage(
          input.record,
        ),
      );

      return {
        status:
          "success",
        record:
          cloneStoredLineage(
            input.record,
          ),
      };
    },

    delete(
      input:
        {
          readonly lineageId:
            LineageId;

          readonly expectedVersion?:
            LineageRepositoryVersion;
        },
    ): LineageAdapterDeleteResult {
      const current =
        records.get(
          input.lineageId,
        );

      if (
        current === undefined
      ) {
        return {
          status:
            "not-found",
        };
      }

      if (
        input.expectedVersion !== undefined
        && input.expectedVersion
          !== current.version
      ) {
        return {
          status:
            "conflict",
          currentVersion:
            current.version,
        };
      }

      records.delete(
        input.lineageId,
      );

      return {
        status:
          "success",
        deletedVersion:
          current.version,
      };
    },

    query(
      query:
        LineageQuery,
    ): LineageAdapterQueryResult {
      validateQuery(
        query,
      );

      const offset =
        decodeContinuationToken(
          query.continuationToken,
        );

      const matching =
        [...records.values()]
          .filter(
            record =>
              lineageMatchesQuery(
                record.lineage,
                query,
              ),
          )
          .sort(
            (
              left,
              right,
            ) =>
              compareLineages(
                left.lineage,
                right.lineage,
                query.order,
              ),
          );

      const selected =
        matching.slice(
          offset,
          offset + query.limit,
        );

      const nextOffset =
        offset + selected.length;

      return {
        status:
          "success",

        records:
          Object.freeze(
            selected.map(
              cloneStoredLineage,
            ),
          ),

        ...(nextOffset < matching.length
          ? {
              continuationToken:
                encodeContinuationToken(
                  nextOffset,
                ),
            }
          : {}),
      };
    },
  });
}


/**
 * Validate a lineage record crossing module, transport, or storage
 * boundaries.
 */
export function assertLineageRecord(
  value:
    unknown,
): asserts value is LineageRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_RECORD",
      "Lineage record must be an ordinary object.",
    );
  }

  if (
    value.type !== LINEAGE_RECORD_TYPE
  ) {
    throw lineageError(
      "INVALID_LINEAGE_RECORD_TYPE",
      "Lineage record has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "lineage.id",
  );

  validateLineageBody(
    value,
    "lineage",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.createdAt,
    "lineage.createdAt",
  );

  validateTimestamp(
    value.updatedAt,
    "lineage.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.createdAt,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_TIME",
      "Lineage updatedAt cannot precede createdAt.",
    );
  }
}


/**
 * Non-throwing record guard.
 */
export function isLineageRecord(
  value:
    unknown,
): value is LineageRecord {
  try {
    assertLineageRecord(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Vocabulary guards.
 */
export function isLineageStatus(
  value:
    unknown,
): value is LineageStatus {
  return includesString(
    LINEAGE_STATUSES,
    value,
  );
}


export function isLineageKind(
  value:
    unknown,
): value is LineageKind {
  return includesString(
    LINEAGE_KINDS,
    value,
  );
}


export function isLineageEntityKind(
  value:
    unknown,
): value is LineageEntityKind {
  return includesString(
    LINEAGE_ENTITY_KINDS,
    value,
  );
}


export function isLineageSourceRole(
  value:
    unknown,
): value is LineageSourceRole {
  return includesString(
    LINEAGE_SOURCE_ROLES,
    value,
  );
}


export function isLineageTransformationKind(
  value:
    unknown,
): value is LineageTransformationKind {
  return includesString(
    LINEAGE_TRANSFORMATION_KINDS,
    value,
  );
}


export function isLineageContributorKind(
  value:
    unknown,
): value is LineageContributorKind {
  return includesString(
    LINEAGE_CONTRIBUTOR_KINDS,
    value,
  );
}


export function isLineageQueryOrder(
  value:
    unknown,
): value is LineageQueryOrder {
  return includesString(
    LINEAGE_QUERY_ORDERS,
    value,
  );
}


/**
 * Return whether the lineage directly declares one entity as a source.
 *
 * This does not search parent lineage records or calculate transitive
 * ancestry.
 */
export function hasDirectLineageSource(
  lineage:
    LineageRecord,

  sourceId:
    string,
): boolean {
  assertLineageRecord(
    lineage,
  );

  validateRequiredString(
    sourceId,
    "sourceId",
  );

  return lineage.sources.some(
    source =>
      source.entity.id === sourceId,
  );
}


/**
 * Return direct source references for one role.
 */
export function getLineageSourcesByRole(
  lineage:
    LineageRecord,

  role:
    LineageSourceRole,
): readonly LineageSourceReference[] {
  assertLineageRecord(
    lineage,
  );

  if (
    !isLineageSourceRole(
      role,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_SOURCE_ROLE",
      "Lineage source role is unsupported.",
    );
  }

  return Object.freeze(
    lineage.sources.filter(
      source =>
        source.role === role,
    ),
  );
}


/**
 * Materialize one immutable lineage record.
 */
function materializeLineage(
  input:
    {
      readonly id:
        LineageId;

      readonly input:
        CreateLineageInput;

      readonly attribution:
        ReasoningAttribution;

      readonly createdAt:
        string;

      readonly updatedAt:
        string;
    },
): LineageRecord {
  const lineage:
    LineageRecord = {
      id:
        input.id,

      type:
        LINEAGE_RECORD_TYPE,

      status:
        input.input.status
        ?? "active",

      kind:
        input.input.kind,

      ...(input.input.customKind
        !== undefined
        ? {
            customKind:
              input.input.customKind,
          }
        : {}),

      product:
        freezeEntityReference(
          input.input.product,
        ),

      sources:
        deepFreeze(
          input.input.sources.map(
            source => ({
              ...source,

              entity:
                freezeEntityReference(
                  source.entity,
                ),

              evidenceIds:
                frozenStrings(
                  source.evidenceIds,
                ),

              assumptionIds:
                frozenStrings(
                  source.assumptionIds,
                ),

              unknowns:
                frozenStrings(
                  source.unknowns,
                ),

              conflicts:
                frozenStrings(
                  source.conflicts,
                ),
            }),
          ),
        ),

      transformation:
        deepFreeze({
          ...input.input.transformation,

          configuration:
            clonePortableValue(
              input.input
                .transformation
                .configuration,
            ),

          unknowns:
            frozenStrings(
              input.input
                .transformation
                .unknowns,
            ),
        }),

      contributors:
        deepFreeze(
          (
            input.input.contributors
            ?? []
          ).map(
            contributor => ({
              ...contributor,

              unknowns:
                frozenStrings(
                  contributor.unknowns,
                ),
            }),
          ),
        ),

      title:
        input.input.title,

      description:
        input.input.description,

      rationale:
        input.input.rationale,

      observationIds:
        frozenStrings(
          input.input.observationIds
          ?? [],
        ),

      relationIds:
        frozenStrings(
          input.input.relationIds
          ?? [],
        ),

      stateIds:
        frozenStrings(
          input.input.stateIds
          ?? [],
        ),

      decisionIds:
        frozenStrings(
          input.input.decisionIds
          ?? [],
        ),

      parentLineageIds:
        frozenStrings(
          input.input.parentLineageIds
          ?? [],
        ),

      ...(input.input.occurredAt
        !== undefined
        ? {
            occurredAt:
              input.input.occurredAt,
          }
        : {}),

      tags:
        frozenStrings(
          input.input.tags
          ?? [],
        ),

      evidenceIds:
        frozenStrings(
          input.input.evidenceIds
          ?? [],
        ),

      assumptionIds:
        frozenStrings(
          input.input.assumptionIds
          ?? [],
        ),

      unknowns:
        frozenStrings(
          input.input.unknowns
          ?? [],
        ),

      conflicts:
        frozenStrings(
          input.input.conflicts
          ?? [],
        ),

      attribution:
        input.attribution,

      createdAt:
        input.createdAt,

      updatedAt:
        input.updatedAt,
    };

  assertLineageRecord(
    lineage,
  );

  return deepFreeze(
    lineage,
  );
}


/**
 * Structural query matching.
 */
function lineageMatchesQuery(
  lineage:
    LineageRecord,

  query:
    LineageQuery,
): boolean {
  if (
    query.productIds !== undefined
    && query.productIds.length > 0
    && !query.productIds.includes(
      lineage.product.id,
    )
  ) {
    return false;
  }

  if (
    query.productKinds !== undefined
    && query.productKinds.length > 0
    && !query.productKinds.includes(
      lineage.product.kind,
    )
  ) {
    return false;
  }

  if (
    query.sourceIds !== undefined
    && query.sourceIds.length > 0
    && !lineage.sources.some(
      source =>
        query.sourceIds?.includes(
          source.entity.id,
        ),
    )
  ) {
    return false;
  }

  if (
    query.sourceKinds !== undefined
    && query.sourceKinds.length > 0
    && !lineage.sources.some(
      source =>
        query.sourceKinds?.includes(
          source.entity.kind,
        ),
    )
  ) {
    return false;
  }

  if (
    query.sourceRoles !== undefined
    && query.sourceRoles.length > 0
    && !lineage.sources.some(
      source =>
        query.sourceRoles?.includes(
          source.role,
        ),
    )
  ) {
    return false;
  }

  if (
    query.kinds !== undefined
    && query.kinds.length > 0
    && !query.kinds.includes(
      lineage.kind,
    )
  ) {
    return false;
  }

  if (
    query.statuses !== undefined
    && query.statuses.length > 0
    && !query.statuses.includes(
      lineage.status,
    )
  ) {
    return false;
  }

  if (
    query.transformationKinds
      !== undefined
    && query.transformationKinds
      .length > 0
    && !query.transformationKinds
      .includes(
        lineage.transformation.kind,
      )
  ) {
    return false;
  }

  if (
    query.contributorIds !== undefined
    && query.contributorIds.length > 0
    && !lineage.contributors.some(
      contributor =>
        query.contributorIds?.includes(
          contributor.id,
        ),
    )
  ) {
    return false;
  }

  if (
    query.parentLineageId !== undefined
    && !lineage.parentLineageIds.includes(
      query.parentLineageId,
    )
  ) {
    return false;
  }

  if (
    query.observationId !== undefined
    && !lineage.observationIds.includes(
      query.observationId,
    )
  ) {
    return false;
  }

  if (
    query.relationId !== undefined
    && !lineage.relationIds.includes(
      query.relationId,
    )
  ) {
    return false;
  }

  if (
    query.stateId !== undefined
    && !lineage.stateIds.includes(
      query.stateId,
    )
  ) {
    return false;
  }

  if (
    query.decisionId !== undefined
    && !lineage.decisionIds.includes(
      query.decisionId,
    )
  ) {
    return false;
  }

  if (
    query.occurredFrom !== undefined
    && (
      lineage.occurredAt === undefined
      || Date.parse(
        lineage.occurredAt,
      ) < Date.parse(
        query.occurredFrom,
      )
    )
  ) {
    return false;
  }

  if (
    query.occurredUntil !== undefined
    && (
      lineage.occurredAt === undefined
      || Date.parse(
        lineage.occurredAt,
      ) >= Date.parse(
        query.occurredUntil,
      )
    )
  ) {
    return false;
  }

  if (
    query.tags !== undefined
    && query.tags.length > 0
  ) {
    const matches =
      query.tags.map(
        tag =>
          lineage.tags.includes(
            tag,
          ),
      );

    if (
      query.requireAllTags
        ? !matches.every(
            Boolean,
          )
        : !matches.some(
            Boolean,
          )
    ) {
      return false;
    }
  }

  return true;
}


/**
 * Deterministic in-memory ordering.
 */
function compareLineages(
  left:
    LineageRecord,

  right:
    LineageRecord,

  order:
    LineageQueryOrder,
): number {
  const descending =
    order.endsWith(
      "-descending",
    );

  const leftTime =
    order.startsWith(
      "occurred-",
    )
      ? left.occurredAt
        ?? left.createdAt
      : order.startsWith(
          "created-",
        )
        ? left.createdAt
        : left.updatedAt;

  const rightTime =
    order.startsWith(
      "occurred-",
    )
      ? right.occurredAt
        ?? right.createdAt
      : order.startsWith(
          "created-",
        )
        ? right.createdAt
        : right.updatedAt;

  const difference =
    Date.parse(
      leftTime,
    ) - Date.parse(
      rightTime,
    );

  if (
    difference !== 0
  ) {
    return descending
      ? -difference
      : difference;
  }

  return left.id.localeCompare(
    right.id,
  ) * (
    descending
      ? -1
      : 1
  );
}


/**
 * Input validation.
 */
function validateCreateInput(
  value:
    unknown,
): asserts value is CreateLineageInput {
  validateLineageBody(
    value,
    "lineageInput",
  );
}


function validateReplaceInput(
  value:
    unknown,
): asserts value is ReplaceLineageInput {
  validateLineageBody(
    value,
    "replaceLineageInput",
  );

  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_INPUT",
      "Replacement input must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "replaceLineageInput.id",
  );

  validateRequiredString(
    value.expectedVersion,
    "replaceLineageInput.expectedVersion",
  );
}


function validateLineageBody(
  value:
    unknown,

  path:
    string,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_INPUT",
      `${path} must be an ordinary object.`,
    );
  }

  const status =
    value.status
    ?? "active";

  if (
    !isLineageStatus(
      status,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_STATUS",
      "Lineage has an unsupported status.",
    );
  }

  if (
    !isLineageKind(
      value.kind,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_KIND",
      "Lineage has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    `${path}.customKind`,
    "lineage kind",
  );

  validateEntityReference(
    value.product,
    `${path}.product`,
  );

  validateSources(
    value.sources,
    `${path}.sources`,
  );

  validateTransformation(
    value.transformation,
    `${path}.transformation`,
  );

  validateContributors(
    value.contributors
    ?? [],
    `${path}.contributors`,
  );

  validateRequiredString(
    value.title,
    `${path}.title`,
  );

  validateRequiredString(
    value.description,
    `${path}.description`,
  );

  validateRequiredString(
    value.rationale,
    `${path}.rationale`,
  );

  validateStringCollection(
    value.observationIds
    ?? [],
    `${path}.observationIds`,
  );

  validateStringCollection(
    value.relationIds
    ?? [],
    `${path}.relationIds`,
  );

  validateStringCollection(
    value.stateIds
    ?? [],
    `${path}.stateIds`,
  );

  validateStringCollection(
    value.decisionIds
    ?? [],
    `${path}.decisionIds`,
  );

  validateStringCollection(
    value.parentLineageIds
    ?? [],
    `${path}.parentLineageIds`,
  );

  if (
    value.occurredAt !== undefined
  ) {
    validateTimestamp(
      value.occurredAt,
      `${path}.occurredAt`,
    );
  }

  validateStringCollection(
    value.tags
    ?? [],
    `${path}.tags`,
  );

  validateStringCollection(
    value.evidenceIds
    ?? [],
    `${path}.evidenceIds`,
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    `${path}.assumptionIds`,
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    `${path}.unknowns`,
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    `${path}.conflicts`,
  );

  if (
    (
      value.kind === "unknown"
      || status === "unknown"
    )
    && (
      value.unknowns
      ?? []
    ).length === 0
  ) {
    throw lineageError(
      "UNKNOWN_LINEAGE_WITHOUT_UNKNOWN",
      "Unknown lineage kind or status requires an explicit unknown.",
    );
  }
}


/**
 * Entity-reference validation.
 */
function validateEntityReference(
  value:
    unknown,

  path:
    string,
): asserts value is LineageEntityReference {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_ENTITY",
      `${path} must be an ordinary object.`,
    );
  }

  validateRequiredString(
    value.id,
    `${path}.id`,
  );

  if (
    !isLineageEntityKind(
      value.kind,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_ENTITY_KIND",
      `${path} has an unsupported kind.`,
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    `${path}.customKind`,
    "lineage entity kind",
  );

  if (
    value.version !== undefined
  ) {
    validateRequiredString(
      value.version,
      `${path}.version`,
    );
  }

  if (
    value.label !== undefined
  ) {
    validateRequiredString(
      value.label,
      `${path}.label`,
    );
  }
}


/**
 * Source validation.
 */
function validateSources(
  value:
    unknown,

  path:
    string,
): asserts value is readonly LineageSourceReference[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_SOURCES",
      `${path} must be an array.`,
    );
  }

  const identities:
    string[] = [];

  for (
    const source
    of value
  ) {
    if (
      !isOrdinaryRecord(
        source,
      )
    ) {
      throw lineageError(
        "INVALID_LINEAGE_SOURCE",
        "Lineage source must be an ordinary object.",
      );
    }

    validateEntityReference(
      source.entity,
      "lineageSource.entity",
    );

    if (
      !isLineageSourceRole(
        source.role,
      )
    ) {
      throw lineageError(
        "INVALID_LINEAGE_SOURCE_ROLE",
        "Lineage source has an unsupported role.",
      );
    }

    validateCustomVocabulary(
      source.role,
      source.customRole,
      "lineageSource.customRole",
      "lineage source role",
    );

    if (
      source.sequence !== undefined
    ) {
      validateNonNegativeInteger(
        source.sequence,
        "lineageSource.sequence",
      );
    }

    validateRequiredString(
      source.rationale,
      "lineageSource.rationale",
    );

    validateStringCollection(
      source.evidenceIds,
      "lineageSource.evidenceIds",
    );

    validateStringCollection(
      source.assumptionIds,
      "lineageSource.assumptionIds",
    );

    validateStringCollection(
      source.unknowns,
      "lineageSource.unknowns",
    );

    validateStringCollection(
      source.conflicts,
      "lineageSource.conflicts",
    );

    if (
      source.role === "unknown"
      && source.unknowns.length === 0
    ) {
      throw lineageError(
        "UNKNOWN_LINEAGE_SOURCE_WITHOUT_UNKNOWN",
        "Unknown lineage source role requires an explicit unknown.",
      );
    }

    identities.push(
      `${source.entity.kind}\u0000${source.entity.id}\u0000${source.role}`,
    );
  }

  assertUniqueStrings(
    identities,
    path,
  );
}


/**
 * Transformation validation.
 */
function validateTransformation(
  value:
    unknown,

  path:
    string,
): asserts value is LineageTransformation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_TRANSFORMATION",
      `${path} must be an ordinary object.`,
    );
  }

  if (
    !isLineageTransformationKind(
      value.kind,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_TRANSFORMATION_KIND",
      "Lineage transformation has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    `${path}.customKind`,
    "lineage transformation kind",
  );

  validateRequiredString(
    value.name,
    `${path}.name`,
  );

  validateRequiredString(
    value.description,
    `${path}.description`,
  );

  if (
    value.implementationReference
    !== undefined
  ) {
    validateRequiredString(
      value.implementationReference,
      `${path}.implementationReference`,
    );
  }

  if (
    !isPortableValue(
      value.configuration,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_TRANSFORMATION_CONFIGURATION",
      "Lineage transformation configuration must be portable.",
    );
  }

  if (
    value.deterministic !== undefined
    && typeof value.deterministic
      !== "boolean"
  ) {
    throw lineageError(
      "INVALID_LINEAGE_FIELD",
      `${path}.deterministic must be boolean.`,
    );
  }

  if (
    value.reproducible !== undefined
    && typeof value.reproducible
      !== "boolean"
  ) {
    throw lineageError(
      "INVALID_LINEAGE_FIELD",
      `${path}.reproducible must be boolean.`,
    );
  }

  validateStringCollection(
    value.unknowns,
    `${path}.unknowns`,
  );

  if (
    value.kind === "unknown"
    && value.unknowns.length === 0
  ) {
    throw lineageError(
      "UNKNOWN_LINEAGE_TRANSFORMATION_WITHOUT_UNKNOWN",
      "Unknown transformation requires an explicit unknown.",
    );
  }
}


/**
 * Contributor validation.
 */
function validateContributors(
  value:
    unknown,

  path:
    string,
): asserts value is readonly LineageContributor[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_CONTRIBUTORS",
      `${path} must be an array.`,
    );
  }

  const identities:
    string[] = [];

  for (
    const contributor
    of value
  ) {
    if (
      !isOrdinaryRecord(
        contributor,
      )
    ) {
      throw lineageError(
        "INVALID_LINEAGE_CONTRIBUTOR",
        "Lineage contributor must be an ordinary object.",
      );
    }

    validateRequiredString(
      contributor.id,
      "lineageContributor.id",
    );

    if (
      !isLineageContributorKind(
        contributor.kind,
      )
    ) {
      throw lineageError(
        "INVALID_LINEAGE_CONTRIBUTOR_KIND",
        "Lineage contributor has an unsupported kind.",
      );
    }

    validateCustomVocabulary(
      contributor.kind,
      contributor.customKind,
      "lineageContributor.customKind",
      "lineage contributor kind",
    );

    if (
      contributor.label !== undefined
    ) {
      validateRequiredString(
        contributor.label,
        "lineageContributor.label",
      );
    }

    validateRequiredString(
      contributor.role,
      "lineageContributor.role",
    );

    validateRequiredString(
      contributor.contribution,
      "lineageContributor.contribution",
    );

    validateStringCollection(
      contributor.unknowns,
      "lineageContributor.unknowns",
    );

    if (
      contributor.kind === "unknown"
      && contributor.unknowns.length === 0
    ) {
      throw lineageError(
        "UNKNOWN_LINEAGE_CONTRIBUTOR_WITHOUT_UNKNOWN",
        "Unknown contributor requires an explicit unknown.",
      );
    }

    identities.push(
      `${contributor.kind}\u0000${contributor.id}\u0000${contributor.role}`,
    );
  }

  assertUniqueStrings(
    identities,
    path,
  );
}


/**
 * Query validation.
 */
function validateQuery(
  value:
    unknown,
): asserts value is LineageQuery {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_QUERY",
      "Lineage query must be an ordinary object.",
    );
  }

  validateStringCollection(
    value.productIds
    ?? [],
    "lineageQuery.productIds",
  );

  validateVocabularyCollection(
    value.productKinds,
    isLineageEntityKind,
    "lineageQuery.productKinds",
  );

  validateStringCollection(
    value.sourceIds
    ?? [],
    "lineageQuery.sourceIds",
  );

  validateVocabularyCollection(
    value.sourceKinds,
    isLineageEntityKind,
    "lineageQuery.sourceKinds",
  );

  validateVocabularyCollection(
    value.sourceRoles,
    isLineageSourceRole,
    "lineageQuery.sourceRoles",
  );

  validateVocabularyCollection(
    value.kinds,
    isLineageKind,
    "lineageQuery.kinds",
  );

  validateVocabularyCollection(
    value.statuses,
    isLineageStatus,
    "lineageQuery.statuses",
  );

  validateVocabularyCollection(
    value.transformationKinds,
    isLineageTransformationKind,
    "lineageQuery.transformationKinds",
  );

  validateStringCollection(
    value.contributorIds
    ?? [],
    "lineageQuery.contributorIds",
  );

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "lineageQuery.parentLineageId",
        value.parentLineageId,
      ],
      [
        "lineageQuery.observationId",
        value.observationId,
      ],
      [
        "lineageQuery.relationId",
        value.relationId,
      ],
      [
        "lineageQuery.stateId",
        value.stateId,
      ],
      [
        "lineageQuery.decisionId",
        value.decisionId,
      ],
    ] as const
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        path,
      );
    }
  }

  validateStringCollection(
    value.tags
    ?? [],
    "lineageQuery.tags",
  );

  if (
    value.requireAllTags !== undefined
    && typeof value.requireAllTags
      !== "boolean"
  ) {
    throw lineageError(
      "INVALID_LINEAGE_QUERY",
      "Lineage query requireAllTags must be boolean.",
    );
  }

  if (
    value.occurredFrom !== undefined
  ) {
    validateTimestamp(
      value.occurredFrom,
      "lineageQuery.occurredFrom",
    );
  }

  if (
    value.occurredUntil !== undefined
  ) {
    validateTimestamp(
      value.occurredUntil,
      "lineageQuery.occurredUntil",
    );
  }

  if (
    value.occurredFrom !== undefined
    && value.occurredUntil !== undefined
    && Date.parse(
      value.occurredUntil,
    ) <= Date.parse(
      value.occurredFrom,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_QUERY_TIME_RANGE",
      "occurredUntil must follow occurredFrom.",
    );
  }

  if (
    !isLineageQueryOrder(
      value.order,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_QUERY_ORDER",
      "Lineage query has an unsupported order.",
    );
  }

  validatePositiveInteger(
    value.limit,
    "lineageQuery.limit",
  );

  if (
    value.continuationToken !== undefined
  ) {
    validateRequiredString(
      value.continuationToken,
      "lineageQuery.continuationToken",
    );
  }
}


/**
 * Adapter result validation.
 */
function validateReadResult(
  value:
    unknown,
): asserts value is LineageAdapterReadResult {
  validateAdapterResult(
    value,
    [
      "success",
      "not-found",
      "rejected",
      "failed",
    ],
  );

  if (
    value.status === "success"
  ) {
    validateStoredLineage(
      value.record,
    );
  }

  validateFailureDiagnostics(
    value,
  );
}


function validateWriteResult(
  value:
    unknown,
): asserts value is LineageAdapterWriteResult {
  validateAdapterResult(
    value,
    [
      "success",
      "conflict",
      "rejected",
      "failed",
    ],
  );

  if (
    value.status === "success"
  ) {
    validateStoredLineage(
      value.record,
    );
  }

  if (
    value.status === "conflict"
    && value.currentVersion !== undefined
  ) {
    validateRequiredString(
      value.currentVersion,
      "lineageAdapter.currentVersion",
    );
  }

  validateFailureDiagnostics(
    value,
  );
}


function validateDeleteResult(
  value:
    unknown,
): asserts value is LineageAdapterDeleteResult {
  validateAdapterResult(
    value,
    [
      "success",
      "not-found",
      "conflict",
      "rejected",
      "failed",
    ],
  );

  if (
    value.status === "success"
  ) {
    validateRequiredString(
      value.deletedVersion,
      "lineageAdapter.deletedVersion",
    );
  }

  if (
    value.status === "conflict"
    && value.currentVersion !== undefined
  ) {
    validateRequiredString(
      value.currentVersion,
      "lineageAdapter.currentVersion",
    );
  }

  validateFailureDiagnostics(
    value,
  );
}


function validateQueryResult(
  value:
    unknown,
): asserts value is LineageAdapterQueryResult {
  validateAdapterResult(
    value,
    [
      "success",
      "rejected",
      "failed",
    ],
  );

  if (
    value.status === "success"
  ) {
    if (
      !Array.isArray(
        value.records,
      )
    ) {
      throw lineageError(
        "INVALID_LINEAGE_ADAPTER_RESULT",
        "Lineage query records must be an array.",
      );
    }

    for (
      const record
      of value.records
    ) {
      validateStoredLineage(
        record,
      );
    }

    if (
      value.continuationToken !== undefined
    ) {
      validateRequiredString(
        value.continuationToken,
        "lineageAdapter.continuationToken",
      );
    }
  }

  validateFailureDiagnostics(
    value,
  );
}


function validateAdapterResult(
  value:
    unknown,

  statuses:
    readonly string[],
): asserts value is Record<
  string,
  any
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || typeof value.status !== "string"
    || !statuses.includes(
      value.status,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_ADAPTER_RESULT",
      "Lineage adapter returned an invalid result.",
    );
  }
}


function validateFailureDiagnostics(
  value:
    Record<
      string,
      any
    >,
): void {
  if (
    value.status === "rejected"
    || value.status === "failed"
  ) {
    validateDiagnostics(
      value.diagnostics,
    );

    if (
      value.diagnostics.length === 0
    ) {
      throw lineageError(
        "INVALID_LINEAGE_ADAPTER_RESULT",
        "Rejected or failed adapter result requires diagnostics.",
      );
    }
  }
}


function validateStoredLineage(
  value:
    unknown,
): asserts value is StoredLineage {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_STORED_LINEAGE",
      "Stored lineage must be an ordinary object.",
    );
  }

  assertLineageRecord(
    value.lineage,
  );

  validateRequiredString(
    value.version,
    "storedLineage.version",
  );

  validateTimestamp(
    value.storedAt,
    "storedLineage.storedAt",
  );
}


/**
 * Result creation.
 */
function successfulWriteResult(
  input:
    {
      readonly repositoryId:
        LineageRepositoryId;

      readonly operation:
        "create"
        | "replace";

      readonly outcome:
        "created"
        | "replaced";

      readonly expectedLineageId:
        LineageId;

      readonly result:
        Extract<
          LineageAdapterWriteResult,
          {
            readonly status:
              "success";
          }
        >;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        LineageRepositoryRuntime;
    },
): LineageRepositoryResult {
  if (
    input.result.record.lineage.id
    !== input.expectedLineageId
  ) {
    return failedResult({
      repositoryId:
        input.repositoryId,
      operation:
        input.operation,
      lineageId:
        input.expectedLineageId,
      diagnostics: [
        errorDiagnostic(
          "written-lineage-id-mismatch",
          "Adapter returned another lineage identity.",
        ),
      ],
      attribution:
        input.attribution,
      runtime:
        input.runtime,
    });
  }

  return finalizeResult({
    repositoryId:
      input.repositoryId,
    operation:
      input.operation,
    outcome:
      input.outcome,
    lineageId:
      input.expectedLineageId,
    lineage:
      input.result.record.lineage,
    version:
      input.result.record.version,
    diagnostics:
      Object.freeze([]),
    unknowns:
      Object.freeze([]),
    conflicts:
      Object.freeze([]),
    attribution:
      input.attribution,
    runtime:
      input.runtime,
  });
}


function conflictResult(
  input:
    {
      readonly repositoryId:
        LineageRepositoryId;

      readonly operation:
        LineageRepositoryOperation;

      readonly lineageId:
        LineageId;

      readonly currentVersion?:
        LineageRepositoryVersion;

      readonly message:
        string;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        LineageRepositoryRuntime;
    },
): LineageRepositoryResult {
  return finalizeResult({
    repositoryId:
      input.repositoryId,
    operation:
      input.operation,
    outcome:
      "conflict",
    lineageId:
      input.lineageId,
    ...(input.currentVersion !== undefined
      ? {
          currentVersion:
            input.currentVersion,
        }
      : {}),
    diagnostics: [
      {
        code:
          "lineage-version-conflict",
        severity:
          "warning",
        message:
          input.message,
      },
    ],
    unknowns:
      Object.freeze([]),
    conflicts: [
      input.message,
    ],
    attribution:
      input.attribution,
    runtime:
      input.runtime,
  });
}


function finalizeResult(
  input:
    {
      readonly repositoryId:
        LineageRepositoryId;

      readonly operation:
        LineageRepositoryOperation;

      readonly outcome:
        LineageRepositoryOutcome;

      readonly lineageId?:
        LineageId;

      readonly lineage?:
        LineageRecord;

      readonly version?:
        LineageRepositoryVersion;

      readonly currentVersion?:
        LineageRepositoryVersion;

      readonly deletedVersion?:
        LineageRepositoryVersion;

      readonly lineages?:
        readonly StoredLineage[];

      readonly continuationToken?:
        string;

      readonly diagnostics:
        readonly LineageRepositoryDiagnostic[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        LineageRepositoryRuntime;
    },
): LineageRepositoryResult {
  const completedAt =
    input.runtime.now();

  validateTimestamp(
    completedAt,
    "lineageRepositoryResult.completedAt",
  );

  return deepFreeze({
    type:
      LINEAGE_REPOSITORY_RESULT_TYPE,

    repositoryId:
      input.repositoryId,

    operation:
      input.operation,

    outcome:
      input.outcome,

    ...(input.lineageId !== undefined
      ? {
          lineageId:
            input.lineageId,
        }
      : {}),

    ...(input.lineage !== undefined
      ? {
          lineage:
            input.lineage,
        }
      : {}),

    ...(input.version !== undefined
      ? {
          version:
            input.version,
        }
      : {}),

    ...(input.currentVersion !== undefined
      ? {
          currentVersion:
            input.currentVersion,
        }
      : {}),

    ...(input.deletedVersion !== undefined
      ? {
          deletedVersion:
            input.deletedVersion,
        }
      : {}),

    ...(input.lineages !== undefined
      ? {
          lineages:
            input.lineages,
        }
      : {}),

    ...(input.continuationToken !== undefined
      ? {
          continuationToken:
            input.continuationToken,
        }
      : {}),

    diagnostics:
      deepFreeze([
        ...input.diagnostics,
      ]),

    unknowns:
      uniqueStrings(
        input.unknowns,
      ),

    conflicts:
      uniqueStrings(
        input.conflicts,
      ),

    attribution:
      input.attribution,

    completedAt,
  });
}


function adapterFailureResult(
  input:
    {
      readonly repositoryId:
        LineageRepositoryId;

      readonly operation:
        LineageRepositoryOperation;

      readonly lineageId?:
        LineageId;

      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly LineageRepositoryDiagnostic[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        LineageRepositoryRuntime;
    },
): LineageRepositoryResult {
  return finalizeResult({
    ...input,

    outcome:
      input.status,

    unknowns:
      input.diagnostics.map(
        diagnostic =>
          diagnostic.message,
      ),

    conflicts:
      Object.freeze([]),
  });
}


function failedResult(
  input:
    {
      readonly repositoryId:
        LineageRepositoryId;

      readonly operation:
        LineageRepositoryOperation;

      readonly lineageId?:
        LineageId;

      readonly diagnostics:
        readonly LineageRepositoryDiagnostic[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        LineageRepositoryRuntime;
    },
): LineageRepositoryResult {
  return adapterFailureResult({
    ...input,
    status:
      "failed",
  });
}


function exceptionResult(
  input:
    {
      readonly repositoryId:
        LineageRepositoryId;

      readonly operation:
        LineageRepositoryOperation;

      readonly lineageId?:
        LineageId;

      readonly error:
        unknown;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        LineageRepositoryRuntime;
    },
): LineageRepositoryResult {
  return failedResult({
    ...input,
    diagnostics: [
      diagnosticFromError(
        input.error,
      ),
    ],
  });
}


/**
 * Construction validation.
 */
function validateRepositoryOptions(
  value:
    unknown,
): asserts value is CreateLineageRepositoryOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_REPOSITORY_OPTIONS",
      "Lineage repository options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "lineageRepository.id",
    );
  }

  if (
    !isOrdinaryRecord(
      value.adapter,
    )
    || typeof value.adapter.get !== "function"
    || typeof value.adapter.create !== "function"
    || typeof value.adapter.replace !== "function"
    || typeof value.adapter.delete !== "function"
    || typeof value.adapter.query !== "function"
  ) {
    throw lineageError(
      "INVALID_LINEAGE_ADAPTER",
      "Lineage repository adapter is invalid.",
    );
  }

  validateAttribution(
    value.attribution,
  );

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


/**
 * Diagnostics.
 */
function validateDiagnostics(
  value:
    unknown,
): asserts value is readonly LineageRepositoryDiagnostic[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_DIAGNOSTICS",
      "Lineage diagnostics must be an array.",
    );
  }

  for (
    const diagnostic
    of value
  ) {
    if (
      !isOrdinaryRecord(
        diagnostic,
      )
    ) {
      throw lineageError(
        "INVALID_LINEAGE_DIAGNOSTIC",
        "Lineage diagnostic must be an ordinary object.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "lineageDiagnostic.code",
    );

    if (
      !includesString(
        LINEAGE_REPOSITORY_DIAGNOSTIC_SEVERITIES,
        diagnostic.severity,
      )
    ) {
      throw lineageError(
        "INVALID_LINEAGE_DIAGNOSTIC",
        "Lineage diagnostic has unsupported severity.",
      );
    }

    validateRequiredString(
      diagnostic.message,
      "lineageDiagnostic.message",
    );
  }
}


function errorDiagnostic(
  code:
    string,

  message:
    string,
): LineageRepositoryDiagnostic {
  return Object.freeze({
    code,
    severity:
      "error",
    message,
  });
}


function diagnosticFromError(
  error:
    unknown,
): LineageRepositoryDiagnostic {
  if (
    error instanceof Error
  ) {
    return errorDiagnostic(
      normalizeDiagnosticCode(
        error.name,
      ),
      error.message.trim().length > 0
        ? error.message
        : "Lineage repository operation failed.",
    );
  }

  return errorDiagnostic(
    "lineage-repository-operation-failed",
    typeof error === "string"
    && error.trim().length > 0
      ? error
      : "Lineage repository operation failed with a non-Error value.",
  );
}


function normalizeDiagnosticCode(
  value:
    string,
): string {
  const normalized =
    value
      .trim()
      .replace(
        /([a-z0-9])([A-Z])/g,
        "$1-$2",
      )
      .replace(
        /[^A-Za-z0-9]+/g,
        "-",
      )
      .replace(
        /^-+|-+$/g,
        "",
      )
      .toLowerCase();

  return normalized.length > 0
    ? normalized
    : "lineage-repository-error";
}


/**
 * Portable value handling.
 */
function isPortableValue(
  value:
    unknown,
): value is ObservationValue {
  if (
    value === null
    || typeof value === "string"
    || typeof value === "boolean"
  ) {
    return true;
  }

  if (
    typeof value === "number"
  ) {
    return Number.isFinite(
      value,
    );
  }

  if (
    Array.isArray(
      value,
    )
  ) {
    return value.every(
      isPortableValue,
    );
  }

  return (
    isOrdinaryRecord(
      value,
    )
    && Object.values(
      value,
    ).every(
      isPortableValue,
    )
  );
}


function clonePortableValue(
  value:
    ObservationValue,
): ObservationValue {
  if (
    value === null
    || typeof value !== "object"
  ) {
    return value;
  }

  if (
    Array.isArray(
      value,
    )
  ) {
    return Object.freeze(
      value.map(
        clonePortableValue,
      ),
    );
  }

  return Object.freeze(
    Object.fromEntries(
      Object.entries(
        value,
      ).map(
        (
          [
            key,
            item,
          ],
        ) => [
          key,
          clonePortableValue(
            item,
          ),
        ],
      ),
    ),
  );
}


/**
 * Continuation token handling for the in-memory adapter.
 */
function encodeContinuationToken(
  offset:
    number,
): string {
  return `offset:${offset}`;
}


function decodeContinuationToken(
  token:
    string
    | undefined,
): number {
  if (
    token === undefined
  ) {
    return 0;
  }

  const match =
    /^offset:(\d+)$/.exec(
      token,
    );

  if (
    match === null
  ) {
    throw lineageError(
      "INVALID_LINEAGE_CONTINUATION_TOKEN",
      "Lineage continuation token is invalid.",
    );
  }

  const offset =
    Number(
      match[1],
    );

  if (
    !Number.isSafeInteger(
      offset,
    )
    || offset < 0
  ) {
    throw lineageError(
      "INVALID_LINEAGE_CONTINUATION_TOKEN",
      "Lineage continuation token is out of range.",
    );
  }

  return offset;
}


function cloneStoredLineage(
  value:
    StoredLineage,
): StoredLineage {
  return deepFreeze({
    lineage:
      value.lineage,
    version:
      value.version,
    storedAt:
      value.storedAt,
  });
}


function freezeEntityReference(
  value:
    LineageEntityReference,
): LineageEntityReference {
  return Object.freeze({
    ...value,
  });
}


/**
 * Error vocabulary.
 */
export type LineageRepositoryErrorCode =
  | "INVALID_LINEAGE_REPOSITORY_OPTIONS"
  | "INVALID_LINEAGE_ADAPTER"
  | "INVALID_LINEAGE_ADAPTER_RESULT"
  | "INVALID_LINEAGE_INPUT"
  | "INVALID_LINEAGE_RECORD"
  | "INVALID_LINEAGE_RECORD_TYPE"
  | "INVALID_LINEAGE_STATUS"
  | "INVALID_LINEAGE_KIND"
  | "UNKNOWN_LINEAGE_WITHOUT_UNKNOWN"
  | "INVALID_LINEAGE_ENTITY"
  | "INVALID_LINEAGE_ENTITY_KIND"
  | "INVALID_LINEAGE_SOURCES"
  | "INVALID_LINEAGE_SOURCE"
  | "INVALID_LINEAGE_SOURCE_ROLE"
  | "UNKNOWN_LINEAGE_SOURCE_WITHOUT_UNKNOWN"
  | "INVALID_LINEAGE_TRANSFORMATION"
  | "INVALID_LINEAGE_TRANSFORMATION_KIND"
  | "INVALID_LINEAGE_TRANSFORMATION_CONFIGURATION"
  | "UNKNOWN_LINEAGE_TRANSFORMATION_WITHOUT_UNKNOWN"
  | "INVALID_LINEAGE_CONTRIBUTORS"
  | "INVALID_LINEAGE_CONTRIBUTOR"
  | "INVALID_LINEAGE_CONTRIBUTOR_KIND"
  | "UNKNOWN_LINEAGE_CONTRIBUTOR_WITHOUT_UNKNOWN"
  | "INVALID_LINEAGE_QUERY"
  | "INVALID_LINEAGE_QUERY_ORDER"
  | "INVALID_LINEAGE_QUERY_TIME_RANGE"
  | "INVALID_LINEAGE_CONTINUATION_TOKEN"
  | "INVALID_LINEAGE_TIME"
  | "INVALID_STORED_LINEAGE"
  | "INVALID_LINEAGE_DIAGNOSTICS"
  | "INVALID_LINEAGE_DIAGNOSTIC"
  | "INVALID_LINEAGE_ATTRIBUTION"
  | "INVALID_LINEAGE_RUNTIME"
  | "INVALID_LINEAGE_TIMESTAMP"
  | "INVALID_LINEAGE_NUMBER"
  | "INVALID_LINEAGE_FIELD"
  | "DUPLICATE_LINEAGE_VALUE";


export interface LineageRepositoryErrorOptions {
  readonly code:
    LineageRepositoryErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical lineage structural/runtime error.
 */
export class LineageRepositoryError
  extends Error {

  readonly code:
    LineageRepositoryErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      LineageRepositoryErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "LineageRepositoryError";

    this.code =
      options.code;

    if (
      options.path !== undefined
    ) {
      this.path =
        options.path;
    }

    if (
      options.cause !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


function lineageError(
  code:
    LineageRepositoryErrorCode,

  message:
    string,

  path?:
    string,
): LineageRepositoryError {
  return new LineageRepositoryError({
    code,
    message,

    ...(path !== undefined
      ? {
          path,
        }
      : {}),
  });
}


/**
 * Runtime.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  LineageRepositoryRuntime
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.now !== undefined
      && typeof value.now !== "function"
    )
    || (
      value.createId !== undefined
      && typeof value.createId !== "function"
    )
    || (
      value.createVersion !== undefined
      && typeof value.createVersion !== "function"
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_RUNTIME",
      "Lineage repository runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      LineageRepositoryRuntime
    >
    | undefined,
): LineageRepositoryRuntime {
  return Object.freeze({
    now:
      input?.now
      ?? (() =>
        new Date()
          .toISOString()),

    createId:
      input?.createId
      ?? (
        (prefix: string) =>
          `${prefix}_${crypto.randomUUID()}`
      ),

    createVersion:
      input?.createVersion
      ?? (
        (prior: string | undefined) =>
          prior !== undefined
          && /^\d+$/.test(
            prior,
          )
            ? String(
                Number(
                  prior,
                ) + 1,
              )
            : crypto.randomUUID()
      ),
  });
}


function createRuntimeId(
  runtime:
    LineageRepositoryRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "lineageRepository.runtime.createId",
  );

  return id;
}


function createRuntimeVersion(
  runtime:
    LineageRepositoryRuntime,

  prior:
    LineageRepositoryVersion
    | undefined,
): LineageRepositoryVersion {
  const version =
    runtime.createVersion(
      prior,
    );

  validateRequiredString(
    version,
    "lineageRepository.runtime.createVersion",
  );

  return version;
}


/**
 * Attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is ReasoningAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_ATTRIBUTION",
      "Lineage attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "lineageAttribution.observerContextId",
  );

  for (
    const item
    of [
      value.operationId,
      value.contextId,
      value.reasonerId,
      value.reasonerVersion,
    ]
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        "lineageAttribution",
      );
    }
  }
}


function freezeAttribution(
  value:
    ReasoningAttribution,
): ReasoningAttribution {
  return Object.freeze({
    ...value,
  });
}


/**
 * Shared structural helpers.
 */
function validateCustomVocabulary(
  value:
    string,

  customValue:
    unknown,

  path:
    string,

  label:
    string,
): void {
  if (
    customValue !== undefined
  ) {
    validateStructuralName(
      customValue,
      path,
    );
  }

  if (
    value === "custom"
    && customValue === undefined
  ) {
    throw lineageError(
      "INVALID_LINEAGE_FIELD",
      `${label} custom value is required.`,
      path,
    );
  }

  if (
    value !== "custom"
    && customValue !== undefined
  ) {
    throw lineageError(
      "INVALID_LINEAGE_FIELD",
      `${label} custom value is permitted only for custom vocabulary.`,
      path,
    );
  }
}


function validateVocabularyCollection<
  T extends string,
>(
  value:
    unknown,

  guard:
    (
      item:
        unknown,
    ) => item is T,

  path:
    string,
): void {
  if (
    value === undefined
  ) {
    return;
  }

  if (
    !Array.isArray(
      value,
    )
    || value.some(
      item =>
        !guard(
          item,
        ),
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_QUERY",
      `${path} contains unsupported values.`,
    );
  }

  assertUniqueStrings(
    value,
    path,
  );
}


function validateStructuralName(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  validateRequiredString(
    value,
    path,
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_FIELD",
      `${path} contains unsupported characters.`,
      path,
    );
  }
}


function validateStringCollection(
  value:
    unknown,

  path:
    string,
): asserts value is readonly string[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_FIELD",
      `${path} must be an array.`,
      path,
    );
  }

  for (
    const item
    of value
  ) {
    validateRequiredString(
      item,
      path,
    );
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
}


function validateRequiredString(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || value.trim().length === 0
  ) {
    throw lineageError(
      "INVALID_LINEAGE_FIELD",
      `${path} cannot be empty.`,
      path,
    );
  }
}


function validateTimestamp(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


function validatePositiveInteger(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isSafeInteger(
      value,
    )
    || value < 1
  ) {
    throw lineageError(
      "INVALID_LINEAGE_NUMBER",
      `${path} must be a positive safe integer.`,
      path,
    );
  }
}


function validateNonNegativeInteger(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isSafeInteger(
      value,
    )
    || value < 0
  ) {
    throw lineageError(
      "INVALID_LINEAGE_NUMBER",
      `${path} must be a non-negative safe integer.`,
      path,
    );
  }
}


function assertUniqueStrings(
  values:
    readonly string[],

  path:
    string,
): void {
  const seen =
    new Set<string>();

  for (
    const value
    of values
  ) {
    if (
      seen.has(
        value,
      )
    ) {
      throw lineageError(
        "DUPLICATE_LINEAGE_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


function uniqueStrings<
  T extends string,
>(
  values:
    readonly T[],
): readonly T[] {
  return Object.freeze([
    ...new Set(
      values,
    ),
  ]);
}


function frozenStrings<
  T extends string,
>(
  values:
    readonly T[],
): readonly T[] {
  return Object.freeze([
    ...values,
  ]);
}


function includesString<
  T extends readonly string[],
>(
  vocabulary:
    T,

  value:
    unknown,
): value is T[number] {
  return (
    typeof value === "string"
    && (
      vocabulary as readonly string[]
    ).includes(
      value,
    )
  );
}


function isOrdinaryRecord(
  value:
    unknown,
): value is Record<
  string,
  any
> {
  if (
    value === null
    || typeof value !== "object"
    || Array.isArray(
      value,
    )
  ) {
    return false;
  }

  const prototype =
    Object.getPrototypeOf(
      value,
    );

  return (
    prototype === Object.prototype
    || prototype === null
  );
}


function deepFreeze<T>(
  value:
    T,
): T {
  if (
    value === null
    || typeof value !== "object"
  ) {
    return value;
  }

  const prototype =
    Object.getPrototypeOf(
      value,
    );

  if (
    prototype !== Object.prototype
    && prototype !== Array.prototype
    && prototype !== null
  ) {
    return value;
  }

  for (
    const child
    of Object.values(
      value as Record<
        string,
        unknown
      >,
    )
  ) {
    deepFreeze(
      child,
    );
  }

  return Object.freeze(
    value,
  );
}
