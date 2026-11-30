/**
 * NIMMS / Persistence / D1
 * Canonical D1 migration boundary.
 *
 * D1 migrations evolve physical persistence schema without changing the
 * semantic meaning of the domain records stored above this layer.
 *
 * It preserves:
 *
 *   - explicit migration identity;
 *   - deterministic migration order;
 *   - migration descriptions;
 *   - immutable SQL statements;
 *   - applied-migration history;
 *   - idempotent migration execution;
 *   - schema-version inspection;
 *   - compatibility with the canonical D1 persistence store.
 *
 * It does NOT:
 *
 *   - define observation semantics;
 *   - define relation semantics;
 *   - define state semantics;
 *   - define decision semantics;
 *   - define lineage semantics;
 *   - transform domain payload meaning;
 *   - infer missing migrations;
 *   - reorder migrations automatically;
 *   - silently roll back schema;
 *   - delete migration history;
 *   - authorize database access;
 *   - guarantee backups;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   migration applied       != domain data verified
 *   schema version          != domain version
 *   migration order         != event chronology
 *   migration history       != domain lineage
 *   idempotent SQL          != migration unneeded
 *   schema compatible       != payload semantically valid
 *   migration success       != backup confirmed
 *   current schema          != immutable schema
 */

import type {
  D1DatabaseLike,
  D1Result,
} from "./d1-store";

import {
  DEFAULT_D1_PERSISTENCE_TABLE,
} from "./d1-store";


/**
 * Migration-history table.
 */
export const DEFAULT_D1_MIGRATION_TABLE =
  "nimms_schema_migrations" as const;


/**
 * Stable migration identity.
 *
 * IDs are deliberately lexical and sortable.
 */
export type D1MigrationId =
  string;


/**
 * One immutable schema migration.
 */
export interface D1Migration {
  readonly id:
    D1MigrationId;

  readonly description:
    string;

  /**
   * SQL statements are executed in declared order.
   *
   * Each statement should be safe to execute exactly once after the
   * migration has been admitted by the migration-history check.
   */
  readonly statements:
    readonly string[];
}


/**
 * Persisted migration-history row.
 */
export interface AppliedD1Migration {
  readonly id:
    D1MigrationId;

  readonly description:
    string;

  readonly appliedAt:
    string;
}


/**
 * Migration execution status.
 */
export const D1_MIGRATION_STATUSES =
  Object.freeze([
    "applied",
    "already-applied",
  ] as const);


export type D1MigrationStatus =
  typeof D1_MIGRATION_STATUSES[number];


/**
 * Result for one migration.
 */
export interface D1MigrationResult {
  readonly id:
    D1MigrationId;

  readonly description:
    string;

  readonly status:
    D1MigrationStatus;

  readonly appliedAt:
    string;
}


/**
 * Complete migration report.
 */
export interface D1MigrationReport {
  readonly migrationTable:
    string;

  readonly persistenceTable:
    string;

  readonly results:
    readonly D1MigrationResult[];

  readonly currentMigrationId?:
    D1MigrationId;

  readonly completedAt:
    string;
}


/**
 * Runtime.
 */
export interface D1MigrationRuntime {
  readonly now:
    () => string;
}


/**
 * Migration-runner options.
 */
export interface RunD1MigrationsOptions {
  readonly database:
    D1DatabaseLike;

  readonly persistenceTableName?:
    string;

  readonly migrationTableName?:
    string;

  /**
   * Optional explicit migration sequence.
   *
   * When omitted, the canonical migration sequence is used.
   */
  readonly migrations?:
    readonly D1Migration[];

  readonly runtime?:
    Partial<
      D1MigrationRuntime
    >;
}


/**
 * Inspection options.
 */
export interface InspectD1MigrationsOptions {
  readonly database:
    D1DatabaseLike;

  readonly migrationTableName?:
    string;
}


/**
 * Build the canonical migration sequence.
 *
 * The physical persistence-table name remains configurable so the
 * sequence stays compatible with createD1PersistenceStore().
 */
export function createD1Migrations(
  persistenceTableName:
    string = DEFAULT_D1_PERSISTENCE_TABLE,
): readonly D1Migration[] {
  validateSqlIdentifier(
    persistenceTableName,
    "persistenceTableName",
  );

  return deepFreeze([
    {
      id:
        "0001_create_persistence_records",

      description:
        "Create the canonical namespaced D1 persistence record table.",

      statements: [
        `
          CREATE TABLE IF NOT EXISTS ${persistenceTableName} (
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
      ],
    },

    {
      id:
        "0002_create_persistence_record_index",

      description:
        "Create the canonical namespace and record identity index.",

      statements: [
        `
          CREATE INDEX IF NOT EXISTS
            ${persistenceTableName}_namespace_record_id
          ON ${persistenceTableName} (
            namespace,
            record_id
          )
        `,
      ],
    },
  ]);
}


/**
 * Run all unapplied migrations in deterministic order.
 *
 * Migration history is checked before every migration. A migration
 * already present in the history table is not executed again.
 */
export async function runD1Migrations(
  options:
    RunD1MigrationsOptions,
): Promise<
  D1MigrationReport
> {
  validateRunOptions(
    options,
  );

  const database =
    options.database;

  const runtime =
    createRuntime(
      options.runtime,
    );

  const persistenceTable =
    options.persistenceTableName
    ?? DEFAULT_D1_PERSISTENCE_TABLE;

  const migrationTable =
    options.migrationTableName
    ?? DEFAULT_D1_MIGRATION_TABLE;

  validateSqlIdentifier(
    persistenceTable,
    "d1Migrations.persistenceTableName",
  );

  validateSqlIdentifier(
    migrationTable,
    "d1Migrations.migrationTableName",
  );

  const migrations =
    options.migrations
    ?? createD1Migrations(
      persistenceTable,
    );

  validateMigrations(
    migrations,
  );

  await ensureMigrationTable(
    database,
    migrationTable,
  );

  const applied =
    await getAppliedD1Migrations({
      database,
      migrationTableName:
        migrationTable,
    });

  const appliedById =
    new Map(
      applied.map(
        migration => [
          migration.id,
          migration,
        ],
      ),
    );

  const results:
    D1MigrationResult[] =
    [];

  for (
    const migration
    of migrations
  ) {
    const previous =
      appliedById.get(
        migration.id,
      );

    if (
      previous !== undefined
    ) {
      if (
        previous.description
        !== migration.description
      ) {
        throw migrationError(
          "D1_MIGRATION_HISTORY_MISMATCH",
          `Applied migration ${migration.id} has a different description from the current migration definition.`,
        );
      }

      results.push(
        deepFreeze({
          id:
            migration.id,

          description:
            migration.description,

          status:
            "already-applied",

          appliedAt:
            previous.appliedAt,
        }),
      );

      continue;
    }

    const appliedAt =
      runtime.now();

    validateTimestamp(
      appliedAt,
      "d1Migration.appliedAt",
    );

    await applyMigration({
      database,
      migrationTable,
      migration,
      appliedAt,
    });

    results.push(
      deepFreeze({
        id:
          migration.id,

        description:
          migration.description,

        status:
          "applied",

        appliedAt,
      }),
    );
  }

  const completedAt =
    runtime.now();

  validateTimestamp(
    completedAt,
    "d1MigrationReport.completedAt",
  );

  const current =
    results[
      results.length - 1
    ];

  return deepFreeze({
    migrationTable,

    persistenceTable,

    results,

    ...(current !== undefined
      ? {
          currentMigrationId:
            current.id,
        }
      : {}),

    completedAt,
  });
}


/**
 * Return recorded migration history.
 *
 * This function reads only the migration ledger. It does not verify the
 * physical schema against every recorded migration.
 */
export async function getAppliedD1Migrations(
  options:
    InspectD1MigrationsOptions,
): Promise<
  readonly AppliedD1Migration[]
> {
  validateInspectOptions(
    options,
  );

  const migrationTable =
    options.migrationTableName
    ?? DEFAULT_D1_MIGRATION_TABLE;

  validateSqlIdentifier(
    migrationTable,
    "d1Migrations.migrationTableName",
  );

  await ensureMigrationTable(
    options.database,
    migrationTable,
  );

  const result =
    await options.database
      .prepare(
        `
          SELECT
            migration_id,
            description,
            applied_at
          FROM ${migrationTable}
          ORDER BY migration_id ASC
        `,
      )
      .all<{
        readonly migration_id:
          string;

        readonly description:
          string;

        readonly applied_at:
          string;
      }>();

  assertD1Success(
    result,
    "Unable to read D1 migration history.",
  );

  return deepFreeze(
    (
      result.results
      ?? []
    ).map(
      row => {
        validateRequiredString(
          row.migration_id,
          "d1MigrationHistory.migrationId",
        );

        validateRequiredString(
          row.description,
          "d1MigrationHistory.description",
        );

        validateTimestamp(
          row.applied_at,
          "d1MigrationHistory.appliedAt",
        );

        return {
          id:
            row.migration_id,

          description:
            row.description,

          appliedAt:
            row.applied_at,
        };
      },
    ),
  );
}


/**
 * Return the latest recorded migration identity.
 *
 * Undefined means no schema migration has yet been recorded.
 */
export async function getCurrentD1MigrationId(
  options:
    InspectD1MigrationsOptions,
): Promise<
  D1MigrationId
  | undefined
> {
  const migrations =
    await getAppliedD1Migrations(
      options,
    );

  return migrations[
    migrations.length - 1
  ]?.id;
}


/**
 * Return migrations that are defined but not recorded as applied.
 *
 * This is a history comparison only. It does not inspect SQLite schema
 * objects for drift.
 */
export async function getPendingD1Migrations(
  options:
    RunD1MigrationsOptions,
): Promise<
  readonly D1Migration[]
> {
  validateRunOptions(
    options,
  );

  const persistenceTable =
    options.persistenceTableName
    ?? DEFAULT_D1_PERSISTENCE_TABLE;

  const migrationTable =
    options.migrationTableName
    ?? DEFAULT_D1_MIGRATION_TABLE;

  validateSqlIdentifier(
    persistenceTable,
    "d1Migrations.persistenceTableName",
  );

  validateSqlIdentifier(
    migrationTable,
    "d1Migrations.migrationTableName",
  );

  const defined =
    options.migrations
    ?? createD1Migrations(
      persistenceTable,
    );

  validateMigrations(
    defined,
  );

  const applied =
    await getAppliedD1Migrations({
      database:
        options.database,

      migrationTableName:
        migrationTable,
    });

  const appliedIds =
    new Set(
      applied.map(
        migration =>
          migration.id,
      ),
    );

  return deepFreeze(
    defined.filter(
      migration =>
        !appliedIds.has(
          migration.id,
        ),
    ),
  );
}


/**
 * Create the migration-history table.
 *
 * Migration bookkeeping has its own physical table so application data
 * and schema lineage remain distinct.
 */
async function ensureMigrationTable(
  database:
    D1DatabaseLike,

  migrationTable:
    string,
): Promise<void> {
  const result =
    await database
      .prepare(
        `
          CREATE TABLE IF NOT EXISTS ${migrationTable} (
            migration_id TEXT NOT NULL PRIMARY KEY,
            description TEXT NOT NULL,
            applied_at TEXT NOT NULL
          ) STRICT
        `,
      )
      .run();

  assertD1Success(
    result,
    "Unable to initialize D1 migration history.",
  );
}


/**
 * Apply one migration and then record it.
 *
 * When the database binding exposes batch(), the migration statements
 * and history insert are submitted as one batch. Otherwise statements
 * are executed sequentially.
 *
 * Individual migration SQL should therefore remain idempotent. The
 * canonical migrations use IF NOT EXISTS for this reason.
 */
async function applyMigration(
  input:
    {
      readonly database:
        D1DatabaseLike;

      readonly migrationTable:
        string;

      readonly migration:
        D1Migration;

      readonly appliedAt:
        string;
    },
): Promise<void> {
  const statements =
    input.migration.statements.map(
      statement =>
        input.database.prepare(
          statement,
        ),
    );

  const historyStatement =
    input.database
      .prepare(
        `
          INSERT INTO ${input.migrationTable} (
            migration_id,
            description,
            applied_at
          )
          VALUES (
            ?1,
            ?2,
            ?3
          )
          ON CONFLICT (
            migration_id
          )
          DO NOTHING
        `,
      )
      .bind(
        input.migration.id,
        input.migration.description,
        input.appliedAt,
      );

  if (
    input.database.batch
    !== undefined
  ) {
    const results =
      await input.database.batch([
        ...statements,
        historyStatement,
      ]);

    if (
      results.length
      !== statements.length + 1
    ) {
      throw migrationError(
        "D1_MIGRATION_RESULT_COUNT_MISMATCH",
        `Migration ${input.migration.id} returned an unexpected number of batch results.`,
      );
    }

    for (
      const result
      of results
    ) {
      assertD1Success(
        result,
        `Migration ${input.migration.id} failed.`,
      );
    }

    return;
  }

  for (
    const statement
    of statements
  ) {
    const result =
      await statement.run();

    assertD1Success(
      result,
      `Migration ${input.migration.id} failed.`,
    );
  }

  const historyResult =
    await historyStatement.run();

  assertD1Success(
    historyResult,
    `Unable to record migration ${input.migration.id}.`,
  );
}


/**
 * Validate the migration collection.
 */
export function assertD1Migrations(
  value:
    unknown,
): asserts value is readonly D1Migration[] {
  validateMigrations(
    value,
  );
}


function validateMigrations(
  value:
    unknown,
): asserts value is readonly D1Migration[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw migrationError(
      "INVALID_D1_MIGRATIONS",
      "D1 migrations must be an array.",
    );
  }

  const ids:
    string[] =
    [];

  let previousId:
    string
    | undefined;

  for (
    const migration
    of value
  ) {
    validateMigration(
      migration,
    );

    if (
      previousId !== undefined
      && migration.id.localeCompare(
        previousId,
      ) <= 0
    ) {
      throw migrationError(
        "INVALID_D1_MIGRATION_ORDER",
        "D1 migrations must be declared in strictly increasing lexical ID order.",
      );
    }

    previousId =
      migration.id;

    ids.push(
      migration.id,
    );
  }

  assertUniqueStrings(
    ids,
    "d1Migrations",
  );
}


/**
 * Validate one migration.
 */
export function assertD1Migration(
  value:
    unknown,
): asserts value is D1Migration {
  validateMigration(
    value,
  );
}


function validateMigration(
  value:
    unknown,
): asserts value is D1Migration {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw migrationError(
      "INVALID_D1_MIGRATION",
      "D1 migration must be an ordinary object.",
    );
  }

  validateMigrationId(
    value.id,
  );

  validateRequiredString(
    value.description,
    "d1Migration.description",
  );

  if (
    !Array.isArray(
      value.statements,
    )
    || value.statements.length === 0
  ) {
    throw migrationError(
      "INVALID_D1_MIGRATION_STATEMENTS",
      "D1 migration must contain at least one SQL statement.",
    );
  }

  for (
    const statement
    of value.statements
  ) {
    validateRequiredString(
      statement,
      "d1Migration.statement",
    );
  }
}


/**
 * Construction validation.
 */
function validateRunOptions(
  value:
    unknown,
): asserts value is RunD1MigrationsOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw migrationError(
      "INVALID_D1_MIGRATION_OPTIONS",
      "D1 migration options must be an ordinary object.",
    );
  }

  validateDatabase(
    value.database,
  );

  if (
    value.persistenceTableName
    !== undefined
  ) {
    validateSqlIdentifier(
      value.persistenceTableName,
      "d1Migrations.persistenceTableName",
    );
  }

  if (
    value.migrationTableName
    !== undefined
  ) {
    validateSqlIdentifier(
      value.migrationTableName,
      "d1Migrations.migrationTableName",
    );
  }

  if (
    value.migrations !== undefined
  ) {
    validateMigrations(
      value.migrations,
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


function validateInspectOptions(
  value:
    unknown,
): asserts value is InspectD1MigrationsOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw migrationError(
      "INVALID_D1_MIGRATION_OPTIONS",
      "D1 migration inspection options must be an ordinary object.",
    );
  }

  validateDatabase(
    value.database,
  );

  if (
    value.migrationTableName
    !== undefined
  ) {
    validateSqlIdentifier(
      value.migrationTableName,
      "d1Migrations.migrationTableName",
    );
  }
}


/**
 * Migration error vocabulary.
 */
export type D1MigrationErrorCode =
  | "INVALID_D1_MIGRATION_OPTIONS"
  | "INVALID_D1_MIGRATIONS"
  | "INVALID_D1_MIGRATION"
  | "INVALID_D1_MIGRATION_ID"
  | "INVALID_D1_MIGRATION_ORDER"
  | "INVALID_D1_MIGRATION_STATEMENTS"
  | "DUPLICATE_D1_MIGRATION"
  | "D1_MIGRATION_HISTORY_MISMATCH"
  | "D1_MIGRATION_RESULT_COUNT_MISMATCH"
  | "D1_MIGRATION_OPERATION_FAILED"
  | "INVALID_D1_MIGRATION_DATABASE"
  | "INVALID_D1_MIGRATION_RUNTIME"
  | "INVALID_D1_MIGRATION_TIMESTAMP"
  | "INVALID_D1_MIGRATION_FIELD"
  | "INVALID_D1_MIGRATION_SQL_IDENTIFIER";


export interface D1MigrationErrorOptions {
  readonly code:
    D1MigrationErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical migration structural/runtime failure.
 */
export class D1MigrationError
  extends Error {

  readonly code:
    D1MigrationErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      D1MigrationErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "D1MigrationError";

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


function migrationError(
  code:
    D1MigrationErrorCode,

  message:
    string,

  path?:
    string,
): D1MigrationError {
  return new D1MigrationError({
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
  D1MigrationRuntime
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
  ) {
    throw migrationError(
      "INVALID_D1_MIGRATION_RUNTIME",
      "D1 migration runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      D1MigrationRuntime
    >
    | undefined,
): D1MigrationRuntime {
  return Object.freeze({
    now:
      input?.now
      ?? (() =>
        new Date()
          .toISOString()),
  });
}


/**
 * Minimal D1 database validation.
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
    throw migrationError(
      "INVALID_D1_MIGRATION_DATABASE",
      "D1 migration database binding is invalid.",
    );
  }
}


/**
 * Validate one D1 operation.
 */
function assertD1Success(
  result:
    D1Result,

  message:
    string,
): void {
  if (
    !isOrdinaryRecord(
      result,
    )
    || result.success !== true
  ) {
    throw migrationError(
      "D1_MIGRATION_OPERATION_FAILED",
      typeof result?.error === "string"
      && result.error.trim().length > 0
        ? result.error
        : message,
    );
  }
}


/**
 * Migration IDs intentionally use a leading numeric order component.
 *
 * Example:
 *
 *   0001_create_persistence_records
 */
function validateMigrationId(
  value:
    unknown,
): asserts value is D1MigrationId {
  validateRequiredString(
    value,
    "d1Migration.id",
  );

  if (
    !/^\d{4}_[a-z][a-z0-9_]*$/.test(
      value,
    )
  ) {
    throw migrationError(
      "INVALID_D1_MIGRATION_ID",
      "D1 migration ID must use the form 0001_descriptive_name.",
      "d1Migration.id",
    );
  }
}


/**
 * SQL identifiers cannot be represented by ordinary bound parameters.
 *
 * Only simple identifiers are admitted into generated migration SQL.
 */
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
    throw migrationError(
      "INVALID_D1_MIGRATION_SQL_IDENTIFIER",
      `${path} must be a simple SQL identifier.`,
      path,
    );
  }
}


/**
 * Shared structural helpers.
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
    throw migrationError(
      "INVALID_D1_MIGRATION_FIELD",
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
    throw migrationError(
      "INVALID_D1_MIGRATION_TIMESTAMP",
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
      throw migrationError(
        "DUPLICATE_D1_MIGRATION",
        `${path} contains duplicate migration ${value}.`,
        path,
      );
    }

    seen.add(
      value,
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
