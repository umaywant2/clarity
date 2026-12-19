/**
 * NIMMS / Persistence / D1
 * Canonical D1-backed persistence store.
 *
 * A D1PersistenceStore persists portable JSON records through the
 * Cloudflare D1 Workers Binding API.
 *
 * It preserves:
 *
 *   - explicit namespace and record identity;
 *   - portable JSON payloads;
 *   - optimistic-concurrency versions;
 *   - deterministic bounded listing;
 *   - immutable store results;
 *   - storage timestamps;
 *   - adapter independence above this boundary.
 *
 * It does NOT:
 *
 *   - define observation, relation, state, decision, or lineage meaning;
 *   - infer relationships between stored records;
 *   - validate domain payloads;
 *   - authorize access;
 *   - encrypt payloads;
 *   - provide cross-record semantic transactions;
 *   - prove replication or backup;
 *   - guarantee secure deletion;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   D1 row               != domain truth
 *   JSON payload         != validated domain record
 *   stored               != verified
 *   database version     != domain sequence
 *   version conflict     != data corruption
 *   namespace            != security boundary
 *   transaction          != distributed transaction
 *   deleted              != securely destroyed
 *   database available   != database trusted
 */

import type {
  ObservationValue,
} from "../observation-repository";


/**
 * Structural discriminator.
 */
export const D1_PERSISTENCE_RECORD_TYPE =
  "nimms-d1-persistence-record" as const;


/**
 * Default table.
 *
 * Custom table names are supported through construction options.
 */
export const DEFAULT_D1_PERSISTENCE_TABLE =
  "nimms_persistence_records" as const;


/**
 * Stable identities.
 */
export type D1PersistenceStoreId =
  string;


export type D1PersistenceVersion =
  string;


/**
 * Portable record payload.
 */
export type D1PersistenceValue =
  ObservationValue;


/**
 * Minimal D1 result metadata used by this module.
 *
 * The concrete runtime may provide additional fields.
 */
export interface D1ResultMeta {
  readonly changes?:
    number;

  readonly rows_read?:
    number;

  readonly rows_written?:
    number;

  readonly duration?:
    number;

  readonly last_row_id?:
    number;
}


/**
 * Minimal D1 query result.
 */
export interface D1Result<
  Row = Record<
    string,
    unknown
  >,
> {
  readonly success:
    boolean;

  readonly results?:
    readonly Row[];

  readonly meta?:
    D1ResultMeta;

  readonly error?:
    string;
}


/**
 * Narrow prepared-statement contract consumed by this store.
 *
 * This avoids coupling the canonical source tree to generated
 * Cloudflare environment declarations.
 */
export interface D1PreparedStatementLike {
  bind(
    ...values:
      readonly unknown[]
  ):
    D1PreparedStatementLike;

  first<
    Row = Record<
      string,
      unknown
    >,
  >():
    Promise<
      Row
      | null
    >;

  all<
    Row = Record<
      string,
      unknown
    >,
  >():
    Promise<
      D1Result<
        Row
      >
    >;

  run<
    Row = Record<
      string,
      unknown
    >,
  >():
    Promise<
      D1Result<
        Row
      >
    >;
}


/**
 * Narrow D1 database contract consumed by this store.
 */
export interface D1DatabaseLike {
  prepare(
    query:
      string,
  ):
    D1PreparedStatementLike;

  batch?(
    statements:
      readonly D1PreparedStatementLike[],
  ):
    Promise<
      readonly D1Result[]
    >;
}


/**
 * Canonical stored record.
 */
export interface D1PersistenceRecord {
  readonly type:
    typeof D1_PERSISTENCE_RECORD_TYPE;

  readonly namespace:
    string;

  readonly id:
    string;

  readonly version:
    D1PersistenceVersion;

  readonly value:
    D1PersistenceValue;

  readonly createdAt:
    string;

  readonly updatedAt:
    string;
}


/**
 * Stored row representation.
 */
interface D1PersistenceRow {
  readonly namespace:
    string;

  readonly record_id:
    string;

  readonly version:
    string;

  readonly payload:
    string;

  readonly created_at:
    string;

  readonly updated_at:
    string;
}


/**
 * Write input.
 */
export interface PutD1PersistenceRecordInput {
  readonly namespace:
    string;

  readonly id:
    string;

  readonly value:
    D1PersistenceValue;

  /**
   * Undefined means create-only.
   *
   * Supply the version returned by a prior read or write to replace an
   * existing record.
   */
  readonly expectedVersion?:
    D1PersistenceVersion;
}


/**
 * Delete input.
 */
export interface DeleteD1PersistenceRecordInput {
  readonly namespace:
    string;

  readonly id:
    string;

  readonly expectedVersion?:
    D1PersistenceVersion;
}


/**
 * Bounded listing.
 */
export interface ListD1PersistenceRecordsInput {
  readonly namespace:
    string;

  readonly limit:
    number;

  readonly continuationToken?:
    string;
}


/**
 * Listing result.
 */
export interface D1PersistenceRecordPage {
  readonly records:
    readonly D1PersistenceRecord[];

  readonly continuationToken?:
    string;
}


/**
 * Write outcomes.
 */
export type D1PersistenceWriteResult =
  | {
      readonly status:
        "success";

      readonly record:
        D1PersistenceRecord;
    }
  | {
      readonly status:
        "conflict";

      readonly currentVersion?:
        D1PersistenceVersion;
    };


/**
 * Delete outcomes.
 */
export type D1PersistenceDeleteResult =
  | {
      readonly status:
        "success";

      readonly deletedVersion:
        D1PersistenceVersion;
    }
  | {
      readonly status:
        "not-found";
    }
  | {
      readonly status:
        "conflict";

      readonly currentVersion?:
        D1PersistenceVersion;
    };


/**
 * Runtime.
 */
export interface D1PersistenceStoreRuntime {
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
        D1PersistenceVersion
        | undefined,
    ) => D1PersistenceVersion;
}


/**
 * Construction options.
 */
export interface CreateD1PersistenceStoreOptions {
  readonly id?:
    D1PersistenceStoreId;

  readonly database:
    D1DatabaseLike;

  readonly tableName?:
    string;

  /**
   * When true, construction does not initialize the table.
   *
   * The caller must invoke initialize() before accessing records.
   */
  readonly deferInitialization?:
    boolean;

  readonly runtime?:
    Partial<
      D1PersistenceStoreRuntime
    >;
}


/**
 * Canonical D1 store.
 */
export interface D1PersistenceStore {
  readonly id:
    D1PersistenceStoreId;

  readonly tableName:
    string;

  /**
   * Create the required table and index if they do not exist.
   */
  initialize():
    Promise<
      void
    >;

  get(
    namespace:
      string,

    id:
      string,
  ):
    Promise<
      D1PersistenceRecord
      | undefined
    >;

  put(
    input:
      PutD1PersistenceRecordInput,
  ):
    Promise<
      D1PersistenceWriteResult
    >;

  delete(
    input:
      DeleteD1PersistenceRecordInput,
  ):
    Promise<
      D1PersistenceDeleteResult
    >;

  list(
    input:
      ListD1PersistenceRecordsInput,
  ):
    Promise<
      D1PersistenceRecordPage
    >;
}


/**
 * Create the canonical D1 persistence store.
 */
export function createD1PersistenceStore(
  options:
    CreateD1PersistenceStoreOptions,
): D1PersistenceStore {
  validateOptions(
    options,
  );

  const database =
    options.database;

  const runtime =
    createRuntime(
      options.runtime,
    );

  const id =
    options.id
    ?? createRuntimeId(
      runtime,
      "d1_persistence_store",
    );

  const tableName =
    options.tableName
    ?? DEFAULT_D1_PERSISTENCE_TABLE;

  validateSqlIdentifier(
    tableName,
    "d1PersistenceStore.tableName",
  );

  let initialized =
    false;

  let initialization:
    Promise<void>
    | undefined;

  const initialize =
    async ():
      Promise<void> => {
      if (
        initialized
      ) {
        return;
      }

      if (
        initialization !== undefined
      ) {
        return initialization;
      }

      initialization =
        initializeSchema(
          database,
          tableName,
        )
          .then(
            () => {
              initialized =
                true;
            },
          )
          .catch(
            (
              error:
                unknown,
            ) => {
              initialization =
                undefined;

              throw error;
            },
          );

      return initialization;
    };

  const ensureInitialized =
    async ():
      Promise<void> => {
      if (
        !initialized
      ) {
        await initialize();
      }
    };

  const store:
    D1PersistenceStore = {
      id,

      tableName,

      initialize,

      async get(
        namespace:
          string,

        recordId:
          string,
      ): Promise<
        D1PersistenceRecord
        | undefined
      > {
        validateNamespace(
          namespace,
        );

        validateRequiredString(
          recordId,
          "recordId",
        );

        await ensureInitialized();

        const row =
          await database
            .prepare(
              `
                SELECT
                  namespace,
                  record_id,
                  version,
                  payload,
                  created_at,
                  updated_at
                FROM ${tableName}
                WHERE namespace = ?1
                  AND record_id = ?2
                LIMIT 1
              `,
            )
            .bind(
              namespace,
              recordId,
            )
            .first<
              D1PersistenceRow
            >();

        return row === null
          ? undefined
          : materializeRecord(
              row,
            );
      },

      async put(
        input:
          PutD1PersistenceRecordInput,
      ): Promise<
        D1PersistenceWriteResult
      > {
        validatePutInput(
          input,
        );

        await ensureInitialized();

        const current =
          await store.get(
            input.namespace,
            input.id,
          );

        if (
          current === undefined
        ) {
          if (
            input.expectedVersion
            !== undefined
          ) {
            return Object.freeze({
              status:
                "conflict",
            });
          }

          const timestamp =
            runtime.now();

          validateTimestamp(
            timestamp,
            "d1PersistenceRecord.createdAt",
          );

          const record =
            createPersistenceRecord({
              namespace:
                input.namespace,

              id:
                input.id,

              version:
                createRuntimeVersion(
                  runtime,
                  undefined,
                ),

              value:
                input.value,

              createdAt:
                timestamp,

              updatedAt:
                timestamp,
            });

          const result =
            await database
              .prepare(
                `
                  INSERT INTO ${tableName} (
                    namespace,
                    record_id,
                    version,
                    payload,
                    created_at,
                    updated_at
                  )
                  VALUES (
                    ?1,
                    ?2,
                    ?3,
                    ?4,
                    ?5,
                    ?6
                  )
                  ON CONFLICT (
                    namespace,
                    record_id
                  )
                  DO NOTHING
                `,
              )
              .bind(
                record.namespace,
                record.id,
                record.version,
                serializeValue(
                  record.value,
                ),
                record.createdAt,
                record.updatedAt,
              )
              .run();

          assertD1Success(
            result,
            "D1 record creation failed.",
          );

          if (
            result.meta?.changes === 0
          ) {
            const concurrent =
              await store.get(
                input.namespace,
                input.id,
              );

            return Object.freeze({
              status:
                "conflict",

              ...(concurrent !== undefined
                ? {
                    currentVersion:
                      concurrent.version,
                  }
                : {}),
            });
          }

          return Object.freeze({
            status:
              "success",

            record,
          });
        }

        if (
          input.expectedVersion
          === undefined
          || input.expectedVersion
            !== current.version
        ) {
          return Object.freeze({
            status:
              "conflict",

            currentVersion:
              current.version,
          });
        }

        const timestamp =
          runtime.now();

        validateTimestamp(
          timestamp,
          "d1PersistenceRecord.updatedAt",
        );

        const record =
          createPersistenceRecord({
            namespace:
              current.namespace,

            id:
              current.id,

            version:
              createRuntimeVersion(
                runtime,
                current.version,
              ),

            value:
              input.value,

            createdAt:
              current.createdAt,

            updatedAt:
              timestamp,
          });

        const result =
          await database
            .prepare(
              `
                UPDATE ${tableName}
                SET
                  version = ?1,
                  payload = ?2,
                  updated_at = ?3
                WHERE namespace = ?4
                  AND record_id = ?5
                  AND version = ?6
              `,
            )
            .bind(
              record.version,
              serializeValue(
                record.value,
              ),
              record.updatedAt,
              record.namespace,
              record.id,
              current.version,
            )
            .run();

        assertD1Success(
          result,
          "D1 record replacement failed.",
        );

        if (
          result.meta?.changes === 0
        ) {
          const concurrent =
            await store.get(
              input.namespace,
              input.id,
            );

          return Object.freeze({
            status:
              "conflict",

            ...(concurrent !== undefined
              ? {
                  currentVersion:
                    concurrent.version,
                }
              : {}),
          });
        }

        return Object.freeze({
          status:
            "success",

          record,
        });
      },

      async delete(
        input:
          DeleteD1PersistenceRecordInput,
      ): Promise<
        D1PersistenceDeleteResult
      > {
        validateDeleteInput(
          input,
        );

        await ensureInitialized();

        const current =
          await store.get(
            input.namespace,
            input.id,
          );

        if (
          current === undefined
        ) {
          return Object.freeze({
            status:
              "not-found",
          });
        }

        if (
          input.expectedVersion
          !== undefined
          && input.expectedVersion
            !== current.version
        ) {
          return Object.freeze({
            status:
              "conflict",

            currentVersion:
              current.version,
          });
        }

        const result =
          await database
            .prepare(
              `
                DELETE FROM ${tableName}
                WHERE namespace = ?1
                  AND record_id = ?2
                  AND version = ?3
              `,
            )
            .bind(
              input.namespace,
              input.id,
              current.version,
            )
            .run();

        assertD1Success(
          result,
          "D1 record deletion failed.",
        );

        if (
          result.meta?.changes === 0
        ) {
          const concurrent =
            await store.get(
              input.namespace,
              input.id,
            );

          return concurrent === undefined
            ? Object.freeze({
                status:
                  "not-found",
              })
            : Object.freeze({
                status:
                  "conflict",

                currentVersion:
                  concurrent.version,
              });
        }

        return Object.freeze({
          status:
            "success",

          deletedVersion:
            current.version,
        });
      },

      async list(
        input:
          ListD1PersistenceRecordsInput,
      ): Promise<
        D1PersistenceRecordPage
      > {
        validateListInput(
          input,
        );

        await ensureInitialized();

        const cursor =
          decodeContinuationToken(
            input.continuationToken,
            input.namespace,
          );

        const result =
          await database
            .prepare(
              `
                SELECT
                  namespace,
                  record_id,
                  version,
                  payload,
                  created_at,
                  updated_at
                FROM ${tableName}
                WHERE namespace = ?1
                  AND (
                    ?2 IS NULL
                    OR record_id > ?2
                  )
                ORDER BY record_id ASC
                LIMIT ?3
              `,
            )
            .bind(
              input.namespace,
              cursor,
              input.limit + 1,
            )
            .all<
              D1PersistenceRow
            >();

        assertD1Success(
          result,
          "D1 record listing failed.",
        );

        const rows =
          result.results
          ?? [];

        const hasMore =
          rows.length
          > input.limit;

        const selected =
          hasMore
            ? rows.slice(
                0,
                input.limit,
              )
            : rows;

        const records =
          Object.freeze(
            selected.map(
              materializeRecord,
            ),
          );

        const finalRecord =
          records[
            records.length - 1
          ];

        return deepFreeze({
          records,

          ...(hasMore
            && finalRecord !== undefined
            ? {
                continuationToken:
                  encodeContinuationToken(
                    input.namespace,
                    finalRecord.id,
                  ),
              }
            : {}),
        });
      },
    };

  if (
    options.deferInitialization
    !== true
  ) {
    void initialize();
  }

  return Object.freeze(
    store,
  );
}


/**
 * Validate a persistence record crossing module or adapter boundaries.
 */
export function assertD1PersistenceRecord(
  value:
    unknown,
): asserts value is D1PersistenceRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw d1Error(
      "INVALID_D1_PERSISTENCE_RECORD",
      "D1 persistence record must be an ordinary object.",
    );
  }

  if (
    value.type
    !== D1_PERSISTENCE_RECORD_TYPE
  ) {
    throw d1Error(
      "INVALID_D1_PERSISTENCE_RECORD_TYPE",
      "D1 persistence record has an invalid type discriminator.",
    );
  }

  validateNamespace(
    value.namespace,
  );

  validateRequiredString(
    value.id,
    "d1PersistenceRecord.id",
  );

  validateRequiredString(
    value.version,
    "d1PersistenceRecord.version",
  );

  if (
    !isPortableValue(
      value.value,
    )
  ) {
    throw d1Error(
      "INVALID_D1_PERSISTENCE_VALUE",
      "D1 persistence value must be portable.",
    );
  }

  validateTimestamp(
    value.createdAt,
    "d1PersistenceRecord.createdAt",
  );

  validateTimestamp(
    value.updatedAt,
    "d1PersistenceRecord.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.createdAt,
    )
  ) {
    throw d1Error(
      "INVALID_D1_PERSISTENCE_TIME",
      "D1 persistence updatedAt cannot precede createdAt.",
    );
  }
}


/**
 * Non-throwing record guard.
 */
export function isD1PersistenceRecord(
  value:
    unknown,
): value is D1PersistenceRecord {
  try {
    assertD1PersistenceRecord(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Create the schema required by the generic store.
 *
 * Schema initialization is idempotent.
 */
async function initializeSchema(
  database:
    D1DatabaseLike,

  tableName:
    string,
): Promise<void> {
  const tableResult =
    await database
      .prepare(
        `
          CREATE TABLE IF NOT EXISTS ${tableName} (
            namespace TEXT NOT NULL,
            record_id TEXT NOT NULL,
            version TEXT NOT NULL,
            payload TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            PRIMARY KEY (
              namespace,
              record_id
            )
          ) STRICT
        `,
      )
      .run();

  assertD1Success(
    tableResult,
    "D1 persistence table initialization failed.",
  );

  const indexResult =
    await database
      .prepare(
        `
          CREATE INDEX IF NOT EXISTS
            ${tableName}_namespace_record_id
          ON ${tableName} (
            namespace,
            record_id
          )
        `,
      )
      .run();

  assertD1Success(
    indexResult,
    "D1 persistence index initialization failed.",
  );
}


/**
 * Materialize a canonical record from one database row.
 */
function materializeRecord(
  row:
    D1PersistenceRow,
): D1PersistenceRecord {
  if (
    !isOrdinaryRecord(
      row,
    )
  ) {
    throw d1Error(
      "INVALID_D1_PERSISTENCE_ROW",
      "D1 returned an invalid persistence row.",
    );
  }

  const record =
    createPersistenceRecord({
      namespace:
        row.namespace,

      id:
        row.record_id,

      version:
        row.version,

      value:
        deserializeValue(
          row.payload,
        ),

      createdAt:
        row.created_at,

      updatedAt:
        row.updated_at,
    });

  return record;
}


/**
 * Construct one immutable persistence record.
 */
function createPersistenceRecord(
  input:
    {
      readonly namespace:
        string;

      readonly id:
        string;

      readonly version:
        D1PersistenceVersion;

      readonly value:
        D1PersistenceValue;

      readonly createdAt:
        string;

      readonly updatedAt:
        string;
    },
): D1PersistenceRecord {
  const record:
    D1PersistenceRecord =
    deepFreeze({
      type:
        D1_PERSISTENCE_RECORD_TYPE,

      namespace:
        input.namespace,

      id:
        input.id,

      version:
        input.version,

      value:
        clonePortableValue(
          input.value,
        ),

      createdAt:
        input.createdAt,

      updatedAt:
        input.updatedAt,
    });

  assertD1PersistenceRecord(
    record,
  );

  return record;
}


/**
 * Serialize portable data.
 */
function serializeValue(
  value:
    D1PersistenceValue,
): string {
  try {
    return JSON.stringify(
      value,
    );
  } catch (
    cause:
      unknown
  ) {
    throw new D1PersistenceStoreError({
      code:
        "D1_PERSISTENCE_SERIALIZATION_FAILED",

      message:
        "D1 persistence value could not be serialized.",

      cause,
    });
  }
}


/**
 * Parse and validate stored JSON.
 */
function deserializeValue(
  value:
    unknown,
): D1PersistenceValue {
  if (
    typeof value !== "string"
  ) {
    throw d1Error(
      "INVALID_D1_PERSISTENCE_PAYLOAD",
      "D1 persistence payload must be text.",
    );
  }

  let parsed:
    unknown;

  try {
    parsed =
      JSON.parse(
        value,
      );
  } catch (
    cause:
      unknown
  ) {
    throw new D1PersistenceStoreError({
      code:
        "D1_PERSISTENCE_DESERIALIZATION_FAILED",

      message:
        "D1 persistence payload contains invalid JSON.",

      cause,
    });
  }

  if (
    !isPortableValue(
      parsed,
    )
  ) {
    throw d1Error(
      "INVALID_D1_PERSISTENCE_PAYLOAD",
      "D1 persistence payload is not a portable value.",
    );
  }

  return clonePortableValue(
    parsed,
  );
}


/**
 * Continuation tokens carry both namespace and final record identity.
 *
 * The token is opaque to callers but does not provide confidentiality or
 * integrity protection.
 */
function encodeContinuationToken(
  namespace:
    string,

  recordId:
    string,
): string {
  return JSON.stringify({
    namespace,
    recordId,
  });
}


function decodeContinuationToken(
  token:
    string
    | undefined,

  expectedNamespace:
    string,
): string
  | null {
  if (
    token === undefined
  ) {
    return null;
  }

  let parsed:
    unknown;

  try {
    parsed =
      JSON.parse(
        token,
      );
  } catch {
    throw d1Error(
      "INVALID_D1_CONTINUATION_TOKEN",
      "D1 continuation token is invalid.",
    );
  }

  if (
    !isOrdinaryRecord(
      parsed,
    )
    || parsed.namespace
      !== expectedNamespace
    || typeof parsed.recordId
      !== "string"
    || parsed.recordId.trim()
      .length === 0
  ) {
    throw d1Error(
      "INVALID_D1_CONTINUATION_TOKEN",
      "D1 continuation token does not match the requested namespace.",
    );
  }

  return parsed.recordId;
}


/**
 * Construction validation.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateD1PersistenceStoreOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw d1Error(
      "INVALID_D1_PERSISTENCE_OPTIONS",
      "D1 persistence store options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "d1PersistenceStore.id",
    );
  }

  validateDatabase(
    value.database,
  );

  if (
    value.tableName !== undefined
  ) {
    validateSqlIdentifier(
      value.tableName,
      "d1PersistenceStore.tableName",
    );
  }

  if (
    value.deferInitialization
      !== undefined
    && typeof value
      .deferInitialization
      !== "boolean"
  ) {
    throw d1Error(
      "INVALID_D1_PERSISTENCE_OPTIONS",
      "deferInitialization must be boolean.",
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


function validatePutInput(
  value:
    unknown,
): asserts value is PutD1PersistenceRecordInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw d1Error(
      "INVALID_D1_PERSISTENCE_INPUT",
      "D1 persistence write input must be an ordinary object.",
    );
  }

  validateNamespace(
    value.namespace,
  );

  validateRequiredString(
    value.id,
    "d1PersistenceInput.id",
  );

  if (
    !isPortableValue(
      value.value,
    )
  ) {
    throw d1Error(
      "INVALID_D1_PERSISTENCE_VALUE",
      "D1 persistence value must be portable.",
    );
  }

  if (
    value.expectedVersion
      !== undefined
  ) {
    validateRequiredString(
      value.expectedVersion,
      "d1PersistenceInput.expectedVersion",
    );
  }
}


function validateDeleteInput(
  value:
    unknown,
): asserts value is DeleteD1PersistenceRecordInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw d1Error(
      "INVALID_D1_PERSISTENCE_INPUT",
      "D1 persistence delete input must be an ordinary object.",
    );
  }

  validateNamespace(
    value.namespace,
  );

  validateRequiredString(
    value.id,
    "d1PersistenceDelete.id",
  );

  if (
    value.expectedVersion
      !== undefined
  ) {
    validateRequiredString(
      value.expectedVersion,
      "d1PersistenceDelete.expectedVersion",
    );
  }
}


function validateListInput(
  value:
    unknown,
): asserts value is ListD1PersistenceRecordsInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw d1Error(
      "INVALID_D1_PERSISTENCE_INPUT",
      "D1 persistence listing input must be an ordinary object.",
    );
  }

  validateNamespace(
    value.namespace,
  );

  validatePositiveInteger(
    value.limit,
    "d1PersistenceList.limit",
  );

  if (
    value.continuationToken
      !== undefined
  ) {
    validateRequiredString(
      value.continuationToken,
      "d1PersistenceList.continuationToken",
    );
  }
}


/**
 * D1 validation.
 */
function validateDatabase(
  value:
    unknown,
): asserts value is D1DatabaseLike {
  if (
    !isOrdinaryRecord(
      value,
    )
    || typeof value.prepare
      !== "function"
  ) {
    throw d1Error(
      "INVALID_D1_DATABASE",
      "D1 database binding is invalid.",
    );
  }
}


function assertD1Success<Row>(
  result:
    D1Result<Row>,

  message:
    string,
): void {
  if (
    !isOrdinaryRecord(
      result,
    )
    || result.success !== true
  ) {
    throw d1Error(
      "D1_OPERATION_FAILED",
      typeof result?.error
        === "string"
        && result.error.trim()
          .length > 0
          ? result.error
          : message,
    );
  }
}


/**
 * Error vocabulary.
 */
export type D1PersistenceStoreErrorCode =
  | "INVALID_D1_PERSISTENCE_OPTIONS"
  | "INVALID_D1_PERSISTENCE_INPUT"
  | "INVALID_D1_PERSISTENCE_RECORD"
  | "INVALID_D1_PERSISTENCE_RECORD_TYPE"
  | "INVALID_D1_PERSISTENCE_ROW"
  | "INVALID_D1_PERSISTENCE_VALUE"
  | "INVALID_D1_PERSISTENCE_PAYLOAD"
  | "INVALID_D1_PERSISTENCE_TIME"
  | "D1_PERSISTENCE_SERIALIZATION_FAILED"
  | "D1_PERSISTENCE_DESERIALIZATION_FAILED"
  | "INVALID_D1_CONTINUATION_TOKEN"
  | "INVALID_D1_DATABASE"
  | "D1_OPERATION_FAILED"
  | "INVALID_D1_PERSISTENCE_RUNTIME"
  | "INVALID_D1_PERSISTENCE_TIMESTAMP"
  | "INVALID_D1_PERSISTENCE_NUMBER"
  | "INVALID_D1_PERSISTENCE_FIELD"
  | "INVALID_D1_SQL_IDENTIFIER";


export interface D1PersistenceStoreErrorOptions {
  readonly code:
    D1PersistenceStoreErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical D1 persistence failure.
 */
export class D1PersistenceStoreError
  extends Error {

  readonly code:
    D1PersistenceStoreErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      D1PersistenceStoreErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "D1PersistenceStoreError";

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


function d1Error(
  code:
    D1PersistenceStoreErrorCode,

  message:
    string,

  path?:
    string,
): D1PersistenceStoreError {
  return new D1PersistenceStoreError({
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
  D1PersistenceStoreRuntime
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
    throw d1Error(
      "INVALID_D1_PERSISTENCE_RUNTIME",
      "D1 persistence runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      D1PersistenceStoreRuntime
    >
    | undefined,
): D1PersistenceStoreRuntime {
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
    D1PersistenceStoreRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "d1PersistenceStore.runtime.createId",
  );

  return id;
}


function createRuntimeVersion(
  runtime:
    D1PersistenceStoreRuntime,

  prior:
    D1PersistenceVersion
    | undefined,
): D1PersistenceVersion {
  const version =
    runtime.createVersion(
      prior,
    );

  validateRequiredString(
    version,
    "d1PersistenceStore.runtime.createVersion",
  );

  return version;
}


/**
 * Portable value handling.
 */
function isPortableValue(
  value:
    unknown,
): value is D1PersistenceValue {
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
    D1PersistenceValue,
): D1PersistenceValue {
  if (
    value === null
    || typeof value
      !== "object"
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
 * Shared structural validation.
 */
function validateNamespace(
  value:
    unknown,
): asserts value is string {
  validateStructuralName(
    value,
    "d1PersistenceRecord.namespace",
  );
}


function validateSqlIdentifier(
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
    !/^[A-Za-z_][A-Za-z0-9_]*$/.test(
      value,
    )
  ) {
    throw d1Error(
      "INVALID_D1_SQL_IDENTIFIER",
      `${path} must be a simple SQL identifier.`,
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
    throw d1Error(
      "INVALID_D1_PERSISTENCE_FIELD",
      `${path} contains unsupported characters.`,
      path,
    );
  }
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
    throw d1Error(
      "INVALID_D1_PERSISTENCE_FIELD",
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
    throw d1Error(
      "INVALID_D1_PERSISTENCE_TIMESTAMP",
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
    throw d1Error(
      "INVALID_D1_PERSISTENCE_NUMBER",
      `${path} must be a positive safe integer.`,
      path,
    );
  }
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
