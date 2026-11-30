/**
 * NIMMS / Memory
 * Canonical append-only memory ledger.
 *
 * A MemoryLedger records explicit memory entries and preserves their
 * lineage through immutable append operations.
 *
 * It preserves:
 *
 *   - stable ledger and entry identity;
 *   - append order;
 *   - explicit memory kinds;
 *   - subject and source references;
 *   - provenance;
 *   - supersession and retraction lineage;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - bounded reads;
 *   - attribution and timestamps.
 *
 * It does NOT:
 *
 *   - rewrite prior entries;
 *   - silently delete prior entries;
 *   - infer truth from persistence;
 *   - infer recency from semantic importance;
 *   - merge contradictory memories automatically;
 *   - resolve conflicts;
 *   - infer identity;
 *   - rank source trustworthiness;
 *   - execute actions;
 *   - invoke an LLM;
 *   - provide durable storage by itself.
 *
 * Core invariants:
 *
 *   recorded            != true
 *   remembered          != verified
 *   newer               != more accurate
 *   older               != obsolete
 *   superseded          != erased
 *   retracted           != never recorded
 *   conflicting         != automatically false
 *   same subject        != same claim
 *   same value          != same provenance
 *   append-only object  != durable persistence
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";


/**
 * Structural discriminator.
 */
export const MEMORY_LEDGER_TYPE =
  "nimms-memory-ledger" as const;


/**
 * Stable identities.
 */
export type MemoryLedgerId =
  string;


export type MemoryEntryId =
  string;


/**
 * Memory entry kinds.
 */
export const MEMORY_ENTRY_KINDS =
  Object.freeze([
    "observation",
    "assertion",
    "preference",
    "decision",
    "event",
    "relationship",
    "reference",
    "summary",
    "derived",
    "custom",
  ] as const);


export type MemoryEntryKind =
  typeof MEMORY_ENTRY_KINDS[number];


/**
 * Entry lifecycle.
 *
 * Lifecycle is represented through new append-only entries rather than
 * mutation of the original entry.
 */
export const MEMORY_ENTRY_STATUSES =
  Object.freeze([
    "active",
    "superseded",
    "retracted",
    "historical",
  ] as const);


export type MemoryEntryStatus =
  typeof MEMORY_ENTRY_STATUSES[number];


/**
 * Provenance source kinds.
 */
export const MEMORY_SOURCE_KINDS =
  Object.freeze([
    "user",
    "reasoning",
    "evaluation",
    "system",
    "external",
    "import",
    "derived",
    "unknown",
  ] as const);


export type MemorySourceKind =
  typeof MEMORY_SOURCE_KINDS[number];


/**
 * Relationship between an entry and a prior entry.
 */
export const MEMORY_LINEAGE_RELATIONS =
  Object.freeze([
    "supersedes",
    "retracts",
    "clarifies",
    "extends",
    "conflicts-with",
    "supports",
    "derived-from",
    "references",
  ] as const);


export type MemoryLineageRelation =
  typeof MEMORY_LINEAGE_RELATIONS[number];


/**
 * Portable ledger value.
 */
export type MemoryValue =
  | null
  | boolean
  | number
  | string
  | readonly MemoryValue[]
  | {
      readonly [
        key:
          string
      ]:
        MemoryValue;
    };


/**
 * Explicit memory subject.
 *
 * The subject is an opaque attributed reference. The ledger does not
 * resolve identity equivalence among subject identifiers.
 */
export interface MemorySubject {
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
 * Explicit provenance.
 */
export interface MemoryProvenance {
  readonly sourceKind:
    MemorySourceKind;

  /**
   * Opaque identifier for the source record, result, file, message,
   * operation, or other originating artifact.
   */
  readonly sourceId?:
    string;

  /**
   * Optional provider/system reference.
   */
  readonly providerReference?:
    string;

  /**
   * Optional operation or session reference.
   */
  readonly operationReference?:
    string;

  readonly observedAt?:
    string;
}


/**
 * Append-only lineage edge.
 */
export interface MemoryLineageReference {
  readonly entryId:
    MemoryEntryId;

  readonly relation:
    MemoryLineageRelation;

  readonly rationale:
    string;
}


/**
 * One immutable memory entry.
 */
export interface MemoryEntry {
  readonly id:
    MemoryEntryId;

  /**
   * Sequence is local to one ledger.
   *
   * It represents append order, not trusted real-world chronology.
   */
  readonly sequence:
    number;

  readonly kind:
    MemoryEntryKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly status:
    MemoryEntryStatus;

  readonly subject:
    MemorySubject;

  readonly key:
    string;

  readonly value:
    MemoryValue;

  readonly description:
    string;

  readonly provenance:
    MemoryProvenance;

  readonly lineage:
    readonly MemoryLineageReference[];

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

  readonly recordedAt:
    string;
}


/**
 * Input for one appended memory.
 *
 * Identity, sequence, status, and recordedAt are assigned by the ledger.
 */
export interface AppendMemoryEntryInput {
  readonly kind:
    MemoryEntryKind;

  readonly customKind?:
    string;

  readonly subject:
    MemorySubject;

  readonly key:
    string;

  readonly value:
    MemoryValue;

  readonly description:
    string;

  readonly provenance:
    MemoryProvenance;

  readonly lineage?:
    readonly MemoryLineageReference[];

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
 * Explicit lifecycle transition.
 *
 * A transition creates a new ledger entry. The original entry remains
 * unchanged.
 */
export interface MemoryTransitionInput {
  readonly entryId:
    MemoryEntryId;

  readonly transition:
    "supersede"
    | "retract";

  /**
   * Required for supersession.
   */
  readonly replacement?:
    AppendMemoryEntryInput;

  readonly reason:
    string;

  readonly provenance:
    MemoryProvenance;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * Canonical immutable ledger.
 */
export interface MemoryLedger {
  readonly id:
    MemoryLedgerId;

  readonly type:
    typeof MEMORY_LEDGER_TYPE;

  readonly entries:
    readonly MemoryEntry[];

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
 * Bounded query definition.
 */
export interface MemoryLedgerQuery {
  readonly subjectId?:
    string;

  readonly kinds?:
    readonly MemoryEntryKind[];

  readonly statuses?:
    readonly MemoryEntryStatus[];

  readonly keys?:
    readonly string[];

  readonly tags?:
    readonly string[];

  readonly sourceKinds?:
    readonly MemorySourceKind[];

  /**
   * When true, all requested tags must exist.
   *
   * When false, any requested tag is sufficient.
   */
  readonly requireAllTags?:
    boolean;

  /**
   * Maximum entries returned.
   */
  readonly limit:
    number;

  readonly order:
    "append-ascending"
    | "append-descending";
}


/**
 * Query result.
 */
export interface MemoryLedgerQueryResult {
  readonly ledgerId:
    MemoryLedgerId;

  readonly entries:
    readonly MemoryEntry[];

  readonly matchedCount:
    number;

  readonly returnedCount:
    number;

  readonly bounded:
    boolean;

  readonly unknowns:
    readonly string[];
}


/**
 * Runtime.
 */
export interface MemoryLedgerRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Ledger construction.
 */
export interface CreateMemoryLedgerOptions {
  readonly attribution:
    ReasoningAttribution;

  readonly entries?:
    readonly AppendMemoryEntryInput[];

  readonly runtime?:
    Partial<
      MemoryLedgerRuntime
    >;
}


/**
 * Create one canonical immutable memory ledger.
 */
export function createMemoryLedger(
  options:
    CreateMemoryLedgerOptions,
): MemoryLedger {
  validateCreateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const createdAt =
    runtime.now();

  validateTimestamp(
    createdAt,
    "memoryLedger.createdAt",
  );

  const entries:
    MemoryEntry[] = [];

  for (
    const input
    of options.entries
      ?? []
  ) {
    entries.push(
      materializeEntry({
        input,
        sequence:
          entries.length + 1,

        status:
          "active",

        runtime,
      }),
    );
  }

  const updatedAt =
    entries.length > 0
      ? requireValue(
          entries[
            entries.length - 1
          ],
          "Initial memory entry is unavailable.",
        ).recordedAt
      : createdAt;

  const ledger =
    buildLedger({
      id:
        createRuntimeId(
          runtime,
          "memory_ledger",
        ),

      entries,

      attribution:
        options.attribution,

      createdAt,

      updatedAt,
    });

  assertMemoryLedger(
    ledger,
  );

  return ledger;
}


/**
 * Append one immutable memory entry.
 *
 * A new ledger object is returned. The original ledger is unchanged.
 */
export function appendMemoryEntry(
  ledger:
    MemoryLedger,

  input:
    AppendMemoryEntryInput,

  runtimeInput?:
    Partial<
      MemoryLedgerRuntime
    >,
): MemoryLedger {
  assertMemoryLedger(
    ledger,
  );

  validateAppendInput(
    input,
  );

  validateLineageTargets(
    ledger,
    input.lineage
    ?? [],
  );

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const entry =
    materializeEntry({
      input,

      sequence:
        ledger.entries.length + 1,

      status:
        "active",

      runtime,
    });

  const result =
    buildLedger({
      id:
        ledger.id,

      entries: [
        ...ledger.entries,
        entry,
      ],

      attribution:
        ledger.attribution,

      createdAt:
        ledger.createdAt,

      updatedAt:
        entry.recordedAt,
    });

  assertMemoryLedger(
    result,
  );

  return result;
}


/**
 * Apply an append-only memory lifecycle transition.
 *
 * Retraction:
 *
 *   Original entry
 *       remains unchanged and historically visible.
 *
 *   New entry
 *       records the retraction with relation `retracts`.
 *
 * Supersession:
 *
 *   Replacement entry
 *       records relation `supersedes`.
 *
 *   Original entry
 *       remains unchanged.
 *
 * Effective status is therefore calculated from lineage rather than by
 * mutating the historical entry.
 */
export function transitionMemoryEntry(
  ledger:
    MemoryLedger,

  input:
    MemoryTransitionInput,

  runtimeInput?:
    Partial<
      MemoryLedgerRuntime
    >,
): MemoryLedger {
  assertMemoryLedger(
    ledger,
  );

  validateTransitionInput(
    input,
  );

  const target =
    getMemoryEntry(
      ledger,
      input.entryId,
    );

  if (
    target === undefined
  ) {
    throw memoryError(
      "MEMORY_TRANSITION_TARGET_NOT_FOUND",
      `Memory entry ${input.entryId} is unavailable.`,
    );
  }

  if (
    input.transition === "supersede"
  ) {
    const replacement =
      requireValue(
        input.replacement,
        "Supersession requires a replacement entry.",
      );

    const lineage =
      uniqueLineageReferences([
        ...(replacement.lineage
          ?? []),

        {
          entryId:
            target.id,

          relation:
            "supersedes",

          rationale:
            input.reason,
        },
      ]);

    return appendMemoryEntry(
      ledger,
      {
        ...replacement,

        provenance:
          input.provenance,

        lineage,

        evidenceIds:
          uniqueStrings([
            ...(replacement.evidenceIds
              ?? []),
            ...(input.evidenceIds
              ?? []),
          ]),

        unknowns:
          uniqueStrings([
            ...(replacement.unknowns
              ?? []),
            ...(input.unknowns
              ?? []),
          ]),

        conflicts:
          uniqueStrings([
            ...(replacement.conflicts
              ?? []),
            ...(input.conflicts
              ?? []),
          ]),
      },
      runtimeInput,
    );
  }

  return appendMemoryEntry(
    ledger,
    {
      kind:
        "assertion",

      subject:
        target.subject,

      key:
        target.key,

      value:
        target.value,

      description:
        input.reason,

      provenance:
        input.provenance,

      lineage: [
        {
          entryId:
            target.id,

          relation:
            "retracts",

          rationale:
            input.reason,
        },
      ],

      tags:
        target.tags,

      evidenceIds:
        uniqueStrings([
          ...target.evidenceIds,
          ...(input.evidenceIds
            ?? []),
        ]),

      assumptionIds:
        target.assumptionIds,

      unknowns:
        uniqueStrings([
          ...target.unknowns,
          ...(input.unknowns
            ?? []),
        ]),

      conflicts:
        uniqueStrings([
          ...target.conflicts,
          ...(input.conflicts
            ?? []),
        ]),
    },
    runtimeInput,
  );
}


/**
 * Return one entry by stable identity.
 */
export function getMemoryEntry(
  ledger:
    MemoryLedger,

  entryId:
    MemoryEntryId,
): MemoryEntry
  | undefined {
  assertMemoryLedger(
    ledger,
  );

  validateRequiredString(
    entryId,
    "entryId",
  );

  return ledger.entries.find(
    entry =>
      entry.id === entryId,
  );
}


/**
 * Calculate effective lifecycle status without mutating history.
 */
export function getEffectiveMemoryEntryStatus(
  ledger:
    MemoryLedger,

  entryId:
    MemoryEntryId,
): MemoryEntryStatus
  | undefined {
  assertMemoryLedger(
    ledger,
  );

  const entry =
    getMemoryEntry(
      ledger,
      entryId,
    );

  if (
    entry === undefined
  ) {
    return undefined;
  }

  const laterReferences =
    ledger.entries
      .filter(
        candidate =>
          candidate.sequence
          > entry.sequence,
      )
      .flatMap(
        candidate =>
          candidate.lineage,
      )
      .filter(
        reference =>
          reference.entryId
          === entry.id,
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

  return entry.status;
}


/**
 * Return only entries whose effective status is active.
 */
export function getActiveMemoryEntries(
  ledger:
    MemoryLedger,
): readonly MemoryEntry[] {
  assertMemoryLedger(
    ledger,
  );

  return Object.freeze(
    ledger.entries.filter(
      entry =>
        getEffectiveMemoryEntryStatus(
          ledger,
          entry.id,
        ) === "active",
    ),
  );
}


/**
 * Query ledger structure.
 *
 * Filtering does not infer semantic equivalence among keys, subjects, or
 * values.
 */
export function queryMemoryLedger(
  ledger:
    MemoryLedger,

  query:
    MemoryLedgerQuery,
): MemoryLedgerQueryResult {
  assertMemoryLedger(
    ledger,
  );

  validateQuery(
    query,
  );

  let entries =
    ledger.entries.filter(
      entry =>
        matchesQuery(
          ledger,
          entry,
          query,
        ),
    );

  if (
    query.order
    === "append-descending"
  ) {
    entries = [
      ...entries,
    ].reverse();
  }

  const matchedCount =
    entries.length;

  const returned =
    entries.slice(
      0,
      query.limit,
    );

  return deepFreeze({
    ledgerId:
      ledger.id,

    entries:
      returned,

    matchedCount,

    returnedCount:
      returned.length,

    bounded:
      returned.length
      < matchedCount,

    unknowns:
      Object.freeze([]),
  });
}


/**
 * Return lineage references pointing to one entry.
 */
export function getMemoryEntryReferences(
  ledger:
    MemoryLedger,

  entryId:
    MemoryEntryId,
): readonly {
  readonly sourceEntryId:
    MemoryEntryId;

  readonly reference:
    MemoryLineageReference;
}[] {
  assertMemoryLedger(
    ledger,
  );

  validateRequiredString(
    entryId,
    "entryId",
  );

  const references:
    {
      readonly sourceEntryId:
        MemoryEntryId;

      readonly reference:
        MemoryLineageReference;
    }[] = [];

  for (
    const entry
    of ledger.entries
  ) {
    for (
      const reference
      of entry.lineage
  ) {
    if (
      reference.entryId
      === entryId
    ) {
      references.push(
        Object.freeze({
          sourceEntryId:
            entry.id,

          reference,
        }),
      );
    }
  }

  return Object.freeze(
    references,
  );
}


/**
 * Validate a ledger crossing service, storage, transport, or testing
 * boundaries.
 */
export function assertMemoryLedger(
  value:
    unknown,
): asserts value is MemoryLedger {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw memoryError(
      "INVALID_MEMORY_LEDGER",
      "Memory ledger must be an ordinary object.",
    );
  }

  if (
    value.type
    !== MEMORY_LEDGER_TYPE
  ) {
    throw memoryError(
      "INVALID_MEMORY_LEDGER_TYPE",
      "Memory ledger has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "memoryLedger.id",
  );

  validateEntries(
    value.entries,
  );

  validateStringCollection(
    value.evidenceIds,
    "memoryLedger.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "memoryLedger.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "memoryLedger.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "memoryLedger.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.createdAt,
    "memoryLedger.createdAt",
  );

  validateTimestamp(
    value.updatedAt,
    "memoryLedger.updatedAt",
  );

  validateLedgerSemantics(
    value as unknown as
      MemoryLedger,
  );
}


/**
 * Non-throwing guard.
 */
export function isMemoryLedger(
  value:
    unknown,
): value is MemoryLedger {
  try {
    assertMemoryLedger(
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
export function isMemoryEntryKind(
  value:
    unknown,
): value is MemoryEntryKind {
  return includesString(
    MEMORY_ENTRY_KINDS,
    value,
  );
}


export function isMemoryEntryStatus(
  value:
    unknown,
): value is MemoryEntryStatus {
  return includesString(
    MEMORY_ENTRY_STATUSES,
    value,
  );
}


export function isMemorySourceKind(
  value:
    unknown,
): value is MemorySourceKind {
  return includesString(
    MEMORY_SOURCE_KINDS,
    value,
  );
}


export function isMemoryLineageRelation(
  value:
    unknown,
): value is MemoryLineageRelation {
  return includesString(
    MEMORY_LINEAGE_RELATIONS,
    value,
  );
}


/**
 * Materialize one entry.
 */
function materializeEntry(
  input:
    {
      readonly input:
        AppendMemoryEntryInput;

      readonly sequence:
        number;

      readonly status:
        MemoryEntryStatus;

      readonly runtime:
        MemoryLedgerRuntime;
    },
): MemoryEntry {
  validateAppendInput(
    input.input,
  );

  validatePositiveInteger(
    input.sequence,
    "memoryEntry.sequence",
  );

  const recordedAt =
    input.runtime.now();

  validateTimestamp(
    recordedAt,
    "memoryEntry.recordedAt",
  );

  return deepFreeze({
    id:
      createRuntimeId(
        input.runtime,
        "memory_entry",
      ),

    sequence:
      input.sequence,

    kind:
      input.input.kind,

    ...(input.input.customKind
      !== undefined
      ? {
          customKind:
            input.input.customKind,
        }
      : {}),

    status:
      input.status,

    subject:
      freezeSubject(
        input.input.subject,
      ),

    key:
      input.input.key,

    value:
      cloneMemoryValue(
        input.input.value,
      ),

    description:
      input.input.description,

    provenance:
      freezeProvenance(
        input.input.provenance,
      ),

    lineage:
      deepFreeze([
        ...(input.input.lineage
          ?? []),
      ]),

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

    recordedAt,
  });
}


/**
 * Build aggregate ledger.
 */
function buildLedger(
  input:
    {
      readonly id:
        MemoryLedgerId;

      readonly entries:
        readonly MemoryEntry[];

      readonly attribution:
        ReasoningAttribution;

      readonly createdAt:
        string;

      readonly updatedAt:
        string;
    },
): MemoryLedger {
  return deepFreeze({
    id:
      input.id,

    type:
      MEMORY_LEDGER_TYPE,

    entries: [
      ...input.entries,
    ],

    evidenceIds:
      uniqueStrings(
        input.entries.flatMap(
          entry =>
            entry.evidenceIds,
        ),
      ),

    assumptionIds:
      uniqueStrings(
        input.entries.flatMap(
          entry =>
            entry.assumptionIds,
        ),
      ),

    unknowns:
      uniqueStrings(
        input.entries.flatMap(
          entry =>
            entry.unknowns,
        ),
      ),

    conflicts:
      uniqueStrings(
        input.entries.flatMap(
          entry =>
            entry.conflicts,
        ),
      ),

    attribution:
      freezeAttribution(
        input.attribution,
      ),

    createdAt:
      input.createdAt,

    updatedAt:
      input.updatedAt,
  });
}


/**
 * Match one query.
 */
function matchesQuery(
  ledger:
    MemoryLedger,

  entry:
    MemoryEntry,

  query:
    MemoryLedgerQuery,
): boolean {
  if (
    query.subjectId !== undefined
    && entry.subject.id
      !== query.subjectId
  ) {
    return false;
  }

  if (
    query.kinds !== undefined
    && query.kinds.length > 0
    && !query.kinds.includes(
      entry.kind,
    )
  ) {
    return false;
  }

  if (
    query.statuses !== undefined
    && query.statuses.length > 0
  ) {
    const status =
      getEffectiveMemoryEntryStatus(
        ledger,
        entry.id,
      );

    if (
      status === undefined
      || !query.statuses.includes(
        status,
      )
    ) {
      return false;
    }
  }

  if (
    query.keys !== undefined
    && query.keys.length > 0
    && !query.keys.includes(
      entry.key,
    )
  ) {
    return false;
  }

  if (
    query.sourceKinds !== undefined
    && query.sourceKinds.length > 0
    && !query.sourceKinds.includes(
      entry.provenance.sourceKind,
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
          entry.tags.includes(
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
 * Validate ledger creation.
 */
function validateCreateOptions(
  value:
    unknown,
): asserts value is CreateMemoryLedgerOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw memoryError(
      "INVALID_MEMORY_LEDGER_OPTIONS",
      "Memory ledger options must be an ordinary object.",
    );
  }

  validateAttribution(
    value.attribution,
  );

  if (
    value.entries !== undefined
  ) {
    if (
      !Array.isArray(
        value.entries,
      )
    ) {
      throw memoryError(
        "INVALID_MEMORY_ENTRY_INPUTS",
        "Initial memory entries must be an array.",
      );
    }

    for (
      const entry
      of value.entries
    ) {
      validateAppendInput(
        entry,
      );
    }
  }

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


/**
 * Validate one append input.
 */
function validateAppendInput(
  value:
    unknown,
): asserts value is AppendMemoryEntryInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw memoryError(
      "INVALID_MEMORY_ENTRY_INPUT",
      "Memory entry input must be an ordinary object.",
    );
  }

  if (
    !isMemoryEntryKind(
      value.kind,
    )
  ) {
    throw memoryError(
      "INVALID_MEMORY_ENTRY_KIND",
      "Memory entry has an unsupported kind.",
    );
  }

  if (
    value.customKind !== undefined
  ) {
    validateStructuralName(
      value.customKind,
      "memoryEntry.customKind",
    );
  }

  if (
    value.kind === "custom"
    && value.customKind === undefined
  ) {
    throw memoryError(
      "CUSTOM_MEMORY_ENTRY_WITHOUT_KIND",
      "Custom memory entry requires customKind.",
    );
  }

  if (
    value.kind !== "custom"
    && value.customKind !== undefined
  ) {
    throw memoryError(
      "NONCUSTOM_MEMORY_ENTRY_WITH_CUSTOM_KIND",
      "Only custom memory entries may declare customKind.",
    );
  }

  validateSubject(
    value.subject,
  );

  validateRequiredString(
    value.key,
    "memoryEntry.key",
  );

  if (
    !isMemoryValue(
      value.value,
    )
  ) {
    throw memoryError(
      "INVALID_MEMORY_VALUE",
      "Memory entry value must be portable.",
    );
  }

  validateRequiredString(
    value.description,
    "memoryEntry.description",
  );

  validateProvenance(
    value.provenance,
  );

  if (
    value.lineage !== undefined
  ) {
    validateLineageReferences(
      value.lineage,
    );
  }

  validateStringCollection(
    value.tags
    ?? [],
    "memoryEntry.tags",
  );

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "memoryEntry.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "memoryEntry.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "memoryEntry.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "memoryEntry.conflicts",
  );
}


/**
 * Validate subject.
 */
function validateSubject(
  value:
    unknown,
): asserts value is MemorySubject {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw memoryError(
      "INVALID_MEMORY_SUBJECT",
      "Memory subject must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "memorySubject.id",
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
    throw memoryError(
      "INVALID_MEMORY_SUBJECT_KIND",
      "Memory subject has an unsupported kind.",
    );
  }

  if (
    value.customKind !== undefined
  ) {
    validateStructuralName(
      value.customKind,
      "memorySubject.customKind",
    );
  }

  if (
    value.kind === "custom"
    && value.customKind === undefined
  ) {
    throw memoryError(
      "CUSTOM_MEMORY_SUBJECT_WITHOUT_KIND",
      "Custom memory subject requires customKind.",
    );
  }

  if (
    value.kind !== "custom"
    && value.customKind !== undefined
  ) {
    throw memoryError(
      "NONCUSTOM_MEMORY_SUBJECT_WITH_CUSTOM_KIND",
      "Only custom memory subjects may declare customKind.",
    );
  }

  if (
    value.label !== undefined
  ) {
    validateRequiredString(
      value.label,
      "memorySubject.label",
    );
  }
}


/**
 * Validate provenance.
 */
function validateProvenance(
  value:
    unknown,
): asserts value is MemoryProvenance {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw memoryError(
      "INVALID_MEMORY_PROVENANCE",
      "Memory provenance must be an ordinary object.",
    );
  }

  if (
    !isMemorySourceKind(
      value.sourceKind,
    )
  ) {
    throw memoryError(
      "INVALID_MEMORY_SOURCE_KIND",
      "Memory provenance has an unsupported source kind.",
    );
  }

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "memoryProvenance.sourceId",
        value.sourceId,
      ],
      [
        "memoryProvenance.providerReference",
        value.providerReference,
      ],
      [
        "memoryProvenance.operationReference",
        value.operationReference,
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

  if (
    value.observedAt !== undefined
  ) {
    validateTimestamp(
      value.observedAt,
      "memoryProvenance.observedAt",
    );
  }

  if (
    value.sourceKind === "unknown"
    && value.sourceId !== undefined
  ) {
    /**
     * Source identity may be known while source classification remains
     * unknown, so this is not structurally invalid.
     */
  }
}


/**
 * Validate lineage.
 */
function validateLineageReferences(
  value:
    unknown,
): asserts value is readonly MemoryLineageReference[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw memoryError(
      "INVALID_MEMORY_LINEAGE",
      "Memory lineage must be an array.",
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
      throw memoryError(
        "INVALID_MEMORY_LINEAGE_REFERENCE",
        "Memory lineage reference must be an ordinary object.",
      );
    }

    validateRequiredString(
      reference.entryId,
      "memoryLineage.entryId",
    );

    if (
      !isMemoryLineageRelation(
        reference.relation,
      )
    ) {
      throw memoryError(
        "INVALID_MEMORY_LINEAGE_RELATION",
        "Memory lineage has an unsupported relation.",
      );
    }

    validateRequiredString(
      reference.rationale,
      "memoryLineage.rationale",
    );

    identities.push(
      `${reference.entryId}\u0000${reference.relation}`,
    );
  }

  assertUniqueStrings(
    identities,
    "memoryEntry.lineage",
  );
}


/**
 * Validate lineage references against an existing ledger.
 */
function validateLineageTargets(
  ledger:
    MemoryLedger,

  references:
    readonly MemoryLineageReference[],
): void {
  const ids =
    new Set(
      ledger.entries.map(
        entry =>
          entry.id,
      ),
    );

  for (
    const reference
    of references
  ) {
    if (
      !ids.has(
        reference.entryId,
      )
    ) {
      throw memoryError(
        "MEMORY_LINEAGE_TARGET_NOT_FOUND",
        `Memory lineage target ${reference.entryId} is unavailable.`,
      );
    }
  }
}


/**
 * Validate transition.
 */
function validateTransitionInput(
  value:
    unknown,
): asserts value is MemoryTransitionInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw memoryError(
      "INVALID_MEMORY_TRANSITION",
      "Memory transition must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.entryId,
    "memoryTransition.entryId",
  );

  if (
    value.transition !== "supersede"
    && value.transition !== "retract"
  ) {
    throw memoryError(
      "INVALID_MEMORY_TRANSITION_KIND",
      "Memory transition has an unsupported kind.",
    );
  }

  if (
    value.transition === "supersede"
  ) {
    if (
      value.replacement === undefined
    ) {
      throw memoryError(
        "MEMORY_SUPERSESSION_WITHOUT_REPLACEMENT",
        "Memory supersession requires a replacement entry.",
      );
    }

    validateAppendInput(
      value.replacement,
    );
  }

  if (
    value.transition === "retract"
    && value.replacement !== undefined
  ) {
    throw memoryError(
      "MEMORY_RETRACTION_WITH_REPLACEMENT",
      "Memory retraction cannot include a replacement entry.",
    );
  }

  validateRequiredString(
    value.reason,
    "memoryTransition.reason",
  );

  validateProvenance(
    value.provenance,
  );

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "memoryTransition.evidenceIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "memoryTransition.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "memoryTransition.conflicts",
  );
}


/**
 * Validate query.
 */
function validateQuery(
  value:
    unknown,
): asserts value is MemoryLedgerQuery {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw memoryError(
      "INVALID_MEMORY_QUERY",
      "Memory ledger query must be an ordinary object.",
    );
  }

  if (
    value.subjectId !== undefined
  ) {
    validateRequiredString(
      value.subjectId,
      "memoryQuery.subjectId",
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
        item =>
          !isMemoryEntryKind(
            item,
          ),
      )
    ) {
      throw memoryError(
        "INVALID_MEMORY_QUERY",
        "Memory query contains an unsupported entry kind.",
      );
    }

    assertUniqueStrings(
      value.kinds,
      "memoryQuery.kinds",
    );
  }

  if (
    value.statuses !== undefined
  ) {
    if (
      !Array.isArray(
        value.statuses,
      )
      || value.statuses.some(
        item =>
          !isMemoryEntryStatus(
            item,
          ),
      )
    ) {
      throw memoryError(
        "INVALID_MEMORY_QUERY",
        "Memory query contains an unsupported status.",
      );
    }

    assertUniqueStrings(
      value.statuses,
      "memoryQuery.statuses",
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
        item =>
          !isMemorySourceKind(
            item,
          ),
      )
    ) {
      throw memoryError(
        "INVALID_MEMORY_QUERY",
        "Memory query contains an unsupported source kind.",
      );
    }

    assertUniqueStrings(
      value.sourceKinds,
      "memoryQuery.sourceKinds",
    );
  }

  validateStringCollection(
    value.keys
    ?? [],
    "memoryQuery.keys",
  );

  validateStringCollection(
    value.tags
    ?? [],
    "memoryQuery.tags",
  );

  if (
    value.requireAllTags !== undefined
    && typeof value.requireAllTags
      !== "boolean"
  ) {
    throw memoryError(
      "INVALID_MEMORY_QUERY",
      "Memory query requireAllTags must be boolean.",
    );
  }

  validateNonNegativeInteger(
    value.limit,
    "memoryQuery.limit",
  );

  if (
    value.order !== "append-ascending"
    && value.order
      !== "append-descending"
  ) {
    throw memoryError(
      "INVALID_MEMORY_QUERY",
      "Memory query has an unsupported order.",
    );
  }
}


/**
 * Validate materialized entries.
 */
function validateEntries(
  value:
    unknown,
): asserts value is readonly MemoryEntry[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw memoryError(
      "INVALID_MEMORY_ENTRIES",
      "Memory ledger entries must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    let index = 0;
    index < value.length;
    index += 1
  ) {
    const entry =
      value[index];

    if (
      !isOrdinaryRecord(
        entry,
      )
    ) {
      throw memoryError(
        "INVALID_MEMORY_ENTRY",
        "Memory entry must be an ordinary object.",
      );
    }

    validateRequiredString(
      entry.id,
      "memoryEntry.id",
    );

    if (
      entry.sequence !== index + 1
    ) {
      throw memoryError(
        "INVALID_MEMORY_SEQUENCE",
        "Memory entry sequence must be contiguous and one-based.",
      );
    }

    if (
      !isMemoryEntryKind(
        entry.kind,
      )
      || !isMemoryEntryStatus(
        entry.status,
      )
    ) {
      throw memoryError(
        "INVALID_MEMORY_ENTRY",
        "Memory entry contains unsupported vocabulary.",
      );
    }

    if (
      entry.customKind !== undefined
    ) {
      validateStructuralName(
        entry.customKind,
        "memoryEntry.customKind",
      );
    }

    if (
      entry.kind === "custom"
      && entry.customKind === undefined
    ) {
      throw memoryError(
        "CUSTOM_MEMORY_ENTRY_WITHOUT_KIND",
        "Custom memory entry requires customKind.",
      );
    }

    validateSubject(
      entry.subject,
    );

    validateRequiredString(
      entry.key,
      "memoryEntry.key",
    );

    if (
      !isMemoryValue(
        entry.value,
      )
    ) {
      throw memoryError(
        "INVALID_MEMORY_VALUE",
        "Memory entry value must be portable.",
      );
    }

    validateRequiredString(
      entry.description,
      "memoryEntry.description",
    );

    validateProvenance(
      entry.provenance,
    );

    validateLineageReferences(
      entry.lineage,
    );

    validateStringCollection(
      entry.tags,
      "memoryEntry.tags",
    );

    validateStringCollection(
      entry.evidenceIds,
      "memoryEntry.evidenceIds",
    );

    validateStringCollection(
      entry.assumptionIds,
      "memoryEntry.assumptionIds",
    );

    validateStringCollection(
      entry.unknowns,
      "memoryEntry.unknowns",
    );

    validateStringCollection(
      entry.conflicts,
      "memoryEntry.conflicts",
    );

    validateTimestamp(
      entry.recordedAt,
      "memoryEntry.recordedAt",
    );

    ids.push(
      entry.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "memoryLedger.entries",
  );
}


/**
 * Validate cross-entry ledger semantics.
 */
function validateLedgerSemantics(
  ledger:
    MemoryLedger,
): void {
  const ids =
    new Set(
      ledger.entries.map(
        entry =>
          entry.id,
      ),
    );

  for (
    const entry
    of ledger.entries
  ) {
    const previousIds =
      new Set(
        ledger.entries
          .filter(
            candidate =>
              candidate.sequence
              < entry.sequence,
          )
          .map(
            candidate =>
              candidate.id,
          ),
      );

    for (
      const reference
      of entry.lineage
    ) {
      if (
        !ids.has(
          reference.entryId,
        )
      ) {
        throw memoryError(
          "MEMORY_LINEAGE_TARGET_NOT_FOUND",
          `Memory lineage target ${reference.entryId} is unavailable.`,
        );
      }

      if (
        !previousIds.has(
          reference.entryId,
        )
      ) {
        throw memoryError(
          "MEMORY_LINEAGE_NOT_APPEND_ONLY",
          "Memory lineage may reference only previously appended entries.",
        );
      }
    }
  }

  if (
    ledger.entries.length === 0
  ) {
    if (
      ledger.updatedAt
      !== ledger.createdAt
    ) {
      throw memoryError(
        "INVALID_MEMORY_LEDGER_TIME",
        "Empty ledger must have equal createdAt and updatedAt.",
      );
    }

    return;
  }

  const finalEntry =
    requireValue(
      ledger.entries[
        ledger.entries.length - 1
      ],
      "Final memory entry is unavailable.",
    );

  if (
    ledger.updatedAt
    !== finalEntry.recordedAt
  ) {
    throw memoryError(
      "INVALID_MEMORY_LEDGER_TIME",
      "Ledger updatedAt must match its final entry recordedAt.",
    );
  }

  if (
    ledger.entries.some(
      entry =>
        Date.parse(
          entry.recordedAt,
        ) < Date.parse(
          ledger.createdAt,
        ),
    )
  ) {
    throw memoryError(
      "MEMORY_ENTRY_RECORDED_BEFORE_LEDGER",
      "Memory entry cannot be recorded before ledger creation.",
    );
  }
}


/**
 * Portable memory-value guard.
 */
function isMemoryValue(
  value:
    unknown,
): value is MemoryValue {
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
      isMemoryValue,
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
    isMemoryValue,
  );
}


/**
 * Clone portable value.
 */
function cloneMemoryValue(
  value:
    MemoryValue,
): MemoryValue {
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
        cloneMemoryValue,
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
          cloneMemoryValue(
            item,
          ),
        ],
      ),
    ),
  );
}


/**
 * Freeze subject.
 */
function freezeSubject(
  subject:
    MemorySubject,
): MemorySubject {
  return Object.freeze({
    ...subject,
  });
}


/**
 * Freeze provenance.
 */
function freezeProvenance(
  provenance:
    MemoryProvenance,
): MemoryProvenance {
  return Object.freeze({
    ...provenance,
  });
}


/**
 * Deduplicate lineage references using both target and relation.
 */
function uniqueLineageReferences(
  references:
    readonly MemoryLineageReference[],
): readonly MemoryLineageReference[] {
  const seen =
    new Set<string>();

  const result:
    MemoryLineageReference[] = [];

  for (
    const reference
    of references
  ) {
    const key =
      `${reference.entryId}\u0000${reference.relation}`;

    if (
      seen.has(
        key,
      )
    ) {
      continue;
    }

    seen.add(
      key,
    );

    result.push(
      reference,
    );
  }

  return deepFreeze(
    result,
  );
}


/**
 * Memory structural/runtime failure vocabulary.
 *
 * Superseded and retracted are lifecycle interpretations, not failures.
 */
export type MemoryLedgerErrorCode =
  | "INVALID_MEMORY_LEDGER_OPTIONS"
  | "INVALID_MEMORY_ENTRY_INPUTS"
  | "INVALID_MEMORY_ENTRY_INPUT"
  | "INVALID_MEMORY_LEDGER"
  | "INVALID_MEMORY_LEDGER_TYPE"
  | "INVALID_MEMORY_ENTRIES"
  | "INVALID_MEMORY_ENTRY"
  | "INVALID_MEMORY_ENTRY_KIND"
  | "CUSTOM_MEMORY_ENTRY_WITHOUT_KIND"
  | "NONCUSTOM_MEMORY_ENTRY_WITH_CUSTOM_KIND"
  | "INVALID_MEMORY_SUBJECT"
  | "INVALID_MEMORY_SUBJECT_KIND"
  | "CUSTOM_MEMORY_SUBJECT_WITHOUT_KIND"
  | "NONCUSTOM_MEMORY_SUBJECT_WITH_CUSTOM_KIND"
  | "INVALID_MEMORY_VALUE"
  | "INVALID_MEMORY_PROVENANCE"
  | "INVALID_MEMORY_SOURCE_KIND"
  | "INVALID_MEMORY_LINEAGE"
  | "INVALID_MEMORY_LINEAGE_REFERENCE"
  | "INVALID_MEMORY_LINEAGE_RELATION"
  | "MEMORY_LINEAGE_TARGET_NOT_FOUND"
  | "MEMORY_LINEAGE_NOT_APPEND_ONLY"
  | "INVALID_MEMORY_TRANSITION"
  | "INVALID_MEMORY_TRANSITION_KIND"
  | "MEMORY_TRANSITION_TARGET_NOT_FOUND"
  | "MEMORY_SUPERSESSION_WITHOUT_REPLACEMENT"
  | "MEMORY_RETRACTION_WITH_REPLACEMENT"
  | "INVALID_MEMORY_QUERY"
  | "INVALID_MEMORY_SEQUENCE"
  | "INVALID_MEMORY_LEDGER_TIME"
  | "MEMORY_ENTRY_RECORDED_BEFORE_LEDGER"
  | "INVALID_MEMORY_ATTRIBUTION"
  | "INVALID_MEMORY_RUNTIME"
  | "INVALID_MEMORY_TIMESTAMP"
  | "INVALID_MEMORY_NUMBER"
  | "INVALID_MEMORY_FIELD"
  | "DUPLICATE_MEMORY_VALUE";


export interface MemoryLedgerErrorOptions {
  readonly code:
    MemoryLedgerErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical structural/runtime memory failure.
 */
export class MemoryLedgerError
  extends Error {

  readonly code:
    MemoryLedgerErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      MemoryLedgerErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "MemoryLedgerError";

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


function memoryError(
  code:
    MemoryLedgerErrorCode,

  message:
    string,

  path?:
    string,
): MemoryLedgerError {
  return new MemoryLedgerError({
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
  MemoryLedgerRuntime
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
    throw memoryError(
      "INVALID_MEMORY_RUNTIME",
      "Memory ledger runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      MemoryLedgerRuntime
    >
    | undefined,
): MemoryLedgerRuntime {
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
    MemoryLedgerRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "memoryLedger.runtime.createId",
  );

  return id;
}


/**
 * Attribution deliberately reuses the reasoning attribution grammar so
 * memory can preserve observer, operation, context, and engine lineage.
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
    throw memoryError(
      "INVALID_MEMORY_ATTRIBUTION",
      "Memory attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "memoryAttribution.observerContextId",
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
        "memoryAttribution",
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
    throw memoryError(
      "INVALID_MEMORY_FIELD",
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
    throw memoryError(
      "INVALID_MEMORY_FIELD",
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
    throw memoryError(
      "INVALID_MEMORY_FIELD",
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
    throw memoryError(
      "INVALID_MEMORY_TIMESTAMP",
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
    throw memoryError(
      "INVALID_MEMORY_NUMBER",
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
    throw memoryError(
      "INVALID_MEMORY_NUMBER",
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
      throw memoryError(
        "DUPLICATE_MEMORY_VALUE",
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
    throw memoryError(
      "INVALID_MEMORY_FIELD",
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
