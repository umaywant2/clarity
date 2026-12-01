/**
 * NIMMS / Scripts
 * Canonical registry validator.
 *
 * Validates the root module and operator registries without introducing
 * an external validation dependency.
 *
 * It checks:
 *
 *   - every expected registry file exists;
 *   - every registry contains valid JSON;
 *   - registry roots and entries are ordinary objects;
 *   - required registry metadata is present;
 *   - module and operator keys are structural names;
 *   - canonical IDs are structural names and globally unique;
 *   - module paths are canonical repository-root paths;
 *   - referenced module directories exist;
 *   - versions are non-empty strings;
 *   - last-updated values use YYYY-MM-DD form;
 *   - readiness flags are boolean;
 *   - statuses and categories are non-empty;
 *   - operator arrays are non-empty and duplicate-free;
 *   - operator identifiers follow PREFIX-Operation form;
 *   - operator prefixes agree with each entry's canonical ID;
 *   - module and operator registries contain the same module keys;
 *   - matching entries use the same canonical ID;
 *   - matching entries contain identical operator sets;
 *   - each registry contains no duplicate operator ownership.
 *
 * It does NOT:
 *
 *   - execute operators;
 *   - establish that a module is semantically correct;
 *   - establish that an operator is implemented;
 *   - establish that a path contains valid canonical content;
 *   - infer authority from registry membership;
 *   - rewrite either registry;
 *   - fetch external navigation resources.
 *
 * Core invariants:
 *
 *   registered             != implemented
 *   listed                 != executable
 *   canonical ID present   != semantics verified
 *   module path exists     != module valid
 *   operator referenced    != operator authorized
 *   registries consistent  != runtime correct
 */

import {
  access,
  readFile,
  stat,
} from "node:fs/promises";

import {
  constants,
} from "node:fs";

import {
  dirname,
  join,
  resolve,
} from "node:path";

import {
  fileURLToPath,
} from "node:url";


/**
 * JSON-compatible values.
 */
type JsonPrimitive =
  | null
  | boolean
  | number
  | string;


type JsonValue =
  | JsonPrimitive
  | JsonValue[]
  | {
      [key: string]:
        JsonValue;
    };


type JsonObject =
  Record<
    string,
    JsonValue
  >;


/**
 * Expected registry files.
 */
const MODULE_REGISTRY_FILE =
  "module_registry.json" as const;


const OPERATOR_REGISTRY_FILE =
  "operator_registry.json" as const;


const EXPECTED_REGISTRY_FILES =
  Object.freeze([
    MODULE_REGISTRY_FILE,
    OPERATOR_REGISTRY_FILE,
  ] as const);


/**
 * Diagnostic severity.
 */
type RegistryDiagnosticSeverity =
  | "error"
  | "warning";


/**
 * Validation diagnostic.
 */
interface RegistryDiagnostic {
  readonly severity:
    RegistryDiagnosticSeverity;

  readonly file:
    string;

  readonly path:
    string;

  readonly code:
    string;

  readonly message:
    string;
}


/**
 * Loaded registry.
 */
interface LoadedRegistry {
  readonly file:
    string;

  readonly absolutePath:
    string;

  readonly value:
    JsonObject;
}


/**
 * Normalized module entry used for cross-registry validation.
 */
interface NormalizedRegistryEntry {
  readonly key:
    string;

  readonly canonicalId:
    string;

  readonly operators:
    readonly string[];
}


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
 * Script entry point.
 */
async function main():
  Promise<void> {

  const diagnostics:
    RegistryDiagnostic[] =
    [];

  const registries =
    await loadExpectedRegistries(
      diagnostics,
    );

  const moduleRegistry =
    registries.find(
      registry =>
        registry.file
        === MODULE_REGISTRY_FILE,
    );

  const operatorRegistry =
    registries.find(
      registry =>
        registry.file
        === OPERATOR_REGISTRY_FILE,
    );

  let moduleEntries:
    readonly NormalizedRegistryEntry[] =
    [];

  let operatorEntries:
    readonly NormalizedRegistryEntry[] =
    [];

  if (
    moduleRegistry !== undefined
  ) {
    moduleEntries =
      await validateModuleRegistry(
        moduleRegistry,
        diagnostics,
      );
  }

  if (
    operatorRegistry !== undefined
  ) {
    operatorEntries =
      validateOperatorRegistry(
        operatorRegistry,
        diagnostics,
      );
  }

  if (
    moduleRegistry !== undefined
    && operatorRegistry !== undefined
  ) {
    validateCrossRegistryConsistency(
      moduleEntries,
      operatorEntries,
      diagnostics,
    );
  }

  printSummary(
    registries,
    diagnostics,
  );

  if (
    diagnostics.some(
      diagnostic =>
        diagnostic.severity === "error",
    )
  ) {
    process.exitCode =
      1;
  }
}


/**
 * Load every expected registry.
 */
async function loadExpectedRegistries(
  diagnostics:
    RegistryDiagnostic[],
): Promise<
  readonly LoadedRegistry[]
> {

  const registries:
    LoadedRegistry[] =
    [];

  for (
    const file
    of EXPECTED_REGISTRY_FILES
  ) {
    const absolutePath =
      join(
        REPOSITORY_ROOT,
        file,
      );

    if (
      !await fileExists(
        absolutePath,
      )
    ) {
      addError(
        diagnostics,
        file,
        "$",
        "registry-file-missing",
        "Expected registry file does not exist.",
      );

      continue;
    }

    let source:
      string;

    try {
      source =
        await readFile(
          absolutePath,
          "utf8",
        );
    } catch (
      error:
        unknown
    ) {
      addError(
        diagnostics,
        file,
        "$",
        "registry-file-unreadable",
        describeError(
          error,
          "Registry file could not be read.",
        ),
      );

      continue;
    }

    let parsed:
      unknown;

    try {
      parsed =
        JSON.parse(
          source,
        );
    } catch (
      error:
        unknown
    ) {
      addError(
        diagnostics,
        file,
        "$",
        "registry-json-invalid",
        describeError(
          error,
          "Registry file does not contain valid JSON.",
        ),
      );

      continue;
    }

    if (
      !isJsonObject(
        parsed,
      )
    ) {
      addError(
        diagnostics,
        file,
        "$",
        "registry-root-invalid",
        "Registry root must be a JSON object.",
      );

      continue;
    }

    registries.push(
      Object.freeze({
        file,
        absolutePath,
        value:
          parsed,
      }),
    );
  }

  return Object.freeze(
    registries,
  );
}


/**
 * Validate the canonical module registry.
 */
async function validateModuleRegistry(
  registry:
    LoadedRegistry,

  diagnostics:
    RegistryDiagnostic[],
): Promise<
  readonly NormalizedRegistryEntry[]
> {

  const root =
    registry.value;

  validateNonEmptyStringProperty(
    root,
    "registry",
    registry.file,
    "$",
    diagnostics,
  );

  validateNonEmptyStringProperty(
    root,
    "canonical_id",
    registry.file,
    "$",
    diagnostics,
  );

  validateStructuralNameProperty(
    root,
    "canonical_id",
    registry.file,
    "$",
    diagnostics,
  );

  validateNonEmptyStringProperty(
    root,
    "version",
    registry.file,
    "$",
    diagnostics,
  );

  validateDateProperty(
    root,
    "last_updated",
    registry.file,
    "$",
    diagnostics,
  );

  validateNonEmptyStringProperty(
    root,
    "license",
    registry.file,
    "$",
    diagnostics,
  );

  validateModuleRoot(
    root.root,
    registry.file,
    diagnostics,
  );

  validateNavigation(
    root.navigation,
    registry.file,
    diagnostics,
  );

  if (
    !isJsonObject(
      root.modules,
    )
  ) {
    addError(
      diagnostics,
      registry.file,
      "$.modules",
      "module-registry-modules-invalid",
      "modules must be a non-empty object.",
    );

    return Object.freeze([]);
  }

  const moduleEntries =
    Object.entries(
      root.modules,
    );

  if (
    moduleEntries.length === 0
  ) {
    addError(
      diagnostics,
      registry.file,
      "$.modules",
      "module-registry-empty",
      "Module registry must contain at least one module.",
    );

    return Object.freeze([]);
  }

  const normalized:
    NormalizedRegistryEntry[] =
    [];

  const canonicalIds =
    new Map<
      string,
      string
    >();

  const paths =
    new Map<
      string,
      string
    >();

  const operatorOwners =
    new Map<
      string,
      string
    >();

  for (
    const [
      key,
      value,
    ]
    of moduleEntries
  ) {
    const path =
      `$.modules.${key}`;

    validateRegistryKey(
      key,
      registry.file,
      path,
      diagnostics,
    );

    if (
      !isJsonObject(
        value,
      )
    ) {
      addError(
        diagnostics,
        registry.file,
        path,
        "module-entry-invalid",
        "Module entry must be an object.",
      );

      continue;
    }

    const canonicalId =
      readStructuralName(
        value,
        "canonical_id",
        registry.file,
        path,
        diagnostics,
      );

    const modulePath =
      readModulePath(
        value,
        "path",
        registry.file,
        path,
        diagnostics,
      );

    validateNonEmptyStringProperty(
      value,
      "category",
      registry.file,
      path,
      diagnostics,
    );

    validateNonEmptyStringProperty(
      value,
      "status",
      registry.file,
      path,
      diagnostics,
    );

    validateNonEmptyStringProperty(
      value,
      "version",
      registry.file,
      path,
      diagnostics,
    );

    validateBooleanProperty(
      value,
      "ai_ready",
      registry.file,
      path,
      diagnostics,
    );

    const operators =
      readOperators(
        value,
        registry.file,
        path,
        diagnostics,
      );

    if (
      canonicalId !== undefined
    ) {
      registerUniqueValue(
        canonicalIds,
        canonicalId,
        key,
        registry.file,
        `${path}.canonical_id`,
        "module-canonical-id-duplicate",
        "Module canonical ID",
        diagnostics,
      );

      validateOperatorPrefixes(
        operators,
        canonicalId,
        registry.file,
        `${path}.operators`,
        diagnostics,
      );
    }

    if (
      modulePath !== undefined
    ) {
      registerUniqueValue(
        paths,
        modulePath,
        key,
        registry.file,
        `${path}.path`,
        "module-path-duplicate",
        "Module path",
        diagnostics,
      );

      await validateRepositoryModulePath(
        modulePath,
        registry.file,
        `${path}.path`,
        diagnostics,
      );
    }

    registerOperatorOwners(
      operators,
      key,
      registry.file,
      `${path}.operators`,
      operatorOwners,
      diagnostics,
    );

    if (
      canonicalId !== undefined
    ) {
      normalized.push(
        Object.freeze({
          key,
          canonicalId,
          operators,
        }),
      );
    }
  }

  return Object.freeze(
    normalized,
  );
}


/**
 * Validate the operator registry.
 */
function validateOperatorRegistry(
  registry:
    LoadedRegistry,

  diagnostics:
    RegistryDiagnostic[],
): readonly NormalizedRegistryEntry[] {

  const root =
    registry.value;

  validateNonEmptyStringProperty(
    root,
    "registry",
    registry.file,
    "$",
    diagnostics,
  );

  validateNonEmptyStringProperty(
    root,
    "version",
    registry.file,
    "$",
    diagnostics,
  );

  validateDateProperty(
    root,
    "last_updated",
    registry.file,
    "$",
    diagnostics,
  );

  validateBooleanProperty(
    root,
    "ai_ready",
    registry.file,
    "$",
    diagnostics,
  );

  if (
    !isJsonObject(
      root.operators,
    )
  ) {
    addError(
      diagnostics,
      registry.file,
      "$.operators",
      "operator-registry-operators-invalid",
      "operators must be a non-empty object.",
    );

    return Object.freeze([]);
  }

  const operatorGroups =
    Object.entries(
      root.operators,
    );

  if (
    operatorGroups.length === 0
  ) {
    addError(
      diagnostics,
      registry.file,
      "$.operators",
      "operator-registry-empty",
      "Operator registry must contain at least one operator group.",
    );

    return Object.freeze([]);
  }

  const normalized:
    NormalizedRegistryEntry[] =
    [];

  const canonicalIds =
    new Map<
      string,
      string
    >();

  const operatorOwners =
    new Map<
      string,
      string
    >();

  for (
    const [
      key,
      value,
    ]
    of operatorGroups
  ) {
    const path =
      `$.operators.${key}`;

    validateRegistryKey(
      key,
      registry.file,
      path,
      diagnostics,
    );

    if (
      !isJsonObject(
        value,
      )
    ) {
      addError(
        diagnostics,
        registry.file,
        path,
        "operator-group-invalid",
        "Operator group must be an object.",
      );

      continue;
    }

    const canonicalId =
      readStructuralName(
        value,
        "canonical_id",
        registry.file,
        path,
        diagnostics,
      );

    validateNonEmptyStringProperty(
      value,
      "category",
      registry.file,
      path,
      diagnostics,
    );

    const operators =
      readOperators(
        value,
        registry.file,
        path,
        diagnostics,
      );

    if (
      canonicalId !== undefined
    ) {
      registerUniqueValue(
        canonicalIds,
        canonicalId,
        key,
        registry.file,
        `${path}.canonical_id`,
        "operator-canonical-id-duplicate",
        "Operator-group canonical ID",
        diagnostics,
      );

      validateOperatorPrefixes(
        operators,
        canonicalId,
        registry.file,
        `${path}.operators`,
        diagnostics,
      );

      normalized.push(
        Object.freeze({
          key,
          canonicalId,
          operators,
        }),
      );
    }

    registerOperatorOwners(
      operators,
      key,
      registry.file,
      `${path}.operators`,
      operatorOwners,
      diagnostics,
    );
  }

  return Object.freeze(
    normalized,
  );
}


/**
 * Validate cross-registry agreement.
 */
function validateCrossRegistryConsistency(
  moduleEntries:
    readonly NormalizedRegistryEntry[],

  operatorEntries:
    readonly NormalizedRegistryEntry[],

  diagnostics:
    RegistryDiagnostic[],
): void {

  const moduleByKey =
    new Map(
      moduleEntries.map(
        entry => [
          entry.key,
          entry,
        ] as const,
      ),
    );

  const operatorByKey =
    new Map(
      operatorEntries.map(
        entry => [
          entry.key,
          entry,
        ] as const,
      ),
    );

  const allKeys =
    [
      ...new Set([
        ...moduleByKey.keys(),
        ...operatorByKey.keys(),
      ]),
    ].sort();

  for (
    const key
    of allKeys
  ) {
    const moduleEntry =
      moduleByKey.get(
        key,
      );

    const operatorEntry =
      operatorByKey.get(
        key,
      );

    if (
      moduleEntry === undefined
    ) {
      addError(
        diagnostics,
        OPERATOR_REGISTRY_FILE,
        `$.operators.${key}`,
        "cross-registry-module-missing",
        `Operator group ${key} has no matching module registry entry.`,
      );

      continue;
    }

    if (
      operatorEntry === undefined
    ) {
      addError(
        diagnostics,
        MODULE_REGISTRY_FILE,
        `$.modules.${key}`,
        "cross-registry-operator-group-missing",
        `Module ${key} has no matching operator registry group.`,
      );

      continue;
    }

    if (
      moduleEntry.canonicalId
      !== operatorEntry.canonicalId
    ) {
      addError(
        diagnostics,
        OPERATOR_REGISTRY_FILE,
        `$.operators.${key}.canonical_id`,
        "cross-registry-canonical-id-mismatch",
        [
          `Canonical ID ${operatorEntry.canonicalId}`,
          "does not match module registry value",
          `${moduleEntry.canonicalId}.`,
        ].join(
          " ",
        ),
      );
    }

    validateOperatorSetAgreement(
      key,
      moduleEntry.operators,
      operatorEntry.operators,
      diagnostics,
    );
  }
}


/**
 * Validate exact operator-set agreement without requiring array order to
 * carry semantic meaning.
 */
function validateOperatorSetAgreement(
  key:
    string,

  moduleOperators:
    readonly string[],

  operatorOperators:
    readonly string[],

  diagnostics:
    RegistryDiagnostic[],
): void {

  const moduleSet =
    new Set(
      moduleOperators,
    );

  const operatorSet =
    new Set(
      operatorOperators,
    );

  const missingFromOperatorRegistry =
    moduleOperators.filter(
      operator =>
        !operatorSet.has(
          operator,
        ),
    );

  const missingFromModuleRegistry =
    operatorOperators.filter(
      operator =>
        !moduleSet.has(
          operator,
        ),
    );

  if (
    missingFromOperatorRegistry.length > 0
  ) {
    addError(
      diagnostics,
      OPERATOR_REGISTRY_FILE,
      `$.operators.${key}.operators`,
      "cross-registry-operators-missing",
      [
        "Operator registry is missing:",
        missingFromOperatorRegistry.join(
          ", ",
        ),
      ].join(
        " ",
      ),
    );
  }

  if (
    missingFromModuleRegistry.length > 0
  ) {
    addError(
      diagnostics,
      MODULE_REGISTRY_FILE,
      `$.modules.${key}.operators`,
      "cross-registry-operators-missing",
      [
        "Module registry is missing:",
        missingFromModuleRegistry.join(
          ", ",
        ),
      ].join(
        " ",
      ),
    );
  }
}


/**
 * Validate the module registry's root descriptor.
 */
function validateModuleRoot(
  value:
    JsonValue
    | undefined,

  file:
    string,

  diagnostics:
    RegistryDiagnostic[],
): void {

  if (
    !isJsonObject(
      value,
    )
  ) {
    addError(
      diagnostics,
      file,
      "$.root",
      "module-root-invalid",
      "root must be an object.",
    );

    return;
  }

  validateNonEmptyStringProperty(
    value,
    "module",
    file,
    "$.root",
    diagnostics,
  );

  validateCanonicalPathProperty(
    value,
    "canonical_path",
    file,
    "$.root",
    diagnostics,
  );

  validateBooleanProperty(
    value,
    "ai_ready",
    file,
    "$.root",
    diagnostics,
  );
}


/**
 * Validate navigation metadata without fetching external resources.
 */
function validateNavigation(
  value:
    JsonValue
    | undefined,

  file:
    string,

  diagnostics:
    RegistryDiagnostic[],
): void {

  if (
    !isJsonObject(
      value,
    )
  ) {
    addError(
      diagnostics,
      file,
      "$.navigation",
      "module-navigation-invalid",
      "navigation must be an object.",
    );

    return;
  }

  validateAbsoluteUrlProperty(
    value,
    "sitemap",
    file,
    "$.navigation",
    diagnostics,
  );

  validateNonEmptyStringProperty(
    value,
    "docs_map",
    file,
    "$.navigation",
    diagnostics,
  );

  validateAbsoluteUrlProperty(
    value,
    "discussions",
    file,
    "$.navigation",
    diagnostics,
  );
}


/**
 * Read and validate an operator list.
 */
function readOperators(
  value:
    JsonObject,

  file:
    string,

  path:
    string,

  diagnostics:
    RegistryDiagnostic[],
): readonly string[] {

  const operators =
    value.operators;

  if (
    !Array.isArray(
      operators,
    )
    || operators.length === 0
  ) {
    addError(
      diagnostics,
      file,
      `${path}.operators`,
      "registry-operators-invalid",
      "operators must be a non-empty array.",
    );

    return Object.freeze([]);
  }

  const valid:
    string[] =
    [];

  for (
    const [
      index,
      operator,
    ]
    of operators.entries()
  ) {
    const operatorPath =
      `${path}.operators[${index}]`;

    if (
      typeof operator !== "string"
      || operator.trim().length === 0
    ) {
      addError(
        diagnostics,
        file,
        operatorPath,
        "registry-operator-invalid",
        "Operator identifier must be a non-empty string.",
      );

      continue;
    }

    if (
      !/^[A-Z][A-Z0-9_]*-[A-Za-z][A-Za-z0-9_.:-]*$/.test(
        operator,
      )
    ) {
      addError(
        diagnostics,
        file,
        operatorPath,
        "registry-operator-format-invalid",
        "Operator identifier must use PREFIX-Operation form.",
      );

      continue;
    }

    valid.push(
      operator,
    );
  }

  if (
    new Set(
      valid,
    ).size !== valid.length
  ) {
    addError(
      diagnostics,
      file,
      `${path}.operators`,
      "registry-operators-duplicate",
      "operators contains duplicate identifiers.",
    );
  }

  return Object.freeze(
    valid,
  );
}


/**
 * Validate that every operator prefix matches its canonical ID.
 */
function validateOperatorPrefixes(
  operators:
    readonly string[],

  canonicalId:
    string,

  file:
    string,

  path:
    string,

  diagnostics:
    RegistryDiagnostic[],
): void {

  const expectedPrefix =
    `${canonicalId}-`;

  for (
    const operator
    of operators
  ) {
    if (
      !operator.startsWith(
        expectedPrefix,
      )
    ) {
      addError(
        diagnostics,
        file,
        path,
        "registry-operator-prefix-mismatch",
        [
          `Operator ${operator} does not use`,
          `canonical prefix ${expectedPrefix}`,
        ].join(
          " ",
        ),
      );
    }
  }
}


/**
 * Ensure one operator identifier is not owned by multiple entries in the
 * same registry.
 */
function registerOperatorOwners(
  operators:
    readonly string[],

  owner:
    string,

  file:
    string,

  path:
    string,

  owners:
    Map<
      string,
      string
    >,

  diagnostics:
    RegistryDiagnostic[],
): void {

  for (
    const operator
    of operators
  ) {
    const priorOwner =
      owners.get(
        operator,
      );

    if (
      priorOwner !== undefined
      && priorOwner !== owner
    ) {
      addError(
        diagnostics,
        file,
        path,
        "registry-operator-owner-duplicate",
        [
          `Operator ${operator} is assigned to both`,
          `${priorOwner} and ${owner}.`,
        ].join(
          " ",
        ),
      );

      continue;
    }

    owners.set(
      operator,
      owner,
    );
  }
}


/**
 * Validate a module path against local repository structure.
 */
async function validateRepositoryModulePath(
  modulePath:
    string,

  file:
    string,

  path:
    string,

  diagnostics:
    RegistryDiagnostic[],
): Promise<void> {

  const relativePath =
    modulePath
      .replace(
        /^\/+/,
        "",
      )
      .replace(
        /\/+$/,
        "",
      );

  const resolvedPath =
    resolve(
      REPOSITORY_ROOT,
      relativePath,
    );

  const relativeToRoot =
    resolvedPath.slice(
      REPOSITORY_ROOT.length,
    );

  if (
    resolvedPath !== REPOSITORY_ROOT
    && !relativeToRoot.startsWith(
      "/",
    )
    && !relativeToRoot.startsWith(
      "\\",
    )
  ) {
    addError(
      diagnostics,
      file,
      path,
      "module-path-outside-repository",
      "Module path resolves outside the repository root.",
    );

    return;
  }

  try {
    const information =
      await stat(
        resolvedPath,
      );

    if (
      !information.isDirectory()
    ) {
      addError(
        diagnostics,
        file,
        path,
        "module-path-not-directory",
        `Module path does not resolve to a directory: ${modulePath}`,
      );
    }
  } catch {
    addError(
      diagnostics,
      file,
      path,
      "module-path-missing",
      `Module directory does not exist: ${modulePath}`,
    );
  }
}


/**
 * Property validators.
 */
function validateRegistryKey(
  key:
    string,

  file:
    string,

  path:
    string,

  diagnostics:
    RegistryDiagnostic[],
): void {

  if (
    !/^[a-z][a-z0-9_-]*$/.test(
      key,
    )
  ) {
    addError(
      diagnostics,
      file,
      path,
      "registry-key-invalid",
      "Registry key must use lowercase structural-name form.",
    );
  }
}


function readStructuralName(
  value:
    JsonObject,

  property:
    string,

  file:
    string,

  path:
    string,

  diagnostics:
    RegistryDiagnostic[],
): string
  | undefined {

  const candidate =
    value[
      property
    ];

  if (
    typeof candidate !== "string"
    || candidate.trim().length === 0
  ) {
    addError(
      diagnostics,
      file,
      `${path}.${property}`,
      "registry-structural-name-missing",
      `${property} must be a non-empty structural name.`,
    );

    return undefined;
  }

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      candidate,
    )
  ) {
    addError(
      diagnostics,
      file,
      `${path}.${property}`,
      "registry-structural-name-invalid",
      `${property} contains unsupported characters.`,
    );

    return undefined;
  }

  return candidate;
}


function validateStructuralNameProperty(
  value:
    JsonObject,

  property:
    string,

  file:
    string,

  path:
    string,

  diagnostics:
    RegistryDiagnostic[],
): void {

  readStructuralName(
    value,
    property,
    file,
    path,
    diagnostics,
  );
}


function readModulePath(
  value:
    JsonObject,

  property:
    string,

  file:
    string,

  path:
    string,

  diagnostics:
    RegistryDiagnostic[],
): string
  | undefined {

  const candidate =
    value[
      property
    ];

  if (
    typeof candidate !== "string"
    || !/^\/(?:[A-Za-z0-9._-]+\/)*$/.test(
      candidate,
    )
  ) {
    addError(
      diagnostics,
      file,
      `${path}.${property}`,
      "module-path-invalid",
      "Module path must be a canonical root-relative directory path.",
    );

    return undefined;
  }

  return candidate;
}


function validateCanonicalPathProperty(
  value:
    JsonObject,

  property:
    string,

  file:
    string,

  path:
    string,

  diagnostics:
    RegistryDiagnostic[],
): void {

  readModulePath(
    value,
    property,
    file,
    path,
    diagnostics,
  );
}


function validateNonEmptyStringProperty(
  value:
    JsonObject,

  property:
    string,

  file:
    string,

  path:
    string,

  diagnostics:
    RegistryDiagnostic[],
): void {

  const candidate =
    value[
      property
    ];

  if (
    typeof candidate !== "string"
    || candidate.trim().length === 0
  ) {
    addError(
      diagnostics,
      file,
      `${path}.${property}`,
      "registry-string-invalid",
      `${property} must be a non-empty string.`,
    );
  }
}


function validateBooleanProperty(
  value:
    JsonObject,

  property:
    string,

  file:
    string,

  path:
    string,

  diagnostics:
    RegistryDiagnostic[],
): void {

  if (
    typeof value[
      property
    ] !== "boolean"
  ) {
    addError(
      diagnostics,
      file,
      `${path}.${property}`,
      "registry-boolean-invalid",
      `${property} must be boolean.`,
    );
  }
}


function validateDateProperty(
  value:
    JsonObject,

  property:
    string,

  file:
    string,

  path:
    string,

  diagnostics:
    RegistryDiagnostic[],
): void {

  const candidate =
    value[
      property
    ];

  if (
    typeof candidate !== "string"
    || !/^\d{4}-\d{2}-\d{2}$/.test(
      candidate,
    )
  ) {
    addError(
      diagnostics,
      file,
      `${path}.${property}`,
      "registry-date-invalid",
      `${property} must use YYYY-MM-DD form.`,
    );

    return;
  }

  const parsed =
    Date.parse(
      `${candidate}T00:00:00.000Z`,
    );

  if (
    Number.isNaN(
      parsed,
    )
    || new Date(
      parsed,
    ).toISOString()
      .slice(
        0,
        10,
      ) !== candidate
  ) {
    addError(
      diagnostics,
      file,
      `${path}.${property}`,
      "registry-date-invalid",
      `${property} is not a valid calendar date.`,
    );
  }
}


function validateAbsoluteUrlProperty(
  value:
    JsonObject,

  property:
    string,

  file:
    string,

  path:
    string,

  diagnostics:
    RegistryDiagnostic[],
): void {

  const candidate =
    value[
      property
    ];

  if (
    typeof candidate !== "string"
    || candidate.trim().length === 0
  ) {
    addError(
      diagnostics,
      file,
      `${path}.${property}`,
      "registry-url-invalid",
      `${property} must be a non-empty absolute URL.`,
    );

    return;
  }

  try {
    const url =
      new URL(
        candidate,
      );

    if (
      url.protocol !== "https:"
      && url.protocol !== "http:"
    ) {
      addError(
        diagnostics,
        file,
        `${path}.${property}`,
        "registry-url-invalid",
        `${property} must use http or https.`,
      );
    }
  } catch {
    addError(
      diagnostics,
      file,
      `${path}.${property}`,
      "registry-url-invalid",
      `${property} must be a valid absolute URL.`,
    );
  }
}


/**
 * Register one unique value and report collisions.
 */
function registerUniqueValue(
  values:
    Map<
      string,
      string
    >,

  value:
    string,

  owner:
    string,

  file:
    string,

  path:
    string,

  code:
    string,

  label:
    string,

  diagnostics:
    RegistryDiagnostic[],
): void {

  const priorOwner =
    values.get(
      value,
    );

  if (
    priorOwner !== undefined
    && priorOwner !== owner
  ) {
    addError(
      diagnostics,
      file,
      path,
      code,
      `${label} ${value} is shared by ${priorOwner} and ${owner}.`,
    );

    return;
  }

  values.set(
    value,
    owner,
  );
}


/**
 * Diagnostic handling.
 */
function addError(
  diagnostics:
    RegistryDiagnostic[],

  file:
    string,

  path:
    string,

  code:
    string,

  message:
    string,
): void {

  diagnostics.push(
    Object.freeze({
      severity:
        "error",

      file,
      path,
      code,
      message,
    }),
  );
}


function printSummary(
  registries:
    readonly LoadedRegistry[],

  diagnostics:
    readonly RegistryDiagnostic[],
): void {

  const loadedFiles =
    new Set(
      registries.map(
        registry =>
          registry.file,
      ),
    );

  for (
    const file
    of EXPECTED_REGISTRY_FILES
  ) {
    const fileErrors =
      diagnostics.filter(
        diagnostic =>
          diagnostic.file === file
          && diagnostic.severity === "error",
      ).length;

    const status =
      fileErrors > 0
        ? "INVALID"
        : loadedFiles.has(
            file,
          )
          ? "OK"
          : "MISSING";

    console.log(
      `${status.padEnd(7)} ${file}`,
    );
  }

  const errors =
    diagnostics.filter(
      diagnostic =>
        diagnostic.severity === "error",
    );

  const warnings =
    diagnostics.filter(
      diagnostic =>
        diagnostic.severity === "warning",
    );

  if (
    diagnostics.length === 0
  ) {
    console.log(
      `\nValidated ${registries.length} registry files with no structural or cross-registry errors.`,
    );

    console.log(
      "Note: registry consistency does not establish module implementation, operator execution, or semantic correctness.",
    );

    return;
  }

  if (
    errors.length > 0
  ) {
    console.error(
      `\nRegistry validation failed with ${errors.length} error(s).`,
    );
  }

  if (
    warnings.length > 0
  ) {
    console.warn(
      `Registry validation produced ${warnings.length} warning(s).`,
    );
  }

  for (
    const diagnostic
    of diagnostics
  ) {
    const line =
      [
        "",
        diagnostic.severity
          .toUpperCase(),
        `[${diagnostic.code}]`,
        diagnostic.file,
        diagnostic.path,
        diagnostic.message,
      ].join(
        " ",
      );

    if (
      diagnostic.severity === "error"
    ) {
      console.error(
        line,
      );
    } else {
      console.warn(
        line,
      );
    }
  }

  console.error(
    "\nNo registry files were modified.",
  );
}


/**
 * JSON and runtime helpers.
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


async function fileExists(
  path:
    string,
): Promise<boolean> {

  try {
    await access(
      path,
      constants.F_OK,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Execute.
 */
await main();
