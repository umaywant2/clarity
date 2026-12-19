/**
 * NIMMS / Persistence
 * Canonical observation repository boundary.
 *
 * An ObservationRepository persists explicit observation records through
 * an injected storage adapter.
 *
 * It preserves:
 *
 *   - stable observation identity;
 *   - explicit observation type;
 *   - portable observation values;
 *   - source and subject references;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - optimistic-concurrency versions;
 *   - immutable repository results;
 *   - bounded queries;
 *   - attribution and timestamps.
 *
 * It does NOT:
 *
 *   - infer observations;
 *   - establish factual truth;
 *   - modify an observation's meaning;
 *   - resolve conflicting observations;
 *   - rank source reliability;
 *   - authorize access;
 *   - enforce retention;
 *   - guarantee durable replication;
 *   - guarantee secure deletion;
 *   - depend on one storage technology;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   observed             != true
 *   stored               != verified
 *   source identified    != source trusted
 *   newer observation    != more accurate
 *   duplicate value      != duplicate provenance
 *   update               != truth correction
 *   delete succeeded     != securely destroyed
 *   repository version   != observation time
 *   query match          != semantic equivalence
 *   persistence success  != authorization
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";


/**
 * Structural discriminator.
 */
export const OBSERVATION_RECORD_TYPE =
  "nimms-observation-record" as const;


export const OBSERVATION_REPOSITORY_RESULT_TYPE =
  "nimms-observation-repository-result" as const;


/**
 * Stable identities.
 */
export type ObservationId =
  string;


export type ObservationRepositoryId =
  string;


export type ObservationRepositoryVersion =
  string;


/**
 * Observation kinds.
 */
export const OBSERVATION_KINDS =
  Object.freeze([
    "measurement",
    "statement",
    "event",
    "state",
    "presence",
    "absence",
    "classification",
    "reference",
    "external",
    "custom",
  ] as const);


export type ObservationKind =
  typeof OBSERVATION_KINDS[number];


/**
 * Observation source kinds.
 */
export const OBSERVATION_SOURCE_KINDS =
  Object.freeze([
    "user",
    "system",
    "sensor",
    "document",
    "message",
    "service",
    "reasoning",
    "evaluation",
    "external",
    "import",
    "unknown",
  ] as const);


export type ObservationSourceKind =
  typeof OBSERVATION_SOURCE_KINDS[number];


/**
 * Portable observation value.
 */
export type ObservationValue =
  | null
  | boolean
  | number
  | string
  | readonly ObservationValue[]
  | {
      readonly [
        key:
          string
      ]:
        ObservationValue;
    };


/**
 * Explicit subject reference.
 *
 * Identity is attributed rather than inferred.
 */
export interface ObservationSubject {
  readonly id:
    string;

  readonly kind:
    "user"
    | "person"
    | "agent"
    | "system"
    | "project"
    | "artifact"
    | "event"
    | "concept"
    | "external"
    | "custom";

  readonly customKind?:
    string;

  readonly label?:
    string;
}


/**
 * Explicit source provenance.
 */
export interface ObservationSource {
  readonly kind:
    ObservationSourceKind;

  readonly id?:
    string;

  readonly providerReference?:
    string;

  readonly operationReference?:
    string;
}


/**
 * Canonical persisted observation.
 */
export interface ObservationRecord {
  readonly id:
    ObservationId;

  readonly type:
    typeof OBSERVATION_RECORD_TYPE;

  readonly kind:
    ObservationKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly subject:
    ObservationSubject;

  readonly key:
    string;

  readonly value:
    ObservationValue;

  readonly description:
    string;

  readonly source:
    ObservationSource;

  /**
   * Time the described observation was explicitly attributed as having
   * occurred or been observed.
   *
   * This is source data, not a trusted-clock claim.
   */
  readonly observedAt:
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
 * Creation input.
 *
 * Repository-assigned identity and storage timestamps are intentionally
 * absent.
 */
export interface CreateObservationInput {
  readonly kind:
    ObservationKind;

  readonly customKind?:
    string;

  readonly subject:
    ObservationSubject;

  readonly key:
    string;

  readonly value:
    ObservationValue;

  readonly description:
    string;

  readonly source:
    ObservationSource;

  readonly observedAt:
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
 * Explicit replacement input.
 *
 * Updates replace the complete semantic observation body. This avoids
 * ambiguous partial-patch semantics.
 */
export interface ReplaceObservationInput
  extends CreateObservationInput {

  readonly id:
    ObservationId;

  readonly expectedVersion:
    ObservationRepositoryVersion;
}


/**
 * Stored observation envelope.
 */
export interface StoredObservation {
  readonly observation:
    ObservationRecord;

  readonly version:
    ObservationRepositoryVersion;

  readonly storedAt:
    string;
}


/**
 * Repository operations.
 */
export const OBSERVATION_REPOSITORY_OPERATIONS =
  Object.freeze([
    "get",
    "create",
    "replace",
    "delete",
    "query",
  ] as const);


export type ObservationRepositoryOperation =
  typeof OBSERVATION_REPOSITORY_OPERATIONS[number];


/**
 * Repository outcomes.
 */
export const OBSERVATION_REPOSITORY_OUTCOMES =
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


export type ObservationRepositoryOutcome =
  typeof OBSERVATION_REPOSITORY_OUTCOMES[number];


/**
 * Diagnostic severity.
 */
export const OBSERVATION_REPOSITORY_DIAGNOSTIC_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
  ] as const);


export type ObservationRepositoryDiagnosticSeverity =
  typeof OBSERVATION_REPOSITORY_DIAGNOSTIC_SEVERITIES[number];


export interface ObservationRepositoryDiagnostic {
  readonly code:
    string;

  readonly severity:
    ObservationRepositoryDiagnosticSeverity;

  readonly message:
    string;
}


/**
 * Query order.
 *
 * Time ordering uses stored observation fields only. It does not imply
 * semantic relevance or source trustworthiness.
 */
export const OBSERVATION_QUERY_ORDERS =
  Object.freeze([
    "observed-ascending",
    "observed-descending",
    "created-ascending",
    "created-descending",
    "updated-ascending",
    "updated-descending",
  ] as const);


export type ObservationQueryOrder =
  typeof OBSERVATION_QUERY_ORDERS[number];


/**
 * Bounded observation query.
 */
export interface ObservationQuery {
  readonly subjectId?:
    string;

  readonly kinds?:
    readonly ObservationKind[];

  readonly keys?:
    readonly string[];

  readonly sourceKinds?:
    readonly ObservationSourceKind[];

  readonly tags?:
    readonly string[];

  readonly requireAllTags?:
    boolean;

  readonly observedFrom?:
    string;

  readonly observedUntil?:
    string;

  readonly order:
    ObservationQueryOrder;

  readonly limit:
    number;

  readonly continuationToken?:
    string;
}


/**
 * Repository result.
 */
export interface ObservationRepositoryResult {
  readonly type:
    typeof OBSERVATION_REPOSITORY_RESULT_TYPE;

  readonly repositoryId:
    ObservationRepositoryId;

  readonly operation:
    ObservationRepositoryOperation;

  readonly outcome:
    ObservationRepositoryOutcome;

  readonly observationId?:
    ObservationId;

  readonly observation?:
    ObservationRecord;

  readonly version?:
    ObservationRepositoryVersion;

  readonly currentVersion?:
    ObservationRepositoryVersion;

  readonly deletedVersion?:
    ObservationRepositoryVersion;

  readonly observations?:
    readonly StoredObservation[];

  readonly continuationToken?:
    string;

  readonly diagnostics:
    readonly ObservationRepositoryDiagnostic[];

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
 * Low-level adapter result.
 */
export type ObservationAdapterReadResult =
  | {
      readonly status:
        "success";

      readonly record:
        StoredObservation;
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
        readonly ObservationRepositoryDiagnostic[];
    };


export type ObservationAdapterWriteResult =
  | {
      readonly status:
        "success";

      readonly record:
        StoredObservation;
    }
  | {
      readonly status:
        "conflict";

      readonly currentVersion?:
        ObservationRepositoryVersion;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly ObservationRepositoryDiagnostic[];
    };


export type ObservationAdapterDeleteResult =
  | {
      readonly status:
        "success";

      readonly deletedVersion:
        ObservationRepositoryVersion;
    }
  | {
      readonly status:
        "not-found";
    }
  | {
      readonly status:
        "conflict";

      readonly currentVersion?:
        ObservationRepositoryVersion;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly ObservationRepositoryDiagnostic[];
    };


export type ObservationAdapterQueryResult =
  | {
      readonly status:
        "success";

      readonly records:
        readonly StoredObservation[];

      readonly continuationToken?:
        string;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly ObservationRepositoryDiagnostic[];
    };


/**
 * Persistence adapter.
 *
 * Concrete D1, Durable Object, R2, memory, or remote persistence belongs
 * behind this contract.
 */
export interface ObservationRepositoryAdapter {
  get(
    observationId:
      ObservationId,
  ):
    | ObservationAdapterReadResult
    | Promise<
        ObservationAdapterReadResult
      >;

  create(
    record:
      StoredObservation,
  ):
    | ObservationAdapterWriteResult
    | Promise<
        ObservationAdapterWriteResult
      >;

  replace(
    input:
      {
        readonly record:
          StoredObservation;

        readonly expectedVersion:
          ObservationRepositoryVersion;
      },
  ):
    | ObservationAdapterWriteResult
    | Promise<
        ObservationAdapterWriteResult
      >;

  delete(
    input:
      {
        readonly observationId:
          ObservationId;

        readonly expectedVersion?:
          ObservationRepositoryVersion;
      },
  ):
    | ObservationAdapterDeleteResult
    | Promise<
        ObservationAdapterDeleteResult
      >;

  query(
    query:
      ObservationQuery,
  ):
    | ObservationAdapterQueryResult
    | Promise<
        ObservationAdapterQueryResult
      >;
}


/**
 * Runtime.
 */
export interface ObservationRepositoryRuntime {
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
        ObservationRepositoryVersion
        | undefined,
    ) => ObservationRepositoryVersion;
}


/**
 * Repository construction.
 */
export interface CreateObservationRepositoryOptions {
  readonly id?:
    ObservationRepositoryId;

  readonly adapter:
    ObservationRepositoryAdapter;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      ObservationRepositoryRuntime
    >;
}


/**
 * Public boundary.
 */
export interface ObservationRepository {
  readonly id:
    ObservationRepositoryId;

  get(
    observationId:
      ObservationId,
  ): Promise<
    ObservationRepositoryResult
  >;

  create(
    input:
      CreateObservationInput,
  ): Promise<
    ObservationRepositoryResult
  >;

  replace(
    input:
      ReplaceObservationInput,
  ): Promise<
    ObservationRepositoryResult
  >;

  delete(
    observationId:
      ObservationId,

    expectedVersion?:
      ObservationRepositoryVersion,
  ): Promise<
    ObservationRepositoryResult
  >;

  query(
    query:
      ObservationQuery,
  ): Promise<
    ObservationRepositoryResult
  >;
}


/**
 * Create the canonical observation repository.
 */
export function createObservationRepository(
  options:
    CreateObservationRepositoryOptions,
): ObservationRepository {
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
      "observation_repository",
    );

  const adapter =
    options.adapter;

  return Object.freeze({
    id:
      repositoryId,

    async get(
      observationId:
        ObservationId,
    ): Promise<
      ObservationRepositoryResult
    > {
      validateRequiredString(
        observationId,
        "observationId",
      );

      try {
        const result =
          await adapter.get(
            observationId,
          );

        validateReadResult(
          result,
        );

        if (
          result.status === "success"
        ) {
          if (
            result.record
              .observation.id
            !== observationId
          ) {
            return failedResult({
              repositoryId,
              operation:
                "get",
              observationId,
              attribution,
              runtime,
              diagnostics: [
                errorDiagnostic(
                  "observation-id-mismatch",
                  "Adapter returned another observation identity.",
                ),
              ],
            });
          }

          return finalizeResult({
            repositoryId,
            operation:
              "get",
            outcome:
              "loaded",
            observationId,
            observation:
              result.record
                .observation,
            version:
              result.record
                .version,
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
          result.status
          === "not-found"
        ) {
          return finalizeResult({
            repositoryId,
            operation:
              "get",
            outcome:
              "not-found",
            observationId,
            diagnostics:
              Object.freeze([]),
            unknowns: [
              `Observation ${observationId} was not found.`,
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
          observationId,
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
          observationId,
          error,
          attribution,
          runtime,
        });
      }
    },

    async create(
      input:
        CreateObservationInput,
    ): Promise<
      ObservationRepositoryResult
    > {
      validateCreateInput(
        input,
      );

      const now =
        runtime.now();

      validateTimestamp(
        now,
        "observation.createdAt",
      );

      const observationId =
        createRuntimeId(
          runtime,
          "observation",
        );

      const observation =
        materializeObservation({
          id:
            observationId,

          input,

          attribution,

          createdAt:
            now,

          updatedAt:
            now,
        });

      const version =
        createRuntimeVersion(
          runtime,
          undefined,
        );

      const record:
        StoredObservation =
        deepFreeze({
          observation,

          version,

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
            expectedObservationId:
              observationId,
            result,
            attribution,
            runtime,
          });
        }

        if (
          result.status === "conflict"
        ) {
          return finalizeResult({
            repositoryId,
            operation:
              "create",
            outcome:
              "conflict",
            observationId,
            ...(result.currentVersion
              !== undefined
              ? {
                  currentVersion:
                    result
                      .currentVersion,
                }
              : {}),
            diagnostics: [
              {
                code:
                  "observation-create-conflict",

                severity:
                  "warning",

                message:
                  "Observation identity already exists or the adapter reported a concurrent write.",
              },
            ],
            unknowns:
              Object.freeze([]),
            conflicts: [
              "Observation create encountered a repository conflict.",
            ],
            attribution,
            runtime,
          });
        }

        return adapterFailureResult({
          repositoryId,
          operation:
            "create",
          observationId,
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
          observationId,
          error,
          attribution,
          runtime,
        });
      }
    },

    async replace(
      input:
        ReplaceObservationInput,
    ): Promise<
      ObservationRepositoryResult
    > {
      validateReplaceInput(
        input,
      );

      const current =
        await this.get(
          input.id,
        );

      if (
        current.outcome
        !== "loaded"
        || current.observation
          === undefined
        || current.version
          === undefined
      ) {
        return current;
      }

      if (
        current.version
        !== input.expectedVersion
      ) {
        return finalizeResult({
          repositoryId,
          operation:
            "replace",
          outcome:
            "conflict",
          observationId:
            input.id,
          currentVersion:
            current.version,
          diagnostics: [
            {
              code:
                "observation-version-conflict",

              severity:
                "warning",

              message:
                "Stored observation version does not match expectedVersion.",
            },
          ],
          unknowns:
            Object.freeze([]),
          conflicts: [
            "Observation replacement encountered an optimistic-concurrency conflict.",
          ],
          attribution,
          runtime,
        });
      }

      const updatedAt =
        runtime.now();

      validateTimestamp(
        updatedAt,
        "observation.updatedAt",
      );

      const observation =
        materializeObservation({
          id:
            input.id,

          input,

          attribution,

          createdAt:
            current.observation
              .createdAt,

          updatedAt,
        });

      const version =
        createRuntimeVersion(
          runtime,
          current.version,
        );

      const record:
        StoredObservation =
        deepFreeze({
          observation,

          version,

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
            expectedObservationId:
              input.id,
            result,
            attribution,
            runtime,
          });
        }

        if (
          result.status === "conflict"
        ) {
          return finalizeResult({
            repositoryId,
            operation:
              "replace",
            outcome:
              "conflict",
            observationId:
              input.id,
            ...(result.currentVersion
              !== undefined
              ? {
                  currentVersion:
                    result
                      .currentVersion,
                }
              : {}),
            diagnostics: [
              {
                code:
                  "observation-version-conflict",

                severity:
                  "warning",

                message:
                  "Observation changed before replacement completed.",
              },
            ],
            unknowns:
              Object.freeze([]),
            conflicts: [
              "Observation replacement encountered an optimistic-concurrency conflict.",
            ],
            attribution,
            runtime,
          });
        }

        return adapterFailureResult({
          repositoryId,
          operation:
            "replace",
          observationId:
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
          observationId:
            input.id,
          error,
          attribution,
          runtime,
        });
      }
    },

    async delete(
      observationId:
        ObservationId,

      expectedVersion?:
        ObservationRepositoryVersion,
    ): Promise<
      ObservationRepositoryResult
    > {
      validateRequiredString(
        observationId,
        "observationId",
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
            observationId,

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
            observationId,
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
          result.status
          === "not-found"
        ) {
          return finalizeResult({
            repositoryId,
            operation:
              "delete",
            outcome:
              "not-found",
            observationId,
            diagnostics:
              Object.freeze([]),
            unknowns: [
              `Observation ${observationId} was not found.`,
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
          return finalizeResult({
            repositoryId,
            operation:
              "delete",
            outcome:
              "conflict",
            observationId,
            ...(result.currentVersion
              !== undefined
              ? {
                  currentVersion:
                    result
                      .currentVersion,
                }
              : {}),
            diagnostics: [
              {
                code:
                  "observation-version-conflict",

                severity:
                  "warning",

                message:
                  "Stored observation version does not match the requested delete version.",
              },
            ],
            unknowns:
              Object.freeze([]),
            conflicts: [
              "Observation deletion encountered an optimistic-concurrency conflict.",
            ],
            attribution,
            runtime,
          });
        }

        return adapterFailureResult({
          repositoryId,
          operation:
            "delete",
          observationId,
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
          observationId,
          error,
          attribution,
          runtime,
        });
      }
    },

    async query(
      query:
        ObservationQuery,
    ): Promise<
      ObservationRepositoryResult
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
          observations:
            deepFreeze(
              result.records,
            ),
          ...(result.continuationToken
            !== undefined
            ? {
                continuationToken:
                  result
                    .continuationToken,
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
}


/**
 * Create an in-memory adapter.
 *
 * Intended for tests, local composition, and deterministic examples.
 *
 * It does not provide durable persistence.
 */
export function createInMemoryObservationRepositoryAdapter():
  ObservationRepositoryAdapter {

  const records =
    new Map<
      ObservationId,
      StoredObservation
    >();

  return Object.freeze({
    get(
      observationId:
        ObservationId,
    ): ObservationAdapterReadResult {
      const record =
        records.get(
          observationId,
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
              cloneStoredObservation(
                record,
              ),
          };
    },

    create(
      record:
        StoredObservation,
    ): ObservationAdapterWriteResult {
      validateStoredObservation(
        record,
      );

      if (
        records.has(
          record.observation.id,
        )
      ) {
        const currentVersion =
          records.get(record.observation.id)?.version;

        return {
          status: "conflict",
          ...(currentVersion !== undefined
            ? { currentVersion }
            : {}),
        };
      }

      records.set(
        record.observation.id,
        cloneStoredObservation(
          record,
        ),
      );

      return {
        status:
          "success",

        record:
          cloneStoredObservation(
            record,
          ),
      };
    },

    replace(
      input:
        {
          readonly record:
            StoredObservation;

          readonly expectedVersion:
            ObservationRepositoryVersion;
        },
    ): ObservationAdapterWriteResult {
      validateStoredObservation(
        input.record,
      );

      const current =
        records.get(
          input.record.observation.id,
        );

      if (
        current === undefined
      ) {
        return {
          status:
            "conflict",
        };
      }

      if (
        current.version
        !== input.expectedVersion
      ) {
        return {
          status:
            "conflict",

          currentVersion:
            current.version,
        };
      }

      records.set(
        input.record.observation.id,
        cloneStoredObservation(
          input.record,
        ),
      );

      return {
        status:
          "success",

        record:
          cloneStoredObservation(
            input.record,
          ),
      };
    },

    delete(
      input:
        {
          readonly observationId:
            ObservationId;

          readonly expectedVersion?:
            ObservationRepositoryVersion;
        },
    ): ObservationAdapterDeleteResult {
      const current =
        records.get(
          input.observationId,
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
        input.observationId,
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
        ObservationQuery,
    ): ObservationAdapterQueryResult {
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
              observationMatchesQuery(
                record.observation,
                query,
              ),
          )
          .sort(
            (
              left,
              right,
            ) =>
              compareObservations(
                left.observation,
                right.observation,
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
              cloneStoredObservation,
            ),
          ),

        ...(nextOffset
          < matching.length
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
 * Observation guard.
 */
export function assertObservationRecord(
  value:
    unknown,
): asserts value is ObservationRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_RECORD",
      "Observation record must be an ordinary object.",
    );
  }

  if (
    value.type
    !== OBSERVATION_RECORD_TYPE
  ) {
    throw observationError(
      "INVALID_OBSERVATION_RECORD_TYPE",
      "Observation record has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "observation.id",
  );

  if (
    !isObservationKind(
      value.kind,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_KIND",
      "Observation has an unsupported kind.",
    );
  }

  if (
    value.customKind !== undefined
  ) {
    validateStructuralName(
      value.customKind,
      "observation.customKind",
    );
  }

  if (
    value.kind === "custom"
    && value.customKind === undefined
  ) {
    throw observationError(
      "CUSTOM_OBSERVATION_WITHOUT_KIND",
      "Custom observation requires customKind.",
    );
  }

  if (
    value.kind !== "custom"
    && value.customKind !== undefined
  ) {
    throw observationError(
      "NONCUSTOM_OBSERVATION_WITH_CUSTOM_KIND",
      "Only custom observations may declare customKind.",
    );
  }

  validateSubject(
    value.subject,
  );

  validateRequiredString(
    value.key,
    "observation.key",
  );

  if (
    !isObservationValue(
      value.value,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_VALUE",
      "Observation value must be portable.",
    );
  }

  validateRequiredString(
    value.description,
    "observation.description",
  );

  validateSource(
    value.source,
  );

  validateTimestamp(
    value.observedAt,
    "observation.observedAt",
  );

  validateStringCollection(
    value.tags,
    "observation.tags",
  );

  validateStringCollection(
    value.evidenceIds,
    "observation.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "observation.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "observation.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "observation.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.createdAt,
    "observation.createdAt",
  );

  validateTimestamp(
    value.updatedAt,
    "observation.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.createdAt,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_TIME",
      "Observation updatedAt cannot precede createdAt.",
    );
  }
}


/**
 * Non-throwing observation guard.
 */
export function isObservationRecord(
  value:
    unknown,
): value is ObservationRecord {
  try {
    assertObservationRecord(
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
export function isObservationKind(
  value:
    unknown,
): value is ObservationKind {
  return includesString(
    OBSERVATION_KINDS,
    value,
  );
}


export function isObservationSourceKind(
  value:
    unknown,
): value is ObservationSourceKind {
  return includesString(
    OBSERVATION_SOURCE_KINDS,
    value,
  );
}


export function isObservationRepositoryOperation(
  value:
    unknown,
): value is ObservationRepositoryOperation {
  return includesString(
    OBSERVATION_REPOSITORY_OPERATIONS,
    value,
  );
}


export function isObservationRepositoryOutcome(
  value:
    unknown,
): value is ObservationRepositoryOutcome {
  return includesString(
    OBSERVATION_REPOSITORY_OUTCOMES,
    value,
  );
}


export function isObservationQueryOrder(
  value:
    unknown,
): value is ObservationQueryOrder {
  return includesString(
    OBSERVATION_QUERY_ORDERS,
    value,
  );
}


/**
 * Materialize one immutable observation.
 */
function materializeObservation(
  input:
    {
      readonly id:
        ObservationId;

      readonly input:
        CreateObservationInput;

      readonly attribution:
        ReasoningAttribution;

      readonly createdAt:
        string;

      readonly updatedAt:
        string;
    },
): ObservationRecord {
  const observation:
    ObservationRecord = {
      id:
        input.id,

      type:
        OBSERVATION_RECORD_TYPE,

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

      key:
        input.input.key,

      value:
        cloneObservationValue(
          input.input.value,
        ),

      description:
        input.input.description,

      source:
        deepFreeze({
          ...input.input.source,
        }),

      observedAt:
        input.input.observedAt,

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

  assertObservationRecord(
    observation,
  );

  return deepFreeze(
    observation,
  );
}


/**
 * Compare in-memory query order.
 */
function compareObservations(
  left:
    ObservationRecord,

  right:
    ObservationRecord,

  order:
    ObservationQueryOrder,
): number {
  const field =
    order.startsWith(
      "observed-",
    )
      ? "observedAt"
      : order.startsWith(
          "created-",
        )
        ? "createdAt"
        : "updatedAt";

  const direction =
    order.endsWith(
      "-ascending",
    )
      ? 1
      : -1;

  const leftTime =
    Date.parse(
      left[field],
    );

  const rightTime =
    Date.parse(
      right[field],
    );

  if (
    leftTime !== rightTime
  ) {
    return (
      leftTime - rightTime
    ) * direction;
  }

  return left.id.localeCompare(
    right.id,
  ) * direction;
}


/**
 * In-memory query matching.
 *
 * Matching is lexical/structural only.
 */
function observationMatchesQuery(
  observation:
    ObservationRecord,

  query:
    ObservationQuery,
): boolean {
  if (
    query.subjectId !== undefined
    && observation.subject.id
      !== query.subjectId
  ) {
    return false;
  }

  if (
    query.kinds !== undefined
    && query.kinds.length > 0
    && !query.kinds.includes(
      observation.kind,
    )
  ) {
    return false;
  }

  if (
    query.keys !== undefined
    && query.keys.length > 0
    && !query.keys.includes(
      observation.key,
    )
  ) {
    return false;
  }

  if (
    query.sourceKinds !== undefined
    && query.sourceKinds.length > 0
    && !query.sourceKinds.includes(
      observation.source.kind,
    )
  ) {
    return false;
  }

  if (
    query.observedFrom !== undefined
    && Date.parse(
      observation.observedAt,
    ) < Date.parse(
      query.observedFrom,
    )
  ) {
    return false;
  }

  if (
    query.observedUntil !== undefined
    && Date.parse(
      observation.observedAt,
    ) >= Date.parse(
      query.observedUntil,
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
          observation.tags.includes(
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
 * Validate creation input.
 */
function validateCreateInput(
  value:
    unknown,
): asserts value is CreateObservationInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_INPUT",
      "Observation input must be an ordinary object.",
    );
  }

  if (
    !isObservationKind(
      value.kind,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_KIND",
      "Observation input has an unsupported kind.",
    );
  }

  if (
    value.customKind !== undefined
  ) {
    validateStructuralName(
      value.customKind,
      "observationInput.customKind",
    );
  }

  if (
    value.kind === "custom"
    && value.customKind === undefined
  ) {
    throw observationError(
      "CUSTOM_OBSERVATION_WITHOUT_KIND",
      "Custom observation requires customKind.",
    );
  }

  if (
    value.kind !== "custom"
    && value.customKind !== undefined
  ) {
    throw observationError(
      "NONCUSTOM_OBSERVATION_WITH_CUSTOM_KIND",
      "Only custom observations may declare customKind.",
    );
  }

  validateSubject(
    value.subject,
  );

  validateRequiredString(
    value.key,
    "observationInput.key",
  );

  if (
    !isObservationValue(
      value.value,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_VALUE",
      "Observation value must be portable.",
    );
  }

  validateRequiredString(
    value.description,
    "observationInput.description",
  );

  validateSource(
    value.source,
  );

  validateTimestamp(
    value.observedAt,
    "observationInput.observedAt",
  );

  validateStringCollection(
    value.tags
    ?? [],
    "observationInput.tags",
  );

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "observationInput.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "observationInput.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "observationInput.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "observationInput.conflicts",
  );
}


/**
 * Validate replacement input.
 */
function validateReplaceInput(
  value:
    unknown,
): asserts value is ReplaceObservationInput {
  validateCreateInput(
    value,
  );

if (
  !("id" in value)
  || !("expectedVersion" in value)
) {
  throw observationError(
    "INVALID_OBSERVATION_INPUT",
    "Replacement requires an id and expectedVersion.",
  );
}

validateRequiredString(
  value.id,
  "replaceObservationInput.id",
);

validateRequiredString(
  value.expectedVersion,
  "replaceObservationInput.expectedVersion",
);
}

/**
 * Validate query.
 */
function validateQuery(
  value:
    unknown,
): asserts value is ObservationQuery {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_QUERY",
      "Observation query must be an ordinary object.",
    );
  }

  if (
    value.subjectId !== undefined
  ) {
    validateRequiredString(
      value.subjectId,
      "observationQuery.subjectId",
    );
  }

  if (
    value.kinds !== undefined
  ) {
    if (
      !Array.isArray(
        value.kinds,
      )
      || value.kinds.some(
        kind =>
          !isObservationKind(
            kind,
          ),
      )
    ) {
      throw observationError(
        "INVALID_OBSERVATION_QUERY",
        "Observation query contains an unsupported kind.",
      );
    }

    assertUniqueStrings(
      value.kinds,
      "observationQuery.kinds",
    );
  }

  if (
    value.sourceKinds !== undefined
  ) {
    if (
      !Array.isArray(
        value.sourceKinds,
      )
      || value.sourceKinds.some(
        kind =>
          !isObservationSourceKind(
            kind,
          ),
      )
    ) {
      throw observationError(
        "INVALID_OBSERVATION_QUERY",
        "Observation query contains an unsupported source kind.",
      );
    }

    assertUniqueStrings(
      value.sourceKinds,
      "observationQuery.sourceKinds",
    );
  }

  validateStringCollection(
    value.keys
    ?? [],
    "observationQuery.keys",
  );

  validateStringCollection(
    value.tags
    ?? [],
    "observationQuery.tags",
  );

  if (
    value.requireAllTags !== undefined
    && typeof value.requireAllTags
      !== "boolean"
  ) {
    throw observationError(
      "INVALID_OBSERVATION_QUERY",
      "Observation query requireAllTags must be boolean.",
    );
  }

  if (
    value.observedFrom !== undefined
  ) {
    validateTimestamp(
      value.observedFrom,
      "observationQuery.observedFrom",
    );
  }

  if (
    value.observedUntil !== undefined
  ) {
    validateTimestamp(
      value.observedUntil,
      "observationQuery.observedUntil",
    );
  }

  if (
    value.observedFrom !== undefined
    && value.observedUntil
      !== undefined
    && Date.parse(
      value.observedUntil,
    ) <= Date.parse(
      value.observedFrom,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_QUERY_TIME_RANGE",
      "observedUntil must follow observedFrom.",
    );
  }

  if (
    !isObservationQueryOrder(
      value.order,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_QUERY_ORDER",
      "Observation query has an unsupported order.",
    );
  }

  validatePositiveInteger(
    value.limit,
    "observationQuery.limit",
  );

  if (
    value.continuationToken
    !== undefined
  ) {
    validateRequiredString(
      value.continuationToken,
      "observationQuery.continuationToken",
    );
  }
}


/**
 * Subject validation.
 */
function validateSubject(
  value:
    unknown,
): asserts value is ObservationSubject {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_SUBJECT",
      "Observation subject must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "observationSubject.id",
  );

  if (
    value.kind !== "user"
    && value.kind !== "person"
    && value.kind !== "agent"
    && value.kind !== "system"
    && value.kind !== "project"
    && value.kind !== "artifact"
    && value.kind !== "event"
    && value.kind !== "concept"
    && value.kind !== "external"
    && value.kind !== "custom"
  ) {
    throw observationError(
      "INVALID_OBSERVATION_SUBJECT_KIND",
      "Observation subject has an unsupported kind.",
    );
  }

  if (
    value.customKind !== undefined
  ) {
    validateStructuralName(
      value.customKind,
      "observationSubject.customKind",
    );
  }

  if (
    value.kind === "custom"
    && value.customKind === undefined
  ) {
    throw observationError(
      "CUSTOM_OBSERVATION_SUBJECT_WITHOUT_KIND",
      "Custom observation subject requires customKind.",
    );
  }

  if (
    value.kind !== "custom"
    && value.customKind !== undefined
  ) {
    throw observationError(
      "NONCUSTOM_OBSERVATION_SUBJECT_WITH_CUSTOM_KIND",
      "Only custom observation subjects may declare customKind.",
    );
  }

  if (
    value.label !== undefined
  ) {
    validateRequiredString(
      value.label,
      "observationSubject.label",
    );
  }
}


/**
 * Source validation.
 */
function validateSource(
  value:
    unknown,
): asserts value is ObservationSource {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isObservationSourceKind(
      value.kind,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_SOURCE",
      "Observation source is invalid.",
    );
  }

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "observationSource.id",
        value.id,
      ],
      [
        "observationSource.providerReference",
        value.providerReference,
      ],
      [
        "observationSource.operationReference",
        value.operationReference,
      ],
    ]  as const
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
}

/**
 * Validate adapter results.
 */
function validateReadResult(
  value:
    unknown,
): asserts value is ObservationAdapterReadResult {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.status !== "success"
      && value.status
        !== "not-found"
      && value.status
        !== "rejected"
      && value.status
        !== "failed"
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_ADAPTER_RESULT",
      "Observation adapter returned an invalid read result.",
    );
  }

  if (
    value.status === "success"
  ) {
    validateStoredObservation(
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
): asserts value is ObservationAdapterWriteResult {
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
    throw observationError(
      "INVALID_OBSERVATION_ADAPTER_RESULT",
      "Observation adapter returned an invalid write result.",
    );
  }

  if (
    value.status === "success"
  ) {
    validateStoredObservation(
      value.record,
    );
  }

  if (
    value.status === "conflict"
    && value.currentVersion
      !== undefined
  ) {
    validateRequiredString(
      value.currentVersion,
      "observationAdapter.currentVersion",
    );
  }

  validateFailureDiagnostics(
    value,
  );
}


function validateDeleteResult(
  value:
    unknown,
): asserts value is ObservationAdapterDeleteResult {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.status !== "success"
      && value.status
        !== "not-found"
      && value.status
        !== "conflict"
      && value.status
        !== "rejected"
      && value.status
        !== "failed"
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_ADAPTER_RESULT",
      "Observation adapter returned an invalid delete result.",
    );
  }

  if (
    value.status === "success"
  ) {
    validateRequiredString(
      value.deletedVersion,
      "observationAdapter.deletedVersion",
    );
  }

  validateFailureDiagnostics(
    value,
  );
}


function validateQueryResult(
  value:
    unknown,
): asserts value is ObservationAdapterQueryResult {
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
    throw observationError(
      "INVALID_OBSERVATION_ADAPTER_RESULT",
      "Observation adapter returned an invalid query result.",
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
      throw observationError(
        "INVALID_OBSERVATION_ADAPTER_RESULT",
        "Observation query result records must be an array.",
      );
    }

    for (
      const record
      of value.records
    ) {
      validateStoredObservation(
        record,
      );
    }

    if (
      value.continuationToken
      !== undefined
    ) {
      validateRequiredString(
        value.continuationToken,
        "observationAdapter.continuationToken",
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
      throw observationError(
        "INVALID_OBSERVATION_ADAPTER_RESULT",
        "Rejected or failed adapter result requires diagnostics.",
      );
    }
  }
}


function validateStoredObservation(
  value:
    unknown,
): asserts value is StoredObservation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_STORED_OBSERVATION",
      "Stored observation must be an ordinary object.",
    );
  }

  assertObservationRecord(
    value.observation,
  );

  validateRequiredString(
    value.version,
    "storedObservation.version",
  );

  validateTimestamp(
    value.storedAt,
    "storedObservation.storedAt",
  );
}


/**
 * Write result bridge.
 */
function successfulWriteResult(
  input:
    {
      readonly repositoryId:
        ObservationRepositoryId;

      readonly operation:
        "create"
        | "replace";

      readonly outcome:
        "created"
        | "replaced";

      readonly expectedObservationId:
        ObservationId;

      readonly result:
        Extract<
          ObservationAdapterWriteResult,
          {
            readonly status:
              "success";
          }
        >;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        ObservationRepositoryRuntime;
    },
): ObservationRepositoryResult {
  if (
    input.result.record
      .observation.id
    !== input.expectedObservationId
  ) {
    return failedResult({
      repositoryId:
        input.repositoryId,
      operation:
        input.operation,
      observationId:
        input.expectedObservationId,
      diagnostics: [
        errorDiagnostic(
          "written-observation-id-mismatch",
          "Adapter returned another observation identity.",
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
    observationId:
      input.expectedObservationId,
    observation:
      input.result.record
        .observation,
    version:
      input.result.record
        .version,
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


/**
 * Result builders.
 */
function finalizeResult(
  input:
    {
      readonly repositoryId:
        ObservationRepositoryId;

      readonly operation:
        ObservationRepositoryOperation;

      readonly outcome:
        ObservationRepositoryOutcome;

      readonly observationId?:
        ObservationId;

      readonly observation?:
        ObservationRecord;

      readonly version?:
        ObservationRepositoryVersion;

      readonly currentVersion?:
        ObservationRepositoryVersion;

      readonly deletedVersion?:
        ObservationRepositoryVersion;

      readonly observations?:
        readonly StoredObservation[];

      readonly continuationToken?:
        string;

      readonly diagnostics:
        readonly ObservationRepositoryDiagnostic[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        ObservationRepositoryRuntime;
    },
): ObservationRepositoryResult {
  const completedAt =
    input.runtime.now();

  validateTimestamp(
    completedAt,
    "observationRepositoryResult.completedAt",
  );

  return deepFreeze({
    type:
      OBSERVATION_REPOSITORY_RESULT_TYPE,

    repositoryId:
      input.repositoryId,

    operation:
      input.operation,

    outcome:
      input.outcome,

    ...(input.observationId
      !== undefined
      ? {
          observationId:
            input.observationId,
        }
      : {}),

    ...(input.observation
      !== undefined
      ? {
          observation:
            input.observation,
        }
      : {}),

    ...(input.version
      !== undefined
      ? {
          version:
            input.version,
        }
      : {}),

    ...(input.currentVersion
      !== undefined
      ? {
          currentVersion:
            input.currentVersion,
        }
      : {}),

    ...(input.deletedVersion
      !== undefined
      ? {
          deletedVersion:
            input.deletedVersion,
        }
      : {}),

    ...(input.observations
      !== undefined
      ? {
          observations:
            input.observations,
        }
      : {}),

    ...(input.continuationToken
      !== undefined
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
        ObservationRepositoryId;

      readonly operation:
        ObservationRepositoryOperation;

      readonly observationId?:
        ObservationId;

      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly ObservationRepositoryDiagnostic[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        ObservationRepositoryRuntime;
    },
): ObservationRepositoryResult {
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
        ObservationRepositoryId;

      readonly operation:
        ObservationRepositoryOperation;

      readonly observationId?:
        ObservationId;

      readonly diagnostics:
        readonly ObservationRepositoryDiagnostic[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        ObservationRepositoryRuntime;
    },
): ObservationRepositoryResult {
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
        ObservationRepositoryId;

      readonly operation:
        ObservationRepositoryOperation;

      readonly observationId?:
        ObservationId;

      readonly error:
        unknown;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        ObservationRepositoryRuntime;
    },
): ObservationRepositoryResult {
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
 * Repository construction validation.
 */
function validateRepositoryOptions(
  value:
    unknown,
): asserts value is CreateObservationRepositoryOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_REPOSITORY_OPTIONS",
      "Observation repository options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "observationRepository.id",
    );
  }

  validateAdapter(
    value.adapter,
  );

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


function validateAdapter(
  value:
    unknown,
): asserts value is ObservationRepositoryAdapter {
  if (
    !isOrdinaryRecord(
      value,
    )
    || typeof value.get
      !== "function"
    || typeof value.create
      !== "function"
    || typeof value.replace
      !== "function"
    || typeof value.delete
      !== "function"
    || typeof value.query
      !== "function"
  ) {
    throw observationError(
      "INVALID_OBSERVATION_ADAPTER",
      "Observation repository adapter is invalid.",
    );
  }
}


/**
 * Diagnostics.
 */
function validateDiagnostics(
  value:
    unknown,
): asserts value is readonly ObservationRepositoryDiagnostic[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_DIAGNOSTICS",
      "Observation diagnostics must be an array.",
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
      throw observationError(
        "INVALID_OBSERVATION_DIAGNOSTIC",
        "Observation diagnostic must be an ordinary object.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "observationDiagnostic.code",
    );

    if (
      !includesString(
        OBSERVATION_REPOSITORY_DIAGNOSTIC_SEVERITIES,
        diagnostic.severity,
      )
    ) {
      throw observationError(
        "INVALID_OBSERVATION_DIAGNOSTIC",
        "Observation diagnostic has unsupported severity.",
      );
    }

    validateRequiredString(
      diagnostic.message,
      "observationDiagnostic.message",
    );
  }
}


function errorDiagnostic(
  code:
    string,

  message:
    string,
): ObservationRepositoryDiagnostic {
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
): ObservationRepositoryDiagnostic {
  if (
    error instanceof Error
  ) {
    return errorDiagnostic(
      normalizeDiagnosticCode(
        error.name,
      ),
      error.message.trim().length > 0
        ? error.message
        : "Observation repository operation failed.",
    );
  }

  return errorDiagnostic(
    "observation-repository-operation-failed",
    typeof error === "string"
    && error.trim().length > 0
      ? error
      : "Observation repository operation failed with a non-Error value.",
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
    : "observation-repository-error";
}


/**
 * Portable value handling.
 */
function isObservationValue(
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
      isObservationValue,
    );
  }

  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    return false;
  }

  return Object.values(
    value,
  ).every(
    isObservationValue,
  );
}


function cloneObservationValue(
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
        cloneObservationValue,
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
          cloneObservationValue(
            item,
          ),
        ],
      ),
    ),
  );
}


/**
 * In-memory continuation handling.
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
    throw observationError(
      "INVALID_OBSERVATION_CONTINUATION_TOKEN",
      "Observation continuation token is invalid.",
    );
  }

  const value =
    Number(
      match[1],
    );

  if (
    !Number.isSafeInteger(
      value,
    )
    || value < 0
  ) {
    throw observationError(
      "INVALID_OBSERVATION_CONTINUATION_TOKEN",
      "Observation continuation token is out of range.",
    );
  }

  return value;
}


function cloneStoredObservation(
  value:
    StoredObservation,
): StoredObservation {
  return deepFreeze({
    observation:
      value.observation,

    version:
      value.version,

    storedAt:
      value.storedAt,
  });
}


/**
 * Error vocabulary.
 */
export type ObservationRepositoryErrorCode =
  | "INVALID_OBSERVATION_REPOSITORY_OPTIONS"
  | "INVALID_OBSERVATION_ADAPTER"
  | "INVALID_OBSERVATION_ADAPTER_RESULT"
  | "INVALID_OBSERVATION_INPUT"
  | "INVALID_OBSERVATION_RECORD"
  | "INVALID_OBSERVATION_RECORD_TYPE"
  | "INVALID_OBSERVATION_KIND"
  | "CUSTOM_OBSERVATION_WITHOUT_KIND"
  | "NONCUSTOM_OBSERVATION_WITH_CUSTOM_KIND"
  | "INVALID_OBSERVATION_SUBJECT"
  | "INVALID_OBSERVATION_SUBJECT_KIND"
  | "CUSTOM_OBSERVATION_SUBJECT_WITHOUT_KIND"
  | "NONCUSTOM_OBSERVATION_SUBJECT_WITH_CUSTOM_KIND"
  | "INVALID_OBSERVATION_SOURCE"
  | "INVALID_OBSERVATION_VALUE"
  | "INVALID_OBSERVATION_QUERY"
  | "INVALID_OBSERVATION_QUERY_ORDER"
  | "INVALID_OBSERVATION_QUERY_TIME_RANGE"
  | "INVALID_OBSERVATION_CONTINUATION_TOKEN"
  | "INVALID_OBSERVATION_TIME"
  | "INVALID_STORED_OBSERVATION"
  | "INVALID_OBSERVATION_DIAGNOSTICS"
  | "INVALID_OBSERVATION_DIAGNOSTIC"
  | "INVALID_OBSERVATION_ATTRIBUTION"
  | "INVALID_OBSERVATION_RUNTIME"
  | "INVALID_OBSERVATION_TIMESTAMP"
  | "INVALID_OBSERVATION_NUMBER"
  | "INVALID_OBSERVATION_FIELD"
  | "DUPLICATE_OBSERVATION_VALUE";


export interface ObservationRepositoryErrorOptions {
  readonly code:
    ObservationRepositoryErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


export class ObservationRepositoryError
  extends Error {

  readonly code:
    ObservationRepositoryErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      ObservationRepositoryErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ObservationRepositoryError";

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


function observationError(
  code:
    ObservationRepositoryErrorCode,

  message:
    string,

  path?:
    string,
): ObservationRepositoryError {
  return new ObservationRepositoryError({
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
  ObservationRepositoryRuntime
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
      && typeof value.createVersion
        !== "function"
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_RUNTIME",
      "Observation repository runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      ObservationRepositoryRuntime
    >
    | undefined,
): ObservationRepositoryRuntime {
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
    ObservationRepositoryRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "observationRepository.runtime.createId",
  );

  return id;
}


function createRuntimeVersion(
  runtime:
    ObservationRepositoryRuntime,

  prior:
    ObservationRepositoryVersion
    | undefined,
): ObservationRepositoryVersion {
  const version =
    runtime.createVersion(
      prior,
    );

  validateRequiredString(
    version,
    "observationRepository.runtime.createVersion",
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
    throw observationError(
      "INVALID_OBSERVATION_ATTRIBUTION",
      "Observation attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "observationAttribution.observerContextId",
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
        "observationAttribution",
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
 * Shared helpers.
 */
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
    throw observationError(
      "INVALID_OBSERVATION_FIELD",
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
    throw observationError(
      "INVALID_OBSERVATION_FIELD",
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
    throw observationError(
      "INVALID_OBSERVATION_FIELD",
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
    throw observationError(
      "INVALID_OBSERVATION_TIMESTAMP",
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
    throw observationError(
      "INVALID_OBSERVATION_NUMBER",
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
      throw observationError(
        "DUPLICATE_OBSERVATION_VALUE",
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
