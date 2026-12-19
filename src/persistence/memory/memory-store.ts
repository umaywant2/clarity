/**
 * NIMMS / Persistence / Memory
 * Canonical in-memory persistence composition.
 *
 * A MemoryPersistenceStore composes the in-memory adapters for:
 *
 *   - observations;
 *   - relations;
 *   - states;
 *   - decisions;
 *   - lineage.
 *
 * It preserves:
 *
 *   - repository boundaries;
 *   - repository-specific validation;
 *   - optimistic concurrency;
 *   - bounded queries;
 *   - immutable repository results;
 *   - shared runtime configuration;
 *   - explicit attribution;
 *   - isolated store instances.
 *
 * It does NOT:
 *
 *   - provide durable persistence;
 *   - survive process termination;
 *   - replicate records;
 *   - encrypt records;
 *   - authorize access;
 *   - enforce cross-repository referential integrity;
 *   - provide cross-repository transactions;
 *   - infer relationships between stored records;
 *   - guarantee secure deletion;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   in memory             != durable
 *   stored               != verified
 *   shared store         != shared transaction
 *   referenced ID        != referenced record verified
 *   operation succeeded  != operation persisted externally
 *   isolated instance    != isolated security boundary
 *   cleared              != securely destroyed
 *   repository order     != causal order
 */

import type {
  ReasoningAttribution,
} from "../../reasoning/reasoner";

import type {
  ObservationRepository,
  ObservationRepositoryRuntime,
} from "../observation-repository";

import {
  createInMemoryObservationRepositoryAdapter,
  createObservationRepository,
} from "../observation-repository";

import type {
  RelationRepository,
  RelationRepositoryRuntime,
} from "../relation-repository";

import {
  createInMemoryRelationRepositoryAdapter,
  createRelationRepository,
} from "../relation-repository";

import type {
  StateRepository,
  StateRepositoryRuntime,
} from "../state-repository";

import {
  createInMemoryStateRepositoryAdapter,
  createStateRepository,
} from "../state-repository";

import type {
  DecisionRepository,
  DecisionRepositoryRuntime,
} from "../decision-repository";

import {
  createDecisionRepository,
  createInMemoryDecisionRepositoryAdapter,
} from "../decision-repository";

import type {
  LineageRepository,
  LineageRepositoryRuntime,
} from "../lineage-repository";

import {
  createInMemoryLineageRepositoryAdapter,
  createLineageRepository,
} from "../lineage-repository";


/**
 * Structural discriminator.
 */
export const MEMORY_PERSISTENCE_STORE_TYPE =
  "nimms-memory-persistence-store" as const;


/**
 * Stable store identity.
 */
export type MemoryPersistenceStoreId =
  string;


/**
 * Store lifecycle.
 *
 * A disposed store rejects repository access through the store boundary.
 * Existing repository references cannot be revoked retroactively.
 */
export const MEMORY_PERSISTENCE_STORE_STATUSES =
  Object.freeze([
    "active",
    "disposed",
  ] as const);


export type MemoryPersistenceStoreStatus =
  typeof MEMORY_PERSISTENCE_STORE_STATUSES[number];


/**
 * Runtime shared by all repositories in one store.
 *
 * Repository version generation remains explicit and independent from
 * record timestamps.
 */
export interface MemoryPersistenceStoreRuntime {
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
        string
        | undefined,
    ) => string;
}


/**
 * Store construction.
 */
export interface CreateMemoryPersistenceStoreOptions {
  readonly id?:
    MemoryPersistenceStoreId;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      MemoryPersistenceStoreRuntime
    >;
}


/**
 * Repository collection exposed by the store.
 */
export interface MemoryPersistenceRepositories {
  readonly observations:
    ObservationRepository;

  readonly relations:
    RelationRepository;

  readonly states:
    StateRepository;

  readonly decisions:
    DecisionRepository;

  readonly lineage:
    LineageRepository;
}


/**
 * Introspection snapshot.
 *
 * This snapshot describes store identity and lifecycle only. It does not
 * copy or expose repository records.
 */
export interface MemoryPersistenceStoreSnapshot {
  readonly id:
    MemoryPersistenceStoreId;

  readonly type:
    typeof MEMORY_PERSISTENCE_STORE_TYPE;

  readonly status:
    MemoryPersistenceStoreStatus;

  readonly repositoryIds:
    {
      readonly observations:
        string;

      readonly relations:
        string;

      readonly states:
        string;

      readonly decisions:
        string;

      readonly lineage:
        string;
    };

  readonly createdAt:
    string;

  readonly disposedAt?:
    string;

  readonly unknowns:
    readonly string[];
}


/**
 * Canonical in-memory persistence store.
 */
export interface MemoryPersistenceStore {
  readonly id:
    MemoryPersistenceStoreId;

  readonly type:
    typeof MEMORY_PERSISTENCE_STORE_TYPE;

  readonly repositories:
    MemoryPersistenceRepositories;

  /**
   * Return the repository collection while the store is active.
   */
  getRepositories():
    MemoryPersistenceRepositories;

  /**
   * Return store metadata without reading repository contents.
   */
  inspect():
    MemoryPersistenceStoreSnapshot;

  /**
   * Mark the store disposed.
   *
   * Disposal releases this store's own references. It does not prove
   * secure destruction and cannot revoke repository references already
   * retained by callers.
   */
  dispose():
    MemoryPersistenceStoreSnapshot;
}


/**
 * Create one isolated in-memory persistence store.
 *
 * Every invocation creates new adapter instances and therefore a new,
 * initially empty record space.
 */
export function createMemoryPersistenceStore(
  options:
    CreateMemoryPersistenceStoreOptions,
): MemoryPersistenceStore {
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

  const id =
    options.id
    ?? createRuntimeId(
      runtime,
      "memory_persistence_store",
    );

  const createdAt =
    runtime.now();

  validateTimestamp(
    createdAt,
    "memoryPersistenceStore.createdAt",
  );

  const repositories:
    MemoryPersistenceRepositories =
    Object.freeze({
      observations:
        createObservationRepository({
          id:
            `${id}:observations`,

          adapter:
            createInMemoryObservationRepositoryAdapter(),

          attribution,

          runtime:
            observationRuntime(
              runtime,
            ),
        }),

      relations:
        createRelationRepository({
          id:
            `${id}:relations`,

          adapter:
            createInMemoryRelationRepositoryAdapter(),

          attribution,

          runtime:
            relationRuntime(
              runtime,
            ),
        }),

      states:
        createStateRepository({
          id:
            `${id}:states`,

          adapter:
            createInMemoryStateRepositoryAdapter(),

          attribution,

          runtime:
            stateRuntime(
              runtime,
            ),
        }),

      decisions:
        createDecisionRepository({
          id:
            `${id}:decisions`,

          adapter:
            createInMemoryDecisionRepositoryAdapter(),

          attribution,

          runtime:
            decisionRuntime(
              runtime,
            ),
        }),

      lineage:
        createLineageRepository({
          id:
            `${id}:lineage`,

          adapter:
            createInMemoryLineageRepositoryAdapter(),

          attribution,

          runtime:
            lineageRuntime(
              runtime,
            ),
        }),
    });

  let status:
    MemoryPersistenceStoreStatus =
    "active";

  let disposedAt:
    string
    | undefined;

  const inspect =
    ():
      MemoryPersistenceStoreSnapshot =>
      createSnapshot({
        id,
        status,
        repositories,
        createdAt,
        ...(disposedAt !== undefined
          ? { disposedAt }
          : {}),
      });

  const store:
    MemoryPersistenceStore = {
      id,

      type:
        MEMORY_PERSISTENCE_STORE_TYPE,

      repositories,

      getRepositories():
        MemoryPersistenceRepositories {
        if (
          status !== "active"
        ) {
          throw storeError(
            "MEMORY_PERSISTENCE_STORE_DISPOSED",
            "Disposed memory persistence store cannot provide repository access.",
          );
        }

        return repositories;
      },

      inspect,

      dispose():
        MemoryPersistenceStoreSnapshot {
        if (
          status === "disposed"
        ) {
          return inspect();
        }

        const timestamp =
          runtime.now();

        validateTimestamp(
          timestamp,
          "memoryPersistenceStore.disposedAt",
        );

        status =
          "disposed";

        disposedAt =
          timestamp;

        return inspect();
      },
    };

  assertMemoryPersistenceStore(
    store,
  );

  return Object.freeze(
    store,
  );
}


/**
 * Validate a store crossing module or test boundaries.
 *
 * Repository functions are validated structurally. Their internal
 * adapter state remains private.
 */
export function assertMemoryPersistenceStore(
  value:
    unknown,
): asserts value is MemoryPersistenceStore {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_STORE",
      "Memory persistence store must be an ordinary object.",
    );
  }

  if (
    value.type
    !== MEMORY_PERSISTENCE_STORE_TYPE
  ) {
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_STORE_TYPE",
      "Memory persistence store has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "memoryPersistenceStore.id",
  );

  validateRepositories(
    value.repositories,
  );

  if (
    typeof value.getRepositories
      !== "function"
    || typeof value.inspect
      !== "function"
    || typeof value.dispose
      !== "function"
  ) {
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_STORE",
      "Memory persistence store operations are invalid.",
    );
  }
}


/**
 * Non-throwing store guard.
 */
export function isMemoryPersistenceStore(
  value:
    unknown,
): value is MemoryPersistenceStore {
  try {
    assertMemoryPersistenceStore(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate an introspection snapshot.
 */
export function assertMemoryPersistenceStoreSnapshot(
  value:
    unknown,
): asserts value is MemoryPersistenceStoreSnapshot {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_STORE_SNAPSHOT",
      "Memory persistence store snapshot must be an ordinary object.",
    );
  }

  if (
    value.type
    !== MEMORY_PERSISTENCE_STORE_TYPE
  ) {
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_STORE_TYPE",
      "Memory persistence store snapshot has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "memoryPersistenceStoreSnapshot.id",
  );

  if (
    !isMemoryPersistenceStoreStatus(
      value.status,
    )
  ) {
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_STORE_STATUS",
      "Memory persistence store snapshot has an unsupported status.",
    );
  }

  validateRepositoryIds(
    value.repositoryIds,
  );

  validateTimestamp(
    value.createdAt,
    "memoryPersistenceStoreSnapshot.createdAt",
  );

  if (
    value.disposedAt !== undefined
  ) {
    validateTimestamp(
      value.disposedAt,
      "memoryPersistenceStoreSnapshot.disposedAt",
    );
  }

  validateStringCollection(
    value.unknowns,
    "memoryPersistenceStoreSnapshot.unknowns",
  );

  if (
    value.status === "active"
    && value.disposedAt !== undefined
  ) {
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_STORE_SNAPSHOT",
      "Active store snapshot cannot declare disposedAt.",
    );
  }

  if (
    value.status === "disposed"
    && value.disposedAt === undefined
  ) {
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_STORE_SNAPSHOT",
      "Disposed store snapshot requires disposedAt.",
    );
  }

  if (
    value.disposedAt !== undefined
    && Date.parse(
      value.disposedAt,
    ) < Date.parse(
      value.createdAt,
    )
  ) {
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_STORE_TIME",
      "Memory persistence store disposedAt cannot precede createdAt.",
    );
  }
}


/**
 * Non-throwing snapshot guard.
 */
export function isMemoryPersistenceStoreSnapshot(
  value:
    unknown,
): value is MemoryPersistenceStoreSnapshot {
  try {
    assertMemoryPersistenceStoreSnapshot(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Vocabulary guard.
 */
export function isMemoryPersistenceStoreStatus(
  value:
    unknown,
): value is MemoryPersistenceStoreStatus {
  return includesString(
    MEMORY_PERSISTENCE_STORE_STATUSES,
    value,
  );
}


/**
 * Create immutable store metadata.
 */
function createSnapshot(
  input:
    {
      readonly id:
        MemoryPersistenceStoreId;

      readonly status:
        MemoryPersistenceStoreStatus;

      readonly repositories:
        MemoryPersistenceRepositories;

      readonly createdAt:
        string;

      readonly disposedAt?:
        string;
    },
): MemoryPersistenceStoreSnapshot {
  const snapshot:
    MemoryPersistenceStoreSnapshot = {
      id:
        input.id,

      type:
        MEMORY_PERSISTENCE_STORE_TYPE,

      status:
        input.status,

      repositoryIds: {
        observations:
          input.repositories
            .observations.id,

        relations:
          input.repositories
            .relations.id,

        states:
          input.repositories
            .states.id,

        decisions:
          input.repositories
            .decisions.id,

        lineage:
          input.repositories
            .lineage.id,
      },

      createdAt:
        input.createdAt,

      ...(input.disposedAt
        !== undefined
        ? {
            disposedAt:
              input.disposedAt,
          }
        : {}),

      unknowns: [
        "In-memory repository contents do not survive process termination.",
        "Repository references retained before disposal cannot be revoked by the store.",
        "Disposal does not independently establish secure destruction of every in-memory copy.",
      ],
    };

  assertMemoryPersistenceStoreSnapshot(
    snapshot,
  );

  return deepFreeze(
    snapshot,
  );
}


/**
 * Repository validation.
 */
function validateRepositories(
  value:
    unknown,
): asserts value is MemoryPersistenceRepositories {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_REPOSITORIES",
      "Memory persistence repositories must be an ordinary object.",
    );
  }

  validateRepository(
    value.observations,
    "memoryPersistenceStore.repositories.observations",
  );

  validateRepository(
    value.relations,
    "memoryPersistenceStore.repositories.relations",
  );

  validateRepository(
    value.states,
    "memoryPersistenceStore.repositories.states",
  );

  validateRepository(
    value.decisions,
    "memoryPersistenceStore.repositories.decisions",
  );

  validateRepository(
    value.lineage,
    "memoryPersistenceStore.repositories.lineage",
  );
}


/**
 * All composed repositories expose the same operation surface.
 */
function validateRepository(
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
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_REPOSITORY",
      `${path} must be an ordinary object.`,
      path,
    );
  }

  validateRequiredString(
    value.id,
    `${path}.id`,
  );

  for (
    const operation
    of [
      "get",
      "create",
      "replace",
      "delete",
      "query",
    ] as const
  ) {
    if (
      typeof value[operation]
      !== "function"
    ) {
      throw storeError(
        "INVALID_MEMORY_PERSISTENCE_REPOSITORY",
        `${path}.${operation} must be a function.`,
        `${path}.${operation}`,
      );
    }
  }
}


function validateRepositoryIds(
  value:
    unknown,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_REPOSITORY_IDS",
      "Repository IDs must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observations,
    "repositoryIds.observations",
  );

  validateRequiredString(
    value.relations,
    "repositoryIds.relations",
  );

  validateRequiredString(
    value.states,
    "repositoryIds.states",
  );

  validateRequiredString(
    value.decisions,
    "repositoryIds.decisions",
  );

  validateRequiredString(
    value.lineage,
    "repositoryIds.lineage",
  );

  assertUniqueStrings(
    [
      value.observations,
      value.relations,
      value.states,
      value.decisions,
      value.lineage,
    ],
    "memoryPersistenceStoreSnapshot.repositoryIds",
  );
}


/**
 * Adapt the shared runtime to each repository's structural runtime.
 *
 * These adapters preserve one clock and one ID/version policy without
 * coupling repository implementations to the store.
 */
function observationRuntime(
  runtime:
    MemoryPersistenceStoreRuntime,
): ObservationRepositoryRuntime {
  return Object.freeze({
    now:
      runtime.now,

    createId:
      runtime.createId,

    createVersion:
      runtime.createVersion,
  });
}


function relationRuntime(
  runtime:
    MemoryPersistenceStoreRuntime,
): RelationRepositoryRuntime {
  return Object.freeze({
    now:
      runtime.now,

    createId:
      runtime.createId,

    createVersion:
      runtime.createVersion,
  });
}


function stateRuntime(
  runtime:
    MemoryPersistenceStoreRuntime,
): StateRepositoryRuntime {
  return Object.freeze({
    now:
      runtime.now,

    createId:
      runtime.createId,

    createVersion:
      runtime.createVersion,
  });
}


function decisionRuntime(
  runtime:
    MemoryPersistenceStoreRuntime,
): DecisionRepositoryRuntime {
  return Object.freeze({
    now:
      runtime.now,

    createId:
      runtime.createId,

    createVersion:
      runtime.createVersion,
  });
}


function lineageRuntime(
  runtime:
    MemoryPersistenceStoreRuntime,
): LineageRepositoryRuntime {
  return Object.freeze({
    now:
      runtime.now,

    createId:
      runtime.createId,

    createVersion:
      runtime.createVersion,
  });
}


/**
 * Store error vocabulary.
 */
export type MemoryPersistenceStoreErrorCode =
  | "INVALID_MEMORY_PERSISTENCE_STORE_OPTIONS"
  | "INVALID_MEMORY_PERSISTENCE_STORE"
  | "INVALID_MEMORY_PERSISTENCE_STORE_TYPE"
  | "INVALID_MEMORY_PERSISTENCE_STORE_STATUS"
  | "INVALID_MEMORY_PERSISTENCE_STORE_SNAPSHOT"
  | "INVALID_MEMORY_PERSISTENCE_STORE_TIME"
  | "INVALID_MEMORY_PERSISTENCE_REPOSITORIES"
  | "INVALID_MEMORY_PERSISTENCE_REPOSITORY"
  | "INVALID_MEMORY_PERSISTENCE_REPOSITORY_IDS"
  | "MEMORY_PERSISTENCE_STORE_DISPOSED"
  | "INVALID_MEMORY_PERSISTENCE_STORE_ATTRIBUTION"
  | "INVALID_MEMORY_PERSISTENCE_STORE_RUNTIME"
  | "INVALID_MEMORY_PERSISTENCE_STORE_TIMESTAMP"
  | "INVALID_MEMORY_PERSISTENCE_STORE_FIELD"
  | "DUPLICATE_MEMORY_PERSISTENCE_STORE_VALUE";


export interface MemoryPersistenceStoreErrorOptions {
  readonly code:
    MemoryPersistenceStoreErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical store structural/runtime failure.
 */
export class MemoryPersistenceStoreError
  extends Error {

  readonly code:
    MemoryPersistenceStoreErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      MemoryPersistenceStoreErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "MemoryPersistenceStoreError";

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


function storeError(
  code:
    MemoryPersistenceStoreErrorCode,

  message:
    string,

  path?:
    string,
): MemoryPersistenceStoreError {
  return new MemoryPersistenceStoreError({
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
 * Construction validation.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateMemoryPersistenceStoreOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_STORE_OPTIONS",
      "Memory persistence store options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "memoryPersistenceStore.id",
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
 * Runtime.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  MemoryPersistenceStoreRuntime
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.now !== undefined
      && typeof value.now
        !== "function"
    )
    || (
      value.createId !== undefined
      && typeof value.createId
        !== "function"
    )
    || (
      value.createVersion !== undefined
      && typeof value.createVersion
        !== "function"
    )
  ) {
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_STORE_RUNTIME",
      "Memory persistence store runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      MemoryPersistenceStoreRuntime
    >
    | undefined,
): MemoryPersistenceStoreRuntime {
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
    MemoryPersistenceStoreRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "memoryPersistenceStore.runtime.createId",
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
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_STORE_ATTRIBUTION",
      "Memory persistence store attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "memoryPersistenceStoreAttribution.observerContextId",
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
        "memoryPersistenceStoreAttribution",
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
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_STORE_FIELD",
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
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_STORE_FIELD",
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
    throw storeError(
      "INVALID_MEMORY_PERSISTENCE_STORE_TIMESTAMP",
      `${path} is not a valid timestamp.`,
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
      throw storeError(
        "DUPLICATE_MEMORY_PERSISTENCE_STORE_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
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
