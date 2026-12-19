/**
 * NIMMS / Scripts
 * JSON Schema structural validator.
 *
 * Validates every canonical schema under /schemas without introducing a
 * third-party JSON Schema runtime dependency.
 *
 * It checks:
 *
 *   - every expected schema file exists;
 *   - every file contains valid JSON;
 *   - every schema is an ordinary JSON object;
 *   - $schema identifies Draft 2020-12;
 *   - $id is present and unique;
 *   - title and description are non-empty;
 *   - local $ref values resolve;
 *   - required entries are unique;
 *   - enum values are unique;
 *   - type declarations use JSON Schema primitive names;
 *   - object property definitions are schema-like values;
 *   - $defs entries are schema-like values;
 *   - allOf / anyOf / oneOf members are schema-like values;
 *   - if / then / else / not are schema-like values;
 *   - array item declarations are schema-like values;
 *   - numeric and array bounds are internally coherent;
 *   - const and enum do not directly contradict each other.
 *
 * It does NOT:
 *
 *   - implement the complete JSON Schema specification;
 *   - replace a Draft 2020-12 meta-schema validator;
 *   - validate application instances against these schemas;
 *   - infer semantic correctness from structural validity.
 *
 * Core invariants:
 *
 *   JSON parses             != schema valid
 *   schema structurally valid != meta-schema validated
 *   schema valid            != instance valid
 *   instance valid          != statement true
 *   local $ref resolved     != external resource verified
 */

import {
  access,
  readFile,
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
 * Expected canonical schemas.
 *
 * Keeping this explicit protects against accidentally deleting one schema
 * while still allowing additional schemas to be added deliberately later.
 */
const EXPECTED_SCHEMA_FILES =
  Object.freeze([
    "observation.schema.json",
    "relation.schema.json",
    "state.schema.json",
    "decision.schema.json",
    "operation.schema.json",
    "regime.schema.json",
    "model-observation.schema.json",
  ] as const);


/**
 * Canonical JSON Schema dialect used by this repository.
 */
const JSON_SCHEMA_DIALECT =
  "https://json-schema.org/draft/2020-12/schema" as const;


/**
 * Supported primitive type names.
 */
const JSON_SCHEMA_TYPES =
  Object.freeze([
    "null",
    "boolean",
    "object",
    "array",
    "number",
    "integer",
    "string",
  ] as const);


/**
 * Validation diagnostic.
 */
interface SchemaDiagnostic {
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
 * Loaded schema.
 */
interface LoadedSchema {
  readonly file:
    string;

  readonly absolutePath:
    string;

  readonly value:
    JsonObject;
}


/**
 * Resolve repository root from this script:
 *
 *   /scripts/validate-schemas.ts
 *            │
 *            └── repository root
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


const SCHEMA_DIRECTORY =
  join(
    REPOSITORY_ROOT,
    "schemas",
  );


/**
 * Script entry point.
 */
async function main():
  Promise<void> {

  const diagnostics:
    SchemaDiagnostic[] =
    [];

  const schemas =
    await loadExpectedSchemas(
      diagnostics,
    );

  if (
    schemas.length > 0
  ) {
    validateSchemaIds(
      schemas,
      diagnostics,
    );

    for (
      const schema
      of schemas
    ) {
      validateRootSchema(
        schema,
        diagnostics,
      );
    }
  }

  printSummary(
    schemas,
    diagnostics,
  );

  if (
    diagnostics.length > 0
  ) {
    process.exitCode =
      1;
  }
}


/**
 * Load all expected schema files.
 */
async function loadExpectedSchemas(
  diagnostics:
    SchemaDiagnostic[],
): Promise<
  readonly LoadedSchema[]
> {

  const schemas:
    LoadedSchema[] =
    [];

  for (
    const file
    of EXPECTED_SCHEMA_FILES
  ) {
    const absolutePath =
      join(
        SCHEMA_DIRECTORY,
        file,
      );

    const exists =
      await fileExists(
        absolutePath,
      );

    if (
      !exists
    ) {
      diagnostics.push({
        file,

        path:
          "$",

        code:
          "schema-file-missing",

        message:
          "Expected schema file does not exist.",
      });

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
      diagnostics.push({
        file,

        path:
          "$",

        code:
          "schema-file-unreadable",

        message:
          describeError(
            error,
            "Schema file could not be read.",
          ),
      });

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
      diagnostics.push({
        file,

        path:
          "$",

        code:
          "schema-json-invalid",

        message:
          describeError(
            error,
            "Schema file does not contain valid JSON.",
          ),
      });

      continue;
    }

    if (
      !isJsonObject(
        parsed,
      )
    ) {
      diagnostics.push({
        file,

        path:
          "$",

        code:
          "schema-root-invalid",

        message:
          "Schema root must be a JSON object.",
      });

      continue;
    }

    schemas.push(
      Object.freeze({
        file,
        absolutePath,
        value:
          parsed,
      }),
    );
  }

  return Object.freeze(
    schemas,
  );
}


/**
 * Validate IDs across the complete schema set.
 */
function validateSchemaIds(
  schemas:
    readonly LoadedSchema[],

  diagnostics:
    SchemaDiagnostic[],
): void {

  const ids =
    new Map<
      string,
      string
    >();

  for (
    const schema
    of schemas
  ) {
    const id =
      schema.value.$id;

    if (
      typeof id !== "string"
      || id.trim().length === 0
    ) {
      continue;
    }

    const prior =
      ids.get(
        id,
      );

    if (
      prior !== undefined
    ) {
      diagnostics.push({
        file:
          schema.file,

        path:
          "$.$id",

        code:
          "schema-id-duplicate",

        message:
          `Schema $id duplicates ${prior}: ${id}`,
      });

      continue;
    }

    ids.set(
      id,
      schema.file,
    );
  }
}


/**
 * Validate one root schema.
 */
function validateRootSchema(
  schema:
    LoadedSchema,

  diagnostics:
    SchemaDiagnostic[],
): void {

  const root =
    schema.value;

  if (
    root.$schema !== JSON_SCHEMA_DIALECT
  ) {
    addDiagnostic(
      diagnostics,
      schema.file,
      "$.$schema",
      "schema-dialect-invalid",
      `Expected ${JSON_SCHEMA_DIALECT}.`,
    );
  }

  if (
    typeof root.$id !== "string"
    || root.$id.trim().length === 0
  ) {
    addDiagnostic(
      diagnostics,
      schema.file,
      "$.$id",
      "schema-id-missing",
      "Schema must declare a non-empty $id.",
    );
  } else {
    validateSchemaId(
      root.$id,
      schema.file,
      diagnostics,
    );
  }

  validateNonEmptyStringKeyword(
    root,
    "title",
    schema.file,
    "$",
    diagnostics,
  );

  validateNonEmptyStringKeyword(
    root,
    "description",
    schema.file,
    "$",
    diagnostics,
  );

  validateSchemaNode(
    root,
    root,
    schema.file,
    "$",
    diagnostics,

    new WeakSet<
      object
    >(),
  );
}


/**
 * Recursively validate one schema node.
 *
 * JSON Schema boolean schemas are supported even though the current
 * canonical schemas primarily use object schemas.
 */
function validateSchemaNode(
  node:
    JsonValue,

  root:
    JsonObject,

  file:
    string,

  path:
    string,

  diagnostics:
    SchemaDiagnostic[],

  visited:
    WeakSet<
      object
    >,
): void {

  if (
    typeof node === "boolean"
  ) {
    return;
  }

  if (
    !isJsonObject(
      node,
    )
  ) {
    addDiagnostic(
      diagnostics,
      file,
      path,
      "schema-node-invalid",
      "Schema node must be an object or boolean schema.",
    );

    return;
  }

  if (
    visited.has(
      node,
    )
  ) {
    return;
  }

  visited.add(
    node,
  );

  validateRef(
    node,
    root,
    file,
    path,
    diagnostics,
  );

  validateTypeKeyword(
    node,
    file,
    path,
    diagnostics,
  );

  validateRequiredKeyword(
    node,
    file,
    path,
    diagnostics,
  );

  validateEnumKeyword(
    node,
    file,
    path,
    diagnostics,
  );

  validateConstAndEnum(
    node,
    file,
    path,
    diagnostics,
  );

  validateBounds(
    node,
    file,
    path,
    diagnostics,
  );

  validateProperties(
    node,
    root,
    file,
    path,
    diagnostics,
    visited,
  );

  validateDefs(
    node,
    root,
    file,
    path,
    diagnostics,
    visited,
  );

  validateArrayItems(
    node,
    root,
    file,
    path,
    diagnostics,
    visited,
  );

  validateAdditionalProperties(
    node,
    root,
    file,
    path,
    diagnostics,
    visited,
  );

  validateCombinators(
    node,
    root,
    file,
    path,
    diagnostics,
    visited,
  );

  validateConditionalKeywords(
    node,
    root,
    file,
    path,
    diagnostics,
    visited,
  );
}


/**
 * Validate local references.
 *
 * Canonical schemas currently rely on local JSON Pointer references such
 * as:
 *
 *   #/$defs/nonEmptyString
 *
 * External references are syntactically permitted here but are not
 * fetched or treated as verified.
 */
function validateRef(
  node:
    JsonObject,

  root:
    JsonObject,

  file:
    string,

  path:
    string,

  diagnostics:
    SchemaDiagnostic[],
): void {

  if (
    node.$ref === undefined
  ) {
    return;
  }

  if (
    typeof node.$ref !== "string"
    || node.$ref.trim().length === 0
  ) {
    addDiagnostic(
      diagnostics,
      file,
      `${path}.$ref`,
      "schema-ref-invalid",
      "$ref must be a non-empty string.",
    );

    return;
  }

  if (
    !node.$ref.startsWith(
      "#",
    )
  ) {
    return;
  }

  const resolved =
    resolveLocalRef(
      root,
      node.$ref,
    );

  if (
    resolved === undefined
  ) {
    addDiagnostic(
      diagnostics,
      file,
      `${path}.$ref`,
      "schema-ref-unresolved",
      `Local $ref does not resolve: ${node.$ref}`,
    );
  }
}


/**
 * Resolve one local JSON Pointer.
 */
function resolveLocalRef(
  root:
    JsonObject,

  ref:
    string,
): JsonValue
  | undefined {

  if (
    ref === "#"
  ) {
    return root;
  }

  if (
    !ref.startsWith(
      "#/",
    )
  ) {
    return undefined;
  }

const segments =
  ref
    .slice(
      2,
    )
    .split(
      "/",
    )
    .map(
      decodeJsonPointerSegment,
    );

  let current:
    JsonValue =
    root;

  for (
    const segment
    of segments
  ) {
    if (
      !isJsonObject(
        current,
      )
      && !Array.isArray(
        current,
      )
    ) {
      return undefined;
    }

    if (
      Array.isArray(
        current,
      )
    ) {
      if (
        !/^(0|[1-9]\d*)$/.test(
          segment,
        )
      ) {
        return undefined;
      }

const value: JsonValue | undefined =
  current[
    Number(
      segment,
    )
  ];

      if (
        value === undefined
      ) {
        return undefined;
      }

      current =
        value;

      continue;
    }

    if (
      !Object.prototype
        .hasOwnProperty
        .call(
          current,
          segment,
        )
    ) {
      return undefined;
    }

const nextValue: JsonValue | undefined =
  current[segment];

if (nextValue === undefined) {
  return undefined;
}

current = nextValue;
}

  return current;
}


function decodeJsonPointerSegment(
  segment:
    string,
): string {

  return segment
    .replace(
      /~1/g,
      "/",
    )
    .replace(
      /~0/g,
      "~",
    );
}


/**
 * Validate type.
 */
function validateTypeKeyword(
  node:
    JsonObject,

  file:
    string,

  path:
    string,

  diagnostics:
    SchemaDiagnostic[],
): void {

  const value =
    node.type;

  if (
    value === undefined
  ) {
    return;
  }

  if (
    typeof value === "string"
  ) {
    if (
      !isJsonSchemaType(
        value,
      )
    ) {
      addDiagnostic(
        diagnostics,
        file,
        `${path}.type`,
        "schema-type-invalid",
        `Unsupported JSON Schema type: ${value}`,
      );
    }

    return;
  }

  if (
    !Array.isArray(
      value,
    )
  ) {
    addDiagnostic(
      diagnostics,
      file,
      `${path}.type`,
      "schema-type-invalid",
      "type must be a string or an array of unique strings.",
    );

    return;
  }

  const types:
    string[] =
    [];

  for (
    const item
    of value
  ) {
    if (
      typeof item !== "string"
      || !isJsonSchemaType(
        item,
      )
    ) {
      addDiagnostic(
        diagnostics,
        file,
        `${path}.type`,
        "schema-type-invalid",
        "type array contains an unsupported value.",
      );

      continue;
    }

    types.push(
      item,
    );
  }

  if (
    new Set(
      types,
    ).size !== types.length
  ) {
    addDiagnostic(
      diagnostics,
      file,
      `${path}.type`,
      "schema-type-duplicate",
      "type array contains duplicate values.",
    );
  }
}


/**
 * Validate required.
 */
function validateRequiredKeyword(
  node:
    JsonObject,

  file:
    string,

  path:
    string,

  diagnostics:
    SchemaDiagnostic[],
): void {

  if (
    node.required === undefined
  ) {
    return;
  }

  if (
    !Array.isArray(
      node.required,
    )
  ) {
    addDiagnostic(
      diagnostics,
      file,
      `${path}.required`,
      "schema-required-invalid",
      "required must be an array.",
    );

    return;
  }

  const names:
    string[] =
    [];

  for (
    const value
    of node.required
  ) {
    if (
      typeof value !== "string"
      || value.length === 0
  ) {
      addDiagnostic(
        diagnostics,
        file,
        `${path}.required`,
        "schema-required-invalid",
        "required entries must be non-empty strings.",
      );

      continue;
    }

    names.push(
      value,
    );
  }

  if (
    new Set(
      names,
    ).size !== names.length
  ) {
    addDiagnostic(
      diagnostics,
      file,
      `${path}.required`,
      "schema-required-duplicate",
      "required contains duplicate property names.",
    );
  }

  if (
    isJsonObject(
      node.properties,
    )
  ) {
    for (
      const name
      of names
    ) {
      if (
        !Object.prototype
          .hasOwnProperty
          .call(
            node.properties,
            name,
          )
      ) {
        addDiagnostic(
          diagnostics,
          file,
          `${path}.required`,
          "schema-required-property-missing",
          `required references undeclared property: ${name}`,
        );
      }
    }
  }
}


/**
 * Validate enum.
 */
function validateEnumKeyword(
  node:
    JsonObject,

  file:
    string,

  path:
    string,

  diagnostics:
    SchemaDiagnostic[],
): void {

  if (
    node.enum === undefined
  ) {
    return;
  }

  if (
    !Array.isArray(
      node.enum,
    )
    || node.enum.length === 0
  ) {
    addDiagnostic(
      diagnostics,
      file,
      `${path}.enum`,
      "schema-enum-invalid",
      "enum must be a non-empty array.",
    );

    return;
  }

  const serialized =
    node.enum.map(
      stableStringify,
    );

  if (
    new Set(
      serialized,
    ).size !== serialized.length
  ) {
    addDiagnostic(
      diagnostics,
      file,
      `${path}.enum`,
      "schema-enum-duplicate",
      "enum contains duplicate values.",
    );
  }
}


/**
 * Catch direct const/enum contradictions.
 */
function validateConstAndEnum(
  node:
    JsonObject,

  file:
    string,

  path:
    string,

  diagnostics:
    SchemaDiagnostic[],
): void {

  if (
    node.const === undefined
    || !Array.isArray(
      node.enum,
    )
  ) {
    return;
  }

  const constant =
    stableStringify(
      node.const,
    );

  const containsConst =
    node.enum.some(
      value =>
        stableStringify(
          value,
        ) === constant,
    );

  if (
    !containsConst
  ) {
    addDiagnostic(
      diagnostics,
      file,
      path,
      "schema-const-enum-conflict",
      "const is not contained in enum.",
    );
  }
}


/**
 * Validate common bound relationships.
 */
function validateBounds(
  node:
    JsonObject,

  file:
    string,

  path:
    string,

  diagnostics:
    SchemaDiagnostic[],
): void {

  validateNonNegativeIntegerKeyword(
    node,
    "minLength",
    file,
    path,
    diagnostics,
  );

  validateNonNegativeIntegerKeyword(
    node,
    "maxLength",
    file,
    path,
    diagnostics,
  );

  validateNonNegativeIntegerKeyword(
    node,
    "minItems",
    file,
    path,
    diagnostics,
  );

  validateNonNegativeIntegerKeyword(
    node,
    "maxItems",
    file,
    path,
    diagnostics,
  );

  if (
    typeof node.minLength === "number"
    && typeof node.maxLength
      === "number"
    && node.minLength > node.maxLength
  ) {
    addDiagnostic(
      diagnostics,
      file,
      path,
      "schema-length-range-invalid",
      "minLength cannot exceed maxLength.",
    );
  }

  if (
    typeof node.minItems === "number"
    && typeof node.maxItems
      === "number"
    && node.minItems > node.maxItems
  ) {
    addDiagnostic(
      diagnostics,
      file,
      path,
      "schema-item-range-invalid",
      "minItems cannot exceed maxItems.",
    );
  }

  if (
    typeof node.minimum === "number"
    && typeof node.maximum
      === "number"
    && node.minimum > node.maximum
  ) {
    addDiagnostic(
      diagnostics,
      file,
      path,
      "schema-number-range-invalid",
      "minimum cannot exceed maximum.",
    );
  }

  if (
    node.pattern !== undefined
  ) {
    if (
      typeof node.pattern !== "string"
    ) {
      addDiagnostic(
        diagnostics,
        file,
        `${path}.pattern`,
        "schema-pattern-invalid",
        "pattern must be a string.",
      );
    } else {
      try {
        new RegExp(
          node.pattern,
        );
      } catch (
        error:
          unknown
      ) {
        addDiagnostic(
          diagnostics,
          file,
          `${path}.pattern`,
          "schema-pattern-invalid",
          describeError(
            error,
            "pattern is not a valid regular expression.",
          ),
        );
      }
    }
  }
}


/**
 * Recursively validate properties.
 */
function validateProperties(
  node:
    JsonObject,

  root:
    JsonObject,

  file:
    string,

  path:
    string,

  diagnostics:
    SchemaDiagnostic[],

  visited:
    WeakSet<
      object
    >,
): void {

  if (
    node.properties === undefined
  ) {
    return;
  }

  if (
    !isJsonObject(
      node.properties,
    )
  ) {
    addDiagnostic(
      diagnostics,
      file,
      `${path}.properties`,
      "schema-properties-invalid",
      "properties must be an object.",
    );

    return;
  }

  for (
    const [
      name,
      propertySchema,
    ]
    of Object.entries(
      node.properties,
    )
  ) {
    validateSchemaNode(
      propertySchema,
      root,
      file,
      `${path}.properties.${name}`,
      diagnostics,
      visited,
    );
  }
}


/**
 * Recursively validate $defs.
 */
function validateDefs(
  node:
    JsonObject,

  root:
    JsonObject,

  file:
    string,

  path:
    string,

  diagnostics:
    SchemaDiagnostic[],

  visited:
    WeakSet<
      object
    >,
): void {

  if (
    node.$defs === undefined
  ) {
    return;
  }

  if (
    !isJsonObject(
      node.$defs,
    )
  ) {
    addDiagnostic(
      diagnostics,
      file,
      `${path}.$defs`,
      "schema-defs-invalid",
      "$defs must be an object.",
    );

    return;
  }

  for (
    const [
      name,
      definition,
    ]
    of Object.entries(
      node.$defs,
    )
  ) {
    validateSchemaNode(
      definition,
      root,
      file,
      `${path}.$defs.${name}`,
      diagnostics,
      visited,
    );
  }
}


/**
 * Validate array items.
 */
function validateArrayItems(
  node:
    JsonObject,

  root:
    JsonObject,

  file:
    string,

  path:
    string,

  diagnostics:
    SchemaDiagnostic[],

  visited:
    WeakSet<
      object
    >,
): void {

  if (
    node.items === undefined
  ) {
    return;
  }

  validateSchemaNode(
    node.items,
    root,
    file,
    `${path}.items`,
    diagnostics,
    visited,
  );
}


/**
 * Validate schema-valued additionalProperties.
 */
function validateAdditionalProperties(
  node:
    JsonObject,

  root:
    JsonObject,

  file:
    string,

  path:
    string,

  diagnostics:
    SchemaDiagnostic[],

  visited:
    WeakSet<
      object
    >,
): void {

  if (
    node.additionalProperties
      === undefined
  ) {
    return;
  }

  if (
    typeof node.additionalProperties
      === "boolean"
  ) {
    return;
  }

  validateSchemaNode(
    node.additionalProperties,
    root,
    file,
    `${path}.additionalProperties`,
    diagnostics,
    visited,
  );
}


/**
 * Validate allOf / anyOf / oneOf.
 */
function validateCombinators(
  node:
    JsonObject,

  root:
    JsonObject,

  file:
    string,

  path:
    string,

  diagnostics:
    SchemaDiagnostic[],

  visited:
    WeakSet<
      object
    >,
): void {

  for (
    const keyword
    of [
      "allOf",
      "anyOf",
      "oneOf",
    ] as const
  ) {
    const value =
      node[
        keyword
      ];

    if (
      value === undefined
    ) {
      continue;
    }

    if (
      !Array.isArray(
        value,
      )
      || value.length === 0
    ) {
      addDiagnostic(
        diagnostics,
        file,
        `${path}.${keyword}`,
        "schema-combinator-invalid",
        `${keyword} must be a non-empty array.`,
      );

      continue;
    }

    value.forEach(
      (
        child,
        index,
      ) => {
        validateSchemaNode(
          child,
          root,
          file,
          `${path}.${keyword}[${index}]`,
          diagnostics,
          visited,
        );
      },
    );
  }
}


/**
 * Validate if / then / else / not.
 */
function validateConditionalKeywords(
  node:
    JsonObject,

  root:
    JsonObject,

  file:
    string,

  path:
    string,

  diagnostics:
    SchemaDiagnostic[],

  visited:
    WeakSet<
      object
    >,
): void {

  for (
    const keyword
    of [
      "if",
      "then",
      "else",
      "not",
    ] as const
  ) {
    const value =
      node[
        keyword
      ];

    if (
      value === undefined
    ) {
      continue;
    }

    validateSchemaNode(
      value,
      root,
      file,
      `${path}.${keyword}`,
      diagnostics,
      visited,
    );
  }

  if (
    node.then !== undefined
    && node.if === undefined
  ) {
    addDiagnostic(
      diagnostics,
      file,
      `${path}.then`,
      "schema-then-without-if",
      "then is present without if.",
    );
  }

  if (
    node.else !== undefined
    && node.if === undefined
  ) {
    addDiagnostic(
      diagnostics,
      file,
      `${path}.else`,
      "schema-else-without-if",
      "else is present without if.",
    );
  }
}


/**
 * Validate schema $id form without requiring network access.
 */
function validateSchemaId(
  value:
    string,

  file:
    string,

  diagnostics:
    SchemaDiagnostic[],
): void {

  let parsed:
    URL;

  try {
    parsed =
      new URL(
        value,
      );
  } catch {
    addDiagnostic(
      diagnostics,
      file,
      "$.$id",
      "schema-id-invalid",
      "$id must be a valid absolute URL.",
    );

    return;
  }

  if (
    parsed.protocol !== "https:"
    && parsed.protocol !== "http:"
  ) {
    addDiagnostic(
      diagnostics,
      file,
      "$.$id",
      "schema-id-invalid",
      "$id must use http or https.",
    );
  }
}


/**
 * Keyword helpers.
 */
function validateNonEmptyStringKeyword(
  node:
    JsonObject,

  keyword:
    string,

  file:
    string,

  path:
    string,

  diagnostics:
    SchemaDiagnostic[],
): void {

  const value =
    node[
      keyword
    ];

  if (
    typeof value !== "string"
    || value.trim().length === 0
  ) {
    addDiagnostic(
      diagnostics,
      file,
      `${path}.${keyword}`,
      "schema-string-keyword-invalid",
      `${keyword} must be a non-empty string.`,
    );
  }
}


function validateNonNegativeIntegerKeyword(
  node:
    JsonObject,

  keyword:
    string,

  file:
    string,

  path:
    string,

  diagnostics:
    SchemaDiagnostic[],
): void {

  const value =
    node[
      keyword
    ];

  if (
    value === undefined
  ) {
    return;
  }

  if (
    typeof value !== "number"
    || !Number.isSafeInteger(
      value,
    )
    || value < 0
  ) {
    addDiagnostic(
      diagnostics,
      file,
      `${path}.${keyword}`,
      "schema-integer-keyword-invalid",
      `${keyword} must be a non-negative integer.`,
    );
  }
}


/**
 * Diagnostic output.
 */
function addDiagnostic(
  diagnostics:
    SchemaDiagnostic[],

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
      file,
      path,
      code,
      message,
    }),
  );
}


function printSummary(
  schemas:
    readonly LoadedSchema[],

  diagnostics:
    readonly SchemaDiagnostic[],
): void {

  const loadedFiles =
    new Set(
      schemas.map(
        schema =>
          schema.file,
      ),
    );

  for (
    const file
    of EXPECTED_SCHEMA_FILES
  ) {
    const status =
      diagnostics.some(
        diagnostic =>
          diagnostic.file === file,
      )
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

  if (
    diagnostics.length === 0
  ) {
    console.log(
      `\nValidated ${schemas.length} schema files with no structural errors.`,
    );

    console.log(
      "Note: this is a repository structural validator, not a complete Draft 2020-12 meta-schema implementation.",
    );

    return;
  }

  console.error(
    `\nSchema validation failed with ${diagnostics.length} diagnostic(s):`,
  );

  for (
    const diagnostic
    of diagnostics
  ) {
    console.error(
      [
        "",
        `[${diagnostic.code}]`,
        diagnostic.file,
        diagnostic.path,
        diagnostic.message,
      ].join(
        " ",
      ),
    );
  }

  console.error(
    "\nNo schema files were modified.",
  );
}


/**
 * JSON helpers.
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


function isJsonSchemaType(
  value:
    string,
): boolean {

  return (
    JSON_SCHEMA_TYPES as readonly string[]
  ).includes(
    value,
  );

}


/**
 * Stable serialization is needed only for equality checks inside schema
 * declarations. Object keys are sorted recursively.
 */
function stableStringify(
  value:
    JsonValue,
): string {

  if (
    value === null
    || typeof value !== "object"
  ) {
    return JSON.stringify(
      value,
    );
  }

  if (
    Array.isArray(
      value,
    )
  ) {
    return `[${value
      .map(
        stableStringify,
      )
      .join(
        ",",
      )}]`;
  }

  return `{${Object
    .keys(
      value,
    )
    .sort()
.map(
  key => {
    const entry: JsonValue | undefined =
      value[key];

    if (entry === undefined) {
      throw new Error(
        `Missing JSON value for key "${key}".`,
      );
    }

    return `${JSON.stringify(
      key,
    )}:${stableStringify(
      entry,
    )}`;
  },
 )
    .join(
      ",",
    )}}`;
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
