/**
 * NIMMS / Scripts
 * Repository smoke test.
 *
 * Performs a fast, dependency-free structural check of the repository's
 * critical source, migration, schema, fixture, invariant, and validation
 * surfaces.
 *
 * The smoke test is deliberately narrower than the full test suite.
 *
 * It checks:
 *
 *   - critical project files exist;
 *   - package metadata parses;
 *   - TypeScript configuration parses when JSON-compatible;
 *   - canonical source boundaries are present;
 *   - persistence repositories are present;
 *   - queue and telemetry surfaces are present;
 *   - migrations 0001 through 0005 are present and ordered;
 *   - canonical schemas are present and parse as JSON;
 *   - schema IDs are present and unique;
 *   - invariant tests are present;
 *   - reusable fixtures are present;
 *   - repository validation scripts are present;
 *   - generated-type script is present;
 *   - Worker entry point remains structurally thin;
 *   - obvious one-character scaffold files are detected.
 *
 * It does NOT:
 *
 *   - deploy the Worker;
 *   - contact Cloudflare;
 *   - execute D1 migrations;
 *   - invoke OAuth;
 *   - invoke models;
 *   - execute tools;
 *   - run queue infrastructure;
 *   - replace TypeScript compilation;
 *   - replace Vitest;
 *   - replace schema validation;
 *   - prove runtime correctness.
 *
 * Core invariants:
 *
 *   file present           != implementation correct
 *   JSON parses            != schema valid
 *   migration present      != migration applied
 *   test present           != test passed
 *   source present         != source compiled
 *   Worker entry present   != deployment healthy
 *   smoke test passed      != system verified
 */

import {
  access,
  readFile,
  readdir,
  stat,
} from "node:fs/promises";

import {
  constants,
} from "node:fs";

import {
  dirname,
  extname,
  join,
  relative,
  resolve,
} from "node:path";

import {
  fileURLToPath,
} from "node:url";


/**
 * Smoke-check outcome.
 */
type SmokeStatus =
  | "passed"
  | "failed";


interface SmokeCheck {
  readonly name:
    string;

  readonly status:
    SmokeStatus;

  readonly detail:
    string;
}


/**
 * JSON-compatible object.
 */
type JsonObject =
  Record<
    string,
    unknown
  >;


/**
 * Repository paths.
 */
const SCRIPT_DIRECTORY =
  dirname(
    fileURLToPath(
      import.meta.url,
    ),
  );


const REPOSITORY_ROOT =
  resolve(
    SCRIPT_DIRECTORY,
    "..",
  );


/**
 * Critical source surfaces.
 *
 * These are architectural boundaries rather than an exhaustive source
 * inventory.
 */
const REQUIRED_SOURCE_FILES =
  Object.freeze([
    "src/index.ts",

    "src/auth/index.ts",

    "src/queue/messages.ts",
    "src/queue/producer.ts",
    "src/queue/consumer.ts",
    "src/queue/index.ts",

    "src/telemetry/events.ts",
    "src/telemetry/audit.ts",
    "src/telemetry/metrics.ts",
    "src/telemetry/tracing.ts",
    "src/telemetry/index.ts",

    "src/persistence/observation-repository.ts",
    "src/persistence/relation-repository.ts",
    "src/persistence/state-repository.ts",
    "src/persistence/decision-repository.ts",
    "src/persistence/lineage-repository.ts",
  ] as const);


/**
 * Canonical migration sequence.
 */
const REQUIRED_MIGRATIONS =
  Object.freeze([
    "migrations/0001_observations.sql",
    "migrations/0002_relations.sql",
    "migrations/0003_states.sql",
    "migrations/0004_decisions.sql",
    "migrations/0005_lineage.sql",
  ] as const);


/**
 * Canonical schema set.
 */
const REQUIRED_SCHEMAS =
  Object.freeze([
    "schemas/observation.schema.json",
    "schemas/relation.schema.json",
    "schemas/state.schema.json",
    "schemas/decision.schema.json",
    "schemas/operation.schema.json",
    "schemas/regime.schema.json",
    "schemas/model-observation.schema.json",
  ] as const);


/**
 * Invariant surface.
 */
const REQUIRED_INVARIANT_TESTS =
  Object.freeze([
    "tests/invariants/immutable-lineage.test.ts",
    "tests/invariants/capability-not-authority.test.ts",
    "tests/invariants/model-no-direct-write.test.ts",
    "tests/invariants/unresolved-is-stable.test.ts",
    "tests/invariants/historical-state-not-mutated.test.ts",
  ] as const);


/**
 * Reusable fixtures.
 */
const REQUIRED_FIXTURES =
  Object.freeze([
    "tests/fixtures/observations.ts",
    "tests/fixtures/relations.ts",
    "tests/fixtures/states.ts",
    "tests/fixtures/regimes.ts",
  ] as const);


/**
 * Repository scripts.
 */
const REQUIRED_SCRIPTS =
  Object.freeze([
    "scripts/validate-schemas.ts",
    "scripts/validate-registries.ts",
    "scripts/check-lineage.ts",
    "scripts/generate-types.ts",
    "scripts/smoke-test.ts",
  ] as const);


/**
 * Execute smoke checks.
 */
async function main():
  Promise<void> {

  const checks:
    SmokeCheck[] =
    [];

  await checkRepositoryRoot(
    checks,
  );

  await checkPackageJson(
    checks,
  );

  await checkTypeScriptConfiguration(
    checks,
  );

  await checkFilesExist(
    checks,
    "source boundaries",
    REQUIRED_SOURCE_FILES,
  );

  await checkFilesExist(
    checks,
    "migrations",
    REQUIRED_MIGRATIONS,
  );

  await checkMigrationSequence(
    checks,
  );

  await checkFilesExist(
    checks,
    "schemas",
    REQUIRED_SCHEMAS,
  );

  await checkSchemas(
    checks,
  );

  await checkFilesExist(
    checks,
    "invariant tests",
    REQUIRED_INVARIANT_TESTS,
  );

  await checkFilesExist(
    checks,
    "fixtures",
    REQUIRED_FIXTURES,
  );

  await checkFilesExist(
    checks,
    "scripts",
    REQUIRED_SCRIPTS,
  );

  await checkWorkerEntryPoint(
    checks,
  );

  await checkForScaffolds(
    checks,
  );

  printResults(
    checks,
  );
}


/**
 * Check repository-root markers.
 */
async function checkRepositoryRoot(
  checks:
    SmokeCheck[],
): Promise<void> {

  const required =
    [
      "package.json",
      "src",
      "schemas",
      "migrations",
      "tests",
      "scripts",
    ] as const;

  const missing:
    string[] =
    [];

  for (
    const path
    of required
  ) {
    if (
      !await pathExists(
        path,
      )
    ) {
      missing.push(
        path,
      );
    }
  }

  record(
    checks,
    "repository root",
    missing.length === 0,
    missing.length === 0
      ? "Expected repository-root surfaces are present."
      : `Missing: ${missing.join(
          ", ",
        )}`,
  );
}


/**
 * Check package metadata.
 */
async function checkPackageJson(
  checks:
    SmokeCheck[],
): Promise<void> {

  try {
    const packageJson =
      await readJsonObject(
        "package.json",
      );

    const valid =
      typeof packageJson.name
        === "string"
      && packageJson.name
        .trim()
        .length > 0
      && typeof packageJson.version
        === "string"
      && packageJson.version
        .trim()
        .length > 0;

    record(
      checks,
      "package metadata",
      valid,
      valid
        ? `name=${String(
            packageJson.name,
          )}, version=${String(
            packageJson.version,
          )}`
        : "package.json must contain non-empty name and version.",
    );
  } catch (
    error:
      unknown
  ) {
    record(
      checks,
      "package metadata",
      false,
      describeError(
        error,
        "package.json could not be parsed.",
      ),
    );
  }
}


/**
 * Check TypeScript configuration without pretending to parse arbitrary
 * JSONC syntax.
 *
 * tsconfig.json commonly contains comments, so this check confirms
 * presence and non-trivial content. If the file happens to be strict
 * JSON, it additionally verifies that the root is an object.
 */
async function checkTypeScriptConfiguration(
  checks:
    SmokeCheck[],
): Promise<void> {

  const path =
    "tsconfig.json";

  if (
    !await pathExists(
      path,
    )
  ) {
    record(
      checks,
      "TypeScript configuration",
      false,
      "tsconfig.json is missing.",
    );

    return;
  }

  try {
    const text =
      await readText(
        path,
      );

    if (
      isScaffoldText(
        text,
      )
    ) {
      record(
        checks,
        "TypeScript configuration",
        false,
        "tsconfig.json appears to be a scaffold.",
      );

      return;
    }

    try {
      const value =
        JSON.parse(
          text,
        );

      record(
        checks,
        "TypeScript configuration",
        isJsonObject(
          value,
        ),
        isJsonObject(
          value,
        )
          ? "tsconfig.json parsed as a JSON object."
          : "tsconfig.json root is not a JSON object.",
      );
    } catch {
      record(
        checks,
        "TypeScript configuration",
        true,
        "tsconfig.json is present and non-trivial; JSONC syntax was not interpreted by this dependency-free smoke test.",
      );
    }
  } catch (
    error:
      unknown
  ) {
    record(
      checks,
      "TypeScript configuration",
      false,
      describeError(
        error,
        "tsconfig.json could not be read.",
      ),
    );
  }
}


/**
 * Check a named group of required files.
 */
async function checkFilesExist(
  checks:
    SmokeCheck[],

  name:
    string,

  paths:
    readonly string[],
): Promise<void> {

  const missing:
    string[] =
    [];

  for (
    const path
    of paths
  ) {
    if (
      !await fileExists(
        path,
      )
    ) {
      missing.push(
        path,
      );
    }
  }

  record(
    checks,
    name,
    missing.length === 0,
    missing.length === 0
      ? `${paths.length} required file(s) present.`
      : `Missing: ${missing.join(
          ", ",
        )}`,
  );
}


/**
 * Check migration numbering and ordering.
 */
async function checkMigrationSequence(
  checks:
    SmokeCheck[],
): Promise<void> {

  const directory =
    absolute(
      "migrations",
    );

  let entries:
    string[];

  try {
    entries =
      (
        await readdir(
          directory,
        )
      )
        .filter(
          name =>
            name.endsWith(
              ".sql",
            ),
        )
        .sort();
  } catch (
    error:
      unknown
  ) {
    record(
      checks,
      "migration sequence",
      false,
      describeError(
        error,
        "Migration directory could not be read.",
      ),
    );

    return;
  }

  const requiredNames =
    REQUIRED_MIGRATIONS.map(
      path =>
        path.split(
          "/",
        ).at(
          -1,
        ) as string,
    );

  const positions =
    requiredNames.map(
      name =>
        entries.indexOf(
          name,
        ),
    );

  const allPresent =
    positions.every(
      position =>
        position >= 0,
    );

  const ordered =
    allPresent
&& positions.every(
  (position, index) => {
    if (index === 0) {
      return true;
    }

    const previous = positions[index - 1];

    return previous !== undefined
      && position > previous;
  },
);

  record(
    checks,
    "migration sequence",
    allPresent
      && ordered,
    allPresent
      && ordered
      ? requiredNames.join(
          " -> ",
        )
      : `Found migrations: ${entries.join(
          ", ",
        )}`,
  );
}


/**
 * Parse and perform basic cross-schema checks.
 *
 * Full schema validation belongs to validate-schemas.ts.
 */
async function checkSchemas(
  checks:
    SmokeCheck[],
): Promise<void> {

  const ids =
    new Map<
      string,
      string
    >();

  const failures:
    string[] =
    [];

  for (
    const path
    of REQUIRED_SCHEMAS
  ) {
    try {
      const schema =
        await readJsonObject(
          path,
        );

      if (
        schema.$schema
        !== "https://json-schema.org/draft/2020-12/schema"
      ) {
        failures.push(
          `${path}: unexpected $schema`,
        );
      }

      if (
        typeof schema.$id !== "string"
        || schema.$id.trim().length === 0
      ) {
        failures.push(
          `${path}: missing $id`,
        );

        continue;
      }

      const prior =
        ids.get(
          schema.$id,
        );

      if (
        prior !== undefined
      ) {
        failures.push(
          `${path}: duplicate $id also used by ${prior}`,
        );
      } else {
        ids.set(
          schema.$id,
          path,
        );
      }
    } catch (
      error:
        unknown
    ) {
      failures.push(
        `${path}: ${describeError(
          error,
          "schema could not be parsed",
        )}`,
      );
    }
  }

  record(
    checks,
    "schema smoke check",
    failures.length === 0,
    failures.length === 0
      ? `${REQUIRED_SCHEMAS.length} schema(s) parse with unique IDs.`
      : failures.join(
          "; ",
        ),
  );
}


/**
 * Verify that the Worker entry point remains an orchestration boundary.
 *
 * This is a deliberately conservative textual check. It does not parse
 * TypeScript or attempt to prove architecture.
 */
async function checkWorkerEntryPoint(
  checks:
    SmokeCheck[],
): Promise<void> {

  const path =
    "src/index.ts";

  try {
    const source =
      await readText(
        path,
      );

    const requiredFragments =
      [
        "createApplication",
        "application.fetch",
        "application.queue",
        "application.scheduled",
      ];

    const missing =
      requiredFragments.filter(
        fragment =>
          !source.includes(
            fragment,
          ),
      );

    record(
      checks,
      "Worker entry boundary",
      missing.length === 0,
      missing.length === 0
        ? "Worker delegates HTTP, queue, and scheduled entry points to the application layer."
        : `Missing delegation marker(s): ${missing.join(
            ", ",
          )}`,
    );
  } catch (
    error:
      unknown
  ) {
    record(
      checks,
      "Worker entry boundary",
      false,
      describeError(
        error,
        "Worker entry point could not be read.",
      ),
    );
  }
}


/**
 * Detect placeholder files in the project surfaces we have populated.
 *
 * A file containing only ".", whitespace, or an empty string is treated
 * as a scaffold.
 */
async function checkForScaffolds(
  checks:
    SmokeCheck[],
): Promise<void> {

  const paths =
    [
      ...REQUIRED_SOURCE_FILES,
      ...REQUIRED_MIGRATIONS,
      ...REQUIRED_SCHEMAS,
      ...REQUIRED_INVARIANT_TESTS,
      ...REQUIRED_FIXTURES,
      ...REQUIRED_SCRIPTS,
    ];

  const scaffolds:
    string[] =
    [];

  for (
    const path
    of paths
  ) {
    if (
      !await fileExists(
        path,
      )
    ) {
      continue;
    }

    /*
     * Restrict this check to text/code artifacts.
     */
    if (
      ![
        ".ts",
        ".json",
        ".sql",
      ].includes(
        extname(
          path,
        ),
      )
    ) {
      continue;
    }

    const text =
      await readText(
        path,
      );

    if (
      isScaffoldText(
        text,
      )
    ) {
      scaffolds.push(
        path,
      );
    }
  }

  record(
    checks,
    "scaffold detection",
    scaffolds.length === 0,
    scaffolds.length === 0
      ? "No critical files remain empty or one-character scaffolds."
      : `Scaffolds: ${scaffolds.join(
          ", ",
        )}`,
  );
}


/**
 * Result handling.
 */
function record(
  checks:
    SmokeCheck[],

  name:
    string,

  passed:
    boolean,

  detail:
    string,
): void {

  checks.push(
    Object.freeze({
      name,

      status:
        passed
          ? "passed"
          : "failed",

      detail,
    }),
  );
}


function printResults(
  checks:
    readonly SmokeCheck[],
): void {

  const failures =
    checks.filter(
      check =>
        check.status
        === "failed",
    );

  for (
    const check
    of checks
  ) {
    const label =
      check.status === "passed"
        ? "OK"
        : "FAILED";

    console.log(
      `${label.padEnd(
        7,
      )} ${check.name}`,
    );

    if (
      check.status === "failed"
    ) {
      console.error(
        `          ${check.detail}`,
      );
    }
  }

  console.log(
    [
      "",
      `Smoke checks: ${checks.length}`,
      `Passed: ${checks.length - failures.length}`,
      `Failed: ${failures.length}`,
    ].join(
      "\n",
    ),
  );

  if (
    failures.length === 0
  ) {
    console.log(
      "\nRepository smoke test passed.",
    );

    console.log(
      "Note: smoke-test success establishes structural readiness only, not runtime or semantic correctness.",
    );

    return;
  }

  console.error(
    "\nRepository smoke test failed.",
  );

  console.error(
    "No repository files were modified.",
  );

  process.exitCode =
    1;
}


/**
 * File helpers.
 */
function absolute(
  path:
    string,
): string {

  return join(
    REPOSITORY_ROOT,
    path,
  );
}


async function pathExists(
  path:
    string,
): Promise<boolean> {

  try {
    await access(
      absolute(
        path,
      ),
      constants.F_OK,
    );

    return true;
  } catch {
    return false;
  }
}


async function fileExists(
  path:
    string,
): Promise<boolean> {

  try {
    const information =
      await stat(
        absolute(
          path,
        ),
      );

    return information.isFile();
  } catch {
    return false;
  }
}


async function readText(
  path:
    string,
): Promise<string> {

  return readFile(
    absolute(
      path,
    ),
    "utf8",
  );
}


async function readJsonObject(
  path:
    string,
): Promise<JsonObject> {

  const source =
    await readText(
      path,
    );

  const parsed:
    unknown =
    JSON.parse(
      source,
    );

  if (
    !isJsonObject(
      parsed,
    )
  ) {
    throw new Error(
      `${path} root must be a JSON object.`,
    );
  }

  return parsed;
}


/**
 * Treat empty files and the repository's original "." placeholder as
 * scaffolds.
 */
function isScaffoldText(
  source:
    string,
): boolean {

  const trimmed =
    source.trim();

  return (
    trimmed.length === 0
    || trimmed === "."
  );
}


/**
 * JSON helper.
 */
function isJsonObject(
  value:
    unknown,
): value is JsonObject {

  return (
    value !== null
    && typeof value === "object"
    && !Array.isArray(
      value,
    )
  );
}


/**
 * Error helper.
 */
function describeError(
  error:
    unknown,

  fallback:
    string,
): string {

  if (
    error instanceof Error
    && error.message.trim().length > 0
  ) {
    return error.message;
  }

  if (
    typeof error === "string"
    && error.trim().length > 0
  ) {
    return error;
  }

  return fallback;
}


/**
 * Optional repository-relative path helper retained for useful debugging.
 */
function repositoryRelative(
  path:
    string,
): string {

  return relative(
    REPOSITORY_ROOT,
    path,
  ).replace(
    /\\/g,
    "/",
  );
}


/*
 * Keep repositoryRelative referenced so strict noUnusedLocals settings do
 * not reject the script while retaining the debugging helper.
 */
void repositoryRelative;


/**
 * Execute.
 */
try {
  await main();
} catch (
  error:
    unknown
) {
  console.error(
    "FAILED  smoke-test",
  );

  console.error(
    error instanceof Error
      ? error.stack
        ?? error.message
      : String(
          error,
        ),
  );

  process.exitCode =
    1;
}
