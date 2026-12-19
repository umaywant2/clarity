/**
 * NIMMS / Models
 * Canonical model-quarantine boundary.
 *
 * A ModelQuarantine records explicit temporary exclusions for model
 * adapters whose behavior requires review before further routing.
 *
 * It preserves:
 *
 *   - stable quarantine identity;
 *   - explicit adapter identity;
 *   - attributed quarantine reasons;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - observed model-result references;
 *   - reversible lifecycle transitions;
 *   - optional review and expiration times;
 *   - immutable records and snapshots;
 *   - monotonic quarantine revision.
 *
 * It does NOT:
 *
 *   - prove that an adapter is unsafe;
 *   - infer malicious behavior;
 *   - disable adapters in a ModelRouter automatically;
 *   - delete adapters;
 *   - rewrite model results;
 *   - reinterpret provider output;
 *   - authorize reinstatement;
 *   - guarantee that quarantined adapters cannot be called elsewhere;
 *   - persist quarantine state;
 *   - invoke a model.
 *
 * Core invariants:
 *
 *   quarantined             != proven unsafe
 *   anomaly observed        != cause established
 *   adapter excluded        != adapter deleted
 *   quarantine active       != router disabled
 *   review requested        != review completed
 *   quarantine released     != adapter trusted
 *   quarantine expired      != adapter approved
 *   evidence referenced     != evidence verified
 *   repeated failure        != malicious behavior
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";

import type {
  ModelAdapterId,
  ModelResult,
  ModelRuntime,
} from "./adapter";

import {
  assertModelResult,
} from "./adapter";


/**
 * Structural discriminators.
 */
export const MODEL_QUARANTINE_TYPE =
  "nimms-model-quarantine" as const;


export const MODEL_QUARANTINE_RECORD_TYPE =
  "nimms-model-quarantine-record" as const;


export const MODEL_QUARANTINE_SNAPSHOT_TYPE =
  "nimms-model-quarantine-snapshot" as const;


/**
 * Stable identities.
 */
export type ModelQuarantineId =
  string;


export type ModelQuarantineRecordId =
  string;


/**
 * Monotonic structural revision.
 */
export type ModelQuarantineRevision =
  number;


/**
 * Quarantine lifecycle.
 */
export const MODEL_QUARANTINE_STATUSES =
  Object.freeze([
    "active",
    "released",
    "expired",
  ] as const);


export type ModelQuarantineStatus =
  typeof MODEL_QUARANTINE_STATUSES[number];


/**
 * Quarantine reason vocabulary.
 *
 * A reason classifies the observation that prompted quarantine. It does
 * not establish root cause.
 */
export const MODEL_QUARANTINE_REASONS =
  Object.freeze([
    "invalid-result",
    "identity-mismatch",
    "capability-mismatch",
    "schema-violation",
    "unexpected-tool-proposal",
    "provider-error",
    "repeated-failure",
    "policy-review",
    "manual-review",
    "custom",
    "unknown",
  ] as const);


export type ModelQuarantineReason =
  typeof MODEL_QUARANTINE_REASONS[number];


/**
 * Immutable quarantine record.
 */
export interface ModelQuarantineRecord {
  readonly id:
    ModelQuarantineRecordId;

  readonly type:
    typeof MODEL_QUARANTINE_RECORD_TYPE;

  readonly adapterId:
    ModelAdapterId;

  readonly status:
    ModelQuarantineStatus;

  readonly reason:
    ModelQuarantineReason;

  /**
   * Required when reason is custom.
   */
  readonly customReason?:
    string;

  readonly description:
    string;

  /**
   * Explicit references to canonical ModelResult artifacts.
   *
   * The quarantine does not own or rewrite those results.
   */
  readonly modelResultRequestIds:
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

  readonly quarantinedAt:
    string;

  readonly updatedAt:
    string;

  readonly reviewAt?:
    string;

  readonly expiresAt?:
    string;

  readonly releasedAt?:
    string;

  readonly releaseReason?:
    string;
}


/**
 * Quarantine creation.
 */
export interface QuarantineModelAdapterInput {
  readonly adapterId:
    ModelAdapterId;

  readonly reason:
    ModelQuarantineReason;

  readonly customReason?:
    string;

  readonly description:
    string;

  readonly modelResults?:
    readonly ModelResult[];

  readonly evidenceIds?:
    readonly string[];

  readonly assumptionIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly reviewAt?:
    string;

  readonly expiresAt?:
    string;

  readonly attribution:
    ReasoningAttribution;
}


/**
 * Quarantine release.
 */
export interface ReleaseModelAdapterInput {
  readonly adapterId:
    ModelAdapterId;

  readonly reason:
    string;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly expectedRevision?:
    ModelQuarantineRevision;
}


/**
 * Quarantine query.
 */
export interface ModelQuarantineQuery {
  readonly adapterIds?:
    readonly ModelAdapterId[];

  readonly statuses?:
    readonly ModelQuarantineStatus[];

  readonly reasons?:
    readonly ModelQuarantineReason[];

  readonly activeAt?:
    string;
}


/**
 * Immutable snapshot.
 */
export interface ModelQuarantineSnapshot {
  readonly id:
    ModelQuarantineId;

  readonly type:
    typeof MODEL_QUARANTINE_SNAPSHOT_TYPE;

  readonly revision:
    ModelQuarantineRevision;

  readonly records:
    readonly ModelQuarantineRecord[];

  readonly createdAt:
    string;

  readonly updatedAt:
    string;
}


/**
 * Construction options.
 */
export interface CreateModelQuarantineOptions {
  readonly id?:
    ModelQuarantineId;

  readonly runtime?:
    Partial<
      ModelRuntime
    >;
}


/**
 * Public quarantine boundary.
 */
export interface ModelQuarantine {
  readonly id:
    ModelQuarantineId;

  readonly type:
    typeof MODEL_QUARANTINE_TYPE;

  getRevision():
    ModelQuarantineRevision;

  quarantine(
    input:
      QuarantineModelAdapterInput,
  ):
    ModelQuarantineRecord;

  release(
    input:
      ReleaseModelAdapterInput,
  ):
    ModelQuarantineRecord;

  get(
    adapterId:
      ModelAdapterId,
  ):
    ModelQuarantineRecord
    | undefined;

  isQuarantined(
    adapterId:
      ModelAdapterId,

    at?:
      string,
  ):
    boolean;

  query(
    query?:
      ModelQuarantineQuery,
  ):
    readonly ModelQuarantineRecord[];

  refresh():
    readonly ModelQuarantineRecord[];

  snapshot():
    ModelQuarantineSnapshot;
}


/**
 * Create the canonical model quarantine.
 */
export function createModelQuarantine(
  options:
    CreateModelQuarantineOptions = {},
): ModelQuarantine {
  validateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const id =
    options.id
    ?? createRuntimeId(
      runtime,
      "model_quarantine",
    );

  const createdAt =
    runtime.now();

  validateTimestamp(
    createdAt,
    "modelQuarantine.createdAt",
  );

  const records =
    new Map<
      ModelAdapterId,
      ModelQuarantineRecord
    >();

  let revision:
    ModelQuarantineRevision =
    0;

  let updatedAt =
    createdAt;

  const markMutated =
    ():
      string => {
      const timestamp =
        runtime.now();

      validateTimestamp(
        timestamp,
        "modelQuarantine.updatedAt",
      );

      if (
        Date.parse(
          timestamp,
        ) < Date.parse(
          updatedAt,
        )
      ) {
        throw quarantineError(
          "INVALID_MODEL_QUARANTINE_TIME",
          "Model quarantine update cannot precede its prior update.",
        );
      }

      revision +=
        1;

      updatedAt =
        timestamp;

      return timestamp;
    };

  const quarantine:
    ModelQuarantine = {
    id,

    type:
      MODEL_QUARANTINE_TYPE,

    getRevision():
      ModelQuarantineRevision {
      return revision;
    },

    quarantine(
      input:
        QuarantineModelAdapterInput,
    ): ModelQuarantineRecord {
      validateQuarantineInput(
        input,
      );

      const current =
        records.get(
          input.adapterId,
        );

      if (
        current?.status === "active"
      ) {
        throw quarantineError(
          "MODEL_ADAPTER_ALREADY_QUARANTINED",
          `Model adapter ${input.adapterId} is already quarantined.`,
        );
      }

      const timestamp =
        markMutated();

      validateFutureTimes(
        input.reviewAt,
        input.expiresAt,
        timestamp,
      );

      const requestIds =
        input.modelResults
          ?.map(
            result => {
              assertModelResult(
                result,
              );

              if (
                result.adapterId
                !== input.adapterId
              ) {
                throw quarantineError(
                  "MODEL_QUARANTINE_RESULT_IDENTITY_MISMATCH",
                  "Referenced model result belongs to another adapter.",
                );
              }

              return result.requestId;
            },
          )
        ?? [];

      const record:
        ModelQuarantineRecord = {
        id:
          createRuntimeId(
            runtime,
            "model_quarantine_record",
          ),

        type:
          MODEL_QUARANTINE_RECORD_TYPE,

        adapterId:
          input.adapterId,

        status:
          "active",

        reason:
          input.reason,

        ...(input.customReason
          !== undefined
          ? {
              customReason:
                input.customReason,
            }
          : {}),

        description:
          input.description,

        modelResultRequestIds:
          uniqueStrings(
            requestIds,
          ),

        evidenceIds:
          uniqueStrings(
            input.evidenceIds
            ?? [],
          ),

        assumptionIds:
          uniqueStrings(
            input.assumptionIds
            ?? [],
          ),

        unknowns:
          uniqueStrings(
            input.unknowns
            ?? [],
          ),

        conflicts:
          uniqueStrings(
            input.conflicts
            ?? [],
          ),

        attribution:
          freezeAttribution(
            input.attribution,
          ),

        quarantinedAt:
          timestamp,

        updatedAt:
          timestamp,

        ...(input.reviewAt
          !== undefined
          ? {
              reviewAt:
                input.reviewAt,
            }
          : {}),

        ...(input.expiresAt
          !== undefined
          ? {
              expiresAt:
                input.expiresAt,
            }
          : {}),
      };

      assertModelQuarantineRecord(
        record,
      );

      const frozen =
        deepFreeze(
          record,
        );

      records.set(
        input.adapterId,
        frozen,
      );

      return frozen;
    },

    release(
      input:
        ReleaseModelAdapterInput,
    ): ModelQuarantineRecord {
      validateReleaseInput(
        input,
      );

      if (
        input.expectedRevision
        !== undefined
        && input.expectedRevision
          !== revision
      ) {
        throw quarantineError(
          "MODEL_QUARANTINE_REVISION_CONFLICT",
          `Expected quarantine revision ${input.expectedRevision}, but current revision is ${revision}.`,
        );
      }

      const current =
        records.get(
          input.adapterId,
        );

      if (
        current === undefined
      ) {
        throw quarantineError(
          "MODEL_ADAPTER_NOT_QUARANTINED",
          `Model adapter ${input.adapterId} has no quarantine record.`,
        );
      }

      if (
        current.status !== "active"
      ) {
        throw quarantineError(
          "MODEL_QUARANTINE_NOT_ACTIVE",
          `Model adapter ${input.adapterId} quarantine is ${current.status}.`,
        );
      }

      const timestamp =
        markMutated();

      const record:
        ModelQuarantineRecord = {
        ...current,

        status:
          "released",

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

        attribution:
          freezeAttribution(
            input.attribution,
          ),

        updatedAt:
          timestamp,

        releasedAt:
          timestamp,

        releaseReason:
          input.reason,
      };

      assertModelQuarantineRecord(
        record,
      );

      const frozen =
        deepFreeze(
          record,
        );

      records.set(
        input.adapterId,
        frozen,
      );

      return frozen;
    },

    get(
      adapterId:
        ModelAdapterId,
    ): ModelQuarantineRecord
      | undefined {
      validateRequiredString(
        adapterId,
        "adapterId",
      );

      return records.get(
        adapterId,
      );
    },

    isQuarantined(
      adapterId:
        ModelAdapterId,

      at?:
        string,
    ): boolean {
      validateRequiredString(
        adapterId,
        "adapterId",
      );

      const timestamp =
        at
        ?? runtime.now();

      validateTimestamp(
        timestamp,
        "modelQuarantine.at",
      );

      const record =
        records.get(
          adapterId,
        );

      return (
        record !== undefined
        && record.status === "active"
        && (
          record.expiresAt === undefined
          || Date.parse(
            timestamp,
          ) < Date.parse(
            record.expiresAt,
          )
        )
      );
    },

    query(
      query:
        ModelQuarantineQuery = {},
    ): readonly ModelQuarantineRecord[] {
      validateQuery(
        query,
      );

      const selected =
        [...records.values()]
          .filter(
            record => {
              if (
                query.adapterIds
                !== undefined
                && query.adapterIds
                  .length > 0
                && !query.adapterIds
                  .includes(
                    record.adapterId,
                  )
              ) {
                return false;
              }

              if (
                query.statuses
                !== undefined
                && query.statuses
                  .length > 0
                && !query.statuses
                  .includes(
                    record.status,
                  )
              ) {
                return false;
              }

              if (
                query.reasons
                !== undefined
                && query.reasons
                  .length > 0
                && !query.reasons
                  .includes(
                    record.reason,
                  )
              ) {
                return false;
              }

              if (
                query.activeAt
                !== undefined
                && !(
                  record.status
                    === "active"
                  && (
                    record.expiresAt
                      === undefined
                    || Date.parse(
                      query.activeAt,
                    ) < Date.parse(
                      record.expiresAt,
                    )
                  )
                )
              ) {
                return false;
              }

              return true;
            },
          )
          .sort(
            (
              left,
              right,
            ) =>
              Date.parse(
                left.quarantinedAt,
              )
              - Date.parse(
                  right.quarantinedAt,
                ),
          );

      return Object.freeze([
        ...selected,
      ]);
    },

    refresh():
      readonly ModelQuarantineRecord[] {
      const timestamp =
        runtime.now();

      validateTimestamp(
        timestamp,
        "modelQuarantine.refreshedAt",
      );

      const expired:
        ModelQuarantineRecord[] =
        [];

      for (
        const [
          adapterId,
          current,
        ]
        of records
      ) {
        if (
          current.status !== "active"
          || current.expiresAt
            === undefined
          || Date.parse(
            timestamp,
          ) < Date.parse(
            current.expiresAt,
          )
        ) {
          continue;
        }

        const mutationTime =
          markMutated();

        const record:
          ModelQuarantineRecord = {
          ...current,

          status:
            "expired",

          updatedAt:
            mutationTime,
        };

        assertModelQuarantineRecord(
          record,
        );

        const frozen =
          deepFreeze(
            record,
          );

        records.set(
          adapterId,
          frozen,
        );

        expired.push(
          frozen,
        );
      }

      return Object.freeze([
        ...expired,
      ]);
    },

    snapshot():
      ModelQuarantineSnapshot {
      const snapshot:
        ModelQuarantineSnapshot = {
        id,

        type:
          MODEL_QUARANTINE_SNAPSHOT_TYPE,

        revision,

        records:
          quarantine.query(),

        createdAt,

        updatedAt,
      };

      assertModelQuarantineSnapshot(
        snapshot,
      );

      return deepFreeze(
        snapshot,
      );
    },
  };

  assertModelQuarantine(
    quarantine,
  );

  return Object.freeze(
    quarantine,
  );
}


/**
 * Validate the quarantine boundary.
 */
export function assertModelQuarantine(
  value:
    unknown,
): asserts value is ModelQuarantine {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE",
      "Model quarantine must be an ordinary object.",
    );
  }

  if (
    value.type !== MODEL_QUARANTINE_TYPE
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_TYPE",
      "Model quarantine has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "modelQuarantine.id",
  );

  for (
    const operation
    of [
      "getRevision",
      "quarantine",
      "release",
      "get",
      "isQuarantined",
      "query",
      "refresh",
      "snapshot",
    ] as const
  ) {
    if (
      typeof value[
        operation
      ] !== "function"
    ) {
      throw quarantineError(
        "INVALID_MODEL_QUARANTINE",
        `modelQuarantine.${operation} must be a function.`,
      );
    }
  }
}


/**
 * Non-throwing boundary guard.
 */
export function isModelQuarantine(
  value:
    unknown,
): value is ModelQuarantine {
  try {
    assertModelQuarantine(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate one quarantine record.
 */
export function assertModelQuarantineRecord(
  value:
    unknown,
): asserts value is ModelQuarantineRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_RECORD",
      "Model quarantine record must be an ordinary object.",
    );
  }

  if (
    value.type
    !== MODEL_QUARANTINE_RECORD_TYPE
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_RECORD_TYPE",
      "Model quarantine record has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "modelQuarantineRecord.id",
  );

  validateRequiredString(
    value.adapterId,
    "modelQuarantineRecord.adapterId",
  );

  if (
    !isModelQuarantineStatus(
      value.status,
    )
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_STATUS",
      "Model quarantine record has an unsupported status.",
    );
  }

  if (
    !isModelQuarantineReason(
      value.reason,
    )
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_REASON",
      "Model quarantine record has an unsupported reason.",
    );
  }

  validateCustomReason(
    value.reason,
    value.customReason,
  );

  validateRequiredString(
    value.description,
    "modelQuarantineRecord.description",
  );

  validateStringCollection(
    value.modelResultRequestIds,
    "modelQuarantineRecord.modelResultRequestIds",
  );

  validateStringCollection(
    value.evidenceIds,
    "modelQuarantineRecord.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "modelQuarantineRecord.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "modelQuarantineRecord.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "modelQuarantineRecord.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.quarantinedAt,
    "modelQuarantineRecord.quarantinedAt",
  );

  validateTimestamp(
    value.updatedAt,
    "modelQuarantineRecord.updatedAt",
  );

  for (
    const [
      path,
      timestamp,
    ]
    of [
      [
        "modelQuarantineRecord.reviewAt",
        value.reviewAt,
      ],
      [
        "modelQuarantineRecord.expiresAt",
        value.expiresAt,
      ],
      [
        "modelQuarantineRecord.releasedAt",
        value.releasedAt,
      ],
    ] as const
  ) {
    if (
      timestamp !== undefined
    ) {
      validateTimestamp(
        timestamp,
        path,
      );
    }
  }

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.quarantinedAt,
    )
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_TIME",
      "Quarantine updatedAt cannot precede quarantinedAt.",
    );
  }

  if (
    value.status === "released"
  ) {
    if (
      value.releasedAt === undefined
      || value.releaseReason
        === undefined
    ) {
      throw quarantineError(
        "INVALID_MODEL_QUARANTINE_RELEASE",
        "Released quarantine requires releasedAt and releaseReason.",
      );
    }

    validateRequiredString(
      value.releaseReason,
      "modelQuarantineRecord.releaseReason",
    );
  } else if (
    value.releasedAt !== undefined
    || value.releaseReason !== undefined
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_RELEASE",
      "Only released quarantine may declare release metadata.",
    );
  }

  if (
    value.reason === "unknown"
    && value.unknowns.length === 0
  ) {
    throw quarantineError(
      "UNKNOWN_MODEL_QUARANTINE_WITHOUT_UNKNOWN",
      "Unknown quarantine reason requires an explicit unknown.",
    );
  }
}


/**
 * Validate one snapshot.
 */
export function assertModelQuarantineSnapshot(
  value:
    unknown,
): asserts value is ModelQuarantineSnapshot {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_SNAPSHOT",
      "Model quarantine snapshot must be an ordinary object.",
    );
  }

  if (
    value.type
    !== MODEL_QUARANTINE_SNAPSHOT_TYPE
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_SNAPSHOT_TYPE",
      "Model quarantine snapshot has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "modelQuarantineSnapshot.id",
  );

  validateNonNegativeInteger(
    value.revision,
    "modelQuarantineSnapshot.revision",
  );

  if (
    !Array.isArray(
      value.records,
    )
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_SNAPSHOT",
      "Model quarantine snapshot records must be an array.",
    );
  }

  const adapterIds:
    string[] =
    [];

  for (
    const record
    of value.records
  ) {
    assertModelQuarantineRecord(
      record,
    );

    adapterIds.push(
      record.adapterId,
    );
  }

  assertUniqueStrings(
    adapterIds,
    "modelQuarantineSnapshot.adapterIds",
  );

  validateTimestamp(
    value.createdAt,
    "modelQuarantineSnapshot.createdAt",
  );

  validateTimestamp(
    value.updatedAt,
    "modelQuarantineSnapshot.updatedAt",
  );
}


/**
 * Vocabulary guards.
 */
export function isModelQuarantineStatus(
  value:
    unknown,
): value is ModelQuarantineStatus {
  return includesString(
    MODEL_QUARANTINE_STATUSES,
    value,
  );
}


export function isModelQuarantineReason(
  value:
    unknown,
): value is ModelQuarantineReason {
  return includesString(
    MODEL_QUARANTINE_REASONS,
    value,
  );
}


/**
 * Input validation.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateModelQuarantineOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_OPTIONS",
      "Model quarantine options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "modelQuarantine.id",
    );
  }

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


function validateQuarantineInput(
  value:
    unknown,
): asserts value is QuarantineModelAdapterInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_INPUT",
      "Model quarantine input must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.adapterId,
    "modelQuarantineInput.adapterId",
  );

  if (
    !isModelQuarantineReason(
      value.reason,
    )
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_REASON",
      "Model quarantine input has an unsupported reason.",
    );
  }

  validateCustomReason(
    value.reason,
    value.customReason,
  );

  validateRequiredString(
    value.description,
    "modelQuarantineInput.description",
  );

  if (
    value.modelResults !== undefined
    && !Array.isArray(
      value.modelResults,
    )
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_INPUT",
      "Referenced model results must be an array.",
    );
  }

  for (
    const result
    of value.modelResults
    ?? []
  ) {
    assertModelResult(
      result,
    );
  }

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "modelQuarantineInput.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "modelQuarantineInput.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "modelQuarantineInput.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "modelQuarantineInput.conflicts",
  );

  if (
    value.reviewAt !== undefined
  ) {
    validateTimestamp(
      value.reviewAt,
      "modelQuarantineInput.reviewAt",
    );
  }

  if (
    value.expiresAt !== undefined
  ) {
    validateTimestamp(
      value.expiresAt,
      "modelQuarantineInput.expiresAt",
    );
  }

  validateAttribution(
    value.attribution,
  );

  if (
    value.reason === "unknown"
    && (
      value.unknowns
      ?? []
    ).length === 0
  ) {
    throw quarantineError(
      "UNKNOWN_MODEL_QUARANTINE_WITHOUT_UNKNOWN",
      "Unknown quarantine reason requires an explicit unknown.",
    );
  }
}


function validateReleaseInput(
  value:
    unknown,
): asserts value is ReleaseModelAdapterInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_INPUT",
      "Model quarantine release input must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.adapterId,
    "modelQuarantineRelease.adapterId",
  );

  validateRequiredString(
    value.reason,
    "modelQuarantineRelease.reason",
  );

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "modelQuarantineRelease.evidenceIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "modelQuarantineRelease.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "modelQuarantineRelease.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  if (
    value.expectedRevision !== undefined
  ) {
    validateNonNegativeInteger(
      value.expectedRevision,
      "modelQuarantineRelease.expectedRevision",
    );
  }
}


function validateQuery(
  value:
    unknown,
): asserts value is ModelQuarantineQuery {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_QUERY",
      "Model quarantine query must be an ordinary object.",
    );
  }

  validateStringCollection(
    value.adapterIds
    ?? [],
    "modelQuarantineQuery.adapterIds",
  );

  if (
    value.statuses !== undefined
  ) {
    validateVocabularyCollection(
      value.statuses,
      isModelQuarantineStatus,
      "modelQuarantineQuery.statuses",
    );
  }

  if (
    value.reasons !== undefined
  ) {
    validateVocabularyCollection(
      value.reasons,
      isModelQuarantineReason,
      "modelQuarantineQuery.reasons",
    );
  }

  if (
    value.activeAt !== undefined
  ) {
    validateTimestamp(
      value.activeAt,
      "modelQuarantineQuery.activeAt",
    );
  }
}


/**
 * Time validation.
 */
function validateFutureTimes(
  reviewAt:
    string
    | undefined,

  expiresAt:
    string
    | undefined,

  quarantinedAt:
    string,
): void {
  if (
    reviewAt !== undefined
    && Date.parse(
      reviewAt,
    ) <= Date.parse(
      quarantinedAt,
    )
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_REVIEW_TIME",
      "Quarantine reviewAt must follow quarantinedAt.",
    );
  }

  if (
    expiresAt !== undefined
    && Date.parse(
      expiresAt,
    ) <= Date.parse(
      quarantinedAt,
    )
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_EXPIRATION",
      "Quarantine expiresAt must follow quarantinedAt.",
    );
  }
}


/**
 * Error vocabulary.
 */
export type ModelQuarantineErrorCode =
  | "INVALID_MODEL_QUARANTINE_OPTIONS"
  | "INVALID_MODEL_QUARANTINE_INPUT"
  | "INVALID_MODEL_QUARANTINE"
  | "INVALID_MODEL_QUARANTINE_TYPE"
  | "INVALID_MODEL_QUARANTINE_RECORD"
  | "INVALID_MODEL_QUARANTINE_RECORD_TYPE"
  | "INVALID_MODEL_QUARANTINE_STATUS"
  | "INVALID_MODEL_QUARANTINE_REASON"
  | "UNKNOWN_MODEL_QUARANTINE_WITHOUT_UNKNOWN"
  | "INVALID_MODEL_QUARANTINE_RELEASE"
  | "INVALID_MODEL_QUARANTINE_QUERY"
  | "INVALID_MODEL_QUARANTINE_SNAPSHOT"
  | "INVALID_MODEL_QUARANTINE_SNAPSHOT_TYPE"
  | "INVALID_MODEL_QUARANTINE_TIME"
  | "INVALID_MODEL_QUARANTINE_REVIEW_TIME"
  | "INVALID_MODEL_QUARANTINE_EXPIRATION"
  | "MODEL_ADAPTER_ALREADY_QUARANTINED"
  | "MODEL_ADAPTER_NOT_QUARANTINED"
  | "MODEL_QUARANTINE_NOT_ACTIVE"
  | "MODEL_QUARANTINE_RESULT_IDENTITY_MISMATCH"
  | "MODEL_QUARANTINE_REVISION_CONFLICT"
  | "INVALID_MODEL_QUARANTINE_ATTRIBUTION"
  | "INVALID_MODEL_QUARANTINE_RUNTIME"
  | "INVALID_MODEL_QUARANTINE_TIMESTAMP"
  | "INVALID_MODEL_QUARANTINE_NUMBER"
  | "INVALID_MODEL_QUARANTINE_FIELD"
  | "DUPLICATE_MODEL_QUARANTINE_VALUE";


export interface ModelQuarantineErrorOptions {
  readonly code:
    ModelQuarantineErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical quarantine structural/runtime failure.
 */
export class ModelQuarantineError
  extends Error {

  readonly code:
    ModelQuarantineErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      ModelQuarantineErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ModelQuarantineError";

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


function quarantineError(
  code:
    ModelQuarantineErrorCode,

  message:
    string,

  path?:
    string,
): ModelQuarantineError {
  return new ModelQuarantineError({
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
  ModelRuntime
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
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_RUNTIME",
      "Model quarantine runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      ModelRuntime
    >
    | undefined,
): ModelRuntime {
  if (
    input !== undefined
  ) {
    validateRuntimeInput(
      input,
    );
  }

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
    ModelRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "modelQuarantine.runtime.createId",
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
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_ATTRIBUTION",
      "Model quarantine attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "modelQuarantineAttribution.observerContextId",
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
        "modelQuarantineAttribution",
      );
    }
  }
}


function freezeAttribution(
  value:
    ReasoningAttribution,
): ReasoningAttribution {
  validateAttribution(
    value,
  );

  return Object.freeze({
    ...value,
  });
}


/**
 * Shared structural helpers.
 */
function validateCustomReason(
  reason:
    ModelQuarantineReason,

  customReason:
    unknown,
): void {
  if (
    customReason !== undefined
  ) {
    validateRequiredString(
      customReason,
      "modelQuarantine.customReason",
    );
  }

  if (
    reason === "custom"
    && customReason === undefined
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_FIELD",
      "customReason is required for custom quarantine reasons.",
    );
  }

  if (
    reason !== "custom"
    && customReason !== undefined
  ) {
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_FIELD",
      "customReason is permitted only for custom quarantine reasons.",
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
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_FIELD",
      `${path} contains unsupported values.`,
      path,
    );
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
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
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_FIELD",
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
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_FIELD",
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
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_TIMESTAMP",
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
    throw quarantineError(
      "INVALID_MODEL_QUARANTINE_NUMBER",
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
      throw quarantineError(
        "DUPLICATE_MODEL_QUARANTINE_VALUE",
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
