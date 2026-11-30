/**
 * NIMMS / Memory
 * Canonical memory snapshot boundary.
 *
 * A MemorySnapshot captures an immutable view of a MemoryLedger at an
 * explicit append sequence.
 *
 * It preserves:
 *
 *   - source ledger identity;
 *   - snapshot identity;
 *   - explicit ledger sequence boundary;
 *   - entries visible at that boundary;
 *   - effective lifecycle state at that boundary;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - attribution and capture time.
 *
 * It does NOT:
 *
 *   - mutate the ledger;
 *   - replace the ledger;
 *   - infer truth from captured state;
 *   - infer future lifecycle state;
 *   - erase later entries;
 *   - make historical state current;
 *   - provide durable persistence;
 *   - provide cryptographic integrity;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   snapshot             != source ledger
 *   captured             != true
 *   historical view      != current state
 *   snapshot sequence    != trusted wall-clock time
 *   omitted future entry != nonexistent entry
 *   effective then       != effective now
 *   immutable object     != durable storage
 *   immutable object     != tamper-evident record
 */

import type {
  MemoryEntry,
  MemoryEntryId,
  MemoryEntryStatus,
  MemoryLedger,
  MemoryLedgerId,
} from "./ledger";

import {
  assertMemoryLedger,
} from "./ledger";

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";


/**
 * Structural discriminator.
 */
export const MEMORY_SNAPSHOT_TYPE =
  "nimms-memory-snapshot" as const;


/**
 * Stable identity.
 */
export type MemorySnapshotId =
  string;


/**
 * Lifecycle state captured for one ledger entry at the snapshot
 * boundary.
 */
export interface MemorySnapshotEntry {
  readonly entry:
    MemoryEntry;

  readonly effectiveStatus:
    MemoryEntryStatus;
}


/**
 * Canonical immutable snapshot.
 */
export interface MemorySnapshot {
  readonly id:
    MemorySnapshotId;

  readonly type:
    typeof MEMORY_SNAPSHOT_TYPE;

  readonly ledgerId:
    MemoryLedgerId;

  /**
   * Highest ledger sequence admitted to the snapshot.
   *
   * Zero represents an empty-ledger snapshot.
   */
  readonly sequence:
    number;

  readonly entries:
    readonly MemorySnapshotEntry[];

  readonly activeEntryIds:
    readonly MemoryEntryId[];

  readonly supersededEntryIds:
    readonly MemoryEntryId[];

  readonly retractedEntryIds:
    readonly MemoryEntryId[];

  readonly historicalEntryIds:
    readonly MemoryEntryId[];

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

  readonly ledgerCreatedAt:
    string;

  readonly ledgerUpdatedAt:
    string;

  readonly capturedAt:
    string;
}


/**
 * Snapshot runtime.
 */
export interface MemorySnapshotRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Snapshot construction.
 */
export interface CreateMemorySnapshotOptions {
  /**
   * Sequence boundary to capture.
   *
   * When omitted, the current final ledger sequence is used.
   */
  readonly sequence?:
    number;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      MemorySnapshotRuntime
    >;
}


/**
 * Difference between snapshots from the same ledger.
 *
 * This is a structural difference only.
 */
export interface MemorySnapshotDifference {
  readonly earlierSnapshotId:
    MemorySnapshotId;

  readonly laterSnapshotId:
    MemorySnapshotId;

  readonly ledgerId:
    MemoryLedgerId;

  readonly addedEntryIds:
    readonly MemoryEntryId[];

  readonly statusChanges:
    readonly {
      readonly entryId:
        MemoryEntryId;

      readonly earlierStatus:
        MemoryEntryStatus;

      readonly laterStatus:
        MemoryEntryStatus;
    }[];

  readonly unchangedEntryIds:
    readonly MemoryEntryId[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Create one snapshot from an explicit ledger boundary.
 */
export function createMemorySnapshot(
  ledger:
    MemoryLedger,

  options:
    CreateMemorySnapshotOptions,
): MemorySnapshot {
  assertMemoryLedger(
    ledger,
  );

  validateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const maximumSequence =
    ledger.entries.length;

  const sequence =
    options.sequence
    ?? maximumSequence;

  validateNonNegativeInteger(
    sequence,
    "memorySnapshot.sequence",
  );

  if (
    sequence > maximumSequence
  ) {
    throw snapshotError(
      "MEMORY_SNAPSHOT_SEQUENCE_OUT_OF_RANGE",
      `Snapshot sequence ${sequence} exceeds ledger sequence ${maximumSequence}.`,
    );
  }

  const capturedAt =
    runtime.now();

  validateTimestamp(
    capturedAt,
    "memorySnapshot.capturedAt",
  );

  const visibleEntries =
    ledger.entries.filter(
      entry =>
        entry.sequence <= sequence,
    );

  const entries =
    Object.freeze(
      visibleEntries.map(
        entry =>
          deepFreeze({
            entry,

            effectiveStatus:
              getEffectiveStatusAtSequence(
                visibleEntries,
                entry,
                sequence,
              ),
          }),
      ),
    );

  const snapshot:
    MemorySnapshot = {
      id:
        createRuntimeId(
          runtime,
          "memory_snapshot",
        ),

      type:
        MEMORY_SNAPSHOT_TYPE,

      ledgerId:
        ledger.id,

      sequence,

      entries,

      activeEntryIds:
        selectSnapshotEntryIds(
          entries,
          "active",
        ),

      supersededEntryIds:
        selectSnapshotEntryIds(
          entries,
          "superseded",
        ),

      retractedEntryIds:
        selectSnapshotEntryIds(
          entries,
          "retracted",
        ),

      historicalEntryIds:
        selectSnapshotEntryIds(
          entries,
          "historical",
        ),

      evidenceIds:
        uniqueStrings(
          visibleEntries.flatMap(
            entry =>
              entry.evidenceIds,
          ),
        ),

      assumptionIds:
        uniqueStrings(
          visibleEntries.flatMap(
            entry =>
              entry.assumptionIds,
          ),
        ),

      unknowns:
        uniqueStrings(
          visibleEntries.flatMap(
            entry =>
              entry.unknowns,
          ),
        ),

      conflicts:
        uniqueStrings(
          visibleEntries.flatMap(
            entry =>
              entry.conflicts,
          ),
        ),

      attribution:
        freezeAttribution(
          options.attribution,
        ),

      ledgerCreatedAt:
        ledger.createdAt,

      ledgerUpdatedAt:
        sequence === maximumSequence
          ? ledger.updatedAt
          : getLedgerUpdatedAtSequence(
              ledger,
              sequence,
            ),

      capturedAt,
    };

  assertMemorySnapshot(
    snapshot,
  );

  return deepFreeze(
    snapshot,
  );
}


/**
 * Return one captured entry.
 */
export function getMemorySnapshotEntry(
  snapshot:
    MemorySnapshot,

  entryId:
    MemoryEntryId,
): MemorySnapshotEntry
  | undefined {
  assertMemorySnapshot(
    snapshot,
  );

  validateRequiredString(
    entryId,
    "entryId",
  );

  return snapshot.entries.find(
    candidate =>
      candidate.entry.id === entryId,
  );
}


/**
 * Return entries having one lifecycle state at the captured boundary.
 */
export function getMemorySnapshotEntriesByStatus(
  snapshot:
    MemorySnapshot,

  status:
    MemoryEntryStatus,
): readonly MemorySnapshotEntry[] {
  assertMemorySnapshot(
    snapshot,
  );

  if (
    !isMemoryEntryStatus(
      status,
    )
  ) {
    throw snapshotError(
      "INVALID_MEMORY_SNAPSHOT_STATUS",
      "Snapshot entry status is unsupported.",
    );
  }

  return Object.freeze(
    snapshot.entries.filter(
      entry =>
        entry.effectiveStatus
        === status,
    ),
  );
}


/**
 * Compare two snapshots from the same ledger.
 *
 * Snapshot order is determined from ledger sequence, not capture time.
 */
export function compareMemorySnapshots(
  first:
    MemorySnapshot,

  second:
    MemorySnapshot,
): MemorySnapshotDifference {
  assertMemorySnapshot(
    first,
  );

  assertMemorySnapshot(
    second,
  );

  if (
    first.ledgerId !== second.ledgerId
  ) {
    throw snapshotError(
      "MEMORY_SNAPSHOT_LEDGER_MISMATCH",
      "Snapshots from different ledgers cannot be structurally compared.",
    );
  }

  if (
    first.id === second.id
  ) {
    throw snapshotError(
      "SELF_MEMORY_SNAPSHOT_COMPARISON",
      "Snapshot comparison requires distinct snapshot identities.",
    );
  }

  const earlier =
    first.sequence <= second.sequence
      ? first
      : second;

  const later =
    first.sequence <= second.sequence
      ? second
      : first;

  const earlierById =
    new Map(
      earlier.entries.map(
        entry => [
          entry.entry.id,
          entry,
        ],
      ),
    );

  const laterById =
    new Map(
      later.entries.map(
        entry => [
          entry.entry.id,
          entry,
        ],
      ),
    );

  const addedEntryIds:
    MemoryEntryId[] = [];

  const unchangedEntryIds:
    MemoryEntryId[] = [];

  const statusChanges:
    {
      readonly entryId:
        MemoryEntryId;

      readonly earlierStatus:
        MemoryEntryStatus;

      readonly laterStatus:
        MemoryEntryStatus;
    }[] = [];

  for (
    const laterEntry
    of later.entries
  ) {
    const earlierEntry =
      earlierById.get(
        laterEntry.entry.id,
      );

    if (
      earlierEntry === undefined
    ) {
      addedEntryIds.push(
        laterEntry.entry.id,
      );

      continue;
    }

    if (
      earlierEntry.effectiveStatus
      !== laterEntry.effectiveStatus
    ) {
      statusChanges.push(
        Object.freeze({
          entryId:
            laterEntry.entry.id,

          earlierStatus:
            earlierEntry.effectiveStatus,

          laterStatus:
            laterEntry.effectiveStatus,
        }),
      );

      continue;
    }

    unchangedEntryIds.push(
      laterEntry.entry.id,
    );
  }

  const unknowns:
    string[] = [];

  const conflicts:
    string[] = [];

  if (
    earlier.sequence === later.sequence
  ) {
    unknowns.push(
      "Snapshots share the same ledger sequence; sequence does not establish which capture occurred first.",
    );
  }

  for (
    const earlierEntry
    of earlier.entries
  ) {
    if (
      !laterById.has(
        earlierEntry.entry.id,
      )
    ) {
      conflicts.push(
        `Entry ${earlierEntry.entry.id} exists in the earlier snapshot but is absent from the later snapshot.`,
      );
    }
  }

  return deepFreeze({
    earlierSnapshotId:
      earlier.id,

    laterSnapshotId:
      later.id,

    ledgerId:
      earlier.ledgerId,

    addedEntryIds:
      frozenStrings(
        addedEntryIds,
      ),

    statusChanges:
      Object.freeze(
        statusChanges,
      ),

    unchangedEntryIds:
      frozenStrings(
        unchangedEntryIds,
      ),

    unknowns:
      uniqueStrings(
        unknowns,
      ),

    conflicts:
      uniqueStrings(
        conflicts,
      ),
  });
}


/**
 * Return whether the snapshot contains the ledger's current final
 * sequence.
 *
 * This describes only the source ledger supplied to the check.
 */
export function isMemorySnapshotCurrentForLedger(
  snapshot:
    MemorySnapshot,

  ledger:
    MemoryLedger,
): boolean {
  assertMemorySnapshot(
    snapshot,
  );

  assertMemoryLedger(
    ledger,
  );

  return (
    snapshot.ledgerId === ledger.id
    && snapshot.sequence
      === ledger.entries.length
  );
}


/**
 * Validate one snapshot crossing module, transport, repository, or test
 * boundaries.
 */
export function assertMemorySnapshot(
  value:
    unknown,
): asserts value is MemorySnapshot {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw snapshotError(
      "INVALID_MEMORY_SNAPSHOT",
      "Memory snapshot must be an ordinary object.",
    );
  }

  if (
    value.type
    !== MEMORY_SNAPSHOT_TYPE
  ) {
    throw snapshotError(
      "INVALID_MEMORY_SNAPSHOT_TYPE",
      "Memory snapshot has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "memorySnapshot.id",
  );

  validateRequiredString(
    value.ledgerId,
    "memorySnapshot.ledgerId",
  );

  validateNonNegativeInteger(
    value.sequence,
    "memorySnapshot.sequence",
  );

  validateSnapshotEntries(
    value.entries,
  );

  for (
    const [
      path,
      collection,
    ]
    of [
      [
        "memorySnapshot.activeEntryIds",
        value.activeEntryIds,
      ],
      [
        "memorySnapshot.supersededEntryIds",
        value.supersededEntryIds,
      ],
      [
        "memorySnapshot.retractedEntryIds",
        value.retractedEntryIds,
      ],
      [
        "memorySnapshot.historicalEntryIds",
        value.historicalEntryIds,
      ],
      [
        "memorySnapshot.evidenceIds",
        value.evidenceIds,
      ],
      [
        "memorySnapshot.assumptionIds",
        value.assumptionIds,
      ],
      [
        "memorySnapshot.unknowns",
        value.unknowns,
      ],
      [
        "memorySnapshot.conflicts",
        value.conflicts,
      ],
    ] as const
  ) {
    validateStringCollection(
      collection,
      path,
    );
  }

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.ledgerCreatedAt,
    "memorySnapshot.ledgerCreatedAt",
  );

  validateTimestamp(
    value.ledgerUpdatedAt,
    "memorySnapshot.ledgerUpdatedAt",
  );

  validateTimestamp(
    value.capturedAt,
    "memorySnapshot.capturedAt",
  );

  validateSnapshotSemantics(
    value as unknown as
      MemorySnapshot,
  );
}


/**
 * Non-throwing guard.
 */
export function isMemorySnapshot(
  value:
    unknown,
): value is MemorySnapshot {
  try {
    assertMemorySnapshot(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Historical effective lifecycle calculation.
 *
 * Only entries visible at the requested sequence participate.
 */
function getEffectiveStatusAtSequence(
  visibleEntries:
    readonly MemoryEntry[],

  target:
    MemoryEntry,

  sequence:
    number,
): MemoryEntryStatus {
  const laterReferences =
    visibleEntries
      .filter(
        candidate =>
          candidate.sequence
            > target.sequence
          && candidate.sequence
            <= sequence,
      )
      .flatMap(
        candidate =>
          candidate.lineage,
      )
      .filter(
        reference =>
          reference.entryId
          === target.id,
      );

  if (
    laterReferences.some(
      reference =>
        reference.relation
        === "retracts",
    )
  ) {
    return "retracted";
  }

  if (
    laterReferences.some(
      reference =>
        reference.relation
        === "supersedes",
    )
  ) {
    return "superseded";
  }

  return target.status;
}


/**
 * Resolve the ledger update time represented by one sequence boundary.
 */
function getLedgerUpdatedAtSequence(
  ledger:
    MemoryLedger,

  sequence:
    number,
): string {
  if (
    sequence === 0
  ) {
    return ledger.createdAt;
  }

  const entry =
    ledger.entries.find(
      candidate =>
        candidate.sequence
        === sequence,
    );

  if (
    entry === undefined
  ) {
    throw snapshotError(
      "MEMORY_SNAPSHOT_SEQUENCE_OUT_OF_RANGE",
      `Ledger entry for sequence ${sequence} is unavailable.`,
    );
  }

  return entry.recordedAt;
}


/**
 * Select entry IDs by captured lifecycle.
 */
function selectSnapshotEntryIds(
  entries:
    readonly MemorySnapshotEntry[],

  status:
    MemoryEntryStatus,
): readonly MemoryEntryId[] {
  return frozenStrings(
    entries
      .filter(
        entry =>
          entry.effectiveStatus
          === status,
      )
      .map(
        entry =>
          entry.entry.id,
      ),
  );
}


/**
 * Validate snapshot construction.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateMemorySnapshotOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw snapshotError(
      "INVALID_MEMORY_SNAPSHOT_OPTIONS",
      "Memory snapshot options must be an ordinary object.",
    );
  }

  if (
    value.sequence !== undefined
  ) {
    validateNonNegativeInteger(
      value.sequence,
      "memorySnapshot.sequence",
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
 * Validate materialized snapshot entries.
 */
function validateSnapshotEntries(
  value:
    unknown,
): asserts value is readonly MemorySnapshotEntry[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw snapshotError(
      "INVALID_MEMORY_SNAPSHOT_ENTRIES",
      "Memory snapshot entries must be an array.",
    );
  }

  const ids:
    string[] = [];

  let previousSequence =
    0;

  for (
    const snapshotEntry
    of value
  ) {
    if (
      !isOrdinaryRecord(
        snapshotEntry,
      )
      || !isOrdinaryRecord(
        snapshotEntry.entry,
      )
    ) {
      throw snapshotError(
        "INVALID_MEMORY_SNAPSHOT_ENTRY",
        "Memory snapshot entry must contain a ledger entry.",
      );
    }

    validateMemoryEntryShape(
      snapshotEntry.entry,
    );

    if (
      !isMemoryEntryStatus(
        snapshotEntry.effectiveStatus,
      )
    ) {
      throw snapshotError(
        "INVALID_MEMORY_SNAPSHOT_STATUS",
        "Memory snapshot entry has an unsupported effective status.",
      );
    }

    if (
      snapshotEntry.entry.sequence
      <= previousSequence
    ) {
      throw snapshotError(
        "INVALID_MEMORY_SNAPSHOT_SEQUENCE",
        "Snapshot entries must retain increasing ledger sequence.",
      );
    }

    previousSequence =
      snapshotEntry.entry.sequence;

    ids.push(
      snapshotEntry.entry.id,
    );
  }

  assertUniqueStrings(
    ids,
    "memorySnapshot.entries",
  );
}


/**
 * Validate only the exported MemoryEntry structure required by this
 * module.
 *
 * The source ledger is validated by assertMemoryLedger when snapshots
 * are created.
 */
function validateMemoryEntryShape(
  value:
    Record<
      string,
      any
    >,
): asserts value is MemoryEntry {
  validateRequiredString(
    value.id,
    "memorySnapshotEntry.entry.id",
  );

  validatePositiveInteger(
    value.sequence,
    "memorySnapshotEntry.entry.sequence",
  );

  if (
    !isMemoryEntryStatus(
      value.status,
    )
  ) {
    throw snapshotError(
      "INVALID_MEMORY_SNAPSHOT_ENTRY",
      "Snapshot ledger entry has an unsupported status.",
    );
  }

  validateRequiredString(
    value.key,
    "memorySnapshotEntry.entry.key",
  );

  validateRequiredString(
    value.description,
    "memorySnapshotEntry.entry.description",
  );

  validateStringCollection(
    value.evidenceIds,
    "memorySnapshotEntry.entry.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "memorySnapshotEntry.entry.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "memorySnapshotEntry.entry.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "memorySnapshotEntry.entry.conflicts",
  );

  validateTimestamp(
    value.recordedAt,
    "memorySnapshotEntry.entry.recordedAt",
  );
}


/**
 * Validate aggregate snapshot semantics.
 */
function validateSnapshotSemantics(
  snapshot:
    MemorySnapshot,
): void {
  if (
    snapshot.sequence === 0
    && snapshot.entries.length !== 0
  ) {
    throw snapshotError(
      "INVALID_MEMORY_SNAPSHOT_SEQUENCE",
      "Sequence-zero snapshot must contain no entries.",
    );
  }

  if (
    snapshot.entries.some(
      entry =>
        entry.entry.sequence
        > snapshot.sequence,
    )
  ) {
    throw snapshotError(
      "MEMORY_SNAPSHOT_CONTAINS_FUTURE_ENTRY",
      "Snapshot contains an entry after its sequence boundary.",
    );
  }

  if (
    snapshot.entries.length > 0
  ) {
    const finalEntry =
      snapshot.entries[
        snapshot.entries.length - 1
      ];

    if (
      finalEntry === undefined
      || finalEntry.entry.sequence
        !== snapshot.sequence
    ) {
      throw snapshotError(
        "INVALID_MEMORY_SNAPSHOT_SEQUENCE",
        "Snapshot sequence must match its final captured entry.",
      );
    }
  }

  const ids =
    new Set(
      snapshot.entries.map(
        entry =>
          entry.entry.id,
      ),
    );

  const partitioned = [
    ...snapshot.activeEntryIds,
    ...snapshot.supersededEntryIds,
    ...snapshot.retractedEntryIds,
    ...snapshot.historicalEntryIds,
  ];

  if (
    partitioned.length !== ids.size
    || new Set(
      partitioned,
    ).size !== partitioned.length
    || partitioned.some(
      entryId =>
        !ids.has(
          entryId,
        ),
    )
  ) {
    throw snapshotError(
      "INVALID_MEMORY_SNAPSHOT_STATUS_PARTITION",
      "Snapshot status collections must partition all captured entries exactly once.",
    );
  }

  for (
    const entry
    of snapshot.entries
  ) {
    const collection =
      entry.effectiveStatus
      === "active"
        ? snapshot.activeEntryIds
        : entry.effectiveStatus
          === "superseded"
          ? snapshot.supersededEntryIds
          : entry.effectiveStatus
            === "retracted"
            ? snapshot.retractedEntryIds
            : snapshot.historicalEntryIds;

    if (
      !collection.includes(
        entry.entry.id,
      )
    ) {
      throw snapshotError(
        "INVALID_MEMORY_SNAPSHOT_STATUS_PARTITION",
        `Entry ${entry.entry.id} appears in the wrong snapshot status collection.`,
      );
    }
  }
}


/**
 * Memory-entry lifecycle vocabulary.
 *
 * Kept local to avoid depending on ledger-private validation helpers.
 */
function isMemoryEntryStatus(
  value:
    unknown,
): value is MemoryEntryStatus {
  return (
    value === "active"
    || value === "superseded"
    || value === "retracted"
    || value === "historical"
  );
}


/**
 * Snapshot structural/runtime failure vocabulary.
 */
export type MemorySnapshotErrorCode =
  | "INVALID_MEMORY_SNAPSHOT_OPTIONS"
  | "INVALID_MEMORY_SNAPSHOT"
  | "INVALID_MEMORY_SNAPSHOT_TYPE"
  | "INVALID_MEMORY_SNAPSHOT_ENTRIES"
  | "INVALID_MEMORY_SNAPSHOT_ENTRY"
  | "INVALID_MEMORY_SNAPSHOT_STATUS"
  | "INVALID_MEMORY_SNAPSHOT_SEQUENCE"
  | "MEMORY_SNAPSHOT_SEQUENCE_OUT_OF_RANGE"
  | "MEMORY_SNAPSHOT_CONTAINS_FUTURE_ENTRY"
  | "INVALID_MEMORY_SNAPSHOT_STATUS_PARTITION"
  | "MEMORY_SNAPSHOT_LEDGER_MISMATCH"
  | "SELF_MEMORY_SNAPSHOT_COMPARISON"
  | "INVALID_MEMORY_SNAPSHOT_ATTRIBUTION"
  | "INVALID_MEMORY_SNAPSHOT_RUNTIME"
  | "INVALID_MEMORY_SNAPSHOT_TIMESTAMP"
  | "INVALID_MEMORY_SNAPSHOT_NUMBER"
  | "INVALID_MEMORY_SNAPSHOT_FIELD"
  | "DUPLICATE_MEMORY_SNAPSHOT_VALUE";


export interface MemorySnapshotErrorOptions {
  readonly code:
    MemorySnapshotErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical structural/runtime snapshot failure.
 */
export class MemorySnapshotError
  extends Error {

  readonly code:
    MemorySnapshotErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      MemorySnapshotErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "MemorySnapshotError";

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


function snapshotError(
  code:
    MemorySnapshotErrorCode,

  message:
    string,

  path?:
    string,
): MemorySnapshotError {
  return new MemorySnapshotError({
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
  MemorySnapshotRuntime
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
    throw snapshotError(
      "INVALID_MEMORY_SNAPSHOT_RUNTIME",
      "Memory snapshot runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      MemorySnapshotRuntime
    >
    | undefined,
): MemorySnapshotRuntime {
  return Object.freeze({
    now:
      input?.now
      ?? (() =>
        new Date()
          .toISOString()),

    createId:
      input?.createId
      ?? (
        prefix =>
          `${prefix}_${crypto.randomUUID()}`
      ),
  });
}


function createRuntimeId(
  runtime:
    MemorySnapshotRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "memorySnapshot.runtime.createId",
  );

  return id;
}


/**
 * Shared structural helpers.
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
    throw snapshotError(
      "INVALID_MEMORY_SNAPSHOT_ATTRIBUTION",
      "Memory snapshot attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "memorySnapshotAttribution.observerContextId",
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
        "memorySnapshotAttribution",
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
    throw snapshotError(
      "INVALID_MEMORY_SNAPSHOT_FIELD",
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
    throw snapshotError(
      "INVALID_MEMORY_SNAPSHOT_FIELD",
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
    throw snapshotError(
      "INVALID_MEMORY_SNAPSHOT_TIMESTAMP",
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
    throw snapshotError(
      "INVALID_MEMORY_SNAPSHOT_NUMBER",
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
    throw snapshotError(
      "INVALID_MEMORY_SNAPSHOT_NUMBER",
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
      throw snapshotError(
        "DUPLICATE_MEMORY_SNAPSHOT_VALUE",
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
