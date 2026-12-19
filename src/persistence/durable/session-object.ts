/**
 * NIMMS / Persistence / Durable
 * Canonical durable session-object boundary.
 *
 * A DurableSessionObject coordinates explicitly attributed session state
 * through an injected durable-state adapter.
 *
 * It preserves:
 *
 *   - stable session identity;
 *   - explicit session lifecycle;
 *   - portable session state;
 *   - monotonic session revision;
 *   - optimistic revision checks;
 *   - explicit participant references;
 *   - repository and artifact references;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - attribution and timestamps.
 *
 * It does NOT:
 *
 *   - implement a platform-specific Durable Object runtime;
 *   - persist repository records directly;
 *   - provide cross-repository transactions;
 *   - infer identity;
 *   - infer participant authority;
 *   - infer conversation meaning;
 *   - infer truth from session state;
 *   - execute decisions;
 *   - authorize access;
 *   - guarantee replication;
 *   - guarantee secure deletion;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   session state       != world state
 *   durable adapter     != durability proven
 *   serialized update  != distributed transaction
 *   participant         != authorized participant
 *   reference stored   != referenced object verified
 *   newer revision     != more correct revision
 *   closed session     != deleted session
 *   deleted session    != securely destroyed session
 *   expired session    != erased session
 */

import type {
  ReasoningAttribution,
} from "../../reasoning/reasoner";

import type {
  ObservationValue,
} from "../observation-repository";


/**
 * Structural discriminator.
 */
export const DURABLE_SESSION_RECORD_TYPE =
  "nimms-durable-session-record" as const;


/**
 * Stable identities.
 */
export type DurableSessionId =
  string;


export type DurableSessionRevision =
  number;


/**
 * Session lifecycle.
 */
export const DURABLE_SESSION_STATUSES =
  Object.freeze([
    "active",
    "suspended",
    "closed",
    "expired",
  ] as const);


export type DurableSessionStatus =
  typeof DURABLE_SESSION_STATUSES[number];


/**
 * Participant kinds.
 */
export const DURABLE_SESSION_PARTICIPANT_KINDS =
  Object.freeze([
    "user",
    "person",
    "agent",
    "system",
    "service",
    "external",
    "custom",
    "unknown",
  ] as const);


export type DurableSessionParticipantKind =
  typeof DURABLE_SESSION_PARTICIPANT_KINDS[number];


/**
 * Referenced artifact kinds.
 *
 * References are opaque. This module does not establish that referenced
 * records exist.
 */
export const DURABLE_SESSION_REFERENCE_KINDS =
  Object.freeze([
    "observation",
    "relation",
    "state",
    "decision",
    "lineage",
    "memory-ledger",
    "memory-snapshot",
    "memory-branch",
    "reasoning-result",
    "evaluation-result",
    "artifact",
    "external",
    "custom",
    "unknown",
  ] as const);


export type DurableSessionReferenceKind =
  typeof DURABLE_SESSION_REFERENCE_KINDS[number];


/**
 * Explicit participant.
 */
export interface DurableSessionParticipant {
  readonly id:
    string;

  readonly kind:
    DurableSessionParticipantKind;

  readonly customKind?:
    string;

  readonly label?:
    string;

  readonly role:
    string;

  readonly unknowns:
    readonly string[];
}


/**
 * Explicit opaque reference retained by the session.
 */
export interface DurableSessionReference {
  readonly id:
    string;

  readonly kind:
    DurableSessionReferenceKind;

  readonly customKind?:
    string;

  readonly label?:
    string;
}


/**
 * Repository references associated with the session.
 */
export interface DurableSessionRepositoryReferences {
  readonly observations?:
    string;

  readonly relations?:
    string;

  readonly states?:
    string;

  readonly decisions?:
    string;

  readonly lineage?:
    string;

  readonly memory?:
    string;
}


/**
 * Canonical durable session record.
 */
export interface DurableSessionRecord {
  readonly id:
    DurableSessionId;

  readonly type:
    typeof DURABLE_SESSION_RECORD_TYPE;

  readonly revision:
    DurableSessionRevision;

  readonly status:
    DurableSessionStatus;

  readonly name:
    string;

  readonly description:
    string;

  readonly participants:
    readonly DurableSessionParticipant[];

  /**
   * Portable session-local state.
   *
   * This is coordination state, not canonical repository data.
   */
  readonly state:
    ObservationValue;

  readonly references:
    readonly DurableSessionReference[];

  readonly repositories:
    DurableSessionRepositoryReferences;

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

  readonly expiresAt?:
    string;

  readonly closedAt?:
    string;
}


/**
 * Session creation.
 */
export interface CreateDurableSessionInput {
  readonly id?:
    DurableSessionId;

  readonly name:
    string;

  readonly description:
    string;

  readonly participants?:
    readonly DurableSessionParticipant[];

  readonly state?:
    ObservationValue;

  readonly references?:
    readonly DurableSessionReference[];

  readonly repositories?:
    DurableSessionRepositoryReferences;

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

  readonly expiresAt?:
    string;
}


/**
 * Complete session-state replacement.
 *
 * expectedRevision provides optimistic protection even when the runtime
 * normally serializes access.
 */
export interface ReplaceDurableSessionInput {
  readonly expectedRevision:
    DurableSessionRevision;

  readonly state:
    ObservationValue;

  readonly references?:
    readonly DurableSessionReference[];

  readonly repositories?:
    DurableSessionRepositoryReferences;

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
 * Lifecycle transition.
 */
export interface TransitionDurableSessionInput {
  readonly expectedRevision:
    DurableSessionRevision;

  readonly status:
    DurableSessionStatus;

  readonly reason:
    string;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * Adapter outcomes.
 */
export type DurableSessionAdapterReadResult =
  | {
      readonly status:
        "success";

      readonly record:
        DurableSessionRecord;
    }
  | {
      readonly status:
        "not-found";
    }
  | {
      readonly status:
        "failed";

      readonly message:
        string;
    };


export type DurableSessionAdapterWriteResult =
  | {
      readonly status:
        "success";

      readonly record:
        DurableSessionRecord;
    }
  | {
      readonly status:
        "conflict";

      readonly currentRevision?:
        DurableSessionRevision;
    }
  | {
      readonly status:
        "failed";

      readonly message:
        string;
    };


export type DurableSessionAdapterDeleteResult =
  | {
      readonly status:
        "success";
    }
  | {
      readonly status:
        "not-found";
    }
  | {
      readonly status:
        "conflict";

      readonly currentRevision?:
        DurableSessionRevision;
    }
  | {
      readonly status:
        "failed";

      readonly message:
        string;
    };


/**
 * Durable-state adapter.
 *
 * Cloud/platform-specific object storage belongs behind this interface.
 */
export interface DurableSessionAdapter {
  read(
    sessionId:
      DurableSessionId,
  ):
    | DurableSessionAdapterReadResult
    | Promise<
        DurableSessionAdapterReadResult
      >;

  create(
    record:
      DurableSessionRecord,
  ):
    | DurableSessionAdapterWriteResult
    | Promise<
        DurableSessionAdapterWriteResult
      >;

  replace(
    input:
      {
        readonly record:
          DurableSessionRecord;

        readonly expectedRevision:
          DurableSessionRevision;
      },
  ):
    | DurableSessionAdapterWriteResult
    | Promise<
        DurableSessionAdapterWriteResult
      >;

  delete(
    input:
      {
        readonly sessionId:
          DurableSessionId;

        readonly expectedRevision?:
          DurableSessionRevision;
      },
  ):
    | DurableSessionAdapterDeleteResult
    | Promise<
        DurableSessionAdapterDeleteResult
      >;
}


/**
 * Runtime.
 */
export interface DurableSessionRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Object construction.
 */
export interface CreateDurableSessionObjectOptions {
  readonly adapter:
    DurableSessionAdapter;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      DurableSessionRuntime
    >;
}


/**
 * Public session boundary.
 */
export interface DurableSessionObject {
  create(
    input:
      CreateDurableSessionInput,
  ): Promise<
    DurableSessionRecord
  >;

  get(
    sessionId:
      DurableSessionId,
  ): Promise<
    DurableSessionRecord
    | undefined
  >;

  replace(
    sessionId:
      DurableSessionId,

    input:
      ReplaceDurableSessionInput,
  ): Promise<
    DurableSessionRecord
  >;

  transition(
    sessionId:
      DurableSessionId,

    input:
      TransitionDurableSessionInput,
  ): Promise<
    DurableSessionRecord
  >;

  delete(
    sessionId:
      DurableSessionId,

    expectedRevision?:
      DurableSessionRevision,
  ): Promise<
    boolean
  >;
}


/**
 * Create the canonical durable session object.
 */
export function createDurableSessionObject(
  options:
    CreateDurableSessionObjectOptions,
): DurableSessionObject {
  validateOptions(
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

  const adapter =
    options.adapter;

  return Object.freeze({
    async create(
      input:
        CreateDurableSessionInput,
    ): Promise<
      DurableSessionRecord
    > {
      validateCreateInput(
        input,
      );

      const now =
        runtime.now();

      validateTimestamp(
        now,
        "durableSession.createdAt",
      );

      if (
        input.expiresAt !== undefined
        && Date.parse(
          input.expiresAt,
        ) <= Date.parse(
          now,
        )
      ) {
        throw sessionError(
          "INVALID_DURABLE_SESSION_EXPIRATION",
          "New session expiresAt must follow createdAt.",
        );
      }

      const record:
        DurableSessionRecord =
        deepFreeze({
          id:
            input.id
            ?? createRuntimeId(
              runtime,
              "session",
            ),

          type:
            DURABLE_SESSION_RECORD_TYPE,

          revision:
            0,

          status:
            "active",

          name:
            input.name,

          description:
            input.description,

          participants:
            deepFreeze([
              ...(input.participants
                ?? []),
            ]),

          state:
            clonePortableValue(
              input.state
              ?? {},
            ),

          references:
            deepFreeze([
              ...(input.references
                ?? []),
            ]),

          repositories:
            deepFreeze({
              ...(input.repositories
                ?? {}),
            }),

          tags:
            frozenStrings(
              input.tags
              ?? [],
            ),

          evidenceIds:
            frozenStrings(
              input.evidenceIds
              ?? [],
            ),

          assumptionIds:
            frozenStrings(
              input.assumptionIds
              ?? [],
            ),

          unknowns:
            frozenStrings(
              input.unknowns
              ?? [],
            ),

          conflicts:
            frozenStrings(
              input.conflicts
              ?? [],
            ),

          attribution,

          createdAt:
            now,

          updatedAt:
            now,

          ...(input.expiresAt
            !== undefined
            ? {
                expiresAt:
                  input.expiresAt,
              }
            : {}),
        });

      assertDurableSessionRecord(
        record,
      );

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
        if (
          result.record.id
          !== record.id
        ) {
          throw sessionError(
            "DURABLE_SESSION_ADAPTER_ID_MISMATCH",
            "Durable session adapter returned another session identity.",
          );
        }

        return result.record;
      }

      if (
        result.status === "conflict"
      ) {
        throw sessionError(
          "DURABLE_SESSION_CONFLICT",
          "Durable session already exists or the adapter reported a concurrent write.",
        );
      }

      throw sessionError(
        "DURABLE_SESSION_ADAPTER_FAILURE",
        result.message,
      );
    },

    async get(
      sessionId:
        DurableSessionId,
    ): Promise<
      DurableSessionRecord
      | undefined
    > {
      validateRequiredString(
        sessionId,
        "sessionId",
      );

      const result =
        await adapter.read(
          sessionId,
        );

      validateReadResult(
        result,
      );

      if (
        result.status === "not-found"
      ) {
        return undefined;
      }

      if (
        result.status === "failed"
      ) {
        throw sessionError(
          "DURABLE_SESSION_ADAPTER_FAILURE",
          result.message,
        );
      }

      if (
        result.record.id
        !== sessionId
      ) {
        throw sessionError(
          "DURABLE_SESSION_ADAPTER_ID_MISMATCH",
          "Durable session adapter returned another session identity.",
        );
      }

      return result.record;
    },

    async replace(
      sessionId:
        DurableSessionId,

      input:
        ReplaceDurableSessionInput,
    ): Promise<
      DurableSessionRecord
    > {
      validateRequiredString(
        sessionId,
        "sessionId",
      );

      validateReplaceInput(
        input,
      );

      const current =
        await this.get(
          sessionId,
        );

      if (
        current === undefined
      ) {
        throw sessionError(
          "DURABLE_SESSION_NOT_FOUND",
          `Durable session ${sessionId} was not found.`,
        );
      }

      if (
        current.revision
        !== input.expectedRevision
      ) {
        throw sessionError(
          "DURABLE_SESSION_CONFLICT",
          "Durable session revision does not match expectedRevision.",
        );
      }

      if (
        current.status === "closed"
        || current.status === "expired"
      ) {
        throw sessionError(
          "DURABLE_SESSION_NOT_MUTABLE",
          "Closed or expired durable session cannot replace state.",
        );
      }

      const updatedAt =
        runtime.now();

      validateTimestamp(
        updatedAt,
        "durableSession.updatedAt",
      );

      const record:
        DurableSessionRecord =
        deepFreeze({
          ...current,

          revision:
            current.revision + 1,

          state:
            clonePortableValue(
              input.state,
            ),

          references:
            input.references
            !== undefined
              ? deepFreeze([
                  ...input.references,
                ])
              : current.references,

          repositories:
            input.repositories
            !== undefined
              ? deepFreeze({
                  ...input.repositories,
                })
              : current.repositories,

          tags:
            input.tags !== undefined
              ? frozenStrings(
                  input.tags,
                )
              : current.tags,

          evidenceIds:
            input.evidenceIds
            !== undefined
              ? frozenStrings(
                  input.evidenceIds,
                )
              : current.evidenceIds,

          assumptionIds:
            input.assumptionIds
            !== undefined
              ? frozenStrings(
                  input.assumptionIds,
                )
              : current.assumptionIds,

          unknowns:
            input.unknowns
            !== undefined
              ? frozenStrings(
                  input.unknowns,
                )
              : current.unknowns,

          conflicts:
            input.conflicts
            !== undefined
              ? frozenStrings(
                  input.conflicts,
                )
              : current.conflicts,

          updatedAt,
        });

      assertDurableSessionRecord(
        record,
      );

      const result =
        await adapter.replace({
          record,
          expectedRevision:
            current.revision,
        });

      return requireSuccessfulWrite(
        result,
        sessionId,
      );
    },

    async transition(
      sessionId:
        DurableSessionId,

      input:
        TransitionDurableSessionInput,
    ): Promise<
      DurableSessionRecord
    > {
      validateRequiredString(
        sessionId,
        "sessionId",
      );

      validateTransitionInput(
        input,
      );

      const current =
        await this.get(
          sessionId,
        );

      if (
        current === undefined
      ) {
        throw sessionError(
          "DURABLE_SESSION_NOT_FOUND",
          `Durable session ${sessionId} was not found.`,
        );
      }

      if (
        current.revision
        !== input.expectedRevision
      ) {
        throw sessionError(
          "DURABLE_SESSION_CONFLICT",
          "Durable session revision does not match expectedRevision.",
        );
      }

      validateStatusTransition(
        current.status,
        input.status,
      );

      const updatedAt =
        runtime.now();

      validateTimestamp(
        updatedAt,
        "durableSession.updatedAt",
      );

      const terminal =
        input.status === "closed"
        || input.status === "expired";

      const { closedAt: _closedAt, ...currentWithoutClosedAt } =
        current;

      const record:
        DurableSessionRecord =
        deepFreeze({
          ...currentWithoutClosedAt,

          revision:
            current.revision + 1,

          status:
            input.status,

          evidenceIds:
            uniqueStrings([
              ...current.evidenceIds,
              ...(input.evidenceIds
                ?? []),
            ]),

          unknowns:
            uniqueStrings([
              ...current.unknowns,
              ...(input.unknowns
                ?? []),
            ]),

          conflicts:
            uniqueStrings([
              ...current.conflicts,
              ...(input.conflicts
                ?? []),
            ]),

          updatedAt,

          ...(terminal
            ? {
                closedAt:
                  updatedAt,
              }
            : {}),
        });
      assertDurableSessionRecord(
        record,
      );

      const result =
        await adapter.replace({
          record,
          expectedRevision:
            current.revision,
        });

      return requireSuccessfulWrite(
        result,
        sessionId,
      );
    },

    async delete(
      sessionId:
        DurableSessionId,

      expectedRevision?:
        DurableSessionRevision,
    ): Promise<
      boolean
    > {
      validateRequiredString(
        sessionId,
        "sessionId",
      );

      if (
        expectedRevision !== undefined
      ) {
        validateNonNegativeInteger(
          expectedRevision,
          "expectedRevision",
        );
      }

      const result =
        await adapter.delete({
          sessionId,

          ...(expectedRevision
            !== undefined
            ? {
                expectedRevision,
              }
            : {}),
        });

      validateDeleteResult(
        result,
      );

      if (
        result.status === "success"
      ) {
        return true;
      }

      if (
        result.status === "not-found"
      ) {
        return false;
      }

      if (
        result.status === "conflict"
      ) {
        throw sessionError(
          "DURABLE_SESSION_CONFLICT",
          "Durable session deletion encountered a revision conflict.",
        );
      }

      throw sessionError(
        "DURABLE_SESSION_ADAPTER_FAILURE",
        result.message,
      );
    },
  });
}


/**
 * Create a deterministic in-memory adapter for testing the durable
 * object contract.
 *
 * This adapter is not durable. It exists so session behavior can be
 * tested without binding the canonical contract to one platform.
 */
export function createInMemoryDurableSessionAdapter():
  DurableSessionAdapter {

  const records =
    new Map<
      DurableSessionId,
      DurableSessionRecord
    >();

  return Object.freeze({
    read(
      sessionId:
        DurableSessionId,
    ): DurableSessionAdapterReadResult {
      const record =
        records.get(
          sessionId,
        );

      return record === undefined
        ? {
            status:
              "not-found",
          }
        : {
            status:
              "success",
            record,
          };
    },

    create(
      record:
        DurableSessionRecord,
    ): DurableSessionAdapterWriteResult {
      assertDurableSessionRecord(
        record,
      );

      const current =
        records.get(
          record.id,
        );

      if (
        current !== undefined
      ) {
        return {
          status:
            "conflict",
          currentRevision:
            current.revision,
        };
      }

      records.set(
        record.id,
        record,
      );

      return {
        status:
          "success",
        record,
      };
    },

    replace(
      input:
        {
          readonly record:
            DurableSessionRecord;

          readonly expectedRevision:
            DurableSessionRevision;
        },
    ): DurableSessionAdapterWriteResult {
      assertDurableSessionRecord(
        input.record,
      );

      const current =
        records.get(
          input.record.id,
        );

      if (
        current === undefined
        || current.revision
          !== input.expectedRevision
      ) {
        return {
          status:
            "conflict",

          ...(current !== undefined
            ? {
                currentRevision:
                  current.revision,
              }
            : {}),
        };
      }

      records.set(
        input.record.id,
        input.record,
      );

      return {
        status:
          "success",
        record:
          input.record,
      };
    },

    delete(
      input:
        {
          readonly sessionId:
            DurableSessionId;

          readonly expectedRevision?:
            DurableSessionRevision;
        },
    ): DurableSessionAdapterDeleteResult {
      const current =
        records.get(
          input.sessionId,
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
        input.expectedRevision
        !== undefined
        && input.expectedRevision
          !== current.revision
      ) {
        return {
          status:
            "conflict",
          currentRevision:
            current.revision,
        };
      }

      records.delete(
        input.sessionId,
      );

      return {
        status:
          "success",
      };
    },
  });
}


/**
 * Validate one durable session crossing adapter or transport boundaries.
 */
export function assertDurableSessionRecord(
  value:
    unknown,
): asserts value is DurableSessionRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_RECORD",
      "Durable session record must be an ordinary object.",
    );
  }

  if (
    value.type
    !== DURABLE_SESSION_RECORD_TYPE
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_RECORD_TYPE",
      "Durable session record has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "durableSession.id",
  );

  validateNonNegativeInteger(
    value.revision,
    "durableSession.revision",
  );

  if (
    !isDurableSessionStatus(
      value.status,
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_STATUS",
      "Durable session has an unsupported status.",
    );
  }

  validateRequiredString(
    value.name,
    "durableSession.name",
  );

  validateRequiredString(
    value.description,
    "durableSession.description",
  );

  validateParticipants(
    value.participants,
  );

  if (
    !isPortableValue(
      value.state,
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_STATE",
      "Durable session state must be portable.",
    );
  }

  validateReferences(
    value.references,
  );

  validateRepositoryReferences(
    value.repositories,
  );

  validateStringCollection(
    value.tags,
    "durableSession.tags",
  );

  validateStringCollection(
    value.evidenceIds,
    "durableSession.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "durableSession.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "durableSession.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "durableSession.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.createdAt,
    "durableSession.createdAt",
  );

  validateTimestamp(
    value.updatedAt,
    "durableSession.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.createdAt,
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_TIME",
      "Durable session updatedAt cannot precede createdAt.",
    );
  }

  if (
    value.expiresAt !== undefined
  ) {
    validateTimestamp(
      value.expiresAt,
      "durableSession.expiresAt",
    );

    if (
      Date.parse(
        value.expiresAt,
      ) <= Date.parse(
        value.createdAt,
      )
    ) {
      throw sessionError(
        "INVALID_DURABLE_SESSION_EXPIRATION",
        "Durable session expiresAt must follow createdAt.",
      );
    }
  }

  if (
    value.closedAt !== undefined
  ) {
    validateTimestamp(
      value.closedAt,
      "durableSession.closedAt",
    );
  }

  const terminal =
    value.status === "closed"
    || value.status === "expired";

  if (
    terminal
    !== (
      value.closedAt !== undefined
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_TERMINAL_STATE",
      "Closed or expired session must declare closedAt, and non-terminal sessions must not.",
    );
  }
}


/**
 * Non-throwing guard.
 */
export function isDurableSessionRecord(
  value:
    unknown,
): value is DurableSessionRecord {
  try {
    assertDurableSessionRecord(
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
export function isDurableSessionStatus(
  value:
    unknown,
): value is DurableSessionStatus {
  return includesString(
    DURABLE_SESSION_STATUSES,
    value,
  );
}


export function isDurableSessionParticipantKind(
  value:
    unknown,
): value is DurableSessionParticipantKind {
  return includesString(
    DURABLE_SESSION_PARTICIPANT_KINDS,
    value,
  );
}


export function isDurableSessionReferenceKind(
  value:
    unknown,
): value is DurableSessionReferenceKind {
  return includesString(
    DURABLE_SESSION_REFERENCE_KINDS,
    value,
  );
}


/**
 * Successful adapter write bridge.
 */
function requireSuccessfulWrite(
  result:
    DurableSessionAdapterWriteResult,

  expectedSessionId:
    DurableSessionId,
): DurableSessionRecord {
  validateWriteResult(
    result,
  );

  if (
    result.status === "conflict"
  ) {
    throw sessionError(
      "DURABLE_SESSION_CONFLICT",
      "Durable session write encountered a revision conflict.",
    );
  }

  if (
    result.status === "failed"
  ) {
    throw sessionError(
      "DURABLE_SESSION_ADAPTER_FAILURE",
      result.message,
    );
  }

  if (
    result.record.id
    !== expectedSessionId
  ) {
    throw sessionError(
      "DURABLE_SESSION_ADAPTER_ID_MISMATCH",
      "Durable session adapter returned another session identity.",
    );
  }

  return result.record;
}


/**
 * Lifecycle grammar.
 */
function validateStatusTransition(
  current:
    DurableSessionStatus,

  next:
    DurableSessionStatus,
): void {
  if (
    current === next
  ) {
    return;
  }

  const allowed:
    Readonly<
      Record<
        DurableSessionStatus,
        readonly DurableSessionStatus[]
      >
    > = {
      active: [
        "suspended",
        "closed",
        "expired",
      ],

      suspended: [
        "active",
        "closed",
        "expired",
      ],

      closed:
        Object.freeze([]),

      expired:
        Object.freeze([]),
    };

  if (
    !allowed[
      current
    ].includes(
      next,
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_TRANSITION",
      `Durable session cannot transition from ${current} to ${next}.`,
    );
  }
}


/**
 * Construction validation.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateDurableSessionObjectOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_OPTIONS",
      "Durable session object options must be an ordinary object.",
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


function validateCreateInput(
  value:
    unknown,
): asserts value is CreateDurableSessionInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_INPUT",
      "Durable session input must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "durableSessionInput.id",
    );
  }

  validateRequiredString(
    value.name,
    "durableSessionInput.name",
  );

  validateRequiredString(
    value.description,
    "durableSessionInput.description",
  );

  validateParticipants(
    value.participants
    ?? [],
  );

  if (
    value.state !== undefined
    && !isPortableValue(
      value.state,
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_STATE",
      "Durable session state must be portable.",
    );
  }

  validateReferences(
    value.references
    ?? [],
  );

  validateRepositoryReferences(
    value.repositories
    ?? {},
  );

  validateStringCollection(
    value.tags
    ?? [],
    "durableSessionInput.tags",
  );

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "durableSessionInput.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "durableSessionInput.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "durableSessionInput.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "durableSessionInput.conflicts",
  );

  if (
    value.expiresAt !== undefined
  ) {
    validateTimestamp(
      value.expiresAt,
      "durableSessionInput.expiresAt",
    );
  }
}


function validateReplaceInput(
  value:
    unknown,
): asserts value is ReplaceDurableSessionInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_INPUT",
      "Durable session replacement must be an ordinary object.",
    );
  }

  validateNonNegativeInteger(
    value.expectedRevision,
    "durableSessionReplacement.expectedRevision",
  );

  if (
    !isPortableValue(
      value.state,
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_STATE",
      "Durable session state must be portable.",
    );
  }

  if (
    value.references !== undefined
  ) {
    validateReferences(
      value.references,
    );
  }

  if (
    value.repositories !== undefined
  ) {
    validateRepositoryReferences(
      value.repositories,
    );
  }

  for (
    const [
      path,
      collection,
    ]
    of [
      [
        "durableSessionReplacement.tags",
        value.tags,
      ],
      [
        "durableSessionReplacement.evidenceIds",
        value.evidenceIds,
      ],
      [
        "durableSessionReplacement.assumptionIds",
        value.assumptionIds,
      ],
      [
        "durableSessionReplacement.unknowns",
        value.unknowns,
      ],
      [
        "durableSessionReplacement.conflicts",
        value.conflicts,
      ],
    ] as const
  ) {
    if (
      collection !== undefined
    ) {
      validateStringCollection(
        collection,
        path,
      );
    }
  }
}


function validateTransitionInput(
  value:
    unknown,
): asserts value is TransitionDurableSessionInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_TRANSITION",
      "Durable session transition must be an ordinary object.",
    );
  }

  validateNonNegativeInteger(
    value.expectedRevision,
    "durableSessionTransition.expectedRevision",
  );

  if (
    !isDurableSessionStatus(
      value.status,
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_STATUS",
      "Durable session transition has an unsupported status.",
    );
  }

  validateRequiredString(
    value.reason,
    "durableSessionTransition.reason",
  );

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "durableSessionTransition.evidenceIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "durableSessionTransition.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "durableSessionTransition.conflicts",
  );
}


/**
 * Participant validation.
 */
function validateParticipants(
  value:
    unknown,
): asserts value is readonly DurableSessionParticipant[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_PARTICIPANTS",
      "Durable session participants must be an array.",
    );
  }

  const identities:
    string[] = [];

  for (
    const participant
    of value
  ) {
    if (
      !isOrdinaryRecord(
        participant,
      )
    ) {
      throw sessionError(
        "INVALID_DURABLE_SESSION_PARTICIPANT",
        "Durable session participant must be an ordinary object.",
      );
    }

    validateRequiredString(
      participant.id,
      "durableSessionParticipant.id",
    );

    if (
      !isDurableSessionParticipantKind(
        participant.kind,
      )
    ) {
      throw sessionError(
        "INVALID_DURABLE_SESSION_PARTICIPANT_KIND",
        "Durable session participant has an unsupported kind.",
      );
    }

    validateCustomVocabulary(
      participant.kind,
      participant.customKind,
      "durableSessionParticipant.customKind",
    );

    if (
      participant.label !== undefined
    ) {
      validateRequiredString(
        participant.label,
        "durableSessionParticipant.label",
      );
    }

    validateRequiredString(
      participant.role,
      "durableSessionParticipant.role",
    );

    validateStringCollection(
      participant.unknowns,
      "durableSessionParticipant.unknowns",
    );

    if (
      participant.kind === "unknown"
      && participant.unknowns.length === 0
    ) {
      throw sessionError(
        "UNKNOWN_DURABLE_SESSION_PARTICIPANT_WITHOUT_UNKNOWN",
        "Unknown session participant requires an explicit unknown.",
      );
    }

    identities.push(
      `${participant.kind}\u0000${participant.id}\u0000${participant.role}`,
    );
  }

  assertUniqueStrings(
    identities,
    "durableSession.participants",
  );
}


/**
 * Reference validation.
 */
function validateReferences(
  value:
    unknown,
): asserts value is readonly DurableSessionReference[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_REFERENCES",
      "Durable session references must be an array.",
    );
  }

  const identities:
    string[] = [];

  for (
    const reference
    of value
  ) {
    if (
      !isOrdinaryRecord(
        reference,
      )
    ) {
      throw sessionError(
        "INVALID_DURABLE_SESSION_REFERENCE",
        "Durable session reference must be an ordinary object.",
      );
    }

    validateRequiredString(
      reference.id,
      "durableSessionReference.id",
    );

    if (
      !isDurableSessionReferenceKind(
        reference.kind,
      )
    ) {
      throw sessionError(
        "INVALID_DURABLE_SESSION_REFERENCE_KIND",
        "Durable session reference has an unsupported kind.",
      );
    }

    validateCustomVocabulary(
      reference.kind,
      reference.customKind,
      "durableSessionReference.customKind",
    );

    if (
      reference.label !== undefined
    ) {
      validateRequiredString(
        reference.label,
        "durableSessionReference.label",
      );
    }

    identities.push(
      `${reference.kind}\u0000${reference.id}`,
    );
  }

  assertUniqueStrings(
    identities,
    "durableSession.references",
  );
}


/**
 * Repository-reference validation.
 */
function validateRepositoryReferences(
  value:
    unknown,
): asserts value is DurableSessionRepositoryReferences {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_REPOSITORIES",
      "Durable session repositories must be an ordinary object.",
    );
  }

  for (
    const item
    of [
      value.observations,
      value.relations,
      value.states,
      value.decisions,
      value.lineage,
      value.memory,
    ]
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        "durableSession.repositories",
      );
    }
  }
}


/**
 * Adapter validation.
 */
function validateAdapter(
  value:
    unknown,
): asserts value is DurableSessionAdapter {
  if (
    !isOrdinaryRecord(
      value,
    )
    || typeof value.read !== "function"
    || typeof value.create !== "function"
    || typeof value.replace !== "function"
    || typeof value.delete !== "function"
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_ADAPTER",
      "Durable session adapter is invalid.",
    );
  }
}


function validateReadResult(
  value:
    unknown,
): asserts value is DurableSessionAdapterReadResult {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.status !== "success"
      && value.status !== "not-found"
      && value.status !== "failed"
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_ADAPTER_RESULT",
      "Durable session adapter returned an invalid read result.",
    );
  }

  if (
    value.status === "success"
  ) {
    assertDurableSessionRecord(
      value.record,
    );
  }

  if (
    value.status === "failed"
  ) {
    validateRequiredString(
      value.message,
      "durableSessionAdapter.message",
    );
  }
}


function validateWriteResult(
  value:
    unknown,
): asserts value is DurableSessionAdapterWriteResult {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.status !== "success"
      && value.status !== "conflict"
      && value.status !== "failed"
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_ADAPTER_RESULT",
      "Durable session adapter returned an invalid write result.",
    );
  }

  if (
    value.status === "success"
  ) {
    assertDurableSessionRecord(
      value.record,
    );
  }

  if (
    value.status === "conflict"
    && value.currentRevision !== undefined
  ) {
    validateNonNegativeInteger(
      value.currentRevision,
      "durableSessionAdapter.currentRevision",
    );
  }

  if (
    value.status === "failed"
  ) {
    validateRequiredString(
      value.message,
      "durableSessionAdapter.message",
    );
  }
}


function validateDeleteResult(
  value:
    unknown,
): asserts value is DurableSessionAdapterDeleteResult {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.status !== "success"
      && value.status !== "not-found"
      && value.status !== "conflict"
      && value.status !== "failed"
    )
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_ADAPTER_RESULT",
      "Durable session adapter returned an invalid delete result.",
    );
  }

  if (
    value.status === "conflict"
    && value.currentRevision !== undefined
  ) {
    validateNonNegativeInteger(
      value.currentRevision,
      "durableSessionAdapter.currentRevision",
    );
  }

  if (
    value.status === "failed"
  ) {
    validateRequiredString(
      value.message,
      "durableSessionAdapter.message",
    );
  }
}


/**
 * Error vocabulary.
 */
export type DurableSessionErrorCode =
  | "INVALID_DURABLE_SESSION_OPTIONS"
  | "INVALID_DURABLE_SESSION_INPUT"
  | "INVALID_DURABLE_SESSION_RECORD"
  | "INVALID_DURABLE_SESSION_RECORD_TYPE"
  | "INVALID_DURABLE_SESSION_STATUS"
  | "INVALID_DURABLE_SESSION_STATE"
  | "INVALID_DURABLE_SESSION_PARTICIPANTS"
  | "INVALID_DURABLE_SESSION_PARTICIPANT"
  | "INVALID_DURABLE_SESSION_PARTICIPANT_KIND"
  | "UNKNOWN_DURABLE_SESSION_PARTICIPANT_WITHOUT_UNKNOWN"
  | "INVALID_DURABLE_SESSION_REFERENCES"
  | "INVALID_DURABLE_SESSION_REFERENCE"
  | "INVALID_DURABLE_SESSION_REFERENCE_KIND"
  | "INVALID_DURABLE_SESSION_REPOSITORIES"
  | "INVALID_DURABLE_SESSION_EXPIRATION"
  | "INVALID_DURABLE_SESSION_TERMINAL_STATE"
  | "INVALID_DURABLE_SESSION_TRANSITION"
  | "DURABLE_SESSION_NOT_FOUND"
  | "DURABLE_SESSION_NOT_MUTABLE"
  | "DURABLE_SESSION_CONFLICT"
  | "DURABLE_SESSION_ADAPTER_ID_MISMATCH"
  | "DURABLE_SESSION_ADAPTER_FAILURE"
  | "INVALID_DURABLE_SESSION_ADAPTER"
  | "INVALID_DURABLE_SESSION_ADAPTER_RESULT"
  | "INVALID_DURABLE_SESSION_ATTRIBUTION"
  | "INVALID_DURABLE_SESSION_RUNTIME"
  | "INVALID_DURABLE_SESSION_TIMESTAMP"
  | "INVALID_DURABLE_SESSION_TIME"
  | "INVALID_DURABLE_SESSION_NUMBER"
  | "INVALID_DURABLE_SESSION_FIELD"
  | "DUPLICATE_DURABLE_SESSION_VALUE";


export interface DurableSessionErrorOptions {
  readonly code:
    DurableSessionErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical durable-session structural/runtime failure.
 */
export class DurableSessionError
  extends Error {

  readonly code:
    DurableSessionErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      DurableSessionErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "DurableSessionError";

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


function sessionError(
  code:
    DurableSessionErrorCode,

  message:
    string,

  path?:
    string,
): DurableSessionError {
  return new DurableSessionError({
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
  DurableSessionRuntime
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
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_RUNTIME",
      "Durable session runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      DurableSessionRuntime
    >
    | undefined,
): DurableSessionRuntime {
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
  });
}


function createRuntimeId(
  runtime:
    DurableSessionRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "durableSession.runtime.createId",
  );

  return id;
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
    throw sessionError(
      "INVALID_DURABLE_SESSION_ATTRIBUTION",
      "Durable session attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "durableSessionAttribution.observerContextId",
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
        "durableSessionAttribution",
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
 * Portable session state.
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
 * Shared validation helpers.
 */
function validateCustomVocabulary(
  value:
    string,

  customValue:
    unknown,

  path:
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
    throw sessionError(
      "INVALID_DURABLE_SESSION_FIELD",
      `${path} is required for custom vocabulary.`,
      path,
    );
  }

  if (
    value !== "custom"
    && customValue !== undefined
  ) {
    throw sessionError(
      "INVALID_DURABLE_SESSION_FIELD",
      `${path} is permitted only for custom vocabulary.`,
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
    throw sessionError(
      "INVALID_DURABLE_SESSION_FIELD",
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
    throw sessionError(
      "INVALID_DURABLE_SESSION_FIELD",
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
    throw sessionError(
      "INVALID_DURABLE_SESSION_FIELD",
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
    throw sessionError(
      "INVALID_DURABLE_SESSION_TIMESTAMP",
      `${path} is not a valid timestamp.`,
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
    throw sessionError(
      "INVALID_DURABLE_SESSION_NUMBER",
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
      throw sessionError(
        "DUPLICATE_DURABLE_SESSION_VALUE",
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
