/**
 * NIMMS / Memory
 * Canonical memory-repository boundary.
 *
 * A MemoryRepository stores and retrieves complete MemoryLedger
 * aggregates through an explicit persistence adapter.
 *
 * It preserves:
 *
 *   - stable ledger identity;
 *   - complete ledger structure;
 *   - repository version identity;
 *   - optimistic-concurrency expectations;
 *   - adapter identity;
 *   - explicit operation outcomes;
 *   - bounded ledger listing;
 *   - portable diagnostics;
 *   - attribution and operation timestamps.
 *
 * It does NOT:
 *
 *   - change ledger semantics;
 *   - append ledger entries;
 *   - mutate a stored ledger in place;
 *   - merge concurrent ledger revisions;
 *   - infer which concurrent revision is correct;
 *   - treat persistence as verification;
 *   - treat storage success as durable replication;
 *   - encrypt records automatically;
 *   - authorize repository access;
 *   - enforce retention policy;
 *   - provide transactions across multiple ledgers;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   stored                 != true
 *   persisted              != verified
 *   saved                  != durably replicated
 *   repository version     != ledger sequence
 *   version conflict       != data corruption
 *   missing                != deleted with certainty
 *   delete requested       != securely destroyed
 *   adapter available      != adapter trusted
 *   in-memory repository   != durable repository
 *   successful read        != authorized read
 */

import type {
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
 * Repository result discriminator.
 */
export const MEMORY_REPOSITORY_RESULT_TYPE =
  "nimms-memory-repository-result" as const;


/**
 * Stable identities.
 */
export type MemoryRepositoryId =
  string;


export type MemoryRepositoryVersion =
  string;


/**
 * Repository adapter lifecycle.
 */
export const MEMORY_REPOSITORY_ADAPTER_STATUSES =
  Object.freeze([
    "active",
    "inactive",
    "retired",
    "historical",
  ] as const);


export type MemoryRepositoryAdapterStatus =
  typeof MEMORY_REPOSITORY_ADAPTER_STATUSES[number];


/**
 * Declared persistence modes.
 *
 * These modes describe adapter architecture. They do not prove
 * durability, availability, confidentiality, or integrity.
 */
export const MEMORY_REPOSITORY_MODES =
  Object.freeze([
    "in-memory",
    "filesystem",
    "database",
    "object-storage",
    "remote",
    "custom",
  ] as const);


export type MemoryRepositoryMode =
  typeof MEMORY_REPOSITORY_MODES[number];


/**
 * Repository operations.
 */
export const MEMORY_REPOSITORY_OPERATIONS =
  Object.freeze([
    "load",
    "save",
    "delete",
    "list",
  ] as const);


export type MemoryRepositoryOperation =
  typeof MEMORY_REPOSITORY_OPERATIONS[number];


/**
 * Public operation outcomes.
 */
export const MEMORY_REPOSITORY_OUTCOMES =
  Object.freeze([
    "loaded",
    "saved",
    "deleted",
    "listed",
    "not-found",
    "conflict",
    "rejected",
    "failed",
    "not-applicable",
  ] as const);


export type MemoryRepositoryOutcome =
  typeof MEMORY_REPOSITORY_OUTCOMES[number];


/**
 * Adapter result statuses.
 */
export const MEMORY_REPOSITORY_ADAPTER_RESULT_STATUSES =
  Object.freeze([
    "success",
    "not-found",
    "conflict",
    "rejected",
    "failed",
  ] as const);


export type MemoryRepositoryAdapterResultStatus =
  typeof MEMORY_REPOSITORY_ADAPTER_RESULT_STATUSES[number];


/**
 * Diagnostic severity.
 */
export const MEMORY_REPOSITORY_DIAGNOSTIC_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
  ] as const);


export type MemoryRepositoryDiagnosticSeverity =
  typeof MEMORY_REPOSITORY_DIAGNOSTIC_SEVERITIES[number];


/**
 * Portable repository diagnostic.
 */
export interface MemoryRepositoryDiagnostic {
  readonly code:
    string;

  readonly severity:
    MemoryRepositoryDiagnosticSeverity;

  readonly message:
    string;
}


/**
 * Repository adapter descriptor.
 */
export interface MemoryRepositoryAdapterDescriptor {
  readonly id:
    string;

  readonly name:
    string;

  readonly version:
    string;

  readonly status:
    MemoryRepositoryAdapterStatus;

  readonly mode:
    MemoryRepositoryMode;

  /**
   * Required when mode is custom.
   */
  readonly customMode?:
    string;

  /**
   * Adapter declaration only.
   *
   * The repository cannot independently prove these properties.
   */
  readonly durable:
    boolean;

  readonly encrypted:
    boolean;

  readonly transactional:
    boolean;

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * One stored ledger envelope.
 *
 * Repository version is independent from MemoryLedger entry sequence.
 */
export interface StoredMemoryLedger {
  readonly ledger:
    MemoryLedger;

  readonly version:
    MemoryRepositoryVersion;

  readonly storedAt:
    string;
}


/**
 * One ledger listing item.
 *
 * Listing does not return the full ledger aggregate.
 */
export interface MemoryRepositoryLedgerDescriptor {
  readonly ledgerId:
    MemoryLedgerId;

  readonly version:
    MemoryRepositoryVersion;

  readonly entryCount:
    number;

  readonly ledgerCreatedAt:
    string;

  readonly ledgerUpdatedAt:
    string;

  readonly storedAt:
    string;
}


/**
 * Adapter load result.
 */
export type MemoryRepositoryAdapterLoadResult =
  | {
      readonly status:
        "success";

      readonly record:
        StoredMemoryLedger;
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
        readonly MemoryRepositoryDiagnostic[];
    };


/**
 * Adapter save result.
 */
export type MemoryRepositoryAdapterSaveResult =
  | {
      readonly status:
        "success";

      readonly record:
        StoredMemoryLedger;
    }
  | {
      readonly status:
        "conflict";

      readonly currentVersion?:
        MemoryRepositoryVersion;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly MemoryRepositoryDiagnostic[];
    };


/**
 * Adapter delete result.
 */
export type MemoryRepositoryAdapterDeleteResult =
  | {
      readonly status:
        "success";

      readonly deletedVersion:
        MemoryRepositoryVersion;
    }
  | {
      readonly status:
        "not-found";
    }
  | {
      readonly status:
        "conflict";

      readonly currentVersion?:
        MemoryRepositoryVersion;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly MemoryRepositoryDiagnostic[];
    };


/**
 * Adapter list result.
 */
export type MemoryRepositoryAdapterListResult =
  | {
      readonly status:
        "success";

      readonly records:
        readonly StoredMemoryLedger[];

      readonly continuationToken?:
        string;
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly MemoryRepositoryDiagnostic[];
    };


/**
 * Adapter save input.
 */
export interface MemoryRepositoryAdapterSaveInput {
  readonly ledger:
    MemoryLedger;

  /**
   * When undefined, the save requires the ledger not to exist.
   *
   * When supplied, the adapter must compare it with the current stored
   * version before replacing the record.
   */
  readonly expectedVersion?:
    MemoryRepositoryVersion;

  readonly storedAt:
    string;
}


/**
 * Adapter delete input.
 */
export interface MemoryRepositoryAdapterDeleteInput {
  readonly ledgerId:
    MemoryLedgerId;

  /**
   * Optional optimistic-concurrency requirement.
   */
  readonly expectedVersion?:
    MemoryRepositoryVersion;
}


/**
 * Adapter list input.
 */
export interface MemoryRepositoryAdapterListInput {
  readonly limit:
    number;

  readonly continuationToken?:
    string;
}


/**
 * Persistence adapter boundary.
 */
export interface MemoryRepositoryAdapter {
  readonly descriptor:
    MemoryRepositoryAdapterDescriptor;

  load(
    ledgerId:
      MemoryLedgerId,
  ):
    | MemoryRepositoryAdapterLoadResult
    | Promise<
        MemoryRepositoryAdapterLoadResult
      >;

  save(
    input:
      MemoryRepositoryAdapterSaveInput,
  ):
    | MemoryRepositoryAdapterSaveResult
    | Promise<
        MemoryRepositoryAdapterSaveResult
      >;

  delete(
    input:
      MemoryRepositoryAdapterDeleteInput,
  ):
    | MemoryRepositoryAdapterDeleteResult
    | Promise<
        MemoryRepositoryAdapterDeleteResult
      >;

  list(
    input:
      MemoryRepositoryAdapterListInput,
  ):
    | MemoryRepositoryAdapterListResult
    | Promise<
        MemoryRepositoryAdapterListResult
      >;
}


/**
 * Repository load request.
 */
export interface LoadMemoryLedgerRequest {
  readonly ledgerId:
    MemoryLedgerId;
}


/**
 * Repository save request.
 */
export interface SaveMemoryLedgerRequest {
  readonly ledger:
    MemoryLedger;

  /**
   * Undefined means create-only.
   *
   * Use a version returned from a prior load or save to update an
   * existing repository record.
   */
  readonly expectedVersion?:
    MemoryRepositoryVersion;
}


/**
 * Repository delete request.
 */
export interface DeleteMemoryLedgerRequest {
  readonly ledgerId:
    MemoryLedgerId;

  readonly expectedVersion?:
    MemoryRepositoryVersion;
}


/**
 * Repository list request.
 */
export interface ListMemoryLedgersRequest {
  readonly limit:
    number;

  readonly continuationToken?:
    string;
}


/**
 * Canonical operation result.
 */
export interface MemoryRepositoryResult {
  readonly type:
    typeof MEMORY_REPOSITORY_RESULT_TYPE;

  readonly repositoryId:
    MemoryRepositoryId;

  readonly adapterId:
    string;

  readonly operation:
    MemoryRepositoryOperation;

  readonly outcome:
    MemoryRepositoryOutcome;

  readonly ledgerId?:
    MemoryLedgerId;

  readonly ledger?:
    MemoryLedger;

  readonly version?:
    MemoryRepositoryVersion;

  readonly currentVersion?:
    MemoryRepositoryVersion;

  readonly deletedVersion?:
    MemoryRepositoryVersion;

  readonly ledgers?:
    readonly MemoryRepositoryLedgerDescriptor[];

  readonly continuationToken?:
    string;

  readonly diagnostics:
    readonly MemoryRepositoryDiagnostic[];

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
 * Repository runtime.
 */
export interface MemoryRepositoryRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Repository construction options.
 */
export interface CreateMemoryRepositoryOptions {
  readonly id?:
    MemoryRepositoryId;

  readonly adapter:
    MemoryRepositoryAdapter;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      MemoryRepositoryRuntime
    >;
}


/**
 * Public repository boundary.
 */
export interface MemoryRepository {
  readonly id:
    MemoryRepositoryId;

  readonly descriptor:
    MemoryRepositoryAdapterDescriptor;

  load(
    request:
      LoadMemoryLedgerRequest,
  ): Promise<
    MemoryRepositoryResult
  >;

  save(
    request:
      SaveMemoryLedgerRequest,
  ): Promise<
    MemoryRepositoryResult
  >;

  delete(
    request:
      DeleteMemoryLedgerRequest,
  ): Promise<
    MemoryRepositoryResult
  >;

  list(
    request:
      ListMemoryLedgersRequest,
  ): Promise<
    MemoryRepositoryResult
  >;
}


/**
 * Create the canonical repository.
 */
export function createMemoryRepository(
  options:
    CreateMemoryRepositoryOptions,
): MemoryRepository {
  validateRepositoryOptions(
    options,
  );

  const adapter =
    options.adapter;

  const descriptor =
    freezeAdapterDescriptor(
      adapter.descriptor,
    );

  const attribution =
    freezeAttribution(
      options.attribution,
    );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const repositoryId =
    options.id
    ?? createRuntimeId(
      runtime,
      "memory_repository",
    );

  return Object.freeze({
    id:
      repositoryId,

    descriptor,

    async load(
      request:
        LoadMemoryLedgerRequest,
    ): Promise<
      MemoryRepositoryResult
    > {
      validateLoadRequest(
        request,
      );

      if (
        descriptor.status !== "active"
      ) {
        return createNotApplicableResult({
          repositoryId,
          descriptor,
          operation:
            "load",
          ledgerId:
            request.ledgerId,
          attribution,
          runtime,
        });
      }

      let adapterResult:
        MemoryRepositoryAdapterLoadResult;

      try {
        adapterResult =
          await adapter.load(
            request.ledgerId,
          );
      } catch (
        error:
          unknown
      ) {
        return createExceptionResult({
          repositoryId,
          descriptor,
          operation:
            "load",
          ledgerId:
            request.ledgerId,
          error,
          attribution,
          runtime,
        });
      }

      validateAdapterLoadResult(
        adapterResult,
      );

      if (
        adapterResult.status
        === "success"
      ) {
        assertMemoryLedger(
          adapterResult.record.ledger,
        );

        if (
          adapterResult.record
            .ledger.id
          !== request.ledgerId
        ) {
          return createFailedResult({
            repositoryId,
            descriptor,
            operation:
              "load",
            ledgerId:
              request.ledgerId,
            diagnostics: [
              {
                code:
                  "loaded-ledger-id-mismatch",

                severity:
                  "error",

                message:
                  "Repository adapter returned a different ledger identity.",
              },
            ],
            attribution,
            runtime,
          });
        }

        return finalizeResult({
          repositoryId,
          descriptor,
          operation:
            "load",
          outcome:
            "loaded",
          ledgerId:
            request.ledgerId,
          ledger:
            adapterResult.record
              .ledger,
          version:
            adapterResult.record
              .version,
          diagnostics:
            Object.freeze([]),
          unknowns:
            descriptor.unknowns,
          conflicts:
            descriptor.conflicts,
          attribution,
          runtime,
        });
      }

      if (
        adapterResult.status
        === "not-found"
      ) {
        return finalizeResult({
          repositoryId,
          descriptor,
          operation:
            "load",
          outcome:
            "not-found",
          ledgerId:
            request.ledgerId,
          diagnostics:
            Object.freeze([]),
          unknowns: [
            ...descriptor.unknowns,
            `Ledger ${request.ledgerId} was not found by the repository adapter.`,
          ],
          conflicts:
            descriptor.conflicts,
          attribution,
          runtime,
        });
      }

      return createAdapterFailureResult({
        repositoryId,
        descriptor,
        operation:
          "load",
        ledgerId:
          request.ledgerId,
        status:
          adapterResult.status,
        diagnostics:
          adapterResult.diagnostics,
        attribution,
        runtime,
      });
    },

    async save(
      request:
        SaveMemoryLedgerRequest,
    ): Promise<
      MemoryRepositoryResult
    > {
      validateSaveRequest(
        request,
      );

      if (
        descriptor.status !== "active"
      ) {
        return createNotApplicableResult({
          repositoryId,
          descriptor,
          operation:
            "save",
          ledgerId:
            request.ledger.id,
          attribution,
          runtime,
        });
      }

      const storedAt =
        runtime.now();

      validateTimestamp(
        storedAt,
        "memoryRepository.storedAt",
      );

      let adapterResult:
        MemoryRepositoryAdapterSaveResult;

      try {
        adapterResult =
          await adapter.save({
            ledger:
              request.ledger,

            ...(request.expectedVersion
              !== undefined
              ? {
                  expectedVersion:
                    request.expectedVersion,
                }
              : {}),

            storedAt,
          });
      } catch (
        error:
          unknown
      ) {
        return createExceptionResult({
          repositoryId,
          descriptor,
          operation:
            "save",
          ledgerId:
            request.ledger.id,
          error,
          attribution,
          runtime,
        });
      }

      validateAdapterSaveResult(
        adapterResult,
      );

      if (
        adapterResult.status
        === "success"
      ) {
        assertMemoryLedger(
          adapterResult.record.ledger,
        );

        if (
          adapterResult.record
            .ledger.id
          !== request.ledger.id
        ) {
          return createFailedResult({
            repositoryId,
            descriptor,
            operation:
              "save",
            ledgerId:
              request.ledger.id,
            diagnostics: [
              {
                code:
                  "saved-ledger-id-mismatch",

                severity:
                  "error",

                message:
                  "Repository adapter returned a different saved ledger identity.",
              },
            ],
            attribution,
            runtime,
          });
        }

        return finalizeResult({
          repositoryId,
          descriptor,
          operation:
            "save",
          outcome:
            "saved",
          ledgerId:
            request.ledger.id,
          ledger:
            adapterResult.record
              .ledger,
          version:
            adapterResult.record
              .version,
          diagnostics:
            Object.freeze([]),
          unknowns:
            descriptor.unknowns,
          conflicts:
            descriptor.conflicts,
          attribution,
          runtime,
        });
      }

      if (
        adapterResult.status
        === "conflict"
      ) {
        return finalizeResult({
          repositoryId,
          descriptor,
          operation:
            "save",
          outcome:
            "conflict",
          ledgerId:
            request.ledger.id,
          ...(adapterResult
            .currentVersion
            !== undefined
            ? {
                currentVersion:
                  adapterResult
                    .currentVersion,
              }
            : {}),
          diagnostics: [
            {
              code:
                "memory-repository-version-conflict",

              severity:
                "warning",

              message:
                "Stored ledger version does not match the requested expected version.",
            },
          ],
          unknowns:
            descriptor.unknowns,
          conflicts: [
            ...descriptor.conflicts,
            "Memory ledger save encountered an optimistic-concurrency conflict.",
          ],
          attribution,
          runtime,
        });
      }

      return createAdapterFailureResult({
        repositoryId,
        descriptor,
        operation:
          "save",
        ledgerId:
          request.ledger.id,
        status:
          adapterResult.status,
        diagnostics:
          adapterResult.diagnostics,
        attribution,
        runtime,
      });
    },

    async delete(
      request:
        DeleteMemoryLedgerRequest,
    ): Promise<
      MemoryRepositoryResult
    > {
      validateDeleteRequest(
        request,
      );

      if (
        descriptor.status !== "active"
      ) {
        return createNotApplicableResult({
          repositoryId,
          descriptor,
          operation:
            "delete",
          ledgerId:
            request.ledgerId,
          attribution,
          runtime,
        });
      }

      let adapterResult:
        MemoryRepositoryAdapterDeleteResult;

      try {
        adapterResult =
          await adapter.delete({
            ledgerId:
              request.ledgerId,

            ...(request.expectedVersion
              !== undefined
              ? {
                  expectedVersion:
                    request.expectedVersion,
                }
              : {}),
          });
      } catch (
        error:
          unknown
      ) {
        return createExceptionResult({
          repositoryId,
          descriptor,
          operation:
            "delete",
          ledgerId:
            request.ledgerId,
          error,
          attribution,
          runtime,
        });
      }

      validateAdapterDeleteResult(
        adapterResult,
      );

      if (
        adapterResult.status
        === "success"
      ) {
        return finalizeResult({
          repositoryId,
          descriptor,
          operation:
            "delete",
          outcome:
            "deleted",
          ledgerId:
            request.ledgerId,
          deletedVersion:
            adapterResult
              .deletedVersion,
          diagnostics:
            Object.freeze([]),
          unknowns: [
            ...descriptor.unknowns,
            "Repository deletion does not independently prove secure destruction of every storage copy.",
          ],
          conflicts:
            descriptor.conflicts,
          attribution,
          runtime,
        });
      }

      if (
        adapterResult.status
        === "not-found"
      ) {
        return finalizeResult({
          repositoryId,
          descriptor,
          operation:
            "delete",
          outcome:
            "not-found",
          ledgerId:
            request.ledgerId,
          diagnostics:
            Object.freeze([]),
          unknowns: [
            ...descriptor.unknowns,
            `Ledger ${request.ledgerId} was not found by the repository adapter.`,
          ],
          conflicts:
            descriptor.conflicts,
          attribution,
          runtime,
        });
      }

      if (
        adapterResult.status
        === "conflict"
      ) {
        return finalizeResult({
          repositoryId,
          descriptor,
          operation:
            "delete",
          outcome:
            "conflict",
          ledgerId:
            request.ledgerId,
          ...(adapterResult
            .currentVersion
            !== undefined
            ? {
                currentVersion:
                  adapterResult
                    .currentVersion,
              }
            : {}),
          diagnostics: [
            {
              code:
                "memory-repository-version-conflict",

              severity:
                "warning",

              message:
                "Stored ledger version does not match the requested delete version.",
            },
          ],
          unknowns:
            descriptor.unknowns,
          conflicts: [
            ...descriptor.conflicts,
            "Memory ledger delete encountered an optimistic-concurrency conflict.",
          ],
          attribution,
          runtime,
        });
      }

      return createAdapterFailureResult({
        repositoryId,
        descriptor,
        operation:
          "delete",
        ledgerId:
          request.ledgerId,
        status:
          adapterResult.status,
        diagnostics:
          adapterResult.diagnostics,
        attribution,
        runtime,
      });
    },

    async list(
      request:
        ListMemoryLedgersRequest,
    ): Promise<
      MemoryRepositoryResult
    > {
      validateListRequest(
        request,
      );

      if (
        descriptor.status !== "active"
      ) {
        return createNotApplicableResult({
          repositoryId,
          descriptor,
          operation:
            "list",
          attribution,
          runtime,
        });
      }

      let adapterResult:
        MemoryRepositoryAdapterListResult;

      try {
        adapterResult =
          await adapter.list({
            limit:
              request.limit,

            ...(request
              .continuationToken
              !== undefined
              ? {
                  continuationToken:
                    request
                      .continuationToken,
                }
              : {}),
          });
      } catch (
        error:
          unknown
      ) {
        return createExceptionResult({
          repositoryId,
          descriptor,
          operation:
            "list",
          error,
          attribution,
          runtime,
        });
      }

      validateAdapterListResult(
        adapterResult,
      );

      if (
        adapterResult.status
        !== "success"
      ) {
        return createAdapterFailureResult({
          repositoryId,
          descriptor,
          operation:
            "list",
          status:
            adapterResult.status,
          diagnostics:
            adapterResult.diagnostics,
          attribution,
          runtime,
        });
      }

      const ledgers =
        Object.freeze(
          adapterResult.records.map(
            record => {
              assertMemoryLedger(
                record.ledger,
              );

              return deepFreeze({
                ledgerId:
                  record.ledger.id,

                version:
                  record.version,

                entryCount:
                  record.ledger
                    .entries.length,

                ledgerCreatedAt:
                  record.ledger
                    .createdAt,

                ledgerUpdatedAt:
                  record.ledger
                    .updatedAt,

                storedAt:
                  record.storedAt,
              });
            },
          ),
        );

      return finalizeResult({
        repositoryId,
        descriptor,
        operation:
          "list",
        outcome:
          "listed",
        ledgers,
        ...(adapterResult
          .continuationToken
          !== undefined
          ? {
              continuationToken:
                adapterResult
                  .continuationToken,
            }
          : {}),
        diagnostics:
          Object.freeze([]),
        unknowns:
          descriptor.unknowns,
        conflicts:
          descriptor.conflicts,
        attribution,
        runtime,
      });
    },
  });
}


/**
 * Create an in-memory repository adapter.
 *
 * This adapter is useful for tests and local composition. It does not
 * provide durable persistence across process termination.
 */
export function createInMemoryMemoryRepositoryAdapter(
  input?:
    {
      readonly id?:
        string;

      readonly name?:
        string;

      readonly version?:
        string;

      readonly initialRecords?:
        readonly StoredMemoryLedger[];

      readonly createVersion?:
        (
          ledger:
            MemoryLedger,

          priorVersion:
            MemoryRepositoryVersion
            | undefined,
        ) => MemoryRepositoryVersion;
    },
): MemoryRepositoryAdapter {
  const records =
    new Map<
      MemoryLedgerId,
      StoredMemoryLedger
    >();

  for (
    const record
    of input?.initialRecords
      ?? []
  ) {
    validateStoredRecord(
      record,
    );

    if (
      records.has(
        record.ledger.id,
      )
    ) {
      throw repositoryError(
        "DUPLICATE_MEMORY_REPOSITORY_RECORD",
        `Initial repository records contain duplicate ledger ${record.ledger.id}.`,
      );
    }

    records.set(
      record.ledger.id,
      cloneStoredRecord(
        record,
      ),
    );
  }

  const createVersion =
    input?.createVersion
    ?? ((
      _ledger:
        MemoryLedger,

      priorVersion:
        MemoryRepositoryVersion
        | undefined,
    ) => {
      if (
        priorVersion === undefined
      ) {
        return "1";
      }

      const numeric =
        Number(
          priorVersion,
        );

      return Number.isSafeInteger(
        numeric,
      )
        && numeric >= 0
          ? String(
              numeric + 1,
            )
          : crypto.randomUUID();
    });

  const descriptor:
    MemoryRepositoryAdapterDescriptor =
    freezeAdapterDescriptor({
      id:
        input?.id
        ?? "memory-repository:in-memory",

      name:
        input?.name
        ?? "In-memory memory repository",

      version:
        input?.version
        ?? "1",

      status:
        "active",

      mode:
        "in-memory",

      durable:
        false,

      encrypted:
        false,

      transactional:
        false,

      unknowns: [
        "In-memory repository contents do not survive process termination.",
      ],

      conflicts:
        Object.freeze([]),
    });

  return Object.freeze({
    descriptor,

    load(
      ledgerId:
        MemoryLedgerId,
    ): MemoryRepositoryAdapterLoadResult {
      const current =
        records.get(
          ledgerId,
        );

      return current === undefined
        ? {
            status:
              "not-found",
          }
        : {
            status:
              "success",

            record:
              cloneStoredRecord(
                current,
              ),
          };
    },

    save(
      request:
        MemoryRepositoryAdapterSaveInput,
    ): MemoryRepositoryAdapterSaveResult {
      assertMemoryLedger(
        request.ledger,
      );

      validateTimestamp(
        request.storedAt,
        "memoryRepositoryAdapterSave.storedAt",
      );

      const current =
        records.get(
          request.ledger.id,
        );

      if (
        current === undefined
      ) {
        if (
          request.expectedVersion
          !== undefined
        ) {
          return {
            status:
              "conflict",
          };
        }
      } else if (
        request.expectedVersion
        === undefined
        || request.expectedVersion
          !== current.version
      ) {
        return {
          status:
            "conflict",

          currentVersion:
            current.version,
        };
      }

      const version =
        createVersion(
          request.ledger,
          current?.version,
        );

      validateRequiredString(
        version,
        "memoryRepository.version",
      );

      const record:
        StoredMemoryLedger =
        deepFreeze({
          ledger:
            request.ledger,

          version,

          storedAt:
            request.storedAt,
        });

      records.set(
        request.ledger.id,
        record,
      );

      return {
        status:
          "success",

        record:
          cloneStoredRecord(
            record,
          ),
      };
    },

    delete(
      request:
        MemoryRepositoryAdapterDeleteInput,
    ): MemoryRepositoryAdapterDeleteResult {
      const current =
        records.get(
          request.ledgerId,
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
        request.expectedVersion
        !== undefined
        && request.expectedVersion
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
        request.ledgerId,
      );

      return {
        status:
          "success",

        deletedVersion:
          current.version,
      };
    },

    list(
      request:
        MemoryRepositoryAdapterListInput,
    ): MemoryRepositoryAdapterListResult {
      const offset =
        decodeContinuationToken(
          request.continuationToken,
        );

      const ordered =
        [
          ...records.values(),
        ].sort(
          (
            first,
            second,
          ) =>
            first.ledger.id.localeCompare(
              second.ledger.id,
            ),
        );

      const selected =
        ordered.slice(
          offset,
          offset + request.limit,
        );

      const nextOffset =
        offset + selected.length;

      return {
        status:
          "success",

        records:
          Object.freeze(
            selected.map(
              cloneStoredRecord,
            ),
          ),

        ...(nextOffset
          < ordered.length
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
 * Validate a repository result crossing module, transport, or test
 * boundaries.
 */
export function assertMemoryRepositoryResult(
  value:
    unknown,
): asserts value is MemoryRepositoryResult {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_RESULT",
      "Memory repository result must be an ordinary object.",
    );
  }

  if (
    value.type
    !== MEMORY_REPOSITORY_RESULT_TYPE
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_RESULT_TYPE",
      "Memory repository result has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.repositoryId,
    "memoryRepositoryResult.repositoryId",
  );

  validateRequiredString(
    value.adapterId,
    "memoryRepositoryResult.adapterId",
  );

  if (
    !isMemoryRepositoryOperation(
      value.operation,
    )
    || !isMemoryRepositoryOutcome(
      value.outcome,
    )
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_RESULT",
      "Memory repository result contains unsupported vocabulary.",
    );
  }

  if (
    value.ledgerId !== undefined
  ) {
    validateRequiredString(
      value.ledgerId,
      "memoryRepositoryResult.ledgerId",
    );
  }

  if (
    value.ledger !== undefined
  ) {
    assertMemoryLedger(
      value.ledger,
    );
  }

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "memoryRepositoryResult.version",
        value.version,
      ],
      [
        "memoryRepositoryResult.currentVersion",
        value.currentVersion,
      ],
      [
        "memoryRepositoryResult.deletedVersion",
        value.deletedVersion,
      ],
      [
        "memoryRepositoryResult.continuationToken",
        value.continuationToken,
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
    value.ledgers !== undefined
  ) {
    validateLedgerDescriptors(
      value.ledgers,
    );
  }

  validateDiagnostics(
    value.diagnostics,
  );

  validateStringCollection(
    value.unknowns,
    "memoryRepositoryResult.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "memoryRepositoryResult.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.completedAt,
    "memoryRepositoryResult.completedAt",
  );

  validateResultSemantics(
    value as unknown as
      MemoryRepositoryResult,
  );
}


/**
 * Non-throwing repository-result guard.
 */
export function isMemoryRepositoryResult(
  value:
    unknown,
): value is MemoryRepositoryResult {
  try {
    assertMemoryRepositoryResult(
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
export function isMemoryRepositoryAdapterStatus(
  value:
    unknown,
): value is MemoryRepositoryAdapterStatus {
  return includesString(
    MEMORY_REPOSITORY_ADAPTER_STATUSES,
    value,
  );
}


export function isMemoryRepositoryMode(
  value:
    unknown,
): value is MemoryRepositoryMode {
  return includesString(
    MEMORY_REPOSITORY_MODES,
    value,
  );
}


export function isMemoryRepositoryOperation(
  value:
    unknown,
): value is MemoryRepositoryOperation {
  return includesString(
    MEMORY_REPOSITORY_OPERATIONS,
    value,
  );
}


export function isMemoryRepositoryOutcome(
  value:
    unknown,
): value is MemoryRepositoryOutcome {
  return includesString(
    MEMORY_REPOSITORY_OUTCOMES,
    value,
  );
}


export function isMemoryRepositoryDiagnosticSeverity(
  value:
    unknown,
): value is MemoryRepositoryDiagnosticSeverity {
  return includesString(
    MEMORY_REPOSITORY_DIAGNOSTIC_SEVERITIES,
    value,
  );
}


/**
 * Public result helpers.
 */
export function didMemoryRepositoryLoad(
  result:
    MemoryRepositoryResult,
): boolean {
  assertMemoryRepositoryResult(
    result,
  );

  return (
    result.outcome === "loaded"
    && result.ledger !== undefined
    && result.version !== undefined
  );
}


export function didMemoryRepositorySave(
  result:
    MemoryRepositoryResult,
): boolean {
  assertMemoryRepositoryResult(
    result,
  );

  return (
    result.outcome === "saved"
    && result.ledger !== undefined
    && result.version !== undefined
  );
}


export function hasMemoryRepositoryConflict(
  result:
    MemoryRepositoryResult,
): boolean {
  assertMemoryRepositoryResult(
    result,
  );

  return (
    result.outcome === "conflict"
    || result.conflicts.length > 0
  );
}


/**
 * Result builders.
 */
function finalizeResult(
  input:
    {
      readonly repositoryId:
        MemoryRepositoryId;

      readonly descriptor:
        MemoryRepositoryAdapterDescriptor;

      readonly operation:
        MemoryRepositoryOperation;

      readonly outcome:
        MemoryRepositoryOutcome;

      readonly ledgerId?:
        MemoryLedgerId;

      readonly ledger?:
        MemoryLedger;

      readonly version?:
        MemoryRepositoryVersion;

      readonly currentVersion?:
        MemoryRepositoryVersion;

      readonly deletedVersion?:
        MemoryRepositoryVersion;

      readonly ledgers?:
        readonly MemoryRepositoryLedgerDescriptor[];

      readonly continuationToken?:
        string;

      readonly diagnostics:
        readonly MemoryRepositoryDiagnostic[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        MemoryRepositoryRuntime;
    },
): MemoryRepositoryResult {
  const completedAt =
    input.runtime.now();

  validateTimestamp(
    completedAt,
    "memoryRepositoryResult.completedAt",
  );

  const result:
    MemoryRepositoryResult = {
      type:
        MEMORY_REPOSITORY_RESULT_TYPE,

      repositoryId:
        input.repositoryId,

      adapterId:
        input.descriptor.id,

      operation:
        input.operation,

      outcome:
        input.outcome,

      ...(input.ledgerId
        !== undefined
        ? {
            ledgerId:
              input.ledgerId,
          }
        : {}),

      ...(input.ledger
        !== undefined
        ? {
            ledger:
              input.ledger,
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

      ...(input.ledgers
        !== undefined
        ? {
            ledgers:
              input.ledgers,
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
    };

  assertMemoryRepositoryResult(
    result,
  );

  return deepFreeze(
    result,
  );
}


function createNotApplicableResult(
  input:
    {
      readonly repositoryId:
        MemoryRepositoryId;

      readonly descriptor:
        MemoryRepositoryAdapterDescriptor;

      readonly operation:
        MemoryRepositoryOperation;

      readonly ledgerId?:
        MemoryLedgerId;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        MemoryRepositoryRuntime;
    },
): MemoryRepositoryResult {
  return finalizeResult({
    ...input,

    outcome:
      "not-applicable",

    diagnostics: [
      {
        code:
          "memory-repository-adapter-not-active",

        severity:
          "information",

        message:
          "Memory repository adapter is not active.",
      },
    ],

    unknowns: [
      ...input.descriptor.unknowns,
      "Repository operation was not attempted because the adapter is not active.",
    ],

    conflicts:
      input.descriptor.conflicts,
  });
}


function createAdapterFailureResult(
  input:
    {
      readonly repositoryId:
        MemoryRepositoryId;

      readonly descriptor:
        MemoryRepositoryAdapterDescriptor;

      readonly operation:
        MemoryRepositoryOperation;

      readonly ledgerId?:
        MemoryLedgerId;

      readonly status:
        "rejected"
        | "failed";

      readonly diagnostics:
        readonly MemoryRepositoryDiagnostic[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        MemoryRepositoryRuntime;
    },
): MemoryRepositoryResult {
  return finalizeResult({
    ...input,

    outcome:
      input.status,

    unknowns: [
      ...input.descriptor.unknowns,
      ...input.diagnostics.map(
        diagnostic =>
          diagnostic.message,
      ),
    ],

    conflicts:
      input.descriptor.conflicts,
  });
}


function createFailedResult(
  input:
    {
      readonly repositoryId:
        MemoryRepositoryId;

      readonly descriptor:
        MemoryRepositoryAdapterDescriptor;

      readonly operation:
        MemoryRepositoryOperation;

      readonly ledgerId?:
        MemoryLedgerId;

      readonly diagnostics:
        readonly MemoryRepositoryDiagnostic[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        MemoryRepositoryRuntime;
    },
): MemoryRepositoryResult {
  return createAdapterFailureResult({
    ...input,

    status:
      "failed",
  });
}


function createExceptionResult(
  input:
    {
      readonly repositoryId:
        MemoryRepositoryId;

      readonly descriptor:
        MemoryRepositoryAdapterDescriptor;

      readonly operation:
        MemoryRepositoryOperation;

      readonly ledgerId?:
        MemoryLedgerId;

      readonly error:
        unknown;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        MemoryRepositoryRuntime;
    },
): MemoryRepositoryResult {
  const diagnostic =
    diagnosticFromError(
      input.error,
    );

  return createFailedResult({
    ...input,

    diagnostics: [
      diagnostic,
    ],
  });
}


/**
 * Request and option validation.
 */
function validateRepositoryOptions(
  value:
    unknown,
): asserts value is CreateMemoryRepositoryOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_OPTIONS",
      "Memory repository options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "memoryRepository.id",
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


function validateLoadRequest(
  value:
    unknown,
): asserts value is LoadMemoryLedgerRequest {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_REQUEST",
      "Load request must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.ledgerId,
    "loadMemoryLedgerRequest.ledgerId",
  );
}


function validateSaveRequest(
  value:
    unknown,
): asserts value is SaveMemoryLedgerRequest {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_REQUEST",
      "Save request must be an ordinary object.",
    );
  }

  assertMemoryLedger(
    value.ledger,
  );

  if (
    value.expectedVersion
    !== undefined
  ) {
    validateRequiredString(
      value.expectedVersion,
      "saveMemoryLedgerRequest.expectedVersion",
    );
  }
}


function validateDeleteRequest(
  value:
    unknown,
): asserts value is DeleteMemoryLedgerRequest {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_REQUEST",
      "Delete request must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.ledgerId,
    "deleteMemoryLedgerRequest.ledgerId",
  );

  if (
    value.expectedVersion
    !== undefined
  ) {
    validateRequiredString(
      value.expectedVersion,
      "deleteMemoryLedgerRequest.expectedVersion",
    );
  }
}


function validateListRequest(
  value:
    unknown,
): asserts value is ListMemoryLedgersRequest {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_REQUEST",
      "List request must be an ordinary object.",
    );
  }

  validatePositiveInteger(
    value.limit,
    "listMemoryLedgersRequest.limit",
  );

  if (
    value.continuationToken
    !== undefined
  ) {
    validateRequiredString(
      value.continuationToken,
      "listMemoryLedgersRequest.continuationToken",
    );
  }
}


/**
 * Adapter validation.
 */
function validateAdapter(
  value:
    unknown,
): asserts value is MemoryRepositoryAdapter {
  if (
    !isOrdinaryRecord(
      value,
    )
    || typeof value.load
      !== "function"
    || typeof value.save
      !== "function"
    || typeof value.delete
      !== "function"
    || typeof value.list
      !== "function"
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_ADAPTER",
      "Memory repository adapter is invalid.",
    );
  }

  validateAdapterDescriptor(
    value.descriptor,
  );
}


function validateAdapterDescriptor(
  value:
    unknown,
): asserts value is MemoryRepositoryAdapterDescriptor {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_ADAPTER_DESCRIPTOR",
      "Memory repository adapter descriptor must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "memoryRepositoryAdapter.id",
  );

  validateRequiredString(
    value.name,
    "memoryRepositoryAdapter.name",
  );

  validateRequiredString(
    value.version,
    "memoryRepositoryAdapter.version",
  );

  if (
    !isMemoryRepositoryAdapterStatus(
      value.status,
    )
    || !isMemoryRepositoryMode(
      value.mode,
    )
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_ADAPTER_DESCRIPTOR",
      "Repository adapter descriptor contains unsupported vocabulary.",
    );
  }

  if (
    value.customMode !== undefined
  ) {
    validateStructuralName(
      value.customMode,
      "memoryRepositoryAdapter.customMode",
    );
  }

  if (
    value.mode === "custom"
    && value.customMode === undefined
  ) {
    throw repositoryError(
      "CUSTOM_MEMORY_REPOSITORY_MODE_WITHOUT_NAME",
      "Custom repository mode requires customMode.",
    );
  }

  if (
    value.mode !== "custom"
    && value.customMode !== undefined
  ) {
    throw repositoryError(
      "NONCUSTOM_MEMORY_REPOSITORY_MODE_WITH_CUSTOM_NAME",
      "Only custom repository modes may declare customMode.",
    );
  }

  for (
    const flag
    of [
      value.durable,
      value.encrypted,
      value.transactional,
    ]
  ) {
    if (
      typeof flag !== "boolean"
    ) {
      throw repositoryError(
        "INVALID_MEMORY_REPOSITORY_ADAPTER_DESCRIPTOR",
        "Repository adapter capability declarations must be boolean.",
      );
    }
  }

  validateStringCollection(
    value.unknowns,
    "memoryRepositoryAdapter.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "memoryRepositoryAdapter.conflicts",
  );
}


/**
 * Adapter-result validation.
 */
function validateAdapterLoadResult(
  value:
    unknown,
): asserts value is MemoryRepositoryAdapterLoadResult {
  validateAdapterResultBase(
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
    validateStoredRecord(
      value.record,
    );
  }

  validateAdapterFailureDiagnostics(
    value,
  );
}


function validateAdapterSaveResult(
  value:
    unknown,
): asserts value is MemoryRepositoryAdapterSaveResult {
  validateAdapterResultBase(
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
    validateStoredRecord(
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
      "memoryRepositoryAdapterResult.currentVersion",
    );
  }

  validateAdapterFailureDiagnostics(
    value,
  );
}


function validateAdapterDeleteResult(
  value:
    unknown,
): asserts value is MemoryRepositoryAdapterDeleteResult {
  validateAdapterResultBase(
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
      "memoryRepositoryAdapterResult.deletedVersion",
    );
  }

  if (
    value.status === "conflict"
    && value.currentVersion
      !== undefined
  ) {
    validateRequiredString(
      value.currentVersion,
      "memoryRepositoryAdapterResult.currentVersion",
    );
  }

  validateAdapterFailureDiagnostics(
    value,
  );
}


function validateAdapterListResult(
  value:
    unknown,
): asserts value is MemoryRepositoryAdapterListResult {
  validateAdapterResultBase(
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
      throw repositoryError(
        "INVALID_MEMORY_REPOSITORY_ADAPTER_RESULT",
        "Repository list result records must be an array.",
      );
    }

    for (
      const record
      of value.records
    ) {
      validateStoredRecord(
        record,
      );
    }

    if (
      value.continuationToken
      !== undefined
    ) {
      validateRequiredString(
        value.continuationToken,
        "memoryRepositoryAdapterResult.continuationToken",
      );
    }
  }

  validateAdapterFailureDiagnostics(
    value,
  );
}


function validateAdapterResultBase(
  value:
    unknown,

  admitted:
    readonly MemoryRepositoryAdapterResultStatus[],
): asserts value is Record<
  string,
  any
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || typeof value.status
      !== "string"
    || !admitted.includes(
      value.status as
        MemoryRepositoryAdapterResultStatus,
    )
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_ADAPTER_RESULT",
      "Repository adapter returned an invalid result.",
    );
  }
}


function validateAdapterFailureDiagnostics(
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
      throw repositoryError(
        "INVALID_MEMORY_REPOSITORY_ADAPTER_RESULT",
        "Rejected or failed adapter result requires diagnostics.",
      );
    }
  }
}


function validateStoredRecord(
  value:
    unknown,
): asserts value is StoredMemoryLedger {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw repositoryError(
      "INVALID_STORED_MEMORY_LEDGER",
      "Stored memory ledger must be an ordinary object.",
    );
  }

  assertMemoryLedger(
    value.ledger,
  );

  validateRequiredString(
    value.version,
    "storedMemoryLedger.version",
  );

  validateTimestamp(
    value.storedAt,
    "storedMemoryLedger.storedAt",
  );
}


/**
 * Result validation.
 */
function validateResultSemantics(
  result:
    MemoryRepositoryResult,
): void {
  if (
    (
      result.outcome === "loaded"
      || result.outcome === "saved"
    )
    && (
      result.ledger === undefined
      || result.version === undefined
      || result.ledgerId
        !== result.ledger.id
    )
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_RESULT_SEMANTICS",
      "Loaded or saved result requires a matching ledger and version.",
    );
  }

  if (
    result.outcome === "deleted"
    && (
      result.ledgerId === undefined
      || result.deletedVersion
        === undefined
    )
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_RESULT_SEMANTICS",
      "Deleted result requires ledger identity and deleted version.",
    );
  }

  if (
    result.outcome === "listed"
    && result.ledgers === undefined
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_RESULT_SEMANTICS",
      "Listed result requires ledger descriptors.",
    );
  }

  if (
    result.operation !== "list"
    && result.ledgers !== undefined
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_RESULT_SEMANTICS",
      "Only list operations may return ledger descriptors.",
    );
  }

  if (
    (
      result.outcome === "failed"
      || result.outcome
        === "rejected"
    )
    && result.diagnostics.length
      === 0
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_RESULT_SEMANTICS",
      "Failed or rejected result requires diagnostics.",
    );
  }
}


function validateLedgerDescriptors(
  value:
    unknown,
): asserts value is readonly MemoryRepositoryLedgerDescriptor[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_LEDGER_DESCRIPTORS",
      "Repository ledger descriptors must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const descriptor
    of value
  ) {
    if (
      !isOrdinaryRecord(
        descriptor,
      )
    ) {
      throw repositoryError(
        "INVALID_MEMORY_REPOSITORY_LEDGER_DESCRIPTOR",
        "Repository ledger descriptor must be an ordinary object.",
      );
    }

    validateRequiredString(
      descriptor.ledgerId,
      "memoryRepositoryLedgerDescriptor.ledgerId",
    );

    validateRequiredString(
      descriptor.version,
      "memoryRepositoryLedgerDescriptor.version",
    );

    validateNonNegativeInteger(
      descriptor.entryCount,
      "memoryRepositoryLedgerDescriptor.entryCount",
    );

    validateTimestamp(
      descriptor.ledgerCreatedAt,
      "memoryRepositoryLedgerDescriptor.ledgerCreatedAt",
    );

    validateTimestamp(
      descriptor.ledgerUpdatedAt,
      "memoryRepositoryLedgerDescriptor.ledgerUpdatedAt",
    );

    validateTimestamp(
      descriptor.storedAt,
      "memoryRepositoryLedgerDescriptor.storedAt",
    );

    ids.push(
      descriptor.ledgerId,
    );
  }

  assertUniqueStrings(
    ids,
    "memoryRepositoryResult.ledgers",
  );
}


function validateDiagnostics(
  value:
    unknown,
): asserts value is readonly MemoryRepositoryDiagnostic[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_DIAGNOSTICS",
      "Repository diagnostics must be an array.",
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
      throw repositoryError(
        "INVALID_MEMORY_REPOSITORY_DIAGNOSTIC",
        "Repository diagnostic must be an ordinary object.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "memoryRepositoryDiagnostic.code",
    );

    if (
      !isMemoryRepositoryDiagnosticSeverity(
        diagnostic.severity,
      )
    ) {
      throw repositoryError(
        "INVALID_MEMORY_REPOSITORY_DIAGNOSTIC",
        "Repository diagnostic has unsupported severity.",
      );
    }

    validateRequiredString(
      diagnostic.message,
      "memoryRepositoryDiagnostic.message",
    );
  }
}


/**
 * Repository error vocabulary.
 */
export type MemoryRepositoryErrorCode =
  | "INVALID_MEMORY_REPOSITORY_OPTIONS"
  | "INVALID_MEMORY_REPOSITORY_REQUEST"
  | "INVALID_MEMORY_REPOSITORY_ADAPTER"
  | "INVALID_MEMORY_REPOSITORY_ADAPTER_DESCRIPTOR"
  | "CUSTOM_MEMORY_REPOSITORY_MODE_WITHOUT_NAME"
  | "NONCUSTOM_MEMORY_REPOSITORY_MODE_WITH_CUSTOM_NAME"
  | "INVALID_MEMORY_REPOSITORY_ADAPTER_RESULT"
  | "INVALID_STORED_MEMORY_LEDGER"
  | "DUPLICATE_MEMORY_REPOSITORY_RECORD"
  | "INVALID_MEMORY_REPOSITORY_RESULT"
  | "INVALID_MEMORY_REPOSITORY_RESULT_TYPE"
  | "INVALID_MEMORY_REPOSITORY_RESULT_SEMANTICS"
  | "INVALID_MEMORY_REPOSITORY_LEDGER_DESCRIPTORS"
  | "INVALID_MEMORY_REPOSITORY_LEDGER_DESCRIPTOR"
  | "INVALID_MEMORY_REPOSITORY_DIAGNOSTICS"
  | "INVALID_MEMORY_REPOSITORY_DIAGNOSTIC"
  | "INVALID_MEMORY_REPOSITORY_CONTINUATION_TOKEN"
  | "INVALID_MEMORY_REPOSITORY_ATTRIBUTION"
  | "INVALID_MEMORY_REPOSITORY_RUNTIME"
  | "INVALID_MEMORY_REPOSITORY_TIMESTAMP"
  | "INVALID_MEMORY_REPOSITORY_NUMBER"
  | "INVALID_MEMORY_REPOSITORY_FIELD"
  | "DUPLICATE_MEMORY_REPOSITORY_VALUE";


export interface MemoryRepositoryErrorOptions {
  readonly code:
    MemoryRepositoryErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical repository structural/runtime failure.
 */
export class MemoryRepositoryError
  extends Error {

  readonly code:
    MemoryRepositoryErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      MemoryRepositoryErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "MemoryRepositoryError";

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


function repositoryError(
  code:
    MemoryRepositoryErrorCode,

  message:
    string,

  path?:
    string,
): MemoryRepositoryError {
  return new MemoryRepositoryError({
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
 * In-memory continuation tokens are opaque to callers.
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
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_CONTINUATION_TOKEN",
      "In-memory repository continuation token is invalid.",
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
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_CONTINUATION_TOKEN",
      "In-memory repository continuation token is out of range.",
    );
  }

  return value;
}


/**
 * Clone a stored record across the adapter boundary.
 */
function cloneStoredRecord(
  value:
    StoredMemoryLedger,
): StoredMemoryLedger {
  return deepFreeze({
    ledger:
      value.ledger,

    version:
      value.version,

    storedAt:
      value.storedAt,
  });
}


/**
 * Portable error conversion.
 */
function diagnosticFromError(
  error:
    unknown,
): MemoryRepositoryDiagnostic {
  if (
    error instanceof Error
  ) {
    return Object.freeze({
      code:
        normalizeDiagnosticCode(
          error.name,
        ),

      severity:
        "error",

      message:
        error.message.trim()
          .length > 0
          ? error.message
          : "Memory repository operation failed.",
    });
  }

  return Object.freeze({
    code:
      "memory-repository-operation-failed",

    severity:
      "error",

    message:
      typeof error === "string"
      && error.trim().length > 0
        ? error
        : "Memory repository operation failed with a non-Error value.",
  });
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
    : "memory-repository-error";
}


/**
 * Runtime handling.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  MemoryRepositoryRuntime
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
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_RUNTIME",
      "Memory repository runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      MemoryRepositoryRuntime
    >
    | undefined,
): MemoryRepositoryRuntime {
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
    MemoryRepositoryRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "memoryRepository.runtime.createId",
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
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_ATTRIBUTION",
      "Memory repository attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "memoryRepositoryAttribution.observerContextId",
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
        "memoryRepositoryAttribution",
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


function freezeAdapterDescriptor(
  value:
    MemoryRepositoryAdapterDescriptor,
): MemoryRepositoryAdapterDescriptor {
  return deepFreeze({
    ...value,

    unknowns:
      frozenStrings(
        value.unknowns,
      ),

    conflicts:
      frozenStrings(
        value.conflicts,
      ),
  });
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
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_FIELD",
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
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_FIELD",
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
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_FIELD",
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
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_TIMESTAMP",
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
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_NUMBER",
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
    throw repositoryError(
      "INVALID_MEMORY_REPOSITORY_NUMBER",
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
      throw repositoryError(
        "DUPLICATE_MEMORY_REPOSITORY_VALUE",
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
