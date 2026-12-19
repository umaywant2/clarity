/**
 * NIMMS / Persistence
 * Canonical decision repository boundary.
 *
 * A DecisionRepository persists explicit attributed decisions through an
 * injected storage adapter.
 *
 * It preserves:
 *
 *   - stable decision identity;
 *   - explicit decision subject and authority;
 *   - considered options;
 *   - selected option identity;
 *   - rationale and constraints;
 *   - observation and state references;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - lifecycle and effective-time boundaries;
 *   - optimistic-concurrency versions;
 *   - immutable repository results;
 *   - bounded structural queries;
 *   - attribution and timestamps.
 *
 * It does NOT:
 *
 *   - choose an option;
 *   - recommend an option;
 *   - execute a decision;
 *   - infer authority;
 *   - infer consent;
 *   - establish that a decision was correct;
 *   - establish that a rationale was sufficient;
 *   - resolve conflicting decisions;
 *   - infer that a newer decision supersedes an older one;
 *   - validate referenced records against another repository;
 *   - authorize access;
 *   - guarantee durable replication;
 *   - guarantee secure deletion;
 *   - depend on one storage technology;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   decision recorded       != decision justified
 *   option selected         != action executed
 *   authority recorded      != authority verified
 *   rationale supplied      != rationale sufficient
 *   considered option       != endorsed option
 *   selected option         != optimal option
 *   newer decision          != better decision
 *   replacement             != supersession
 *   supersession reference  != causal proof
 *   stored                  != approved
 *   deleted                 != securely destroyed
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";

import type {
  ObservationId,
  ObservationValue,
} from "./observation-repository";

import type {
  StateId,
} from "./state-repository";


/**
 * Structural discriminators.
 */
export const DECISION_RECORD_TYPE =
  "nimms-decision-record" as const;


export const DECISION_REPOSITORY_RESULT_TYPE =
  "nimms-decision-repository-result" as const;


/**
 * Stable identities.
 */
export type DecisionId =
  string;


export type DecisionOptionId =
  string;


export type DecisionRepositoryId =
  string;


export type DecisionRepositoryVersion =
  string;


/**
 * Decision lifecycle.
 */
export const DECISION_STATUSES =
  Object.freeze([
    "proposed",
    "pending",
    "accepted",
    "rejected",
    "deferred",
    "implemented",
    "superseded",
    "withdrawn",
    "historical",
    "unknown",
  ] as const);


export type DecisionStatus =
  typeof DECISION_STATUSES[number];


/**
 * Decision kinds.
 */
export const DECISION_KINDS =
  Object.freeze([
    "selection",
    "approval",
    "rejection",
    "authorization",
    "prioritization",
    "configuration",
    "policy",
    "routing",
    "scheduling",
    "escalation",
    "custom",
    "unknown",
  ] as const);


export type DecisionKind =
  typeof DECISION_KINDS[number];


/**
 * Decision subject kinds.
 */
export const DECISION_SUBJECT_KINDS =
  Object.freeze([
    "user",
    "person",
    "agent",
    "system",
    "service",
    "project",
    "artifact",
    "event",
    "concept",
    "external",
    "custom",
    "unknown",
  ] as const);


export type DecisionSubjectKind =
  typeof DECISION_SUBJECT_KINDS[number];


/**
 * Decision authority kinds.
 *
 * These characterize an attributed authority. They do not prove that the
 * authority was valid, authorized, informed, or consenting.
 */
export const DECISION_AUTHORITY_KINDS =
  Object.freeze([
    "user",
    "person",
    "agent",
    "system",
    "organization",
    "policy",
    "process",
    "external",
    "custom",
    "unknown",
  ] as const);


export type DecisionAuthorityKind =
  typeof DECISION_AUTHORITY_KINDS[number];


/**
 * Explicit decision subject.
 */
export interface DecisionSubject {
  readonly id:
    string;

  readonly kind:
    DecisionSubjectKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly label?:
    string;
}


/**
 * Explicit attributed decision authority.
 */
export interface DecisionAuthority {
  readonly id:
    string;

  readonly kind:
    DecisionAuthorityKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly label?:
    string;

  readonly authorityReference?:
    string;

  readonly unknowns:
    readonly string[];
}


/**
 * One explicitly considered option.
 */
export interface DecisionOption {
  readonly id:
    DecisionOptionId;

  readonly label:
    string;

  readonly description:
    string;

  readonly value:
    ObservationValue;

  readonly advantages:
    readonly string[];

  readonly disadvantages:
    readonly string[];

  readonly constraintIds:
    readonly string[];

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
 * Canonical persisted decision.
 */
export interface DecisionRecord {
  readonly id:
    DecisionId;

  readonly type:
    typeof DECISION_RECORD_TYPE;

  readonly status:
    DecisionStatus;

  readonly kind:
    DecisionKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly subject:
    DecisionSubject;

  readonly authority:
    DecisionAuthority;

  /**
   * Explicit namespace or boundary within which the decision is
   * interpreted.
   */
  readonly scope:
    string;

  readonly title:
    string;

  readonly description:
    string;

  readonly rationale:
    string;

  readonly options:
    readonly DecisionOption[];

  /**
   * Required for accepted and implemented decisions.
   *
   * The identifier must refer to an option in `options`.
   */
  readonly selectedOptionId?:
    DecisionOptionId;

  /**
   * Decisions explicitly identified as preceding or being superseded by
   * this decision.
   *
   * The repository records these references but does not calculate
   * effective supersession.
   */
  readonly predecessorDecisionIds:
    readonly DecisionId[];

  readonly supersedesDecisionIds:
    readonly DecisionId[];

  readonly observationIds:
    readonly ObservationId[];

  readonly stateIds:
    readonly StateId[];

  readonly constraintIds:
    readonly string[];

  /**
   * Time the decision is attributed as having been made.
   */
  readonly decidedAt:
    string;

  /**
   * Optional beginning of the decision's declared effective interval.
   */
  readonly effectiveFrom?:
    string;

  /**
   * Exclusive end of the declared effective interval.
   */
  readonly effectiveUntil?:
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
 * Decision creation input.
 */
export interface CreateDecisionInput {
  readonly status?:
    DecisionStatus;

  readonly kind:
    DecisionKind;

  readonly customKind?:
    string;

  readonly subject:
    DecisionSubject;

  readonly authority:
    DecisionAuthority;

  readonly scope:
    string;

  readonly title:
    string;

  readonly description:
    string;

  readonly rationale:
    string;

  readonly options:
    readonly DecisionOption[];

  readonly selectedOptionId?:
    DecisionOptionId;

  readonly predecessorDecisionIds?:
    readonly DecisionId[];

  readonly supersedesDecisionIds?:
    readonly DecisionId[];

  readonly observationIds?:
    readonly ObservationId[];

  readonly stateIds?:
    readonly StateId[];

  readonly constraintIds?:
    readonly string[];

  readonly decidedAt:
    string;

  readonly effectiveFrom?:
    string;

  readonly effectiveUntil?:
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
 * Complete decision replacement.
 *
 * Replacement preserves repository identity. It is not interpreted as
 * approval, implementation, withdrawal, or supersession.
 */
export interface ReplaceDecisionInput
  extends CreateDecisionInput {

  readonly id:
    DecisionId;

  readonly expectedVersion:
    DecisionRepositoryVersion;
}


/**
 * Stored decision envelope.
 */
export interface StoredDecision {
  readonly decision:
    DecisionRecord;

  readonly version:
    DecisionRepositoryVersion;

  readonly storedAt:
    string;
}


/**
 * Repository operations and outcomes.
 */
export const DECISION_REPOSITORY_OPERATIONS =
  Object.freeze([
    "get",
    "create",
    "replace",
    "delete",
    "query",
  ] as const);


export type DecisionRepositoryOperation =
  typeof DECISION_REPOSITORY_OPERATIONS[number];


export const DECISION_REPOSITORY_OUTCOMES =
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


export type DecisionRepositoryOutcome =
  typeof DECISION_REPOSITORY_OUTCOMES[number];


/**
 * Query ordering.
 */
export const DECISION_QUERY_ORDERS =
  Object.freeze([
    "decided-ascending",
    "decided-descending",
    "effective-ascending",
    "effective-descending",
    "created-ascending",
    "created-descending",
    "updated-ascending",
    "updated-descending",
  ] as const);


export type DecisionQueryOrder =
  typeof DECISION_QUERY_ORDERS[number];


/**
 * Bounded structural query.
 */
export interface DecisionQuery {
  readonly subjectIds?:
    readonly string[];

  readonly subjectKinds?:
    readonly DecisionSubjectKind[];

  readonly authorityIds?:
    readonly string[];

  readonly authorityKinds?:
    readonly DecisionAuthorityKind[];

  readonly scopes?:
    readonly string[];

  readonly kinds?:
    readonly DecisionKind[];

  readonly statuses?:
    readonly DecisionStatus[];

  readonly selectedOptionId?:
    DecisionOptionId;

  readonly predecessorDecisionId?:
    DecisionId;

  readonly supersededDecisionId?:
    DecisionId;

  readonly observationId?:
    ObservationId;

  readonly stateId?:
    StateId;

  readonly tags?:
    readonly string[];

  readonly requireAllTags?:
    boolean;

  /**
   * Select decisions whose declared effective interval contains this
   * time.
   */
  readonly effectiveAt?:
    string;

  readonly decidedFrom?:
    string;

  readonly decidedUntil?:
    string;

  readonly order:
    DecisionQueryOrder;

  readonly limit:
    number;

  readonly continuationToken?:
    string;
}


/**
 * Diagnostics.
 */
export const DECISION_REPOSITORY_DIAGNOSTIC_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
  ] as const);


export type DecisionRepositoryDiagnosticSeverity =
  typeof DECISION_REPOSITORY_DIAGNOSTIC_SEVERITIES[number];


export interface DecisionRepositoryDiagnostic {
  readonly code:
    string;

  readonly severity:
    DecisionRepositoryDiagnosticSeverity;

  readonly message:
    string;
}


/**
 * Canonical operation result.
 */
export interface DecisionRepositoryResult {
  readonly type:
    typeof DECISION_REPOSITORY_RESULT_TYPE;

  readonly repositoryId:
    DecisionRepositoryId;

  readonly operation:
    DecisionRepositoryOperation;

  readonly outcome:
    DecisionRepositoryOutcome;

  readonly decisionId?:
    DecisionId;

  readonly decision?:
    DecisionRecord;

  readonly version?:
    DecisionRepositoryVersion;

  readonly currentVersion?:
    DecisionRepositoryVersion;

  readonly deletedVersion?:
    DecisionRepositoryVersion;

  readonly decisions?:
    readonly StoredDecision[];

  readonly continuationToken?:
    string;

  readonly diagnostics:
    readonly DecisionRepositoryDiagnostic[];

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
 * Storage-adapter results.
 */
export type DecisionAdapterReadResult =
  | {
      readonly status:
        "success";

      readonly record:
        StoredDecision;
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
        readonly DecisionRepositoryDiagnostic[];
    };


export type DecisionAdapterWriteResult =
  | {
      readonly status:
        "success";

      readonly record:
        StoredDecision;
    }
  | {
      readonly status:
        "conflict";

      readonly currentVersion?:
        DecisionRepositoryVersion;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly DecisionRepositoryDiagnostic[];
    };


export type DecisionAdapterDeleteResult =
  | {
      readonly status:
        "success";

      readonly deletedVersion:
        DecisionRepositoryVersion;
    }
  | {
      readonly status:
        "not-found";
    }
  | {
      readonly status:
        "conflict";

      readonly currentVersion?:
        DecisionRepositoryVersion;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly DecisionRepositoryDiagnostic[];
    };


export type DecisionAdapterQueryResult =
  | {
      readonly status:
        "success";

      readonly records:
        readonly StoredDecision[];

      readonly continuationToken?:
        string;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly DecisionRepositoryDiagnostic[];
    };


/**
 * Storage-neutral adapter boundary.
 */
export interface DecisionRepositoryAdapter {
  get(
    decisionId:
      DecisionId,
  ):
    | DecisionAdapterReadResult
    | Promise<
        DecisionAdapterReadResult
      >;

  create(
    record:
      StoredDecision,
  ):
    | DecisionAdapterWriteResult
    | Promise<
        DecisionAdapterWriteResult
      >;

  replace(
    input:
      {
        readonly record:
          StoredDecision;

        readonly expectedVersion:
          DecisionRepositoryVersion;
      },
  ):
    | DecisionAdapterWriteResult
    | Promise<
        DecisionAdapterWriteResult
      >;

  delete(
    input:
      {
        readonly decisionId:
          DecisionId;

        readonly expectedVersion?:
          DecisionRepositoryVersion;
      },
  ):
    | DecisionAdapterDeleteResult
    | Promise<
        DecisionAdapterDeleteResult
      >;

  query(
    query:
      DecisionQuery,
  ):
    | DecisionAdapterQueryResult
    | Promise<
        DecisionAdapterQueryResult
      >;
}


/**
 * Runtime.
 */
export interface DecisionRepositoryRuntime {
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
        DecisionRepositoryVersion
        | undefined,
    ) => DecisionRepositoryVersion;
}


/**
 * Repository construction.
 */
export interface CreateDecisionRepositoryOptions {
  readonly id?:
    DecisionRepositoryId;

  readonly adapter:
    DecisionRepositoryAdapter;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      DecisionRepositoryRuntime
    >;
}


/**
 * Public boundary.
 */
export interface DecisionRepository {
  readonly id:
    DecisionRepositoryId;

  get(
    decisionId:
      DecisionId,
  ): Promise<
    DecisionRepositoryResult
  >;

  create(
    input:
      CreateDecisionInput,
  ): Promise<
    DecisionRepositoryResult
  >;

  replace(
    input:
      ReplaceDecisionInput,
  ): Promise<
    DecisionRepositoryResult
  >;

  delete(
    decisionId:
      DecisionId,

    expectedVersion?:
      DecisionRepositoryVersion,
  ): Promise<
    DecisionRepositoryResult
  >;

  query(
    query:
      DecisionQuery,
  ): Promise<
    DecisionRepositoryResult
  >;
}


/**
 * Create the canonical decision repository.
 */
export function createDecisionRepository(
  options:
    CreateDecisionRepositoryOptions,
): DecisionRepository {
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
      "decision_repository",
    );

  const adapter =
    options.adapter;

  let repository:
    DecisionRepository;

  repository = Object.freeze({
    id:
      repositoryId,

    async get(
      decisionId:
        DecisionId,
    ): Promise<
      DecisionRepositoryResult
    > {
      validateRequiredString(
        decisionId,
        "decisionId",
      );

      try {
        const result =
          await adapter.get(
            decisionId,
          );

        validateReadResult(
          result,
        );

        if (
          result.status === "success"
        ) {
          if (
            result.record.decision.id
            !== decisionId
          ) {
            return failedResult({
              repositoryId,
              operation:
                "get",
              decisionId,
              diagnostics: [
                errorDiagnostic(
                  "decision-id-mismatch",
                  "Adapter returned another decision identity.",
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
            decisionId,
            decision:
              result.record.decision,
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
            decisionId,
            diagnostics:
              Object.freeze([]),
            unknowns: [
              `Decision ${decisionId} was not found.`,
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
          decisionId,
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
          decisionId,
          error,
          attribution,
          runtime,
        });
      }
    },

    async create(
      input:
        CreateDecisionInput,
    ): Promise<
      DecisionRepositoryResult
    > {
      validateCreateInput(
        input,
      );

      const now =
        runtime.now();

      validateTimestamp(
        now,
        "decision.createdAt",
      );

      const decisionId =
        createRuntimeId(
          runtime,
          "decision",
        );

      const decision =
        materializeDecision({
          id:
            decisionId,
          input,
          attribution,
          createdAt:
            now,
          updatedAt:
            now,
        });

      const record:
        StoredDecision =
        deepFreeze({
          decision,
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
            expectedDecisionId:
              decisionId,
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
            decisionId,
            ...(result.currentVersion !== undefined
              ? { currentVersion: result.currentVersion }
              : {}),

            message:
              "Decision creation encountered a repository conflict.",
            attribution,
            runtime,
          });
        }

        return adapterFailureResult({
          repositoryId,
          operation:
            "create",
          decisionId,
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
          decisionId,
          error,
          attribution,
          runtime,
        });
      }
    },

    async replace(
      input:
        ReplaceDecisionInput,
    ): Promise<
      DecisionRepositoryResult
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
        || current.decision === undefined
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
          decisionId:
            input.id,
          currentVersion:
            current.version,
          message:
            "Stored decision version does not match expectedVersion.",
          attribution,
          runtime,
        });
      }

      const updatedAt =
        runtime.now();

      validateTimestamp(
        updatedAt,
        "decision.updatedAt",
      );

      const decision =
        materializeDecision({
          id:
            input.id,
          input,
          attribution,
          createdAt:
            current.decision.createdAt,
          updatedAt,
        });

      const record:
        StoredDecision =
        deepFreeze({
          decision,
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
            expectedDecisionId:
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
            decisionId:
              input.id,
            ...(result.currentVersion !== undefined
              ? { currentVersion: result.currentVersion }
              : {}),

            message:
              "Decision changed before replacement completed.",
            attribution,
            runtime,
          });
        }

        return adapterFailureResult({
          repositoryId,
          operation:
            "replace",
          decisionId:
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
          decisionId:
            input.id,
          error,
          attribution,
          runtime,
        });
      }
    },

    async delete(
      decisionId:
        DecisionId,

      expectedVersion?:
        DecisionRepositoryVersion,
    ): Promise<
      DecisionRepositoryResult
    > {
      validateRequiredString(
        decisionId,
        "decisionId",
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
            decisionId,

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
            decisionId,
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
            decisionId,
            diagnostics:
              Object.freeze([]),
            unknowns: [
              `Decision ${decisionId} was not found.`,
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
            decisionId,
            ...(result.currentVersion !== undefined
              ? { currentVersion: result.currentVersion }
              : {}),

            message:
              "Decision deletion encountered an optimistic-concurrency conflict.",
            attribution,
            runtime,
          });
        }

        return adapterFailureResult({
          repositoryId,
          operation:
            "delete",
          decisionId,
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
          decisionId,
          error,
          attribution,
          runtime,
        });
      }
    },

    async query(
      query:
        DecisionQuery,
    ): Promise<
      DecisionRepositoryResult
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
          decisions:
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
 * Intended for testing and local composition. It does not provide
 * durable persistence.
 */
export function createInMemoryDecisionRepositoryAdapter():
  DecisionRepositoryAdapter {

  const records =
    new Map<
      DecisionId,
      StoredDecision
    >();

  return Object.freeze({
    get(
      decisionId:
        DecisionId,
    ): DecisionAdapterReadResult {
      const record =
        records.get(
          decisionId,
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
              cloneStoredDecision(
                record,
              ),
          };
    },

    create(
      record:
        StoredDecision,
    ): DecisionAdapterWriteResult {
      validateStoredDecision(
        record,
      );

      const current =
        records.get(
          record.decision.id,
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
        record.decision.id,
        cloneStoredDecision(
          record,
        ),
      );

      return {
        status:
          "success",
        record:
          cloneStoredDecision(
            record,
          ),
      };
    },

    replace(
      input:
        {
          readonly record:
            StoredDecision;

          readonly expectedVersion:
            DecisionRepositoryVersion;
        },
    ): DecisionAdapterWriteResult {
      validateStoredDecision(
        input.record,
      );

      const current =
        records.get(
          input.record.decision.id,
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
        input.record.decision.id,
        cloneStoredDecision(
          input.record,
        ),
      );

      return {
        status:
          "success",
        record:
          cloneStoredDecision(
            input.record,
          ),
      };
    },

    delete(
      input:
        {
          readonly decisionId:
            DecisionId;

          readonly expectedVersion?:
            DecisionRepositoryVersion;
        },
    ): DecisionAdapterDeleteResult {
      const current =
        records.get(
          input.decisionId,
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
        input.decisionId,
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
        DecisionQuery,
    ): DecisionAdapterQueryResult {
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
              decisionMatchesQuery(
                record.decision,
                query,
              ),
          )
          .sort(
            (
              left,
              right,
            ) =>
              compareDecisions(
                left.decision,
                right.decision,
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
              cloneStoredDecision,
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
 * Decision record validation.
 */
export function assertDecisionRecord(
  value:
    unknown,
): asserts value is DecisionRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_RECORD",
      "Decision record must be an ordinary object.",
    );
  }

  if (
    value.type !== DECISION_RECORD_TYPE
  ) {
    throw decisionError(
      "INVALID_DECISION_RECORD_TYPE",
      "Decision record has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "decision.id",
  );

  validateDecisionBody(
    value,
    "decision",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.createdAt,
    "decision.createdAt",
  );

  validateTimestamp(
    value.updatedAt,
    "decision.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.createdAt,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_TIME",
      "Decision updatedAt cannot precede createdAt.",
    );
  }
}


/**
 * Non-throwing record guard.
 */
export function isDecisionRecord(
  value:
    unknown,
): value is DecisionRecord {
  try {
    assertDecisionRecord(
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
export function isDecisionStatus(
  value:
    unknown,
): value is DecisionStatus {
  return includesString(
    DECISION_STATUSES,
    value,
  );
}


export function isDecisionKind(
  value:
    unknown,
): value is DecisionKind {
  return includesString(
    DECISION_KINDS,
    value,
  );
}


export function isDecisionSubjectKind(
  value:
    unknown,
): value is DecisionSubjectKind {
  return includesString(
    DECISION_SUBJECT_KINDS,
    value,
  );
}


export function isDecisionAuthorityKind(
  value:
    unknown,
): value is DecisionAuthorityKind {
  return includesString(
    DECISION_AUTHORITY_KINDS,
    value,
  );
}


export function isDecisionQueryOrder(
  value:
    unknown,
): value is DecisionQueryOrder {
  return includesString(
    DECISION_QUERY_ORDERS,
    value,
  );
}


/**
 * Return the selected option, when one is explicitly declared.
 */
export function getSelectedDecisionOption(
  decision:
    DecisionRecord,
): DecisionOption
  | undefined {
  assertDecisionRecord(
    decision,
  );

  if (
    decision.selectedOptionId
    === undefined
  ) {
    return undefined;
  }

  return decision.options.find(
    option =>
      option.id
      === decision.selectedOptionId,
  );
}


/**
 * Evaluate only the declared effective interval.
 *
 * This does not establish that the decision was valid, authorized, or
 * operationally applied at the requested time.
 */
export function isDecisionEffectiveAt(
  decision:
    DecisionRecord,

  timestamp:
    string,
): boolean {
  assertDecisionRecord(
    decision,
  );

  validateTimestamp(
    timestamp,
    "timestamp",
  );

  if (
    decision.effectiveFrom
    === undefined
  ) {
    return false;
  }

  const instant =
    Date.parse(
      timestamp,
    );

  return (
    instant >= Date.parse(
      decision.effectiveFrom,
    )
    && (
      decision.effectiveUntil === undefined
      || instant < Date.parse(
        decision.effectiveUntil,
      )
    )
  );
}


/**
 * Materialize one immutable decision.
 */
function materializeDecision(
  input:
    {
      readonly id:
        DecisionId;

      readonly input:
        CreateDecisionInput;

      readonly attribution:
        ReasoningAttribution;

      readonly createdAt:
        string;

      readonly updatedAt:
        string;
    },
): DecisionRecord {
  const decision:
    DecisionRecord = {
      id:
        input.id,

      type:
        DECISION_RECORD_TYPE,

      status:
        input.input.status
        ?? "proposed",

      kind:
        input.input.kind,

      ...(input.input.customKind
        !== undefined
        ? {
            customKind:
              input.input.customKind,
          }
        : {}),

      subject:
        deepFreeze({
          ...input.input.subject,
        }),

      authority:
        deepFreeze({
          ...input.input.authority,
          unknowns:
            frozenStrings(
              input.input.authority
                .unknowns,
            ),
        }),

      scope:
        input.input.scope,

      title:
        input.input.title,

      description:
        input.input.description,

      rationale:
        input.input.rationale,

      options:
        deepFreeze(
          input.input.options.map(
            option => ({
              ...option,
              value:
                clonePortableValue(
                  option.value,
                ),
              advantages:
                frozenStrings(
                  option.advantages,
                ),
              disadvantages:
                frozenStrings(
                  option.disadvantages,
                ),
              constraintIds:
                frozenStrings(
                  option.constraintIds,
                ),
              evidenceIds:
                frozenStrings(
                  option.evidenceIds,
                ),
              assumptionIds:
                frozenStrings(
                  option.assumptionIds,
                ),
              unknowns:
                frozenStrings(
                  option.unknowns,
                ),
              conflicts:
                frozenStrings(
                  option.conflicts,
                ),
            }),
          ),
        ),

      ...(input.input.selectedOptionId
        !== undefined
        ? {
            selectedOptionId:
              input.input.selectedOptionId,
          }
        : {}),

      predecessorDecisionIds:
        frozenStrings(
          input.input
            .predecessorDecisionIds
          ?? [],
        ),

      supersedesDecisionIds:
        frozenStrings(
          input.input
            .supersedesDecisionIds
          ?? [],
        ),

      observationIds:
        frozenStrings(
          input.input.observationIds
          ?? [],
        ),

      stateIds:
        frozenStrings(
          input.input.stateIds
          ?? [],
        ),

      constraintIds:
        frozenStrings(
          input.input.constraintIds
          ?? [],
        ),

      decidedAt:
        input.input.decidedAt,

      ...(input.input.effectiveFrom
        !== undefined
        ? {
            effectiveFrom:
              input.input.effectiveFrom,
          }
        : {}),

      ...(input.input.effectiveUntil
        !== undefined
        ? {
            effectiveUntil:
              input.input.effectiveUntil,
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

  assertDecisionRecord(
    decision,
  );

  return deepFreeze(
    decision,
  );
}


/**
 * Structural query matching.
 */
function decisionMatchesQuery(
  decision:
    DecisionRecord,

  query:
    DecisionQuery,
): boolean {
  if (
    query.subjectIds !== undefined
    && query.subjectIds.length > 0
    && !query.subjectIds.includes(
      decision.subject.id,
    )
  ) {
    return false;
  }

  if (
    query.subjectKinds !== undefined
    && query.subjectKinds.length > 0
    && !query.subjectKinds.includes(
      decision.subject.kind,
    )
  ) {
    return false;
  }

  if (
    query.authorityIds !== undefined
    && query.authorityIds.length > 0
    && !query.authorityIds.includes(
      decision.authority.id,
    )
  ) {
    return false;
  }

  if (
    query.authorityKinds !== undefined
    && query.authorityKinds.length > 0
    && !query.authorityKinds.includes(
      decision.authority.kind,
    )
  ) {
    return false;
  }

  if (
    query.scopes !== undefined
    && query.scopes.length > 0
    && !query.scopes.includes(
      decision.scope,
    )
  ) {
    return false;
  }

  if (
    query.kinds !== undefined
    && query.kinds.length > 0
    && !query.kinds.includes(
      decision.kind,
    )
  ) {
    return false;
  }

  if (
    query.statuses !== undefined
    && query.statuses.length > 0
    && !query.statuses.includes(
      decision.status,
    )
  ) {
    return false;
  }

  if (
    query.selectedOptionId !== undefined
    && decision.selectedOptionId
      !== query.selectedOptionId
  ) {
    return false;
  }

  if (
    query.predecessorDecisionId
    !== undefined
    && !decision.predecessorDecisionIds
      .includes(
        query.predecessorDecisionId,
      )
  ) {
    return false;
  }

  if (
    query.supersededDecisionId
    !== undefined
    && !decision.supersedesDecisionIds
      .includes(
        query.supersededDecisionId,
      )
  ) {
    return false;
  }

  if (
    query.observationId !== undefined
    && !decision.observationIds.includes(
      query.observationId,
    )
  ) {
    return false;
  }

  if (
    query.stateId !== undefined
    && !decision.stateIds.includes(
      query.stateId,
    )
  ) {
    return false;
  }

  if (
    query.decidedFrom !== undefined
    && Date.parse(
      decision.decidedAt,
    ) < Date.parse(
      query.decidedFrom,
    )
  ) {
    return false;
  }

  if (
    query.decidedUntil !== undefined
    && Date.parse(
      decision.decidedAt,
    ) >= Date.parse(
      query.decidedUntil,
    )
  ) {
    return false;
  }

  if (
    query.effectiveAt !== undefined
    && !isDecisionEffectiveAt(
      decision,
      query.effectiveAt,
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
          decision.tags.includes(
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
function compareDecisions(
  left:
    DecisionRecord,

  right:
    DecisionRecord,

  order:
    DecisionQueryOrder,
): number {
  const descending =
    order.endsWith(
      "-descending",
    );

  const leftTime =
    order.startsWith(
      "decided-",
    )
      ? left.decidedAt
      : order.startsWith(
          "effective-",
        )
        ? left.effectiveFrom
          ?? left.decidedAt
        : order.startsWith(
            "created-",
          )
          ? left.createdAt
          : left.updatedAt;

  const rightTime =
    order.startsWith(
      "decided-",
    )
      ? right.decidedAt
      : order.startsWith(
          "effective-",
        )
        ? right.effectiveFrom
          ?? right.decidedAt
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
): asserts value is CreateDecisionInput {
  validateDecisionBody(
    value,
    "decisionInput",
  );
}


function validateReplaceInput(
  value:
    unknown,
): asserts value is ReplaceDecisionInput {
  validateDecisionBody(
    value,
    "replaceDecisionInput",
  );

  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_INPUT",
      "Replacement input must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "replaceDecisionInput.id",
  );

  validateRequiredString(
    value.expectedVersion,
    "replaceDecisionInput.expectedVersion",
  );
}


function validateDecisionBody(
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
    throw decisionError(
      "INVALID_DECISION_INPUT",
      `${path} must be an ordinary object.`,
    );
  }

  if (
    value.status !== undefined
    && !isDecisionStatus(
      value.status,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_STATUS",
      "Decision has an unsupported status.",
    );
  }

  if (
    !isDecisionKind(
      value.kind,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_KIND",
      "Decision has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    `${path}.customKind`,
  );

  validateSubject(
    value.subject,
    `${path}.subject`,
  );

  validateAuthority(
    value.authority,
    `${path}.authority`,
  );

  validateRequiredString(
    value.scope,
    `${path}.scope`,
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

  validateOptions(
    value.options,
    `${path}.options`,
  );

  if (
    value.selectedOptionId !== undefined
  ) {
    validateRequiredString(
      value.selectedOptionId,
      `${path}.selectedOptionId`,
    );

    if (
      !value.options.some(
        (
          option:
            DecisionOption,
        ) =>
          option.id
          === value.selectedOptionId,
      )
    ) {
      throw decisionError(
        "DECISION_SELECTED_OPTION_NOT_FOUND",
        "selectedOptionId must reference a declared option.",
      );
    }
  }

  const status =
    value.status
    ?? "proposed";

  if (
    (
      status === "accepted"
      || status === "implemented"
    )
    && value.selectedOptionId
      === undefined
  ) {
    throw decisionError(
      "DECISION_STATUS_REQUIRES_SELECTION",
      "Accepted or implemented decision requires selectedOptionId.",
    );
  }

  validateStringCollection(
    value.predecessorDecisionIds
    ?? [],
    `${path}.predecessorDecisionIds`,
  );

  validateStringCollection(
    value.supersedesDecisionIds
    ?? [],
    `${path}.supersedesDecisionIds`,
  );

  validateStringCollection(
    value.observationIds
    ?? [],
    `${path}.observationIds`,
  );

  validateStringCollection(
    value.stateIds
    ?? [],
    `${path}.stateIds`,
  );

  validateStringCollection(
    value.constraintIds
    ?? [],
    `${path}.constraintIds`,
  );

  validateTimestamp(
    value.decidedAt,
    `${path}.decidedAt`,
  );

  if (
    value.effectiveFrom !== undefined
  ) {
    validateTimestamp(
      value.effectiveFrom,
      `${path}.effectiveFrom`,
    );
  }

  if (
    value.effectiveUntil !== undefined
  ) {
    validateTimestamp(
      value.effectiveUntil,
      `${path}.effectiveUntil`,
    );

    if (
      value.effectiveFrom === undefined
    ) {
      throw decisionError(
        "DECISION_EFFECTIVE_END_WITHOUT_START",
        "effectiveUntil requires effectiveFrom.",
      );
    }

    if (
      Date.parse(
        value.effectiveUntil,
      ) <= Date.parse(
        value.effectiveFrom,
      )
    ) {
      throw decisionError(
        "INVALID_DECISION_EFFECTIVE_RANGE",
        "effectiveUntil must follow effectiveFrom.",
      );
    }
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
    throw decisionError(
      "UNKNOWN_DECISION_WITHOUT_UNKNOWN",
      "Unknown decision kind or status requires an explicit unknown.",
    );
  }
}


function validateSubject(
  value:
    unknown,

  path:
    string,
): asserts value is DecisionSubject {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_SUBJECT",
      `${path} must be an ordinary object.`,
    );
  }

  validateRequiredString(
    value.id,
    `${path}.id`,
  );

  if (
    !isDecisionSubjectKind(
      value.kind,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_SUBJECT_KIND",
      "Decision subject has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    `${path}.customKind`,
  );

  if (
    value.label !== undefined
  ) {
    validateRequiredString(
      value.label,
      `${path}.label`,
    );
  }
}


function validateAuthority(
  value:
    unknown,

  path:
    string,
): asserts value is DecisionAuthority {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_AUTHORITY",
      `${path} must be an ordinary object.`,
    );
  }

  validateRequiredString(
    value.id,
    `${path}.id`,
  );

  if (
    !isDecisionAuthorityKind(
      value.kind,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_AUTHORITY_KIND",
      "Decision authority has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    `${path}.customKind`,
  );

  if (
    value.label !== undefined
  ) {
    validateRequiredString(
      value.label,
      `${path}.label`,
    );
  }

  if (
    value.authorityReference !== undefined
  ) {
    validateRequiredString(
      value.authorityReference,
      `${path}.authorityReference`,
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
    throw decisionError(
      "UNKNOWN_DECISION_AUTHORITY_WITHOUT_UNKNOWN",
      "Unknown authority requires an explicit unknown.",
    );
  }
}


function validateOptions(
  value:
    unknown,

  path:
    string,
): asserts value is readonly DecisionOption[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw decisionError(
      "INVALID_DECISION_OPTIONS",
      "Decision requires at least one option.",
    );
  }

  const ids:
    string[] = [];

  for (
    const option
    of value
  ) {
    if (
      !isOrdinaryRecord(
        option,
      )
    ) {
      throw decisionError(
        "INVALID_DECISION_OPTION",
        "Decision option must be an ordinary object.",
      );
    }

    validateRequiredString(
      option.id,
      "decisionOption.id",
    );

    validateRequiredString(
      option.label,
      "decisionOption.label",
    );

    validateRequiredString(
      option.description,
      "decisionOption.description",
    );

    if (
      !isPortableValue(
        option.value,
      )
    ) {
      throw decisionError(
        "INVALID_DECISION_OPTION_VALUE",
        "Decision option value must be portable.",
      );
    }

    validateStringCollection(
      option.advantages,
      "decisionOption.advantages",
    );

    validateStringCollection(
      option.disadvantages,
      "decisionOption.disadvantages",
    );

    validateStringCollection(
      option.constraintIds,
      "decisionOption.constraintIds",
    );

    validateStringCollection(
      option.evidenceIds,
      "decisionOption.evidenceIds",
    );

    validateStringCollection(
      option.assumptionIds,
      "decisionOption.assumptionIds",
    );

    validateStringCollection(
      option.unknowns,
      "decisionOption.unknowns",
    );

    validateStringCollection(
      option.conflicts,
      "decisionOption.conflicts",
    );

    ids.push(
      option.id,
    );
  }

  assertUniqueStrings(
    ids,
    path,
  );
}


/**
 * Query validation.
 */
function validateQuery(
  value:
    unknown,
): asserts value is DecisionQuery {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_QUERY",
      "Decision query must be an ordinary object.",
    );
  }

  validateStringCollection(
    value.subjectIds
    ?? [],
    "decisionQuery.subjectIds",
  );

  validateVocabularyCollection(
    value.subjectKinds,
    isDecisionSubjectKind,
    "decisionQuery.subjectKinds",
  );

  validateStringCollection(
    value.authorityIds
    ?? [],
    "decisionQuery.authorityIds",
  );

  validateVocabularyCollection(
    value.authorityKinds,
    isDecisionAuthorityKind,
    "decisionQuery.authorityKinds",
  );

  validateStringCollection(
    value.scopes
    ?? [],
    "decisionQuery.scopes",
  );

  validateVocabularyCollection(
    value.kinds,
    isDecisionKind,
    "decisionQuery.kinds",
  );

  validateVocabularyCollection(
    value.statuses,
    isDecisionStatus,
    "decisionQuery.statuses",
  );

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "decisionQuery.selectedOptionId",
        value.selectedOptionId,
      ],
      [
        "decisionQuery.predecessorDecisionId",
        value.predecessorDecisionId,
      ],
      [
        "decisionQuery.supersededDecisionId",
        value.supersededDecisionId,
      ],
      [
        "decisionQuery.observationId",
        value.observationId,
      ],
      [
        "decisionQuery.stateId",
        value.stateId,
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
    "decisionQuery.tags",
  );

  if (
    value.requireAllTags !== undefined
    && typeof value.requireAllTags
      !== "boolean"
  ) {
    throw decisionError(
      "INVALID_DECISION_QUERY",
      "Decision query requireAllTags must be boolean.",
    );
  }

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "decisionQuery.effectiveAt",
        value.effectiveAt,
      ],
      [
        "decisionQuery.decidedFrom",
        value.decidedFrom,
      ],
      [
        "decisionQuery.decidedUntil",
        value.decidedUntil,
      ],
    ] as const
  ) {
    if (
      item !== undefined
    ) {
      validateTimestamp(
        item,
        path,
      );
    }
  }

  if (
    value.decidedFrom !== undefined
    && value.decidedUntil !== undefined
    && Date.parse(
      value.decidedUntil,
    ) <= Date.parse(
      value.decidedFrom,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_QUERY_TIME_RANGE",
      "decidedUntil must follow decidedFrom.",
    );
  }

  if (
    !isDecisionQueryOrder(
      value.order,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_QUERY_ORDER",
      "Decision query has an unsupported order.",
    );
  }

  validatePositiveInteger(
    value.limit,
    "decisionQuery.limit",
  );

  if (
    value.continuationToken !== undefined
  ) {
    validateRequiredString(
      value.continuationToken,
      "decisionQuery.continuationToken",
    );
  }
}


/**
 * Adapter-result validation.
 */
function validateReadResult(
  value:
    unknown,
): asserts value is DecisionAdapterReadResult {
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
    validateStoredDecision(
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
): asserts value is DecisionAdapterWriteResult {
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
    validateStoredDecision(
      value.record,
    );
  }

  if (
    value.status === "conflict"
    && value.currentVersion !== undefined
  ) {
    validateRequiredString(
      value.currentVersion,
      "decisionAdapter.currentVersion",
    );
  }

  validateFailureDiagnostics(
    value,
  );
}


function validateDeleteResult(
  value:
    unknown,
): asserts value is DecisionAdapterDeleteResult {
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
      "decisionAdapter.deletedVersion",
    );
  }

  if (
    value.status === "conflict"
    && value.currentVersion !== undefined
  ) {
    validateRequiredString(
      value.currentVersion,
      "decisionAdapter.currentVersion",
    );
  }

  validateFailureDiagnostics(
    value,
  );
}


function validateQueryResult(
  value:
    unknown,
): asserts value is DecisionAdapterQueryResult {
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
      throw decisionError(
        "INVALID_DECISION_ADAPTER_RESULT",
        "Decision query records must be an array.",
      );
    }

    for (
      const record
      of value.records
    ) {
      validateStoredDecision(
        record,
      );
    }

    if (
      value.continuationToken !== undefined
    ) {
      validateRequiredString(
        value.continuationToken,
        "decisionAdapter.continuationToken",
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
    throw decisionError(
      "INVALID_DECISION_ADAPTER_RESULT",
      "Decision adapter returned an invalid result.",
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
      throw decisionError(
        "INVALID_DECISION_ADAPTER_RESULT",
        "Rejected or failed adapter result requires diagnostics.",
      );
    }
  }
}


function validateStoredDecision(
  value:
    unknown,
): asserts value is StoredDecision {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw decisionError(
      "INVALID_STORED_DECISION",
      "Stored decision must be an ordinary object.",
    );
  }

  assertDecisionRecord(
    value.decision,
  );

  validateRequiredString(
    value.version,
    "storedDecision.version",
  );

  validateTimestamp(
    value.storedAt,
    "storedDecision.storedAt",
  );
}


/**
 * Result creation.
 */
function successfulWriteResult(
  input:
    {
      readonly repositoryId:
        DecisionRepositoryId;

      readonly operation:
        "create"
        | "replace";

      readonly outcome:
        "created"
        | "replaced";

      readonly expectedDecisionId:
        DecisionId;

      readonly result:
        Extract<
          DecisionAdapterWriteResult,
          {
            readonly status:
              "success";
          }
        >;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        DecisionRepositoryRuntime;
    },
): DecisionRepositoryResult {
  if (
    input.result.record.decision.id
    !== input.expectedDecisionId
  ) {
    return failedResult({
      repositoryId:
        input.repositoryId,
      operation:
        input.operation,
      decisionId:
        input.expectedDecisionId,
      diagnostics: [
        errorDiagnostic(
          "written-decision-id-mismatch",
          "Adapter returned another decision identity.",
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
    decisionId:
      input.expectedDecisionId,
    decision:
      input.result.record.decision,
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
        DecisionRepositoryId;

      readonly operation:
        DecisionRepositoryOperation;

      readonly decisionId:
        DecisionId;

      readonly currentVersion?:
        DecisionRepositoryVersion;

      readonly message:
        string;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        DecisionRepositoryRuntime;
    },
): DecisionRepositoryResult {
  return finalizeResult({
    repositoryId:
      input.repositoryId,
    operation:
      input.operation,
    outcome:
      "conflict",
    decisionId:
      input.decisionId,
    ...(input.currentVersion !== undefined
      ? {
          currentVersion:
            input.currentVersion,
        }
      : {}),
    diagnostics: [
      {
        code:
          "decision-version-conflict",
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
        DecisionRepositoryId;

      readonly operation:
        DecisionRepositoryOperation;

      readonly outcome:
        DecisionRepositoryOutcome;

      readonly decisionId?:
        DecisionId;

      readonly decision?:
        DecisionRecord;

      readonly version?:
        DecisionRepositoryVersion;

      readonly currentVersion?:
        DecisionRepositoryVersion;

      readonly deletedVersion?:
        DecisionRepositoryVersion;

      readonly decisions?:
        readonly StoredDecision[];

      readonly continuationToken?:
        string;

      readonly diagnostics:
        readonly DecisionRepositoryDiagnostic[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        DecisionRepositoryRuntime;
    },
): DecisionRepositoryResult {
  const completedAt =
    input.runtime.now();

  validateTimestamp(
    completedAt,
    "decisionRepositoryResult.completedAt",
  );

  return deepFreeze({
    type:
      DECISION_REPOSITORY_RESULT_TYPE,

    repositoryId:
      input.repositoryId,

    operation:
      input.operation,

    outcome:
      input.outcome,

    ...(input.decisionId !== undefined
      ? {
          decisionId:
            input.decisionId,
        }
      : {}),

    ...(input.decision !== undefined
      ? {
          decision:
            input.decision,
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

    ...(input.decisions !== undefined
      ? {
          decisions:
            input.decisions,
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
        DecisionRepositoryId;

      readonly operation:
        DecisionRepositoryOperation;

      readonly decisionId?:
        DecisionId;

      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly DecisionRepositoryDiagnostic[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        DecisionRepositoryRuntime;
    },
): DecisionRepositoryResult {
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
        DecisionRepositoryId;

      readonly operation:
        DecisionRepositoryOperation;

      readonly decisionId?:
        DecisionId;

      readonly diagnostics:
        readonly DecisionRepositoryDiagnostic[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        DecisionRepositoryRuntime;
    },
): DecisionRepositoryResult {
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
        DecisionRepositoryId;

      readonly operation:
        DecisionRepositoryOperation;

      readonly decisionId?:
        DecisionId;

      readonly error:
        unknown;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        DecisionRepositoryRuntime;
    },
): DecisionRepositoryResult {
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
): asserts value is CreateDecisionRepositoryOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_REPOSITORY_OPTIONS",
      "Decision repository options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "decisionRepository.id",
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
    throw decisionError(
      "INVALID_DECISION_ADAPTER",
      "Decision repository adapter is invalid.",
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
): asserts value is readonly DecisionRepositoryDiagnostic[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_DIAGNOSTICS",
      "Decision diagnostics must be an array.",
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
      throw decisionError(
        "INVALID_DECISION_DIAGNOSTIC",
        "Decision diagnostic must be an ordinary object.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "decisionDiagnostic.code",
    );

    if (
      !includesString(
        DECISION_REPOSITORY_DIAGNOSTIC_SEVERITIES,
        diagnostic.severity,
      )
    ) {
      throw decisionError(
        "INVALID_DECISION_DIAGNOSTIC",
        "Decision diagnostic has unsupported severity.",
      );
    }

    validateRequiredString(
      diagnostic.message,
      "decisionDiagnostic.message",
    );
  }
}


function errorDiagnostic(
  code:
    string,

  message:
    string,
): DecisionRepositoryDiagnostic {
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
): DecisionRepositoryDiagnostic {
  if (
    error instanceof Error
  ) {
    return errorDiagnostic(
      normalizeDiagnosticCode(
        error.name,
      ),
      error.message.trim().length > 0
        ? error.message
        : "Decision repository operation failed.",
    );
  }

  return errorDiagnostic(
    "decision-repository-operation-failed",
    typeof error === "string"
    && error.trim().length > 0
      ? error
      : "Decision repository operation failed with a non-Error value.",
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
    : "decision-repository-error";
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
    throw decisionError(
      "INVALID_DECISION_CONTINUATION_TOKEN",
      "Decision continuation token is invalid.",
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
    throw decisionError(
      "INVALID_DECISION_CONTINUATION_TOKEN",
      "Decision continuation token is out of range.",
    );
  }

  return offset;
}


function cloneStoredDecision(
  value:
    StoredDecision,
): StoredDecision {
  return deepFreeze({
    decision:
      value.decision,
    version:
      value.version,
    storedAt:
      value.storedAt,
  });
}


/**
 * Error vocabulary.
 */
export type DecisionRepositoryErrorCode =
  | "INVALID_DECISION_REPOSITORY_OPTIONS"
  | "INVALID_DECISION_ADAPTER"
  | "INVALID_DECISION_ADAPTER_RESULT"
  | "INVALID_DECISION_INPUT"
  | "INVALID_DECISION_RECORD"
  | "INVALID_DECISION_RECORD_TYPE"
  | "INVALID_DECISION_STATUS"
  | "INVALID_DECISION_KIND"
  | "CUSTOM_DECISION_WITHOUT_KIND"
  | "NONCUSTOM_DECISION_WITH_CUSTOM_KIND"
  | "UNKNOWN_DECISION_WITHOUT_UNKNOWN"
  | "INVALID_DECISION_SUBJECT"
  | "INVALID_DECISION_SUBJECT_KIND"
  | "INVALID_DECISION_AUTHORITY"
  | "INVALID_DECISION_AUTHORITY_KIND"
  | "UNKNOWN_DECISION_AUTHORITY_WITHOUT_UNKNOWN"
  | "INVALID_DECISION_OPTIONS"
  | "INVALID_DECISION_OPTION"
  | "INVALID_DECISION_OPTION_VALUE"
  | "DECISION_SELECTED_OPTION_NOT_FOUND"
  | "DECISION_STATUS_REQUIRES_SELECTION"
  | "DECISION_EFFECTIVE_END_WITHOUT_START"
  | "INVALID_DECISION_EFFECTIVE_RANGE"
  | "INVALID_DECISION_QUERY"
  | "INVALID_DECISION_QUERY_ORDER"
  | "INVALID_DECISION_QUERY_TIME_RANGE"
  | "INVALID_DECISION_CONTINUATION_TOKEN"
  | "INVALID_DECISION_TIME"
  | "INVALID_STORED_DECISION"
  | "INVALID_DECISION_DIAGNOSTICS"
  | "INVALID_DECISION_DIAGNOSTIC"
  | "INVALID_DECISION_ATTRIBUTION"
  | "INVALID_DECISION_RUNTIME"
  | "INVALID_DECISION_TIMESTAMP"
  | "INVALID_DECISION_NUMBER"
  | "INVALID_DECISION_FIELD"
  | "DUPLICATE_DECISION_VALUE";


export interface DecisionRepositoryErrorOptions {
  readonly code:
    DecisionRepositoryErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


export class DecisionRepositoryError
  extends Error {

  readonly code:
    DecisionRepositoryErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      DecisionRepositoryErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "DecisionRepositoryError";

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


function decisionError(
  code:
    DecisionRepositoryErrorCode,

  message:
    string,

  path?:
    string,
): DecisionRepositoryError {
  return new DecisionRepositoryError({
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
  DecisionRepositoryRuntime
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
    throw decisionError(
      "INVALID_DECISION_RUNTIME",
      "Decision repository runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      DecisionRepositoryRuntime
    >
    | undefined,
): DecisionRepositoryRuntime {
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
    DecisionRepositoryRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "decisionRepository.runtime.createId",
  );

  return id;
}


function createRuntimeVersion(
  runtime:
    DecisionRepositoryRuntime,

  prior:
    DecisionRepositoryVersion
    | undefined,
): DecisionRepositoryVersion {
  const version =
    runtime.createVersion(
      prior,
    );

  validateRequiredString(
    version,
    "decisionRepository.runtime.createVersion",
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
    throw decisionError(
      "INVALID_DECISION_ATTRIBUTION",
      "Decision attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "decisionAttribution.observerContextId",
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
        "decisionAttribution",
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
  kind:
    string,

  customKind:
    unknown,

  path:
    string,
): void {
  if (
    customKind !== undefined
  ) {
    validateStructuralName(
      customKind,
      path,
    );
  }

  if (
    kind === "custom"
    && customKind === undefined
  ) {
    throw decisionError(
      "CUSTOM_DECISION_WITHOUT_KIND",
      `${path} is required for custom vocabulary.`,
    );
  }

  if (
    kind !== "custom"
    && customKind !== undefined
  ) {
    throw decisionError(
      "NONCUSTOM_DECISION_WITH_CUSTOM_KIND",
      `${path} is permitted only for custom vocabulary.`,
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
    throw decisionError(
      "INVALID_DECISION_QUERY",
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
    throw decisionError(
      "INVALID_DECISION_FIELD",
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
    throw decisionError(
      "INVALID_DECISION_FIELD",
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
    throw decisionError(
      "INVALID_DECISION_FIELD",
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
    throw decisionError(
      "INVALID_DECISION_TIMESTAMP",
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
    throw decisionError(
      "INVALID_DECISION_NUMBER",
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
      throw decisionError(
        "DUPLICATE_DECISION_VALUE",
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
