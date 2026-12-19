/**
 * NIMMS / Persistence
 * Canonical state repository boundary.
 *
 * A StateRepository persists explicit attributed state records through
 * an injected storage adapter.
 *
 * It preserves:
 *
 *   - stable state identity;
 *   - explicit subject and scope;
 *   - portable state values;
 *   - lifecycle and validity boundaries;
 *   - observation and predecessor references;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - optimistic-concurrency versions;
 *   - immutable repository results;
 *   - bounded structural queries;
 *   - attribution and timestamps.
 *
 * It does NOT:
 *
 *   - derive state from observations;
 *   - infer transitions;
 *   - select one state as globally authoritative;
 *   - infer that the newest state is correct;
 *   - close overlapping states automatically;
 *   - resolve conflicting states;
 *   - validate referenced records against another repository;
 *   - authorize access;
 *   - guarantee durable replication;
 *   - guarantee secure deletion;
 *   - depend on one storage technology;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   state recorded        != state proven
 *   current in repository != current in world
 *   newer state           != more accurate state
 *   replacement           != transition
 *   predecessor reference != causal proof
 *   overlapping states    != automatic corruption
 *   inactive              != false
 *   expired               != erased
 *   stored                != verified
 *   deleted               != securely destroyed
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";

import type {
  ObservationId,
  ObservationValue,
} from "./observation-repository";


/**
 * Structural discriminators.
 */
export const STATE_RECORD_TYPE =
  "nimms-state-record" as const;


export const STATE_REPOSITORY_RESULT_TYPE =
  "nimms-state-repository-result" as const;


/**
 * Stable identities.
 */
export type StateId =
  string;


export type StateRepositoryId =
  string;


export type StateRepositoryVersion =
  string;


/**
 * State lifecycle.
 */
export const STATE_STATUSES =
  Object.freeze([
    "active",
    "inactive",
    "superseded",
    "retired",
    "historical",
    "unknown",
  ] as const);


export type StateStatus =
  typeof STATE_STATUSES[number];


/**
 * State kinds.
 *
 * These values classify the recorded state. They do not prove that the
 * represented condition exists externally.
 */
export const STATE_KINDS =
  Object.freeze([
    "observed",
    "declared",
    "derived",
    "evaluated",
    "operational",
    "configuration",
    "availability",
    "lifecycle",
    "custom",
    "unknown",
  ] as const);


export type StateKind =
  typeof STATE_KINDS[number];


/**
 * State subject kinds.
 */
export const STATE_SUBJECT_KINDS =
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


export type StateSubjectKind =
  typeof STATE_SUBJECT_KINDS[number];


/**
 * Explicit attributed subject.
 */
export interface StateSubject {
  readonly id:
    string;

  readonly kind:
    StateSubjectKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly label?:
    string;
}


/**
 * Canonical persisted state.
 */
export interface StateRecord {
  readonly id:
    StateId;

  readonly type:
    typeof STATE_RECORD_TYPE;

  readonly status:
    StateStatus;

  readonly kind:
    StateKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly subject:
    StateSubject;

  /**
   * Explicit namespace or boundary within which the key is interpreted.
   */
  readonly scope:
    string;

  readonly key:
    string;

  readonly value:
    ObservationValue;

  readonly description:
    string;

  readonly rationale:
    string;

  /**
   * Optional state records explicitly identified as preceding this one.
   *
   * A predecessor reference preserves lineage but does not prove that a
   * causal transition occurred.
   */
  readonly predecessorStateIds:
    readonly StateId[];

  /**
   * Observations explicitly used to support or contextualize this state.
   *
   * The repository does not validate or interpret these observations.
   */
  readonly observationIds:
    readonly ObservationId[];

  /**
   * Beginning of the state validity interval.
   *
   * This is attributed data and not necessarily trusted-clock time.
   */
  readonly validFrom:
    string;

  /**
   * Exclusive end of the state validity interval.
   */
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
 * State creation input.
 */
export interface CreateStateInput {
  readonly status?:
    StateStatus;

  readonly kind:
    StateKind;

  readonly customKind?:
    string;

  readonly subject:
    StateSubject;

  readonly scope:
    string;

  readonly key:
    string;

  readonly value:
    ObservationValue;

  readonly description:
    string;

  readonly rationale:
    string;

  readonly predecessorStateIds?:
    readonly StateId[];

  readonly observationIds?:
    readonly ObservationId[];

  readonly validFrom:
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
 * Complete state replacement.
 *
 * Replacement preserves record identity but is not itself interpreted as
 * a semantic state transition.
 */
export interface ReplaceStateInput
  extends CreateStateInput {

  readonly id:
    StateId;

  readonly expectedVersion:
    StateRepositoryVersion;
}


/**
 * Stored state envelope.
 */
export interface StoredState {
  readonly state:
    StateRecord;

  readonly version:
    StateRepositoryVersion;

  readonly storedAt:
    string;
}


/**
 * Repository operations and outcomes.
 */
export const STATE_REPOSITORY_OPERATIONS =
  Object.freeze([
    "get",
    "create",
    "replace",
    "delete",
    "query",
  ] as const);


export type StateRepositoryOperation =
  typeof STATE_REPOSITORY_OPERATIONS[number];


export const STATE_REPOSITORY_OUTCOMES =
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


export type StateRepositoryOutcome =
  typeof STATE_REPOSITORY_OUTCOMES[number];


/**
 * Query ordering.
 */
export const STATE_QUERY_ORDERS =
  Object.freeze([
    "valid-from-ascending",
    "valid-from-descending",
    "created-ascending",
    "created-descending",
    "updated-ascending",
    "updated-descending",
  ] as const);


export type StateQueryOrder =
  typeof STATE_QUERY_ORDERS[number];


/**
 * Bounded structural query.
 */
export interface StateQuery {
  readonly subjectIds?:
    readonly string[];

  readonly subjectKinds?:
    readonly StateSubjectKind[];

  readonly scopes?:
    readonly string[];

  readonly keys?:
    readonly string[];

  readonly kinds?:
    readonly StateKind[];

  readonly statuses?:
    readonly StateStatus[];

  readonly predecessorStateId?:
    StateId;

  readonly observationId?:
    ObservationId;

  readonly tags?:
    readonly string[];

  readonly requireAllTags?:
    boolean;

  /**
   * Select states whose declared validity interval contains this time.
   */
  readonly activeAt?:
    string;

  readonly order:
    StateQueryOrder;

  readonly limit:
    number;

  readonly continuationToken?:
    string;
}


/**
 * Diagnostics.
 */
export const STATE_REPOSITORY_DIAGNOSTIC_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
  ] as const);


export type StateRepositoryDiagnosticSeverity =
  typeof STATE_REPOSITORY_DIAGNOSTIC_SEVERITIES[number];


export interface StateRepositoryDiagnostic {
  readonly code:
    string;

  readonly severity:
    StateRepositoryDiagnosticSeverity;

  readonly message:
    string;
}


/**
 * Canonical operation result.
 */
export interface StateRepositoryResult {
  readonly type:
    typeof STATE_REPOSITORY_RESULT_TYPE;

  readonly repositoryId:
    StateRepositoryId;

  readonly operation:
    StateRepositoryOperation;

  readonly outcome:
    StateRepositoryOutcome;

  readonly stateId?:
    StateId;

  readonly state?:
    StateRecord;

  readonly version?:
    StateRepositoryVersion;

  readonly currentVersion?:
    StateRepositoryVersion;

  readonly deletedVersion?:
    StateRepositoryVersion;

  readonly states?:
    readonly StoredState[];

  readonly continuationToken?:
    string;

  readonly diagnostics:
    readonly StateRepositoryDiagnostic[];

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
export type StateAdapterReadResult =
  | {
      readonly status:
        "success";

      readonly record:
        StoredState;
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
        readonly StateRepositoryDiagnostic[];
    };


export type StateAdapterWriteResult =
  | {
      readonly status:
        "success";

      readonly record:
        StoredState;
    }
  | {
      readonly status:
        "conflict";

      readonly currentVersion?:
        StateRepositoryVersion;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly StateRepositoryDiagnostic[];
    };


export type StateAdapterDeleteResult =
  | {
      readonly status:
        "success";

      readonly deletedVersion:
        StateRepositoryVersion;
    }
  | {
      readonly status:
        "not-found";
    }
  | {
      readonly status:
        "conflict";

      readonly currentVersion?:
        StateRepositoryVersion;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly StateRepositoryDiagnostic[];
    };


export type StateAdapterQueryResult =
  | {
      readonly status:
        "success";

      readonly records:
        readonly StoredState[];

      readonly continuationToken?:
        string;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly StateRepositoryDiagnostic[];
    };


/**
 * Storage-neutral adapter boundary.
 */
export interface StateRepositoryAdapter {
  get(
    stateId:
      StateId,
  ):
    | StateAdapterReadResult
    | Promise<
        StateAdapterReadResult
      >;

  create(
    record:
      StoredState,
  ):
    | StateAdapterWriteResult
    | Promise<
        StateAdapterWriteResult
      >;

  replace(
    input:
      {
        readonly record:
          StoredState;

        readonly expectedVersion:
          StateRepositoryVersion;
      },
  ):
    | StateAdapterWriteResult
    | Promise<
        StateAdapterWriteResult
      >;

  delete(
    input:
      {
        readonly stateId:
          StateId;

        readonly expectedVersion?:
          StateRepositoryVersion;
      },
  ):
    | StateAdapterDeleteResult
    | Promise<
        StateAdapterDeleteResult
      >;

  query(
    query:
      StateQuery,
  ):
    | StateAdapterQueryResult
    | Promise<
        StateAdapterQueryResult
      >;
}


/**
 * Runtime.
 */
export interface StateRepositoryRuntime {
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
        StateRepositoryVersion
        | undefined,
    ) => StateRepositoryVersion;
}


/**
 * Repository construction.
 */
export interface CreateStateRepositoryOptions {
  readonly id?:
    StateRepositoryId;

  readonly adapter:
    StateRepositoryAdapter;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      StateRepositoryRuntime
    >;
}


/**
 * Public boundary.
 */
export interface StateRepository {
  readonly id:
    StateRepositoryId;

  get(
    stateId:
      StateId,
  ): Promise<
    StateRepositoryResult
  >;

  create(
    input:
      CreateStateInput,
  ): Promise<
    StateRepositoryResult
  >;

  replace(
    input:
      ReplaceStateInput,
  ): Promise<
    StateRepositoryResult
  >;

  delete(
    stateId:
      StateId,

    expectedVersion?:
      StateRepositoryVersion,
  ): Promise<
    StateRepositoryResult
  >;

  query(
    query:
      StateQuery,
  ): Promise<
    StateRepositoryResult
  >;
}


/**
 * Create the canonical state repository.
 */
export function createStateRepository(
  options:
    CreateStateRepositoryOptions,
): StateRepository {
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
      "state_repository",
    );

  const adapter =
    options.adapter;

  let repository:
    StateRepository;

  repository = Object.freeze({
    id:
      repositoryId,

    async get(
      stateId:
        StateId,
    ): Promise<
      StateRepositoryResult
    > {
      validateRequiredString(
        stateId,
        "stateId",
      );

      try {
        const result =
          await adapter.get(
            stateId,
          );

        validateReadResult(
          result,
        );

        if (
          result.status === "success"
        ) {
          if (
            result.record.state.id
            !== stateId
          ) {
            return failedResult({
              repositoryId,
              operation:
                "get",
              stateId,
              diagnostics: [
                errorDiagnostic(
                  "state-id-mismatch",
                  "Adapter returned another state identity.",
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
            stateId,
            state:
              result.record.state,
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
            stateId,
            diagnostics:
              Object.freeze([]),
            unknowns: [
              `State ${stateId} was not found.`,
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
          stateId,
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
          stateId,
          error,
          attribution,
          runtime,
        });
      }
    },

    async create(
      input:
        CreateStateInput,
    ): Promise<
      StateRepositoryResult
    > {
      validateCreateInput(
        input,
      );

      const now =
        runtime.now();

      validateTimestamp(
        now,
        "state.createdAt",
      );

      const stateId =
        createRuntimeId(
          runtime,
          "state",
        );

      const state =
        materializeState({
          id:
            stateId,
          input,
          attribution,
          createdAt:
            now,
          updatedAt:
            now,
        });

      const record:
        StoredState =
        deepFreeze({
          state,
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
            expectedStateId:
              stateId,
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
            stateId,
            ...(result.currentVersion !== undefined
              ? { currentVersion: result.currentVersion }
              : {}),
            message:
              "State creation encountered a repository conflict.",
            attribution,
            runtime,
          });
        }

        return adapterFailureResult({
          repositoryId,
          operation:
            "create",
          stateId,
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
          stateId,
          error,
          attribution,
          runtime,
        });
      }
    },

    async replace(
      input:
        ReplaceStateInput,
    ): Promise<
      StateRepositoryResult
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
        || current.state === undefined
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
          stateId:
            input.id,
          currentVersion:
            current.version,
          message:
            "Stored state version does not match expectedVersion.",
          attribution,
          runtime,
        });
      }

      const updatedAt =
        runtime.now();

      validateTimestamp(
        updatedAt,
        "state.updatedAt",
      );

      const state =
        materializeState({
          id:
            input.id,
          input,
          attribution,
          createdAt:
            current.state.createdAt,
          updatedAt,
        });

      const record:
        StoredState =
        deepFreeze({
          state,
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
            expectedStateId:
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
            stateId:
              input.id,
            ...(result.currentVersion !== undefined
              ? { currentVersion: result.currentVersion }
              : {}),
            message:
              "State changed before replacement completed.",
            attribution,
            runtime,
          });
        }

        return adapterFailureResult({
          repositoryId,
          operation:
            "replace",
          stateId:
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
          stateId:
            input.id,
          error,
          attribution,
          runtime,
        });
      }
    },

    async delete(
      stateId:
        StateId,

      expectedVersion?:
        StateRepositoryVersion,
    ): Promise<
      StateRepositoryResult
    > {
      validateRequiredString(
        stateId,
        "stateId",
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
            stateId,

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
            stateId,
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
            stateId,
            diagnostics:
              Object.freeze([]),
            unknowns: [
              `State ${stateId} was not found.`,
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
            stateId,
            ...(result.currentVersion !== undefined
              ? { currentVersion: result.currentVersion }
              : {}),
            message:
              "State deletion encountered an optimistic-concurrency conflict.",
            attribution,
            runtime,
          });
        }

        return adapterFailureResult({
          repositoryId,
          operation:
            "delete",
          stateId,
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
          stateId,
          error,
          attribution,
          runtime,
        });
      }
    },

    async query(
      query:
        StateQuery,
    ): Promise<
      StateRepositoryResult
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
          states:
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
export function createInMemoryStateRepositoryAdapter():
  StateRepositoryAdapter {

  const records =
    new Map<
      StateId,
      StoredState
    >();

  return Object.freeze({
    get(
      stateId:
        StateId,
    ): StateAdapterReadResult {
      const record =
        records.get(
          stateId,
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
              cloneStoredState(
                record,
              ),
          };
    },

    create(
      record:
        StoredState,
    ): StateAdapterWriteResult {
      validateStoredState(
        record,
      );

      const current =
        records.get(
          record.state.id,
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
        record.state.id,
        cloneStoredState(
          record,
        ),
      );

      return {
        status:
          "success",
        record:
          cloneStoredState(
            record,
          ),
      };
    },

    replace(
      input:
        {
          readonly record:
            StoredState;

          readonly expectedVersion:
            StateRepositoryVersion;
        },
    ): StateAdapterWriteResult {
      validateStoredState(
        input.record,
      );

      const current =
        records.get(
          input.record.state.id,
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
        input.record.state.id,
        cloneStoredState(
          input.record,
        ),
      );

      return {
        status:
          "success",
        record:
          cloneStoredState(
            input.record,
          ),
      };
    },

    delete(
      input:
        {
          readonly stateId:
            StateId;

          readonly expectedVersion?:
            StateRepositoryVersion;
        },
    ): StateAdapterDeleteResult {
      const current =
        records.get(
          input.stateId,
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
        input.stateId,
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
        StateQuery,
    ): StateAdapterQueryResult {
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
              stateMatchesQuery(
                record.state,
                query,
              ),
          )
          .sort(
            (
              left,
              right,
            ) =>
              compareStates(
                left.state,
                right.state,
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
              cloneStoredState,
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
 * State record validation.
 */
export function assertStateRecord(
  value:
    unknown,
): asserts value is StateRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw stateError(
      "INVALID_STATE_RECORD",
      "State record must be an ordinary object.",
    );
  }

  if (
    value.type !== STATE_RECORD_TYPE
  ) {
    throw stateError(
      "INVALID_STATE_RECORD_TYPE",
      "State record has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "state.id",
  );

  validateStateBody(
    value,
    "state",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.createdAt,
    "state.createdAt",
  );

  validateTimestamp(
    value.updatedAt,
    "state.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.createdAt,
    )
  ) {
    throw stateError(
      "INVALID_STATE_TIME",
      "State updatedAt cannot precede createdAt.",
    );
  }
}


/**
 * Non-throwing record guard.
 */
export function isStateRecord(
  value:
    unknown,
): value is StateRecord {
  try {
    assertStateRecord(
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
export function isStateStatus(
  value:
    unknown,
): value is StateStatus {
  return includesString(
    STATE_STATUSES,
    value,
  );
}


export function isStateKind(
  value:
    unknown,
): value is StateKind {
  return includesString(
    STATE_KINDS,
    value,
  );
}


export function isStateSubjectKind(
  value:
    unknown,
): value is StateSubjectKind {
  return includesString(
    STATE_SUBJECT_KINDS,
    value,
  );
}


export function isStateQueryOrder(
  value:
    unknown,
): value is StateQueryOrder {
  return includesString(
    STATE_QUERY_ORDERS,
    value,
  );
}


/**
 * Return whether a state is declared valid at one time.
 *
 * This evaluates only the stored interval. It does not establish that the
 * state was true at that time.
 */
export function isStateValidAt(
  state:
    StateRecord,

  timestamp:
    string,
): boolean {
  assertStateRecord(
    state,
  );

  validateTimestamp(
    timestamp,
    "timestamp",
  );

  const instant =
    Date.parse(
      timestamp,
    );

  return (
    instant >= Date.parse(
      state.validFrom,
    )
    && (
      state.validUntil === undefined
      || instant < Date.parse(
        state.validUntil,
      )
    )
  );
}


/**
 * Materialize one immutable state.
 */
function materializeState(
  input:
    {
      readonly id:
        StateId;

      readonly input:
        CreateStateInput;

      readonly attribution:
        ReasoningAttribution;

      readonly createdAt:
        string;

      readonly updatedAt:
        string;
    },
): StateRecord {
  const state:
    StateRecord = {
      id:
        input.id,

      type:
        STATE_RECORD_TYPE,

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

      subject:
        deepFreeze({
          ...input.input.subject,
        }),

      scope:
        input.input.scope,

      key:
        input.input.key,

      value:
        clonePortableValue(
          input.input.value,
        ),

      description:
        input.input.description,

      rationale:
        input.input.rationale,

      predecessorStateIds:
        frozenStrings(
          input.input.predecessorStateIds
          ?? [],
        ),

      observationIds:
        frozenStrings(
          input.input.observationIds
          ?? [],
        ),

      validFrom:
        input.input.validFrom,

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

  assertStateRecord(
    state,
  );

  return deepFreeze(
    state,
  );
}


/**
 * Structural in-memory query matching.
 */
function stateMatchesQuery(
  state:
    StateRecord,

  query:
    StateQuery,
): boolean {
  if (
    query.subjectIds !== undefined
    && query.subjectIds.length > 0
    && !query.subjectIds.includes(
      state.subject.id,
    )
  ) {
    return false;
  }

  if (
    query.subjectKinds !== undefined
    && query.subjectKinds.length > 0
    && !query.subjectKinds.includes(
      state.subject.kind,
    )
  ) {
    return false;
  }

  if (
    query.scopes !== undefined
    && query.scopes.length > 0
    && !query.scopes.includes(
      state.scope,
    )
  ) {
    return false;
  }

  if (
    query.keys !== undefined
    && query.keys.length > 0
    && !query.keys.includes(
      state.key,
    )
  ) {
    return false;
  }

  if (
    query.kinds !== undefined
    && query.kinds.length > 0
    && !query.kinds.includes(
      state.kind,
    )
  ) {
    return false;
  }

  if (
    query.statuses !== undefined
    && query.statuses.length > 0
    && !query.statuses.includes(
      state.status,
    )
  ) {
    return false;
  }

  if (
    query.predecessorStateId !== undefined
    && !state.predecessorStateIds.includes(
      query.predecessorStateId,
    )
  ) {
    return false;
  }

  if (
    query.observationId !== undefined
    && !state.observationIds.includes(
      query.observationId,
    )
  ) {
    return false;
  }

  if (
    query.activeAt !== undefined
    && !isStateValidAt(
      state,
      query.activeAt,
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
          state.tags.includes(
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
function compareStates(
  left:
    StateRecord,

  right:
    StateRecord,

  order:
    StateQueryOrder,
): number {
  const descending =
    order.endsWith(
      "-descending",
    );

  const leftTime =
    order.startsWith(
      "valid-from-",
    )
      ? left.validFrom
      : order.startsWith(
          "created-",
        )
        ? left.createdAt
        : left.updatedAt;

  const rightTime =
    order.startsWith(
      "valid-from-",
    )
      ? right.validFrom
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
): asserts value is CreateStateInput {
  validateStateBody(
    value,
    "stateInput",
  );
}


function validateReplaceInput(
  value:
    unknown,
): asserts value is ReplaceStateInput {
  validateStateBody(
    value,
    "replaceStateInput",
  );

  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw stateError(
      "INVALID_STATE_INPUT",
      "Replacement input must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "replaceStateInput.id",
  );

  validateRequiredString(
    value.expectedVersion,
    "replaceStateInput.expectedVersion",
  );
}


function validateStateBody(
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
    throw stateError(
      "INVALID_STATE_INPUT",
      `${path} must be an ordinary object.`,
    );
  }

  if (
    value.status !== undefined
    && !isStateStatus(
      value.status,
    )
  ) {
    throw stateError(
      "INVALID_STATE_STATUS",
      "State has an unsupported status.",
    );
  }

  if (
    !isStateKind(
      value.kind,
    )
  ) {
    throw stateError(
      "INVALID_STATE_KIND",
      "State has an unsupported kind.",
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
    throw stateError(
      "CUSTOM_STATE_WITHOUT_KIND",
      "Custom state requires customKind.",
    );
  }

  if (
    value.kind !== "custom"
    && value.customKind !== undefined
  ) {
    throw stateError(
      "NONCUSTOM_STATE_WITH_CUSTOM_KIND",
      "Only custom states may declare customKind.",
    );
  }

  validateSubject(
    value.subject,
    `${path}.subject`,
  );

  validateRequiredString(
    value.scope,
    `${path}.scope`,
  );

  validateRequiredString(
    value.key,
    `${path}.key`,
  );

  if (
    !isPortableValue(
      value.value,
    )
  ) {
    throw stateError(
      "INVALID_STATE_VALUE",
      "State value must be portable.",
    );
  }

  validateRequiredString(
    value.description,
    `${path}.description`,
  );

  validateRequiredString(
    value.rationale,
    `${path}.rationale`,
  );

  validateStringCollection(
    value.predecessorStateIds
    ?? [],
    `${path}.predecessorStateIds`,
  );

  validateStringCollection(
    value.observationIds
    ?? [],
    `${path}.observationIds`,
  );

  validateTimestamp(
    value.validFrom,
    `${path}.validFrom`,
  );

  if (
    value.validUntil !== undefined
  ) {
    validateTimestamp(
      value.validUntil,
      `${path}.validUntil`,
    );

    if (
      Date.parse(
        value.validUntil,
      ) <= Date.parse(
        value.validFrom,
      )
    ) {
      throw stateError(
        "INVALID_STATE_VALIDITY_RANGE",
        "validUntil must follow validFrom.",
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
      || value.status === "unknown"
    )
    && (
      value.unknowns
      ?? []
    ).length === 0
  ) {
    throw stateError(
      "UNKNOWN_STATE_WITHOUT_UNKNOWN",
      "Unknown state kind or status requires an explicit unknown.",
    );
  }
}


function validateSubject(
  value:
    unknown,

  path:
    string,
): asserts value is StateSubject {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw stateError(
      "INVALID_STATE_SUBJECT",
      `${path} must be an ordinary object.`,
    );
  }

  validateRequiredString(
    value.id,
    `${path}.id`,
  );

  if (
    !isStateSubjectKind(
      value.kind,
    )
  ) {
    throw stateError(
      "INVALID_STATE_SUBJECT_KIND",
      "State subject has an unsupported kind.",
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
    throw stateError(
      "CUSTOM_STATE_SUBJECT_WITHOUT_KIND",
      "Custom state subject requires customKind.",
    );
  }

  if (
    value.kind !== "custom"
    && value.customKind !== undefined
  ) {
    throw stateError(
      "NONCUSTOM_STATE_SUBJECT_WITH_CUSTOM_KIND",
      "Only custom state subjects may declare customKind.",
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
 * Query validation.
 */
function validateQuery(
  value:
    unknown,
): asserts value is StateQuery {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw stateError(
      "INVALID_STATE_QUERY",
      "State query must be an ordinary object.",
    );
  }

  validateStringCollection(
    value.subjectIds
    ?? [],
    "stateQuery.subjectIds",
  );

  validateVocabularyCollection(
    value.subjectKinds,
    isStateSubjectKind,
    "stateQuery.subjectKinds",
  );

  validateStringCollection(
    value.scopes
    ?? [],
    "stateQuery.scopes",
  );

  validateStringCollection(
    value.keys
    ?? [],
    "stateQuery.keys",
  );

  validateVocabularyCollection(
    value.kinds,
    isStateKind,
    "stateQuery.kinds",
  );

  validateVocabularyCollection(
    value.statuses,
    isStateStatus,
    "stateQuery.statuses",
  );

  if (
    value.predecessorStateId
    !== undefined
  ) {
    validateRequiredString(
      value.predecessorStateId,
      "stateQuery.predecessorStateId",
    );
  }

  if (
    value.observationId !== undefined
  ) {
    validateRequiredString(
      value.observationId,
      "stateQuery.observationId",
    );
  }

  validateStringCollection(
    value.tags
    ?? [],
    "stateQuery.tags",
  );

  if (
    value.requireAllTags !== undefined
    && typeof value.requireAllTags
      !== "boolean"
  ) {
    throw stateError(
      "INVALID_STATE_QUERY",
      "State query requireAllTags must be boolean.",
    );
  }

  if (
    value.activeAt !== undefined
  ) {
    validateTimestamp(
      value.activeAt,
      "stateQuery.activeAt",
    );
  }

  if (
    !isStateQueryOrder(
      value.order,
    )
  ) {
    throw stateError(
      "INVALID_STATE_QUERY_ORDER",
      "State query has an unsupported order.",
    );
  }

  validatePositiveInteger(
    value.limit,
    "stateQuery.limit",
  );

  if (
    value.continuationToken !== undefined
  ) {
    validateRequiredString(
      value.continuationToken,
      "stateQuery.continuationToken",
    );
  }
}


/**
 * Adapter-result validation.
 */
function validateReadResult(
  value:
    unknown,
): asserts value is StateAdapterReadResult {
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
    validateStoredState(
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
): asserts value is StateAdapterWriteResult {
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
    validateStoredState(
      value.record,
    );
  }

  if (
    value.status === "conflict"
    && value.currentVersion !== undefined
  ) {
    validateRequiredString(
      value.currentVersion,
      "stateAdapter.currentVersion",
    );
  }

  validateFailureDiagnostics(
    value,
  );
}


function validateDeleteResult(
  value:
    unknown,
): asserts value is StateAdapterDeleteResult {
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
      "stateAdapter.deletedVersion",
    );
  }

  if (
    value.status === "conflict"
    && value.currentVersion !== undefined
  ) {
    validateRequiredString(
      value.currentVersion,
      "stateAdapter.currentVersion",
    );
  }

  validateFailureDiagnostics(
    value,
  );
}


function validateQueryResult(
  value:
    unknown,
): asserts value is StateAdapterQueryResult {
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
      throw stateError(
        "INVALID_STATE_ADAPTER_RESULT",
        "State query records must be an array.",
      );
    }

    for (
      const record
      of value.records
    ) {
      validateStoredState(
        record,
      );
    }

    if (
      value.continuationToken !== undefined
    ) {
      validateRequiredString(
        value.continuationToken,
        "stateAdapter.continuationToken",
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
    throw stateError(
      "INVALID_STATE_ADAPTER_RESULT",
      "State adapter returned an invalid result.",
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
      throw stateError(
        "INVALID_STATE_ADAPTER_RESULT",
        "Rejected or failed adapter result requires diagnostics.",
      );
    }
  }
}


function validateStoredState(
  value:
    unknown,
): asserts value is StoredState {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw stateError(
      "INVALID_STORED_STATE",
      "Stored state must be an ordinary object.",
    );
  }

  assertStateRecord(
    value.state,
  );

  validateRequiredString(
    value.version,
    "storedState.version",
  );

  validateTimestamp(
    value.storedAt,
    "storedState.storedAt",
  );
}


/**
 * Result creation.
 */
function successfulWriteResult(
  input:
    {
      readonly repositoryId:
        StateRepositoryId;

      readonly operation:
        "create"
        | "replace";

      readonly outcome:
        "created"
        | "replaced";

      readonly expectedStateId:
        StateId;

      readonly result:
        Extract<
          StateAdapterWriteResult,
          {
            readonly status:
              "success";
          }
        >;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        StateRepositoryRuntime;
    },
): StateRepositoryResult {
  if (
    input.result.record.state.id
    !== input.expectedStateId
  ) {
    return failedResult({
      repositoryId:
        input.repositoryId,
      operation:
        input.operation,
      stateId:
        input.expectedStateId,
      diagnostics: [
        errorDiagnostic(
          "written-state-id-mismatch",
          "Adapter returned another state identity.",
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
    stateId:
      input.expectedStateId,
    state:
      input.result.record.state,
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
        StateRepositoryId;

      readonly operation:
        StateRepositoryOperation;

      readonly stateId:
        StateId;

      readonly currentVersion?:
        StateRepositoryVersion;

      readonly message:
        string;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        StateRepositoryRuntime;
    },
): StateRepositoryResult {
  return finalizeResult({
    repositoryId:
      input.repositoryId,
    operation:
      input.operation,
    outcome:
      "conflict",
    stateId:
      input.stateId,
    ...(input.currentVersion !== undefined
      ? {
          currentVersion:
            input.currentVersion,
        }
      : {}),
    diagnostics: [
      {
        code:
          "state-version-conflict",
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
        StateRepositoryId;

      readonly operation:
        StateRepositoryOperation;

      readonly outcome:
        StateRepositoryOutcome;

      readonly stateId?:
        StateId;

      readonly state?:
        StateRecord;

      readonly version?:
        StateRepositoryVersion;

      readonly currentVersion?:
        StateRepositoryVersion;

      readonly deletedVersion?:
        StateRepositoryVersion;

      readonly states?:
        readonly StoredState[];

      readonly continuationToken?:
        string;

      readonly diagnostics:
        readonly StateRepositoryDiagnostic[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        StateRepositoryRuntime;
    },
): StateRepositoryResult {
  const completedAt =
    input.runtime.now();

  validateTimestamp(
    completedAt,
    "stateRepositoryResult.completedAt",
  );

  return deepFreeze({
    type:
      STATE_REPOSITORY_RESULT_TYPE,

    repositoryId:
      input.repositoryId,

    operation:
      input.operation,

    outcome:
      input.outcome,

    ...(input.stateId !== undefined
      ? {
          stateId:
            input.stateId,
        }
      : {}),

    ...(input.state !== undefined
      ? {
          state:
            input.state,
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

    ...(input.states !== undefined
      ? {
          states:
            input.states,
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
        StateRepositoryId;

      readonly operation:
        StateRepositoryOperation;

      readonly stateId?:
        StateId;

      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly StateRepositoryDiagnostic[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        StateRepositoryRuntime;
    },
): StateRepositoryResult {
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
        StateRepositoryId;

      readonly operation:
        StateRepositoryOperation;

      readonly stateId?:
        StateId;

      readonly diagnostics:
        readonly StateRepositoryDiagnostic[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        StateRepositoryRuntime;
    },
): StateRepositoryResult {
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
        StateRepositoryId;

      readonly operation:
        StateRepositoryOperation;

      readonly stateId?:
        StateId;

      readonly error:
        unknown;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        StateRepositoryRuntime;
    },
): StateRepositoryResult {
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
): asserts value is CreateStateRepositoryOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw stateError(
      "INVALID_STATE_REPOSITORY_OPTIONS",
      "State repository options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "stateRepository.id",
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
    throw stateError(
      "INVALID_STATE_ADAPTER",
      "State repository adapter is invalid.",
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
): asserts value is readonly StateRepositoryDiagnostic[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw stateError(
      "INVALID_STATE_DIAGNOSTICS",
      "State diagnostics must be an array.",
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
      throw stateError(
        "INVALID_STATE_DIAGNOSTIC",
        "State diagnostic must be an ordinary object.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "stateDiagnostic.code",
    );

    if (
      !includesString(
        STATE_REPOSITORY_DIAGNOSTIC_SEVERITIES,
        diagnostic.severity,
      )
    ) {
      throw stateError(
        "INVALID_STATE_DIAGNOSTIC",
        "State diagnostic has unsupported severity.",
      );
    }

    validateRequiredString(
      diagnostic.message,
      "stateDiagnostic.message",
    );
  }
}


function errorDiagnostic(
  code:
    string,

  message:
    string,
): StateRepositoryDiagnostic {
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
): StateRepositoryDiagnostic {
  if (
    error instanceof Error
  ) {
    return errorDiagnostic(
      normalizeDiagnosticCode(
        error.name,
      ),
      error.message.trim().length > 0
        ? error.message
        : "State repository operation failed.",
    );
  }

  return errorDiagnostic(
    "state-repository-operation-failed",
    typeof error === "string"
    && error.trim().length > 0
      ? error
      : "State repository operation failed with a non-Error value.",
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
    : "state-repository-error";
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
    throw stateError(
      "INVALID_STATE_CONTINUATION_TOKEN",
      "State continuation token is invalid.",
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
    throw stateError(
      "INVALID_STATE_CONTINUATION_TOKEN",
      "State continuation token is out of range.",
    );
  }

  return offset;
}


function cloneStoredState(
  value:
    StoredState,
): StoredState {
  return deepFreeze({
    state:
      value.state,
    version:
      value.version,
    storedAt:
      value.storedAt,
  });
}


/**
 * Error vocabulary.
 */
export type StateRepositoryErrorCode =
  | "INVALID_STATE_REPOSITORY_OPTIONS"
  | "INVALID_STATE_ADAPTER"
  | "INVALID_STATE_ADAPTER_RESULT"
  | "INVALID_STATE_INPUT"
  | "INVALID_STATE_RECORD"
  | "INVALID_STATE_RECORD_TYPE"
  | "INVALID_STATE_STATUS"
  | "INVALID_STATE_KIND"
  | "CUSTOM_STATE_WITHOUT_KIND"
  | "NONCUSTOM_STATE_WITH_CUSTOM_KIND"
  | "UNKNOWN_STATE_WITHOUT_UNKNOWN"
  | "INVALID_STATE_SUBJECT"
  | "INVALID_STATE_SUBJECT_KIND"
  | "CUSTOM_STATE_SUBJECT_WITHOUT_KIND"
  | "NONCUSTOM_STATE_SUBJECT_WITH_CUSTOM_KIND"
  | "INVALID_STATE_VALUE"
  | "INVALID_STATE_VALIDITY_RANGE"
  | "INVALID_STATE_QUERY"
  | "INVALID_STATE_QUERY_ORDER"
  | "INVALID_STATE_CONTINUATION_TOKEN"
  | "INVALID_STATE_TIME"
  | "INVALID_STORED_STATE"
  | "INVALID_STATE_DIAGNOSTICS"
  | "INVALID_STATE_DIAGNOSTIC"
  | "INVALID_STATE_ATTRIBUTION"
  | "INVALID_STATE_RUNTIME"
  | "INVALID_STATE_TIMESTAMP"
  | "INVALID_STATE_NUMBER"
  | "INVALID_STATE_FIELD"
  | "DUPLICATE_STATE_VALUE";


export interface StateRepositoryErrorOptions {
  readonly code:
    StateRepositoryErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


export class StateRepositoryError
  extends Error {

  readonly code:
    StateRepositoryErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      StateRepositoryErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "StateRepositoryError";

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


function stateError(
  code:
    StateRepositoryErrorCode,

  message:
    string,

  path?:
    string,
): StateRepositoryError {
  return new StateRepositoryError({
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
  StateRepositoryRuntime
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
    throw stateError(
      "INVALID_STATE_RUNTIME",
      "State repository runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      StateRepositoryRuntime
    >
    | undefined,
): StateRepositoryRuntime {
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
    StateRepositoryRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "stateRepository.runtime.createId",
  );

  return id;
}


function createRuntimeVersion(
  runtime:
    StateRepositoryRuntime,

  prior:
    StateRepositoryVersion
    | undefined,
): StateRepositoryVersion {
  const version =
    runtime.createVersion(
      prior,
    );

  validateRequiredString(
    version,
    "stateRepository.runtime.createVersion",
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
    throw stateError(
      "INVALID_STATE_ATTRIBUTION",
      "State attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "stateAttribution.observerContextId",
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
        "stateAttribution",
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
    throw stateError(
      "INVALID_STATE_QUERY",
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
    throw stateError(
      "INVALID_STATE_FIELD",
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
    throw stateError(
      "INVALID_STATE_FIELD",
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
    throw stateError(
      "INVALID_STATE_FIELD",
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
    throw stateError(
      "INVALID_STATE_TIMESTAMP",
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
    throw stateError(
      "INVALID_STATE_NUMBER",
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
      throw stateError(
        "DUPLICATE_STATE_VALUE",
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
