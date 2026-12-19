/**
 * NIMMS / Persistence
 * Canonical relation repository boundary.
 *
 * A RelationRepository persists explicit directed relations through an
 * injected storage adapter.
 *
 * It preserves:
 *
 *   - stable relation identity;
 *   - explicit source and target references;
 *   - direction and relation kind;
 *   - lifecycle status;
 *   - qualifiers and confidence declarations;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - optimistic-concurrency versions;
 *   - bounded structural queries;
 *   - attribution and timestamps.
 *
 * It does NOT:
 *
 *   - infer relations;
 *   - infer causation;
 *   - infer symmetry;
 *   - infer transitivity;
 *   - infer inverse relations;
 *   - establish factual truth;
 *   - resolve conflicting relations;
 *   - validate referenced entities against another repository;
 *   - authorize access;
 *   - guarantee durable replication;
 *   - guarantee secure deletion;
 *   - depend on one storage technology;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   relation recorded      != relation proven
 *   source to target       != target to source
 *   connected              != equivalent
 *   earlier                != causal
 *   association            != causation
 *   dependency             != cause
 *   same endpoints         != same relation
 *   inverse named          != inverse materialized
 *   symmetric declared     != symmetric copy stored
 *   transitive declared    != transitive closure stored
 *   stored                 != verified
 *   deleted                != securely destroyed
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";

import type {
  ObservationValue,
} from "./observation-repository";


/**
 * Structural discriminators.
 */
export const RELATION_RECORD_TYPE =
  "nimms-relation-record" as const;


export const RELATION_REPOSITORY_RESULT_TYPE =
  "nimms-relation-repository-result" as const;


/**
 * Stable identities.
 */
export type RelationId =
  string;


export type RelationRepositoryId =
  string;


export type RelationRepositoryVersion =
  string;


/**
 * Relation lifecycle.
 */
export const RELATION_STATUSES =
  Object.freeze([
    "active",
    "inactive",
    "retired",
    "historical",
  ] as const);


export type RelationStatus =
  typeof RELATION_STATUSES[number];


/**
 * Relation kinds.
 *
 * These are structural declarations. Recording a value does not prove
 * that the relation exists in the external world.
 */
export const RELATION_KINDS =
  Object.freeze([
    "associated-with",
    "depends-on",
    "supports",
    "conflicts-with",
    "derived-from",
    "references",
    "contains",
    "contained-by",
    "precedes",
    "follows",
    "causal-claim",
    "equivalence-claim",
    "identity-claim",
    "custom",
    "unknown",
  ] as const);


export type RelationKind =
  typeof RELATION_KINDS[number];


/**
 * Referenced entity kinds.
 *
 * Entity references are opaque. The repository does not establish that
 * referenced entities exist.
 */
export const RELATION_ENTITY_KINDS =
  Object.freeze([
    "observation",
    "relation",
    "state",
    "decision",
    "lineage",
    "memory-entry",
    "reasoning-result",
    "evaluation-result",
    "artifact",
    "person",
    "agent",
    "system",
    "project",
    "event",
    "concept",
    "external",
    "custom",
    "unknown",
  ] as const);


export type RelationEntityKind =
  typeof RELATION_ENTITY_KINDS[number];


/**
 * Explicit endpoint reference.
 */
export interface RelationEntityReference {
  readonly id:
    string;

  readonly kind:
    RelationEntityKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly label?:
    string;
}


/**
 * Portable relation qualifier.
 *
 * Qualifiers describe the recorded relation but do not alter its
 * direction, kind, or lifecycle.
 */
export interface RelationQualifier {
  readonly key:
    string;

  readonly value:
    ObservationValue;
}


/**
 * Canonical persisted relation.
 */
export interface RelationRecord {
  readonly id:
    RelationId;

  readonly type:
    typeof RELATION_RECORD_TYPE;

  readonly status:
    RelationStatus;

  readonly kind:
    RelationKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly source:
    RelationEntityReference;

  readonly target:
    RelationEntityReference;

  readonly name:
    string;

  readonly description:
    string;

  readonly rationale:
    string;

  /**
   * Declares that reversing the endpoints preserves the relation's
   * intended meaning.
   *
   * This does not create another persisted relation.
   */
  readonly symmetric:
    boolean;

  /**
   * Declares that the relation may participate in transitive reasoning.
   *
   * This repository does not calculate or persist a transitive closure.
   */
  readonly transitive:
    boolean;

  /**
   * Optional name of an explicitly declared inverse relation kind.
   *
   * No inverse record is created automatically.
   */
  readonly inverseKind?:
    string;

  /**
   * Optional bounded confidence declaration.
   *
   * Confidence is metadata, not probability unless an external policy
   * explicitly defines it as such.
   */
  readonly confidence?:
    number;

  readonly qualifiers:
    readonly RelationQualifier[];

  readonly validFrom?:
    string;

  readonly validUntil?:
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
 * Relation creation input.
 */
export interface CreateRelationInput {
  readonly status?:
    RelationStatus;

  readonly kind:
    RelationKind;

  readonly customKind?:
    string;

  readonly source:
    RelationEntityReference;

  readonly target:
    RelationEntityReference;

  readonly name:
    string;

  readonly description:
    string;

  readonly rationale:
    string;

  readonly symmetric?:
    boolean;

  readonly transitive?:
    boolean;

  readonly inverseKind?:
    string;

  readonly confidence?:
    number;

  readonly qualifiers?:
    readonly RelationQualifier[];

  readonly validFrom?:
    string;

  readonly validUntil?:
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
 * Complete relation replacement.
 *
 * Partial patch semantics are deliberately excluded.
 */
export interface ReplaceRelationInput
  extends CreateRelationInput {

  readonly id:
    RelationId;

  readonly expectedVersion:
    RelationRepositoryVersion;
}


/**
 * Stored relation envelope.
 */
export interface StoredRelation {
  readonly relation:
    RelationRecord;

  readonly version:
    RelationRepositoryVersion;

  readonly storedAt:
    string;
}


/**
 * Repository operations.
 */
export const RELATION_REPOSITORY_OPERATIONS =
  Object.freeze([
    "get",
    "create",
    "replace",
    "delete",
    "query",
  ] as const);


export type RelationRepositoryOperation =
  typeof RELATION_REPOSITORY_OPERATIONS[number];


/**
 * Repository outcomes.
 */
export const RELATION_REPOSITORY_OUTCOMES =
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


export type RelationRepositoryOutcome =
  typeof RELATION_REPOSITORY_OUTCOMES[number];


/**
 * Query direction relative to endpointId.
 */
export const RELATION_QUERY_DIRECTIONS =
  Object.freeze([
    "outgoing",
    "incoming",
    "either",
  ] as const);


export type RelationQueryDirection =
  typeof RELATION_QUERY_DIRECTIONS[number];


/**
 * Query ordering.
 */
export const RELATION_QUERY_ORDERS =
  Object.freeze([
    "created-ascending",
    "created-descending",
    "updated-ascending",
    "updated-descending",
    "valid-from-ascending",
    "valid-from-descending",
  ] as const);


export type RelationQueryOrder =
  typeof RELATION_QUERY_ORDERS[number];


/**
 * Bounded relation query.
 */
export interface RelationQuery {
  readonly endpointId?:
    string;

  readonly direction?:
    RelationQueryDirection;

  readonly sourceIds?:
    readonly string[];

  readonly targetIds?:
    readonly string[];

  readonly kinds?:
    readonly RelationKind[];

  readonly statuses?:
    readonly RelationStatus[];

  readonly entityKinds?:
    readonly RelationEntityKind[];

  readonly tags?:
    readonly string[];

  readonly requireAllTags?:
    boolean;

  readonly activeAt?:
    string;

  readonly order:
    RelationQueryOrder;

  readonly limit:
    number;

  readonly continuationToken?:
    string;
}


/**
 * Diagnostics.
 */
export const RELATION_REPOSITORY_DIAGNOSTIC_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
  ] as const);


export type RelationRepositoryDiagnosticSeverity =
  typeof RELATION_REPOSITORY_DIAGNOSTIC_SEVERITIES[number];


export interface RelationRepositoryDiagnostic {
  readonly code:
    string;

  readonly severity:
    RelationRepositoryDiagnosticSeverity;

  readonly message:
    string;
}


/**
 * Canonical operation result.
 */
export interface RelationRepositoryResult {
  readonly type:
    typeof RELATION_REPOSITORY_RESULT_TYPE;

  readonly repositoryId:
    RelationRepositoryId;

  readonly operation:
    RelationRepositoryOperation;

  readonly outcome:
    RelationRepositoryOutcome;

  readonly relationId?:
    RelationId;

  readonly relation?:
    RelationRecord;

  readonly version?:
    RelationRepositoryVersion;

  readonly currentVersion?:
    RelationRepositoryVersion;

  readonly deletedVersion?:
    RelationRepositoryVersion;

  readonly relations?:
    readonly StoredRelation[];

  readonly continuationToken?:
    string;

  readonly diagnostics:
    readonly RelationRepositoryDiagnostic[];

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
export type RelationAdapterReadResult =
  | {
      readonly status:
        "success";

      readonly record:
        StoredRelation;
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
        readonly RelationRepositoryDiagnostic[];
    };


export type RelationAdapterWriteResult =
  | {
      readonly status:
        "success";

      readonly record:
        StoredRelation;
    }
  | {
      readonly status:
        "conflict";

      readonly currentVersion?:
        RelationRepositoryVersion;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly RelationRepositoryDiagnostic[];
    };


export type RelationAdapterDeleteResult =
  | {
      readonly status:
        "success";

      readonly deletedVersion:
        RelationRepositoryVersion;
    }
  | {
      readonly status:
        "not-found";
    }
  | {
      readonly status:
        "conflict";

      readonly currentVersion?:
        RelationRepositoryVersion;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly RelationRepositoryDiagnostic[];
    };


export type RelationAdapterQueryResult =
  | {
      readonly status:
        "success";

      readonly records:
        readonly StoredRelation[];

      readonly continuationToken?:
        string;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly RelationRepositoryDiagnostic[];
    };


/**
 * Storage-neutral adapter boundary.
 */
export interface RelationRepositoryAdapter {
  get(
    relationId:
      RelationId,
  ):
    | RelationAdapterReadResult
    | Promise<
        RelationAdapterReadResult
      >;

  create(
    record:
      StoredRelation,
  ):
    | RelationAdapterWriteResult
    | Promise<
        RelationAdapterWriteResult
      >;

  replace(
    input:
      {
        readonly record:
          StoredRelation;

        readonly expectedVersion:
          RelationRepositoryVersion;
      },
  ):
    | RelationAdapterWriteResult
    | Promise<
        RelationAdapterWriteResult
      >;

  delete(
    input:
      {
        readonly relationId:
          RelationId;

        readonly expectedVersion?:
          RelationRepositoryVersion;
      },
  ):
    | RelationAdapterDeleteResult
    | Promise<
        RelationAdapterDeleteResult
      >;

  query(
    query:
      RelationQuery,
  ):
    | RelationAdapterQueryResult
    | Promise<
        RelationAdapterQueryResult
      >;
}


/**
 * Runtime.
 */
export interface RelationRepositoryRuntime {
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
        RelationRepositoryVersion
        | undefined,
    ) => RelationRepositoryVersion;
}


/**
 * Construction options.
 */
export interface CreateRelationRepositoryOptions {
  readonly id?:
    RelationRepositoryId;

  readonly adapter:
    RelationRepositoryAdapter;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      RelationRepositoryRuntime
    >;
}


/**
 * Public repository boundary.
 */
export interface RelationRepository {
  readonly id:
    RelationRepositoryId;

  get(
    relationId:
      RelationId,
  ): Promise<
    RelationRepositoryResult
  >;

  create(
    input:
      CreateRelationInput,
  ): Promise<
    RelationRepositoryResult
  >;

  replace(
    input:
      ReplaceRelationInput,
  ): Promise<
    RelationRepositoryResult
  >;

  delete(
    relationId:
      RelationId,

    expectedVersion?:
      RelationRepositoryVersion,
  ): Promise<
    RelationRepositoryResult
  >;

  query(
    query:
      RelationQuery,
  ): Promise<
    RelationRepositoryResult
  >;
}


/**
 * Create the canonical relation repository.
 */
export function createRelationRepository(
  options:
    CreateRelationRepositoryOptions,
): RelationRepository {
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
      "relation_repository",
    );

  const adapter =
    options.adapter;

  const repository:
    RelationRepository = {
      id:
        repositoryId,

      async get(
        relationId:
          RelationId,
      ): Promise<
        RelationRepositoryResult
      > {
        validateRequiredString(
          relationId,
          "relationId",
        );

        try {
          const result =
            await adapter.get(
              relationId,
            );

          validateReadResult(
            result,
          );

          if (
            result.status === "success"
          ) {
            if (
              result.record.relation.id
              !== relationId
            ) {
              return failedResult({
                repositoryId,
                operation:
                  "get",
                relationId,
                diagnostics: [
                  errorDiagnostic(
                    "relation-id-mismatch",
                    "Adapter returned another relation identity.",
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
              relationId,
              relation:
                result.record.relation,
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
              relationId,
              diagnostics:
                Object.freeze([]),
              unknowns: [
                `Relation ${relationId} was not found.`,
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
            relationId,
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
            relationId,
            error,
            attribution,
            runtime,
          });
        }
      },

      async create(
        input:
          CreateRelationInput,
      ): Promise<
        RelationRepositoryResult
      > {
        validateCreateInput(
          input,
        );

        const now =
          runtime.now();

        validateTimestamp(
          now,
          "relation.createdAt",
        );

        const relationId =
          createRuntimeId(
            runtime,
            "relation",
          );

        const relation =
          materializeRelation({
            id:
              relationId,
            input,
            attribution,
            createdAt:
              now,
            updatedAt:
              now,
          });

        const record:
          StoredRelation =
          deepFreeze({
            relation,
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
              expectedRelationId:
                relationId,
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
              relationId,
              ...(result.currentVersion !== undefined
                ? { currentVersion: result.currentVersion }
                : {}),

              message:
                "Relation creation encountered a repository conflict.",
              attribution,
              runtime,
            });
          }

          return adapterFailureResult({
            repositoryId,
            operation:
              "create",
            relationId,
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
            relationId,
            error,
            attribution,
            runtime,
          });
        }
      },

      async replace(
        input:
          ReplaceRelationInput,
      ): Promise<
        RelationRepositoryResult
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
          || current.relation === undefined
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
            relationId:
              input.id,
            currentVersion:
              current.version,
            message:
              "Stored relation version does not match expectedVersion.",
            attribution,
            runtime,
          });
        }

        const updatedAt =
          runtime.now();

        validateTimestamp(
          updatedAt,
          "relation.updatedAt",
        );

        const relation =
          materializeRelation({
            id:
              input.id,
            input,
            attribution,
            createdAt:
              current.relation.createdAt,
            updatedAt,
          });

        const record:
          StoredRelation =
          deepFreeze({
            relation,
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
              expectedRelationId:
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
              relationId:
                input.id,
              ...(result.currentVersion !== undefined
                ? { currentVersion: result.currentVersion }
                : {}),
              message:
                "Relation changed before replacement completed.",
              attribution,
              runtime,
            });
          }

          return adapterFailureResult({
            repositoryId,
            operation:
              "replace",
            relationId:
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
            relationId:
              input.id,
            error,
            attribution,
            runtime,
          });
        }
      },

      async delete(
        relationId:
          RelationId,

        expectedVersion?:
          RelationRepositoryVersion,
      ): Promise<
        RelationRepositoryResult
      > {
        validateRequiredString(
          relationId,
          "relationId",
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
              relationId,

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
              relationId,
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
              relationId,
              diagnostics:
                Object.freeze([]),
              unknowns: [
                `Relation ${relationId} was not found.`,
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
              relationId,
              ...(result.currentVersion !== undefined
                ? { currentVersion: result.currentVersion }
                : {}),
              message:
                "Relation deletion encountered an optimistic-concurrency conflict.",
              attribution,
              runtime,
            });
          }

          return adapterFailureResult({
            repositoryId,
            operation:
              "delete",
            relationId,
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
            relationId,
            error,
            attribution,
            runtime,
          });
        }
      },

      async query(
        query:
          RelationQuery,
      ): Promise<
        RelationRepositoryResult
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
            relations:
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
    };

  return Object.freeze(
    repository,
  );
}


/**
 * In-memory adapter.
 *
 * Intended for tests and local composition. It is not durable.
 */
export function createInMemoryRelationRepositoryAdapter():
  RelationRepositoryAdapter {

  const records =
    new Map<
      RelationId,
      StoredRelation
    >();

  return Object.freeze({
    get(
      relationId:
        RelationId,
    ): RelationAdapterReadResult {
      const record =
        records.get(
          relationId,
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
              cloneStoredRelation(
                record,
              ),
          };
    },

    create(
      record:
        StoredRelation,
    ): RelationAdapterWriteResult {
      validateStoredRelation(
        record,
      );

      const current =
        records.get(
          record.relation.id,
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
        record.relation.id,
        cloneStoredRelation(
          record,
        ),
      );

      return {
        status:
          "success",

        record:
          cloneStoredRelation(
            record,
          ),
      };
    },

    replace(
      input:
        {
          readonly record:
            StoredRelation;

          readonly expectedVersion:
            RelationRepositoryVersion;
        },
    ): RelationAdapterWriteResult {
      validateStoredRelation(
        input.record,
      );

      const current =
        records.get(
          input.record.relation.id,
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
        input.record.relation.id,
        cloneStoredRelation(
          input.record,
        ),
      );

      return {
        status:
          "success",

        record:
          cloneStoredRelation(
            input.record,
          ),
      };
    },

    delete(
      input:
        {
          readonly relationId:
            RelationId;

          readonly expectedVersion?:
            RelationRepositoryVersion;
        },
    ): RelationAdapterDeleteResult {
      const current =
        records.get(
          input.relationId,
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
        input.expectedVersion
        !== undefined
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
        input.relationId,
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
        RelationQuery,
    ): RelationAdapterQueryResult {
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
              relationMatchesQuery(
                record.relation,
                query,
              ),
          )
          .sort(
            (
              left,
              right,
            ) =>
              compareRelations(
                left.relation,
                right.relation,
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
              cloneStoredRelation,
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
 * Validate a relation crossing module, transport, or storage boundaries.
 */
export function assertRelationRecord(
  value:
    unknown,
): asserts value is RelationRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_RECORD",
      "Relation record must be an ordinary object.",
    );
  }

  if (
    value.type !== RELATION_RECORD_TYPE
  ) {
    throw relationError(
      "INVALID_RELATION_RECORD_TYPE",
      "Relation record has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "relation.id",
  );

  validateRelationBody(
    value,
    "relation",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.createdAt,
    "relation.createdAt",
  );

  validateTimestamp(
    value.updatedAt,
    "relation.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.createdAt,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_TIME",
      "Relation updatedAt cannot precede createdAt.",
    );
  }
}


/**
 * Non-throwing record guard.
 */
export function isRelationRecord(
  value:
    unknown,
): value is RelationRecord {
  try {
    assertRelationRecord(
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
export function isRelationStatus(
  value:
    unknown,
): value is RelationStatus {
  return includesString(
    RELATION_STATUSES,
    value,
  );
}


export function isRelationKind(
  value:
    unknown,
): value is RelationKind {
  return includesString(
    RELATION_KINDS,
    value,
  );
}


export function isRelationEntityKind(
  value:
    unknown,
): value is RelationEntityKind {
  return includesString(
    RELATION_ENTITY_KINDS,
    value,
  );
}


export function isRelationQueryDirection(
  value:
    unknown,
): value is RelationQueryDirection {
  return includesString(
    RELATION_QUERY_DIRECTIONS,
    value,
  );
}


export function isRelationQueryOrder(
  value:
    unknown,
): value is RelationQueryOrder {
  return includesString(
    RELATION_QUERY_ORDERS,
    value,
  );
}


/**
 * Return whether one relation directly connects two explicit entities.
 *
 * Reversed endpoints match only when the stored relation declares
 * symmetry.
 */
export function relationConnects(
  relation:
    RelationRecord,

  firstId:
    string,

  secondId:
    string,
): boolean {
  assertRelationRecord(
    relation,
  );

  validateRequiredString(
    firstId,
    "firstId",
  );

  validateRequiredString(
    secondId,
    "secondId",
  );

  return (
    relation.source.id === firstId
    && relation.target.id === secondId
  ) || (
    relation.symmetric
    && relation.source.id === secondId
    && relation.target.id === firstId
  );
}


/**
 * Materialize a relation.
 */
function materializeRelation(
  input:
    {
      readonly id:
        RelationId;

      readonly input:
        CreateRelationInput;

      readonly attribution:
        ReasoningAttribution;

      readonly createdAt:
        string;

      readonly updatedAt:
        string;
    },
): RelationRecord {
  const relation:
    RelationRecord = {
      id:
        input.id,

      type:
        RELATION_RECORD_TYPE,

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

      source:
        deepFreeze({
          ...input.input.source,
        }),

      target:
        deepFreeze({
          ...input.input.target,
        }),

      name:
        input.input.name,

      description:
        input.input.description,

      rationale:
        input.input.rationale,

      symmetric:
        input.input.symmetric
        ?? false,

      transitive:
        input.input.transitive
        ?? false,

      ...(input.input.inverseKind
        !== undefined
        ? {
            inverseKind:
              input.input.inverseKind,
          }
        : {}),

      ...(input.input.confidence
        !== undefined
        ? {
            confidence:
              input.input.confidence,
          }
        : {}),

      qualifiers:
        deepFreeze(
          (input.input.qualifiers
            ?? [])
            .map(
              qualifier => ({
                key:
                  qualifier.key,

                value:
                  clonePortableValue(
                    qualifier.value,
                  ),
              }),
            ),
        ),

      ...(input.input.validFrom
        !== undefined
        ? {
            validFrom:
              input.input.validFrom,
          }
        : {}),

      ...(input.input.validUntil
        !== undefined
        ? {
            validUntil:
              input.input.validUntil,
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

  assertRelationRecord(
    relation,
  );

  return deepFreeze(
    relation,
  );
}


/**
 * Query matching is structural only.
 */
function relationMatchesQuery(
  relation:
    RelationRecord,

  query:
    RelationQuery,
): boolean {
  if (
    query.endpointId !== undefined
  ) {
    const matches =
      query.direction === "outgoing"
        ? relation.source.id
          === query.endpointId
        : query.direction === "incoming"
          ? relation.target.id
            === query.endpointId
          : relation.source.id
              === query.endpointId
            || relation.target.id
              === query.endpointId;

    if (
      !matches
    ) {
      return false;
    }
  }

  if (
    query.sourceIds !== undefined
    && query.sourceIds.length > 0
    && !query.sourceIds.includes(
      relation.source.id,
    )
  ) {
    return false;
  }

  if (
    query.targetIds !== undefined
    && query.targetIds.length > 0
    && !query.targetIds.includes(
      relation.target.id,
    )
  ) {
    return false;
  }

  if (
    query.kinds !== undefined
    && query.kinds.length > 0
    && !query.kinds.includes(
      relation.kind,
    )
  ) {
    return false;
  }

  if (
    query.statuses !== undefined
    && query.statuses.length > 0
    && !query.statuses.includes(
      relation.status,
    )
  ) {
    return false;
  }

  if (
    query.entityKinds !== undefined
    && query.entityKinds.length > 0
    && !query.entityKinds.includes(
      relation.source.kind,
    )
    && !query.entityKinds.includes(
      relation.target.kind,
    )
  ) {
    return false;
  }

  if (
    query.activeAt !== undefined
  ) {
    const activeAt =
      Date.parse(
        query.activeAt,
      );

    if (
      relation.validFrom !== undefined
      && activeAt < Date.parse(
        relation.validFrom,
      )
    ) {
      return false;
    }

    if (
      relation.validUntil !== undefined
      && activeAt >= Date.parse(
        relation.validUntil,
      )
    ) {
      return false;
    }
  }

  if (
    query.tags !== undefined
    && query.tags.length > 0
  ) {
    const matches =
      query.tags.map(
        tag =>
          relation.tags.includes(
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
function compareRelations(
  left:
    RelationRecord,

  right:
    RelationRecord,

  order:
    RelationQueryOrder,
): number {
  const descending =
    order.endsWith(
      "-descending",
    );

  const leftTime =
    order.startsWith(
      "created-",
    )
      ? left.createdAt
      : order.startsWith(
          "updated-",
        )
        ? left.updatedAt
        : left.validFrom
          ?? left.createdAt;

  const rightTime =
    order.startsWith(
      "created-",
    )
      ? right.createdAt
      : order.startsWith(
          "updated-",
        )
        ? right.updatedAt
        : right.validFrom
          ?? right.createdAt;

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

  return (
    left.id.localeCompare(
      right.id,
    )
    * (
      descending
        ? -1
        : 1
    )
  );
}


/**
 * Input validation.
 */
function validateCreateInput(
  value:
    unknown,
): asserts value is CreateRelationInput {
  validateRelationBody(
    value,
    "relationInput",
  );
}


function validateReplaceInput(
  value:
    unknown,
): asserts value is ReplaceRelationInput {
  validateRelationBody(
    value,
    "replaceRelationInput",
  );

  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_INPUT",
      "Replacement input must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "replaceRelationInput.id",
  );

  validateRequiredString(
    value.expectedVersion,
    "replaceRelationInput.expectedVersion",
  );
}


function validateRelationBody(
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
    throw relationError(
      "INVALID_RELATION_INPUT",
      `${path} must be an ordinary object.`,
    );
  }

  if (
    value.status !== undefined
    && !isRelationStatus(
      value.status,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_STATUS",
      "Relation has an unsupported status.",
    );
  }

  if (
    !isRelationKind(
      value.kind,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_KIND",
      "Relation has an unsupported kind.",
    );
  }

  if (
    value.customKind !== undefined
  ) {
    validateStructuralName(
      value.customKind,
      `${path}.customKind`,
    );
  }

  if (
    value.kind === "custom"
    && value.customKind === undefined
  ) {
    throw relationError(
      "CUSTOM_RELATION_WITHOUT_KIND",
      "Custom relation requires customKind.",
    );
  }

  if (
    value.kind !== "custom"
    && value.customKind !== undefined
  ) {
    throw relationError(
      "NONCUSTOM_RELATION_WITH_CUSTOM_KIND",
      "Only custom relations may declare customKind.",
    );
  }

  validateEntityReference(
    value.source,
    `${path}.source`,
  );

  validateEntityReference(
    value.target,
    `${path}.target`,
  );

  if (
    value.source.id === value.target.id
    && value.source.kind === value.target.kind
  ) {
    throw relationError(
      "SELF_RELATION",
      "Relation cannot directly connect an entity to itself.",
    );
  }

  validateRequiredString(
    value.name,
    `${path}.name`,
  );

  validateRequiredString(
    value.description,
    `${path}.description`,
  );

  validateRequiredString(
    value.rationale,
    `${path}.rationale`,
  );

  if (
    value.symmetric !== undefined
    && typeof value.symmetric
      !== "boolean"
  ) {
    throw relationError(
      "INVALID_RELATION_FIELD",
      `${path}.symmetric must be boolean.`,
    );
  }

  if (
    value.transitive !== undefined
    && typeof value.transitive
      !== "boolean"
  ) {
    throw relationError(
      "INVALID_RELATION_FIELD",
      `${path}.transitive must be boolean.`,
    );
  }

  if (
    value.inverseKind !== undefined
  ) {
    validateStructuralName(
      value.inverseKind,
      `${path}.inverseKind`,
    );
  }

  if (
    value.confidence !== undefined
  ) {
    validateConfidence(
      value.confidence,
      `${path}.confidence`,
    );
  }

  validateQualifiers(
    value.qualifiers
    ?? [],
    `${path}.qualifiers`,
  );

  if (
    value.validFrom !== undefined
  ) {
    validateTimestamp(
      value.validFrom,
      `${path}.validFrom`,
    );
  }

  if (
    value.validUntil !== undefined
  ) {
    validateTimestamp(
      value.validUntil,
      `${path}.validUntil`,
    );
  }

  if (
    value.validFrom !== undefined
    && value.validUntil !== undefined
    && Date.parse(
      value.validUntil,
    ) <= Date.parse(
      value.validFrom,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_VALIDITY_RANGE",
      "validUntil must follow validFrom.",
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
    value.kind === "unknown"
    && (
      value.unknowns
      ?? []
    ).length === 0
  ) {
    throw relationError(
      "UNKNOWN_RELATION_WITHOUT_UNKNOWN",
      "Unknown relation kind requires an explicit unknown.",
    );
  }
}


function validateEntityReference(
  value:
    unknown,

  path:
    string,
): asserts value is RelationEntityReference {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_ENTITY",
      `${path} must be an ordinary object.`,
    );
  }

  validateRequiredString(
    value.id,
    `${path}.id`,
  );

  if (
    !isRelationEntityKind(
      value.kind,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_ENTITY_KIND",
      `${path} has an unsupported kind.`,
    );
  }

  if (
    value.customKind !== undefined
  ) {
    validateStructuralName(
      value.customKind,
      `${path}.customKind`,
    );
  }

  if (
    value.kind === "custom"
    && value.customKind === undefined
  ) {
    throw relationError(
      "CUSTOM_RELATION_ENTITY_WITHOUT_KIND",
      "Custom relation entity requires customKind.",
    );
  }

  if (
    value.kind !== "custom"
    && value.customKind !== undefined
  ) {
    throw relationError(
      "NONCUSTOM_RELATION_ENTITY_WITH_CUSTOM_KIND",
      "Only custom relation entities may declare customKind.",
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


function validateQualifiers(
  value:
    unknown,

  path:
    string,
): asserts value is readonly RelationQualifier[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_QUALIFIERS",
      `${path} must be an array.`,
    );
  }

  const keys:
    string[] = [];

  for (
    const qualifier
    of value
  ) {
    if (
      !isOrdinaryRecord(
        qualifier,
      )
    ) {
      throw relationError(
        "INVALID_RELATION_QUALIFIER",
        "Relation qualifier must be an ordinary object.",
      );
    }

    validateRequiredString(
      qualifier.key,
      "relationQualifier.key",
    );

    if (
      !isPortableValue(
        qualifier.value,
      )
    ) {
      throw relationError(
        "INVALID_RELATION_QUALIFIER",
        "Relation qualifier value must be portable.",
      );
    }

    keys.push(
      qualifier.key,
    );
  }

  assertUniqueStrings(
    keys,
    path,
  );
}


/**
 * Query validation.
 */
function validateQuery(
  value:
    unknown,
): asserts value is RelationQuery {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_QUERY",
      "Relation query must be an ordinary object.",
    );
  }

  if (
    value.endpointId !== undefined
  ) {
    validateRequiredString(
      value.endpointId,
      "relationQuery.endpointId",
    );
  }

  if (
    value.direction !== undefined
    && !isRelationQueryDirection(
      value.direction,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_QUERY_DIRECTION",
      "Relation query has an unsupported direction.",
    );
  }

  if (
    value.direction !== undefined
    && value.endpointId === undefined
  ) {
    throw relationError(
      "RELATION_QUERY_DIRECTION_WITHOUT_ENDPOINT",
      "Relation query direction requires endpointId.",
    );
  }

  validateStringCollection(
    value.sourceIds
    ?? [],
    "relationQuery.sourceIds",
  );

  validateStringCollection(
    value.targetIds
    ?? [],
    "relationQuery.targetIds",
  );

  validateVocabularyCollection(
    value.kinds,
    isRelationKind,
    "relationQuery.kinds",
  );

  validateVocabularyCollection(
    value.statuses,
    isRelationStatus,
    "relationQuery.statuses",
  );

  validateVocabularyCollection(
    value.entityKinds,
    isRelationEntityKind,
    "relationQuery.entityKinds",
  );

  validateStringCollection(
    value.tags
    ?? [],
    "relationQuery.tags",
  );

  if (
    value.requireAllTags !== undefined
    && typeof value.requireAllTags
      !== "boolean"
  ) {
    throw relationError(
      "INVALID_RELATION_QUERY",
      "Relation query requireAllTags must be boolean.",
    );
  }

  if (
    value.activeAt !== undefined
  ) {
    validateTimestamp(
      value.activeAt,
      "relationQuery.activeAt",
    );
  }

  if (
    !isRelationQueryOrder(
      value.order,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_QUERY_ORDER",
      "Relation query has an unsupported order.",
    );
  }

  validatePositiveInteger(
    value.limit,
    "relationQuery.limit",
  );

  if (
    value.continuationToken !== undefined
  ) {
    validateRequiredString(
      value.continuationToken,
      "relationQuery.continuationToken",
    );
  }
}


/**
 * Adapter-result validation.
 */
function validateReadResult(
  value:
    unknown,
): asserts value is RelationAdapterReadResult {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.status !== "success"
      && value.status !== "not-found"
      && value.status !== "rejected"
      && value.status !== "failed"
    )
  ) {
    throw relationError(
      "INVALID_RELATION_ADAPTER_RESULT",
      "Relation adapter returned an invalid read result.",
    );
  }

  if (
    value.status === "success"
  ) {
    validateStoredRelation(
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
): asserts value is RelationAdapterWriteResult {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.status !== "success"
      && value.status !== "conflict"
      && value.status !== "rejected"
      && value.status !== "failed"
    )
  ) {
    throw relationError(
      "INVALID_RELATION_ADAPTER_RESULT",
      "Relation adapter returned an invalid write result.",
    );
  }

  if (
    value.status === "success"
  ) {
    validateStoredRelation(
      value.record,
    );
  }

  if (
    value.status === "conflict"
    && value.currentVersion !== undefined
  ) {
    validateRequiredString(
      value.currentVersion,
      "relationAdapter.currentVersion",
    );
  }

  validateFailureDiagnostics(
    value,
  );
}


function validateDeleteResult(
  value:
    unknown,
): asserts value is RelationAdapterDeleteResult {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.status !== "success"
      && value.status !== "not-found"
      && value.status !== "conflict"
      && value.status !== "rejected"
      && value.status !== "failed"
    )
  ) {
    throw relationError(
      "INVALID_RELATION_ADAPTER_RESULT",
      "Relation adapter returned an invalid delete result.",
    );
  }

  if (
    value.status === "success"
  ) {
    validateRequiredString(
      value.deletedVersion,
      "relationAdapter.deletedVersion",
    );
  }

  validateFailureDiagnostics(
    value,
  );
}


function validateQueryResult(
  value:
    unknown,
): asserts value is RelationAdapterQueryResult {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.status !== "success"
      && value.status !== "rejected"
      && value.status !== "failed"
    )
  ) {
    throw relationError(
      "INVALID_RELATION_ADAPTER_RESULT",
      "Relation adapter returned an invalid query result.",
    );
  }

  if (
    value.status === "success"
  ) {
    if (
      !Array.isArray(
        value.records,
      )
    ) {
      throw relationError(
        "INVALID_RELATION_ADAPTER_RESULT",
        "Relation query records must be an array.",
      );
    }

    for (
      const record
      of value.records
    ) {
      validateStoredRelation(
        record,
      );
    }
  }

  validateFailureDiagnostics(
    value,
  );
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
      throw relationError(
        "INVALID_RELATION_ADAPTER_RESULT",
        "Rejected or failed adapter result requires diagnostics.",
      );
    }
  }
}


function validateStoredRelation(
  value:
    unknown,
): asserts value is StoredRelation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw relationError(
      "INVALID_STORED_RELATION",
      "Stored relation must be an ordinary object.",
    );
  }

  assertRelationRecord(
    value.relation,
  );

  validateRequiredString(
    value.version,
    "storedRelation.version",
  );

  validateTimestamp(
    value.storedAt,
    "storedRelation.storedAt",
  );
}


/**
 * Result builders.
 */
function successfulWriteResult(
  input:
    {
      readonly repositoryId:
        RelationRepositoryId;

      readonly operation:
        "create"
        | "replace";

      readonly outcome:
        "created"
        | "replaced";

      readonly expectedRelationId:
        RelationId;

      readonly result:
        Extract<
          RelationAdapterWriteResult,
          {
            readonly status:
              "success";
          }
        >;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        RelationRepositoryRuntime;
    },
): RelationRepositoryResult {
  if (
    input.result.record.relation.id
    !== input.expectedRelationId
  ) {
    return failedResult({
      repositoryId:
        input.repositoryId,
      operation:
        input.operation,
      relationId:
        input.expectedRelationId,
      diagnostics: [
        errorDiagnostic(
          "written-relation-id-mismatch",
          "Adapter returned another relation identity.",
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
    relationId:
      input.expectedRelationId,
    relation:
      input.result.record.relation,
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
        RelationRepositoryId;

      readonly operation:
        RelationRepositoryOperation;

      readonly relationId:
        RelationId;

      readonly currentVersion?:
        RelationRepositoryVersion;

      readonly message:
        string;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        RelationRepositoryRuntime;
    },
): RelationRepositoryResult {
  return finalizeResult({
    repositoryId:
      input.repositoryId,
    operation:
      input.operation,
    outcome:
      "conflict",
    relationId:
      input.relationId,
    ...(input.currentVersion !== undefined
      ? {
          currentVersion:
            input.currentVersion,
        }
      : {}),
    diagnostics: [
      {
        code:
          "relation-version-conflict",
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
        RelationRepositoryId;

      readonly operation:
        RelationRepositoryOperation;

      readonly outcome:
        RelationRepositoryOutcome;

      readonly relationId?:
        RelationId;

      readonly relation?:
        RelationRecord;

      readonly version?:
        RelationRepositoryVersion;

      readonly currentVersion?:
        RelationRepositoryVersion;

      readonly deletedVersion?:
        RelationRepositoryVersion;

      readonly relations?:
        readonly StoredRelation[];

      readonly continuationToken?:
        string;

      readonly diagnostics:
        readonly RelationRepositoryDiagnostic[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        RelationRepositoryRuntime;
    },
): RelationRepositoryResult {
  const completedAt =
    input.runtime.now();

  validateTimestamp(
    completedAt,
    "relationRepositoryResult.completedAt",
  );

  return deepFreeze({
    type:
      RELATION_REPOSITORY_RESULT_TYPE,

    repositoryId:
      input.repositoryId,

    operation:
      input.operation,

    outcome:
      input.outcome,

    ...(input.relationId !== undefined
      ? {
          relationId:
            input.relationId,
        }
      : {}),

    ...(input.relation !== undefined
      ? {
          relation:
            input.relation,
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

    ...(input.relations !== undefined
      ? {
          relations:
            input.relations,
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
        RelationRepositoryId;

      readonly operation:
        RelationRepositoryOperation;

      readonly relationId?:
        RelationId;

      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly RelationRepositoryDiagnostic[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        RelationRepositoryRuntime;
    },
): RelationRepositoryResult {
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
        RelationRepositoryId;

      readonly operation:
        RelationRepositoryOperation;

      readonly relationId?:
        RelationId;

      readonly diagnostics:
        readonly RelationRepositoryDiagnostic[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        RelationRepositoryRuntime;
    },
): RelationRepositoryResult {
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
        RelationRepositoryId;

      readonly operation:
        RelationRepositoryOperation;

      readonly relationId?:
        RelationId;

      readonly error:
        unknown;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        RelationRepositoryRuntime;
    },
): RelationRepositoryResult {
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
): asserts value is CreateRelationRepositoryOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_REPOSITORY_OPTIONS",
      "Relation repository options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "relationRepository.id",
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
    throw relationError(
      "INVALID_RELATION_ADAPTER",
      "Relation repository adapter is invalid.",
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
 * Error vocabulary.
 */
export type RelationRepositoryErrorCode =
  | "INVALID_RELATION_REPOSITORY_OPTIONS"
  | "INVALID_RELATION_ADAPTER"
  | "INVALID_RELATION_ADAPTER_RESULT"
  | "INVALID_RELATION_INPUT"
  | "INVALID_RELATION_RECORD"
  | "INVALID_RELATION_RECORD_TYPE"
  | "INVALID_RELATION_STATUS"
  | "INVALID_RELATION_KIND"
  | "CUSTOM_RELATION_WITHOUT_KIND"
  | "NONCUSTOM_RELATION_WITH_CUSTOM_KIND"
  | "UNKNOWN_RELATION_WITHOUT_UNKNOWN"
  | "SELF_RELATION"
  | "INVALID_RELATION_ENTITY"
  | "INVALID_RELATION_ENTITY_KIND"
  | "CUSTOM_RELATION_ENTITY_WITHOUT_KIND"
  | "NONCUSTOM_RELATION_ENTITY_WITH_CUSTOM_KIND"
  | "INVALID_RELATION_QUALIFIERS"
  | "INVALID_RELATION_QUALIFIER"
  | "INVALID_RELATION_VALIDITY_RANGE"
  | "INVALID_RELATION_QUERY"
  | "INVALID_RELATION_QUERY_DIRECTION"
  | "RELATION_QUERY_DIRECTION_WITHOUT_ENDPOINT"
  | "INVALID_RELATION_QUERY_ORDER"
  | "INVALID_RELATION_CONTINUATION_TOKEN"
  | "INVALID_RELATION_TIME"
  | "INVALID_STORED_RELATION"
  | "INVALID_RELATION_DIAGNOSTICS"
  | "INVALID_RELATION_DIAGNOSTIC"
  | "INVALID_RELATION_ATTRIBUTION"
  | "INVALID_RELATION_RUNTIME"
  | "INVALID_RELATION_TIMESTAMP"
  | "INVALID_RELATION_NUMBER"
  | "INVALID_RELATION_FIELD"
  | "DUPLICATE_RELATION_VALUE";


export interface RelationRepositoryErrorOptions {
  readonly code:
    RelationRepositoryErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


export class RelationRepositoryError
  extends Error {

  readonly code:
    RelationRepositoryErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      RelationRepositoryErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "RelationRepositoryError";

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


function relationError(
  code:
    RelationRepositoryErrorCode,

  message:
    string,

  path?:
    string,
): RelationRepositoryError {
  return new RelationRepositoryError({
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
 * Runtime handling.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  RelationRepositoryRuntime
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
    throw relationError(
      "INVALID_RELATION_RUNTIME",
      "Relation repository runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      RelationRepositoryRuntime
    >
    | undefined,
): RelationRepositoryRuntime {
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
    RelationRepositoryRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "relationRepository.runtime.createId",
  );

  return id;
}


function createRuntimeVersion(
  runtime:
    RelationRepositoryRuntime,

  prior:
    RelationRepositoryVersion
    | undefined,
): RelationRepositoryVersion {
  const version =
    runtime.createVersion(
      prior,
    );

  validateRequiredString(
    version,
    "relationRepository.runtime.createVersion",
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
    throw relationError(
      "INVALID_RELATION_ATTRIBUTION",
      "Relation attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "relationAttribution.observerContextId",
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
        "relationAttribution",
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
 * Diagnostics.
 */
function validateDiagnostics(
  value:
    unknown,
): asserts value is readonly RelationRepositoryDiagnostic[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_DIAGNOSTICS",
      "Relation diagnostics must be an array.",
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
      throw relationError(
        "INVALID_RELATION_DIAGNOSTIC",
        "Relation diagnostic must be an ordinary object.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "relationDiagnostic.code",
    );

    if (
      !includesString(
        RELATION_REPOSITORY_DIAGNOSTIC_SEVERITIES,
        diagnostic.severity,
      )
    ) {
      throw relationError(
        "INVALID_RELATION_DIAGNOSTIC",
        "Relation diagnostic has unsupported severity.",
      );
    }

    validateRequiredString(
      diagnostic.message,
      "relationDiagnostic.message",
    );
  }
}


function errorDiagnostic(
  code:
    string,

  message:
    string,
): RelationRepositoryDiagnostic {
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
): RelationRepositoryDiagnostic {
  if (
    error instanceof Error
  ) {
    return errorDiagnostic(
      normalizeDiagnosticCode(
        error.name,
      ),
      error.message.trim().length > 0
        ? error.message
        : "Relation repository operation failed.",
    );
  }

  return errorDiagnostic(
    "relation-repository-operation-failed",
    typeof error === "string"
    && error.trim().length > 0
      ? error
      : "Relation repository operation failed with a non-Error value.",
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
    : "relation-repository-error";
}


/**
 * Portable values.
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
 * Continuation tokens.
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
    throw relationError(
      "INVALID_RELATION_CONTINUATION_TOKEN",
      "Relation continuation token is invalid.",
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
    throw relationError(
      "INVALID_RELATION_CONTINUATION_TOKEN",
      "Relation continuation token is out of range.",
    );
  }

  return offset;
}


function cloneStoredRelation(
  value:
    StoredRelation,
): StoredRelation {
  return deepFreeze({
    relation:
      value.relation,

    version:
      value.version,

    storedAt:
      value.storedAt,
  });
}


/**
 * Shared structural helpers.
 */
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
    throw relationError(
      "INVALID_RELATION_QUERY",
      `${path} contains unsupported values.`,
    );
  }

  assertUniqueStrings(
    value,
    path,
  );
}


function validateConfidence(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isFinite(
      value,
    )
    || value < 0
    || value > 1
  ) {
    throw relationError(
      "INVALID_RELATION_NUMBER",
      `${path} must be a finite number from 0 through 1.`,
      path,
    );
  }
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
    throw relationError(
      "INVALID_RELATION_FIELD",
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
    throw relationError(
      "INVALID_RELATION_FIELD",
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
    throw relationError(
      "INVALID_RELATION_FIELD",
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
    throw relationError(
      "INVALID_RELATION_TIMESTAMP",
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
    throw relationError(
      "INVALID_RELATION_NUMBER",
      `${path} must be a positive safe integer.`,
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
      throw relationError(
        "DUPLICATE_RELATION_VALUE",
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
