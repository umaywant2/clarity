/**
 * NIMMS / Persistence / Durable
 * Canonical durable memory-ledger object boundary.
 *
 * A DurableLedgerObject coordinates durable storage for one or more
 * canonical MemoryLedger aggregates through an injected adapter.
 *
 * It preserves:
 *
 *   - canonical MemoryLedger semantics;
 *   - append-only ledger history;
 *   - stable ledger identity;
 *   - monotonic durable revision;
 *   - optimistic revision checks;
 *   - immutable append and transition operations;
 *   - bounded ledger queries;
 *   - adapter independence;
 *   - explicit attribution and timestamps.
 *
 * It does NOT:
 *
 *   - implement a platform-specific Durable Object runtime;
 *   - rewrite existing memory entries;
 *   - infer truth from stored memory;
 *   - infer semantic equivalence;
 *   - resolve conflicts;
 *   - merge concurrent ledger revisions;
 *   - authorize access;
 *   - guarantee replication;
 *   - guarantee secure deletion;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   recorded              != true
 *   remembered            != verified
 *   append-only ledger    != durable storage
 *   durable adapter       != durability proven
 *   serialized update     != distributed transaction
 *   durable revision      != ledger sequence
 *   newer revision        != more accurate memory
 *   version conflict      != data corruption
 *   superseded            != erased
 *   retracted             != never recorded
 *   deleted               != securely destroyed
 */

import type {
  ReasoningAttribution,
} from "../../reasoning/reasoner";

import type {
  AppendMemoryEntryInput,
  MemoryLedger,
  MemoryLedgerId,
  MemoryLedgerQuery,
  MemoryLedgerQueryResult,
  MemoryLedgerRuntime,
  MemoryTransitionInput,
} from "../../memory/ledger";

import {
  appendMemoryEntry,
  assertMemoryLedger,
  createMemoryLedger,
  queryMemoryLedger,
  transitionMemoryEntry,
} from "../../memory/ledger";


/**
 * Structural discriminator.
 */
export const DURABLE_LEDGER_RECORD_TYPE =
  "nimms-durable-ledger-record" as const;


/**
 * Durable object revision.
 *
 * This revision belongs to the storage envelope. It is independent from
 * the sequence numbers inside the ledger.
 */
export type DurableLedgerRevision =
  number;


/**
 * Durable ledger lifecycle.
 *
 * Archived ledgers remain readable but reject append and transition
 * operations.
 */
export const DURABLE_LEDGER_STATUSES =
  Object.freeze([
    "active",
    "archived",
  ] as const);


export type DurableLedgerStatus =
  typeof DURABLE_LEDGER_STATUSES[number];


/**
 * Canonical durable envelope.
 */
export interface DurableLedgerRecord {
  readonly type:
    typeof DURABLE_LEDGER_RECORD_TYPE;

  readonly ledgerId:
    MemoryLedgerId;

  readonly revision:
    DurableLedgerRevision;

  readonly status:
    DurableLedgerStatus;

  readonly ledger:
    MemoryLedger;

  readonly createdAt:
    string;

  readonly updatedAt:
    string;

  readonly archivedAt?:
    string;
}


/**
 * Ledger creation.
 */
export interface CreateDurableLedgerInput {
  readonly attribution:
    ReasoningAttribution;

  readonly entries?:
    readonly AppendMemoryEntryInput[];
}


/**
 * Append request.
 */
export interface AppendDurableLedgerInput {
  readonly expectedRevision:
    DurableLedgerRevision;

  readonly entry:
    AppendMemoryEntryInput;
}


/**
 * Memory lifecycle transition request.
 *
 * The transition creates a new ledger entry. It does not modify the
 * historical target entry.
 */
export interface TransitionDurableLedgerEntryInput {
  readonly expectedRevision:
    DurableLedgerRevision;

  readonly transition:
    MemoryTransitionInput;
}


/**
 * Durable ledger lifecycle transition.
 */
export interface ArchiveDurableLedgerInput {
  readonly expectedRevision:
    DurableLedgerRevision;

  readonly reason:
    string;
}


/**
 * Adapter read result.
 */
export type DurableLedgerAdapterReadResult =
  | {
      readonly status:
        "success";

      readonly record:
        DurableLedgerRecord;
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


/**
 * Adapter write result.
 */
export type DurableLedgerAdapterWriteResult =
  | {
      readonly status:
        "success";

      readonly record:
        DurableLedgerRecord;
    }
  | {
      readonly status:
        "conflict";

      readonly currentRevision?:
        DurableLedgerRevision;
    }
  | {
      readonly status:
        "failed";

      readonly message:
        string;
    };


/**
 * Adapter delete result.
 */
export type DurableLedgerAdapterDeleteResult =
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
        DurableLedgerRevision;
    }
  | {
      readonly status:
        "failed";

      readonly message:
        string;
    };


/**
 * Platform-neutral durable-state adapter.
 *
 * A Cloudflare Durable Object, database, or other serialized state
 * provider belongs behind this interface.
 */
export interface DurableLedgerAdapter {
  read(
    ledgerId:
      MemoryLedgerId,
  ):
    | DurableLedgerAdapterReadResult
    | Promise<
        DurableLedgerAdapterReadResult
      >;

  create(
    record:
      DurableLedgerRecord,
  ):
    | DurableLedgerAdapterWriteResult
    | Promise<
        DurableLedgerAdapterWriteResult
      >;

  replace(
    input:
      {
        readonly record:
          DurableLedgerRecord;

        readonly expectedRevision:
          DurableLedgerRevision;
      },
  ):
    | DurableLedgerAdapterWriteResult
    | Promise<
        DurableLedgerAdapterWriteResult
      >;

  delete(
    input:
      {
        readonly ledgerId:
          MemoryLedgerId;

        readonly expectedRevision?:
          DurableLedgerRevision;
      },
  ):
    | DurableLedgerAdapterDeleteResult
    | Promise<
        DurableLedgerAdapterDeleteResult
      >;
}


/**
 * Shared runtime.
 *
 * The same clock and ID policy are supplied to the canonical ledger so
 * ledger timestamps and durable-envelope timestamps remain compatible.
 */
export interface DurableLedgerRuntime {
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
export interface CreateDurableLedgerObjectOptions {
  readonly adapter:
    DurableLedgerAdapter;

  readonly runtime?:
    Partial<
      DurableLedgerRuntime
    >;
}


/**
 * Public durable-ledger boundary.
 */
export interface DurableLedgerObject {
  create(
    input:
      CreateDurableLedgerInput,
  ): Promise<
    DurableLedgerRecord
  >;

  get(
    ledgerId:
      MemoryLedgerId,
  ): Promise<
    DurableLedgerRecord
    | undefined
  >;

  append(
    ledgerId:
      MemoryLedgerId,

    input:
      AppendDurableLedgerInput,
  ): Promise<
    DurableLedgerRecord
  >;

  transitionEntry(
    ledgerId:
      MemoryLedgerId,

    input:
      TransitionDurableLedgerEntryInput,
  ): Promise<
    DurableLedgerRecord
  >;

  query(
    ledgerId:
      MemoryLedgerId,

    query:
      MemoryLedgerQuery,
  ): Promise<
    MemoryLedgerQueryResult
  >;

  archive(
    ledgerId:
      MemoryLedgerId,

    input:
      ArchiveDurableLedgerInput,
  ): Promise<
    DurableLedgerRecord
  >;

  delete(
    ledgerId:
      MemoryLedgerId,

    expectedRevision?:
      DurableLedgerRevision,
  ): Promise<
    boolean
  >;
}


/**
 * Create the canonical durable ledger object.
 */
export function createDurableLedgerObject(
  options:
    CreateDurableLedgerObjectOptions,
): DurableLedgerObject {
  validateOptions(
    options,
  );

  const adapter =
    options.adapter;

  const runtime =
    createRuntime(
      options.runtime,
    );

  const ledgerRuntime:
    MemoryLedgerRuntime =
    Object.freeze({
      now:
        runtime.now,

      createId:
        runtime.createId,
    });

  let object:
    DurableLedgerObject;

  object = Object.freeze({
    async create(
      input:
        CreateDurableLedgerInput,
    ): Promise<
      DurableLedgerRecord
    > {
      validateCreateInput(
        input,
      );

      const ledger =
        createMemoryLedger({
          attribution:
            input.attribution,

          ...(input.entries
            !== undefined
            ? {
                entries:
                  input.entries,
              }
            : {}),

          runtime:
            ledgerRuntime,
        });

      const timestamp =
        runtime.now();

      validateTimestamp(
        timestamp,
        "durableLedger.createdAt",
      );

      const record:
        DurableLedgerRecord =
        deepFreeze({
          type:
            DURABLE_LEDGER_RECORD_TYPE,

          ledgerId:
            ledger.id,

          revision:
            0,

          status:
            "active",

          ledger,

          createdAt:
            timestamp,

          updatedAt:
            timestamp,
        });

      assertDurableLedgerRecord(
        record,
      );

      const result =
        await adapter.create(
          record,
        );

      return requireSuccessfulWrite(
        result,
        ledger.id,
      );
    },

    async get(
      ledgerId:
        MemoryLedgerId,
    ): Promise<
      DurableLedgerRecord
      | undefined
    > {
      validateRequiredString(
        ledgerId,
        "ledgerId",
      );

      const result =
        await adapter.read(
          ledgerId,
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
        throw ledgerObjectError(
          "DURABLE_LEDGER_ADAPTER_FAILURE",
          result.message,
        );
      }

      if (
        result.record.ledgerId
        !== ledgerId
      ) {
        throw ledgerObjectError(
          "DURABLE_LEDGER_ADAPTER_ID_MISMATCH",
          "Durable ledger adapter returned another ledger identity.",
        );
      }

      return result.record;
    },

    async append(
      ledgerId:
        MemoryLedgerId,

      input:
        AppendDurableLedgerInput,
    ): Promise<
      DurableLedgerRecord
    > {
      validateRequiredString(
        ledgerId,
        "ledgerId",
      );

      validateAppendInput(
        input,
      );

      const current =
        await object.get(
          ledgerId,
        );

      requireMutableRecord(
        current,
        ledgerId,
        input.expectedRevision,
      );

      const stored =
        requireValue(
          current,
          "Durable ledger is unavailable.",
        );

      const ledger =
        appendMemoryEntry(
          stored.ledger,
          input.entry,
          ledgerRuntime,
        );

      const timestamp =
        runtime.now();

      validateTimestamp(
        timestamp,
        "durableLedger.updatedAt",
      );

      const next =
        createNextRecord({
          current:
            stored,

          ledger,

          updatedAt:
            timestamp,
        });

      const result =
        await adapter.replace({
          record:
            next,

          expectedRevision:
            stored.revision,
        });

      return requireSuccessfulWrite(
        result,
        ledgerId,
      );
    },

    async transitionEntry(
      ledgerId:
        MemoryLedgerId,

      input:
        TransitionDurableLedgerEntryInput,
    ): Promise<
      DurableLedgerRecord
    > {
      validateRequiredString(
        ledgerId,
        "ledgerId",
      );

      validateEntryTransitionInput(
        input,
      );

      const current =
        await object.get(
          ledgerId,
        );

      requireMutableRecord(
        current,
        ledgerId,
        input.expectedRevision,
      );

      const stored =
        requireValue(
          current,
          "Durable ledger is unavailable.",
        );

      const ledger =
        transitionMemoryEntry(
          stored.ledger,
          input.transition,
          ledgerRuntime,
        );

      const timestamp =
        runtime.now();

      validateTimestamp(
        timestamp,
        "durableLedger.updatedAt",
      );

      const next =
        createNextRecord({
          current:
            stored,

          ledger,

          updatedAt:
            timestamp,
        });

      const result =
        await adapter.replace({
          record:
            next,

          expectedRevision:
            stored.revision,
        });

      return requireSuccessfulWrite(
        result,
        ledgerId,
      );
    },

    async query(
      ledgerId:
        MemoryLedgerId,

      query:
        MemoryLedgerQuery,
    ): Promise<
      MemoryLedgerQueryResult
    > {
      validateRequiredString(
        ledgerId,
        "ledgerId",
      );

      const current =
        await object.get(
          ledgerId,
        );

      if (
        current === undefined
      ) {
        throw ledgerObjectError(
          "DURABLE_LEDGER_NOT_FOUND",
          `Durable ledger ${ledgerId} was not found.`,
        );
      }

      return queryMemoryLedger(
        current.ledger,
        query,
      );
    },

    async archive(
      ledgerId:
        MemoryLedgerId,

      input:
        ArchiveDurableLedgerInput,
    ): Promise<
      DurableLedgerRecord
    > {
      validateRequiredString(
        ledgerId,
        "ledgerId",
      );

      validateArchiveInput(
        input,
      );

      const current =
        await object.get(
          ledgerId,
        );

      if (
        current === undefined
      ) {
        throw ledgerObjectError(
          "DURABLE_LEDGER_NOT_FOUND",
          `Durable ledger ${ledgerId} was not found.`,
        );
      }

      if (
        current.revision
        !== input.expectedRevision
      ) {
        throw ledgerObjectError(
          "DURABLE_LEDGER_CONFLICT",
          "Durable ledger revision does not match expectedRevision.",
        );
      }

      if (
        current.status === "archived"
      ) {
        return current;
      }

      const timestamp =
        runtime.now();

      validateTimestamp(
        timestamp,
        "durableLedger.archivedAt",
      );

      const record:
        DurableLedgerRecord =
        deepFreeze({
          ...current,

          revision:
            current.revision + 1,

          status:
            "archived",

          updatedAt:
            timestamp,

          archivedAt:
            timestamp,
        });

      assertDurableLedgerRecord(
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
        ledgerId,
      );
    },

    async delete(
      ledgerId:
        MemoryLedgerId,

      expectedRevision?:
        DurableLedgerRevision,
    ): Promise<
      boolean
    > {
      validateRequiredString(
        ledgerId,
        "ledgerId",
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
          ledgerId,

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
        throw ledgerObjectError(
          "DURABLE_LEDGER_CONFLICT",
          "Durable ledger deletion encountered a revision conflict.",
        );
      }

      throw ledgerObjectError(
        "DURABLE_LEDGER_ADAPTER_FAILURE",
        result.message,
      );
    },
  });

  return object;
}


/**
 * Create an in-memory adapter for deterministic tests.
 *
 * This adapter is not durable. It tests the durable-ledger contract
 * without coupling the canonical boundary to one platform.
 */
export function createInMemoryDurableLedgerAdapter():
  DurableLedgerAdapter {

  const records =
    new Map<
      MemoryLedgerId,
      DurableLedgerRecord
    >();

  return Object.freeze({
    read(
      ledgerId:
        MemoryLedgerId,
    ): DurableLedgerAdapterReadResult {
      const record =
        records.get(
          ledgerId,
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
              cloneDurableLedgerRecord(
                record,
              ),
          };
    },

    create(
      record:
        DurableLedgerRecord,
    ): DurableLedgerAdapterWriteResult {
      assertDurableLedgerRecord(
        record,
      );

      const current =
        records.get(
          record.ledgerId,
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
        record.ledgerId,
        cloneDurableLedgerRecord(
          record,
        ),
      );

      return {
        status:
          "success",

        record:
          cloneDurableLedgerRecord(
            record,
          ),
      };
    },

    replace(
      input:
        {
          readonly record:
            DurableLedgerRecord;

          readonly expectedRevision:
            DurableLedgerRevision;
        },
    ): DurableLedgerAdapterWriteResult {
      assertDurableLedgerRecord(
        input.record,
      );

      const current =
        records.get(
          input.record.ledgerId,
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
        input.record.ledgerId,
        cloneDurableLedgerRecord(
          input.record,
        ),
      );

      return {
        status:
          "success",

        record:
          cloneDurableLedgerRecord(
            input.record,
          ),
      };
    },

    delete(
      input:
        {
          readonly ledgerId:
            MemoryLedgerId;

          readonly expectedRevision?:
            DurableLedgerRevision;
        },
    ): DurableLedgerAdapterDeleteResult {
      const current =
        records.get(
          input.ledgerId,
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
        input.ledgerId,
      );

      return {
        status:
          "success",
      };
    },
  });
}


/**
 * Validate a durable ledger crossing adapter or transport boundaries.
 */
export function assertDurableLedgerRecord(
  value:
    unknown,
): asserts value is DurableLedgerRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_RECORD",
      "Durable ledger record must be an ordinary object.",
    );
  }

  if (
    value.type
    !== DURABLE_LEDGER_RECORD_TYPE
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_RECORD_TYPE",
      "Durable ledger record has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.ledgerId,
    "durableLedger.ledgerId",
  );

  validateNonNegativeInteger(
    value.revision,
    "durableLedger.revision",
  );

  if (
    !isDurableLedgerStatus(
      value.status,
    )
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_STATUS",
      "Durable ledger has an unsupported status.",
    );
  }

  assertMemoryLedger(
    value.ledger,
  );

  if (
    value.ledger.id
    !== value.ledgerId
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_IDENTITY",
      "Durable ledger envelope identity must match the canonical ledger identity.",
    );
  }

  validateTimestamp(
    value.createdAt,
    "durableLedger.createdAt",
  );

  validateTimestamp(
    value.updatedAt,
    "durableLedger.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.createdAt,
    )
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_TIME",
      "Durable ledger updatedAt cannot precede createdAt.",
    );
  }

  if (
    value.archivedAt !== undefined
  ) {
    validateTimestamp(
      value.archivedAt,
      "durableLedger.archivedAt",
    );

    if (
      Date.parse(
        value.archivedAt,
      ) < Date.parse(
        value.createdAt,
      )
    ) {
      throw ledgerObjectError(
        "INVALID_DURABLE_LEDGER_TIME",
        "Durable ledger archivedAt cannot precede createdAt.",
      );
    }
  }

  if (
    (
      value.status === "archived"
    ) !== (
      value.archivedAt !== undefined
    )
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_ARCHIVE_STATE",
      "Archived ledger requires archivedAt, and active ledger must not declare archivedAt.",
    );
  }
}


/**
 * Non-throwing record guard.
 */
export function isDurableLedgerRecord(
  value:
    unknown,
): value is DurableLedgerRecord {
  try {
    assertDurableLedgerRecord(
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
export function isDurableLedgerStatus(
  value:
    unknown,
): value is DurableLedgerStatus {
  return includesString(
    DURABLE_LEDGER_STATUSES,
    value,
  );
}


/**
 * Build the next durable envelope around a canonically produced ledger.
 */
function createNextRecord(
  input:
    {
      readonly current:
        DurableLedgerRecord;

      readonly ledger:
        MemoryLedger;

      readonly updatedAt:
        string;
    },
): DurableLedgerRecord {
  if (
    input.current.status !== "active"
  ) {
    throw ledgerObjectError(
      "DURABLE_LEDGER_NOT_MUTABLE",
      "Archived durable ledger cannot be modified.",
    );
  }

  if (
    input.ledger.id
    !== input.current.ledgerId
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_IDENTITY",
      "Updated canonical ledger changed durable ledger identity.",
    );
  }

  const record:
    DurableLedgerRecord =
    deepFreeze({
      ...input.current,

      revision:
        input.current.revision + 1,

      ledger:
        input.ledger,

      updatedAt:
        input.updatedAt,
    });

  assertDurableLedgerRecord(
    record,
  );

  return record;
}


/**
 * Require a ledger suitable for mutation.
 */
function requireMutableRecord(
  current:
    DurableLedgerRecord
    | undefined,

  ledgerId:
    MemoryLedgerId,

  expectedRevision:
    DurableLedgerRevision,
): asserts current is DurableLedgerRecord {
  if (
    current === undefined
  ) {
    throw ledgerObjectError(
      "DURABLE_LEDGER_NOT_FOUND",
      `Durable ledger ${ledgerId} was not found.`,
    );
  }

  if (
    current.revision
    !== expectedRevision
  ) {
    throw ledgerObjectError(
      "DURABLE_LEDGER_CONFLICT",
      "Durable ledger revision does not match expectedRevision.",
    );
  }

  if (
    current.status !== "active"
  ) {
    throw ledgerObjectError(
      "DURABLE_LEDGER_NOT_MUTABLE",
      "Archived durable ledger cannot be modified.",
    );
  }
}


/**
 * Validate and return an adapter write.
 */
function requireSuccessfulWrite(
  result:
    DurableLedgerAdapterWriteResult,

  expectedLedgerId:
    MemoryLedgerId,
): DurableLedgerRecord {
  validateWriteResult(
    result,
  );

  if (
    result.status === "conflict"
  ) {
    throw ledgerObjectError(
      "DURABLE_LEDGER_CONFLICT",
      "Durable ledger write encountered a revision conflict.",
    );
  }

  if (
    result.status === "failed"
  ) {
    throw ledgerObjectError(
      "DURABLE_LEDGER_ADAPTER_FAILURE",
      result.message,
    );
  }

  if (
    result.record.ledgerId
    !== expectedLedgerId
  ) {
    throw ledgerObjectError(
      "DURABLE_LEDGER_ADAPTER_ID_MISMATCH",
      "Durable ledger adapter returned another ledger identity.",
    );
  }

  return result.record;
}


/**
 * Construction validation.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateDurableLedgerObjectOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_OPTIONS",
      "Durable ledger object options must be an ordinary object.",
    );
  }

  validateAdapter(
    value.adapter,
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
): asserts value is CreateDurableLedgerInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_INPUT",
      "Durable ledger creation input must be an ordinary object.",
    );
  }

  validateAttribution(
    value.attribution,
  );

  if (
    value.entries !== undefined
    && !Array.isArray(
      value.entries,
    )
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_INPUT",
      "Initial durable ledger entries must be an array.",
    );
  }
}


function validateAppendInput(
  value:
    unknown,
): asserts value is AppendDurableLedgerInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_INPUT",
      "Durable ledger append input must be an ordinary object.",
    );
  }

  validateNonNegativeInteger(
    value.expectedRevision,
    "durableLedgerAppend.expectedRevision",
  );

  if (
    !isOrdinaryRecord(
      value.entry,
    )
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_INPUT",
      "Durable ledger append requires an entry object.",
    );
  }
}


function validateEntryTransitionInput(
  value:
    unknown,
): asserts value is TransitionDurableLedgerEntryInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_INPUT",
      "Durable ledger entry transition must be an ordinary object.",
    );
  }

  validateNonNegativeInteger(
    value.expectedRevision,
    "durableLedgerTransition.expectedRevision",
  );

  if (
    !isOrdinaryRecord(
      value.transition,
    )
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_INPUT",
      "Durable ledger entry transition requires a transition object.",
    );
  }
}


function validateArchiveInput(
  value:
    unknown,
): asserts value is ArchiveDurableLedgerInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_INPUT",
      "Durable ledger archive input must be an ordinary object.",
    );
  }

  validateNonNegativeInteger(
    value.expectedRevision,
    "durableLedgerArchive.expectedRevision",
  );

  validateRequiredString(
    value.reason,
    "durableLedgerArchive.reason",
  );
}


/**
 * Adapter validation.
 */
function validateAdapter(
  value:
    unknown,
): asserts value is DurableLedgerAdapter {
  if (
    !isOrdinaryRecord(
      value,
    )
    || typeof value.read !== "function"
    || typeof value.create !== "function"
    || typeof value.replace !== "function"
    || typeof value.delete !== "function"
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_ADAPTER",
      "Durable ledger adapter is invalid.",
    );
  }
}


function validateReadResult(
  value:
    unknown,
): asserts value is DurableLedgerAdapterReadResult {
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
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_ADAPTER_RESULT",
      "Durable ledger adapter returned an invalid read result.",
    );
  }

  if (
    value.status === "success"
  ) {
    assertDurableLedgerRecord(
      value.record,
    );
  }

  if (
    value.status === "failed"
  ) {
    validateRequiredString(
      value.message,
      "durableLedgerAdapter.message",
    );
  }
}


function validateWriteResult(
  value:
    unknown,
): asserts value is DurableLedgerAdapterWriteResult {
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
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_ADAPTER_RESULT",
      "Durable ledger adapter returned an invalid write result.",
    );
  }

  if (
    value.status === "success"
  ) {
    assertDurableLedgerRecord(
      value.record,
    );
  }

  if (
    value.status === "conflict"
    && value.currentRevision
      !== undefined
  ) {
    validateNonNegativeInteger(
      value.currentRevision,
      "durableLedgerAdapter.currentRevision",
    );
  }

  if (
    value.status === "failed"
  ) {
    validateRequiredString(
      value.message,
      "durableLedgerAdapter.message",
    );
  }
}


function validateDeleteResult(
  value:
    unknown,
): asserts value is DurableLedgerAdapterDeleteResult {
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
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_ADAPTER_RESULT",
      "Durable ledger adapter returned an invalid delete result.",
    );
  }

  if (
    value.status === "conflict"
    && value.currentRevision
      !== undefined
  ) {
    validateNonNegativeInteger(
      value.currentRevision,
      "durableLedgerAdapter.currentRevision",
    );
  }

  if (
    value.status === "failed"
  ) {
    validateRequiredString(
      value.message,
      "durableLedgerAdapter.message",
    );
  }
}


/**
 * Error vocabulary.
 */
export type DurableLedgerErrorCode =
  | "INVALID_DURABLE_LEDGER_OPTIONS"
  | "INVALID_DURABLE_LEDGER_INPUT"
  | "INVALID_DURABLE_LEDGER_RECORD"
  | "INVALID_DURABLE_LEDGER_RECORD_TYPE"
  | "INVALID_DURABLE_LEDGER_STATUS"
  | "INVALID_DURABLE_LEDGER_IDENTITY"
  | "INVALID_DURABLE_LEDGER_ARCHIVE_STATE"
  | "INVALID_DURABLE_LEDGER_TIME"
  | "DURABLE_LEDGER_NOT_FOUND"
  | "DURABLE_LEDGER_NOT_MUTABLE"
  | "DURABLE_LEDGER_CONFLICT"
  | "DURABLE_LEDGER_ADAPTER_ID_MISMATCH"
  | "DURABLE_LEDGER_ADAPTER_FAILURE"
  | "INVALID_DURABLE_LEDGER_ADAPTER"
  | "INVALID_DURABLE_LEDGER_ADAPTER_RESULT"
  | "INVALID_DURABLE_LEDGER_ATTRIBUTION"
  | "INVALID_DURABLE_LEDGER_RUNTIME"
  | "INVALID_DURABLE_LEDGER_TIMESTAMP"
  | "INVALID_DURABLE_LEDGER_NUMBER"
  | "INVALID_DURABLE_LEDGER_FIELD";


export interface DurableLedgerErrorOptions {
  readonly code:
    DurableLedgerErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical durable-ledger structural/runtime failure.
 */
export class DurableLedgerError
  extends Error {

  readonly code:
    DurableLedgerErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      DurableLedgerErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "DurableLedgerError";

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


function ledgerObjectError(
  code:
    DurableLedgerErrorCode,

  message:
    string,

  path?:
    string,
): DurableLedgerError {
  return new DurableLedgerError({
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
  DurableLedgerRuntime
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
      && typeof value.createId
        !== "function"
    )
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_RUNTIME",
      "Durable ledger runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      DurableLedgerRuntime
    >
    | undefined,
): DurableLedgerRuntime {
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


/**
 * Attribution validation.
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
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_ATTRIBUTION",
      "Durable ledger attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "durableLedgerAttribution.observerContextId",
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
        "durableLedgerAttribution",
      );
    }
  }
}


/**
 * Adapter-boundary clone.
 */
function cloneDurableLedgerRecord(
  value:
    DurableLedgerRecord,
): DurableLedgerRecord {
  return deepFreeze({
    ...value,

    ledger:
      value.ledger,
  });
}


/**
 * Shared validation helpers.
 */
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
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_FIELD",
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
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_TIMESTAMP",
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
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_NUMBER",
      `${path} must be a non-negative safe integer.`,
      path,
    );
  }
}


function requireValue<T>(
  value:
    T
    | undefined,

  message:
    string,
): T {
  if (
    value === undefined
  ) {
    throw ledgerObjectError(
      "INVALID_DURABLE_LEDGER_FIELD",
      message,
    );
  }

  return value;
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
