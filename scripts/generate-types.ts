/**
 * NIMMS / Scripts
 * Deterministic TypeScript generation from canonical JSON Schemas.
 *
 * Generates:
 *
 *   schemas/observation.schema.json
 *       -> src/generated/observation.generated.ts
 *
 *   schemas/relation.schema.json
 *       -> src/generated/relation.generated.ts
 *
 *   schemas/state.schema.json
 *       -> src/generated/state.generated.ts
 *
 *   schemas/decision.schema.json
 *       -> src/generated/decision.generated.ts
 *
 *   schemas/operation.schema.json
 *       -> src/generated/operation.generated.ts
 *
 *   schemas/regime.schema.json
 *       -> src/generated/regime.generated.ts
 *
 *   schemas/model-observation.schema.json
 *       -> src/generated/model-observation.generated.ts
 *
 * It also generates:
 *
 *   src/generated/index.ts
 *
 * The generator supports the schema vocabulary currently used by this
 * repository:
 *
 *   - local $ref values;
 *   - $defs;
 *   - object properties;
 *   - required properties;
 *   - arrays;
 *   - primitive types;
 *   - const;
 *   - enum;
 *   - oneOf / anyOf;
 *   - nullable and recursive portable values;
 *   - additionalProperties;
 *   - allOf property requirements.
 *
 * It does NOT:
 *
 *   - replace runtime validation;
 *   - establish semantic correctness;
 *   - implement every JSON Schema keyword;
 *   - fetch external schemas;
 *   - infer authority from schema membership;
 *   - modify source schemas.
 *
 * Core invariants:
 *
 *   generated type         != runtime validator
 *   schema valid           != instance true
 *   TypeScript compatible  != semantic compatibility
 *   local $ref resolved    != external reference verified
 */

import {
  mkdir,
  readFile,
  writeFile,
} from "node:fs/promises";

import {
  dirname,
  join,
  resolve,
} from "node:path";

import {
  fileURLToPath,
} from "node:url";


type JsonPrimitive =
  | null
  | boolean
  | number
  | string;


type JsonValue =
  | JsonPrimitive
  | JsonValue[]
  | JsonObject;


interface JsonObject {
  readonly [key: string]:
    JsonValue;
}


interface JsonSchema
  extends JsonObject {

  readonly $schema?:
    string;

  readonly $id?:
    string;

  readonly $ref?:
    string;

  readonly title?:
    string;

  readonly description?:
    string;

  readonly type?:
    JsonValue;

  readonly const?:
    JsonValue;

  readonly enum?:
    JsonValue;

  readonly properties?:
    JsonValue;

  readonly required?:
    JsonValue;

  readonly items?:
    JsonValue;

  readonly additionalProperties?:
    JsonValue;

  readonly $defs?:
    JsonValue;

  readonly oneOf?:
    JsonValue;

  readonly anyOf?:
    JsonValue;

  readonly allOf?:
    JsonValue;
}


interface SchemaSource {
  readonly schemaFile:
    string;

  readonly outputFile:
    string;
}


interface LoadedSchema {
  readonly source:
    SchemaSource;

  readonly schema:
    JsonSchema;

  readonly rootTypeName:
    string;
}


interface GenerationContext {
  readonly root:
    JsonSchema;

  readonly definitions:
    Readonly<
      Record<
        string,
        JsonSchema
      >
    >;

  readonly definitionNames:
    Readonly<
      Record<
        string,
        string
      >
    >;
}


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


const OUTPUT_DIRECTORY =
  join(
    REPOSITORY_ROOT,
    "src",
    "generated",
  );


const SOURCES:
  readonly SchemaSource[] =
  Object.freeze([
    {
      schemaFile:
        "observation.schema.json",

      outputFile:
        "observation.generated.ts",
    },
    {
      schemaFile:
        "relation.schema.json",

      outputFile:
        "relation.generated.ts",
    },
    {
      schemaFile:
        "state.schema.json",

      outputFile:
        "state.generated.ts",
    },
    {
      schemaFile:
        "decision.schema.json",

      outputFile:
        "decision.generated.ts",
    },
    {
      schemaFile:
        "operation.schema.json",

      outputFile:
        "operation.generated.ts",
    },
    {
      schemaFile:
        "regime.schema.json",

      outputFile:
        "regime.generated.ts",
    },
    {
      schemaFile:
        "model-observation.schema.json",

      outputFile:
        "model-observation.generated.ts",
    },
  ]);


async function main():
  Promise<void> {

  const loaded =
    await Promise.all(
      SOURCES.map(
        loadSchema,
      ),
    );

  assertUniqueSchemaIds(
    loaded,
  );

  await mkdir(
    OUTPUT_DIRECTORY,
    {
      recursive:
        true,
    },
  );

  for (
    const item
    of loaded
  ) {
    const generated =
      generateSchemaModule(
        item,
      );

    await writeGeneratedFile(
      join(
        OUTPUT_DIRECTORY,
        item.source.outputFile,
      ),
      generated,
    );
  }

  await writeGeneratedFile(
    join(
      OUTPUT_DIRECTORY,
      "index.ts",
    ),
    generateIndexModule(
      loaded,
    ),
  );

  console.log(
    [
      `Generated ${loaded.length} schema type modules.`,
      `Output: ${relativeRepositoryPath(
        OUTPUT_DIRECTORY,
      )}`,
      "No source schema files were modified.",
    ].join(
      "\n",
    ),
  );
}


async function loadSchema(
  source:
    SchemaSource,
): Promise<
  LoadedSchema
> {

  const absolutePath =
    join(
      SCHEMA_DIRECTORY,
      source.schemaFile,
    );

  let text:
    string;

  try {
    text =
      await readFile(
        absolutePath,
        "utf8",
      );
  } catch (
    error:
      unknown
  ) {
    throw new TypeGenerationError({
      code:
        "SCHEMA_READ_FAILED",

      schemaFile:
        source.schemaFile,

      path:
        "$",

      message:
        describeError(
          error,
          "Schema file could not be read.",
        ),
    });
  }

  let parsed:
    unknown;

  try {
    parsed =
      JSON.parse(
        text,
      );
  } catch (
    error:
      unknown
  ) {
    throw new TypeGenerationError({
      code:
        "SCHEMA_JSON_INVALID",

      schemaFile:
        source.schemaFile,

      path:
        "$",

      message:
        describeError(
          error,
          "Schema file does not contain valid JSON.",
        ),
    });
  }

  if (
    !isJsonObject(
      parsed,
    )
  ) {
    throw new TypeGenerationError({
      code:
        "SCHEMA_ROOT_INVALID",

      schemaFile:
        source.schemaFile,

      path:
        "$",

      message:
        "Schema root must be a JSON object.",
    });
  }

  const rootTypeName =
    typeof parsed.title === "string"
    && parsed.title.trim().length > 0
      ? toPascalCase(
          parsed.title,
        )
      : toPascalCase(
          source.schemaFile
            .replace(
              /\.schema\.json$/,
              "",
            ),
        );

  return Object.freeze({
    source,
    schema:
      parsed,
    rootTypeName,
  });
}


function assertUniqueSchemaIds(
  schemas:
    readonly LoadedSchema[],
): void {

  const ids =
    new Map<
      string,
      string
    >();

  for (
    const item
    of schemas
  ) {
    const id =
      item.schema.$id;

    if (
      typeof id !== "string"
      || id.trim().length === 0
    ) {
      throw new TypeGenerationError({
        code:
          "SCHEMA_ID_MISSING",

        schemaFile:
          item.source.schemaFile,

        path:
          "$.$id",

        message:
          "Schema must declare a non-empty $id.",
      });
    }

    const prior =
      ids.get(
        id,
      );

    if (
      prior !== undefined
    ) {
      throw new TypeGenerationError({
        code:
          "SCHEMA_ID_DUPLICATE",

        schemaFile:
          item.source.schemaFile,

        path:
          "$.$id",

        message:
          `Schema $id duplicates ${prior}: ${id}`,
      });
    }

    ids.set(
      id,
      item.source.schemaFile,
    );
  }
}


function generateSchemaModule(
  loaded:
    LoadedSchema,
): string {

  const definitions =
    readDefinitions(
      loaded.schema,
      loaded.source.schemaFile,
    );

  const definitionNames =
    Object.freeze(
      Object.fromEntries(
        Object.keys(
          definitions,
        ).map(
          key => [
            key,
            toPascalCase(
              key,
            ),
          ],
        ),
      ),
    );

  const context:
    GenerationContext = {
    root:
      loaded.schema,

    definitions,

    definitionNames,
  };

  const sections:
    string[] =
    [
      generatedHeader(
        loaded.source.schemaFile,
        loaded.schema.$id,
      ),
    ];

  for (
    const [
      key,
      definition,
    ]
    of Object.entries(
      definitions,
    )
  ) {
const definitionName = definitionNames[key];

if (definitionName === undefined) {
  throw new Error(
    `Missing generated type name for definition "${key}".`,
  );
}
    sections.push(
      generateNamedDeclaration(
        definitionName,
        definition,
        context,
      ),
    );
  }

  sections.push(
    generateNamedDeclaration(
      loaded.rootTypeName,
      loaded.schema,
      context,
    ),
  );

  sections.push(
    [
      `export const ${toConstantCase(
        loaded.rootTypeName,
      )}_SCHEMA_ID =`,
      `  ${JSON.stringify(
        loaded.schema.$id,
      )} as const;`,
    ].join(
      "\n",
    ),
  );

  return `${sections
    .filter(
      section =>
        section.trim().length > 0,
    )
    .join(
      "\n\n",
    )
    .trim()}\n`;
}


function generateNamedDeclaration(
  name:
    string,

  schema:
    JsonSchema,

  context:
    GenerationContext,
): string {

  const description =
    generateDocumentation(
      readDescription(
        schema,
      ),
    );

  const declaration =
    isObjectSchema(
      schema,
    )
      ? generateInterface(
          name,
          schema,
          context,
        )
      : [
          `export type ${name} =`,
          indentBlock(
            generateType(
              schema,
              context,
            ),
            2,
          ),
          ";",
        ].join(
          "\n",
        );

  return description.length > 0
    ? `${description}\n${declaration}`
    : declaration;
}


function generateInterface(
  name:
    string,

  schema:
    JsonSchema,

  context:
    GenerationContext,
): string {

  const properties =
    readSchemaObject(
      schema.properties,
      "properties",
    );

  const required =
    collectRequiredProperties(
      schema,
    );

  const lines:
    string[] =
    [
      `export interface ${name} {`,
    ];

  for (
    const propertyName
    of Object.keys(
      properties,
    )
  ) {
const propertySchema =
  properties[
    propertyName
  ];

if (propertySchema === undefined) {
  throw new Error(
    `Missing schema for property "${propertyName}".`,
  );
}

    const description =
      generateDocumentation(
        readDescription(
          propertySchema,
        ),

        2,
      );

    if (
      description.length > 0
    ) {
      lines.push(
        description,
      );
    }

    const optional =
      required.has(
        propertyName,
      )
        ? ""
        : "?";

    lines.push(
      `  readonly ${renderPropertyName(
        propertyName,
      )}${optional}:`,
    );

    lines.push(
      indentBlock(
        generateType(
          propertySchema,
          context,
        ),
        4,
      ),
    );

    lines[
      lines.length - 1
    ] +=
      ";";
  }

  const additional =
    schema.additionalProperties;

  if (
    isSchemaNode(
      additional,
    )
  ) {
    lines.push(
      "  readonly [key: string]:",
    );

    lines.push(
      `${indentBlock(
        generateType(
          additional,
          context,
        ),
        4,
      )};`,
    );
} else if (
  properties
  && Object.keys(
    properties,
  ).length === 0
) {
    lines.push(
      "  readonly [key: string]: unknown;",
    );
  }

  lines.push(
    "}",
  );

  return lines.join(
    "\n",
  );
}


function generateType(
  schema:
    JsonSchema
    | boolean,

  context:
    GenerationContext,
): string {

  if (
    schema === true
  ) {
    return "unknown";
  }

  if (
    schema === false
  ) {
    return "never";
  }

  if (
    typeof schema.$ref === "string"
  ) {
    return typeFromReference(
      schema.$ref,
      context,
    );
  }

  if (
    schema.const !== undefined
  ) {
    return literalType(
      schema.const,
    );
  }

  const enumValues =
    readSchemaArray(
      schema.enum,
    );

  if (
    enumValues !== undefined
  ) {
    return joinUnion(
      enumValues.map(
        literalType,
      ),
    );
  }

  const oneOf =
    readSchemaArray(
      schema.oneOf,
    );

  if (
    oneOf !== undefined
  ) {
    return joinUnion(
      oneOf.map(
        item =>
          generateType(
            requireSchemaNode(
              item,
              "oneOf",
            ),
            context,
          ),
      ),
    );
  }

  const anyOf =
    readSchemaArray(
      schema.anyOf,
    );

  if (
    anyOf !== undefined
  ) {
    return joinUnion(
      anyOf.map(
        item =>
          generateType(
            requireSchemaNode(
              item,
              "anyOf",
            ),
            context,
          ),
      ),
    );
  }

  const declaredType =
    schema.type;

  if (
    Array.isArray(
      declaredType,
    )
  ) {
    return joinUnion(
      declaredType.map(
        item => {
          if (
            typeof item !== "string"
          ) {
            throw new Error(
              "Schema type arrays must contain strings.",
            );
          }

          return typeFromPrimitive(
            item,
            schema,
            context,
          );
        },
      ),
    );
  }

  if (
    typeof declaredType === "string"
  ) {
    return typeFromPrimitive(
      declaredType,
      schema,
      context,
    );
  }

  if (
    isObjectSchema(
      schema,
    )
  ) {
    return generateInlineObject(
      schema,
      context,
    );
  }

  const allOf =
    readSchemaArray(
      schema.allOf,
    );

  if (
    allOf !== undefined
  ) {
    return allOf
      .map(
        item =>
          parenthesizeType(
            generateType(
              requireSchemaNode(
                item,
                "allOf",
              ),
              context,
            ),
          ),
      )
      .join(
        " & ",
      );
  }

  return "unknown";
}


function typeFromPrimitive(
  type:
    string,

  schema:
    JsonSchema,

  context:
    GenerationContext,
): string {

  switch (
    type
  ) {
    case "null":
      return "null";

    case "boolean":
      return "boolean";

    case "number":
    case "integer":
      return "number";

    case "string":
      return "string";

    case "array": {
      const items =
        schema.items;

      const itemType =
        isSchemaNode(
          items,
        )
          ? generateType(
              items,
              context,
            )
          : "unknown";

      return `readonly ${parenthesizeArrayItem(
        itemType,
      )}[]`;
    }

    case "object":
      return generateInlineObject(
        schema,
        context,
      );

    default:
      throw new Error(
        `Unsupported JSON Schema type: ${type}`,
      );
  }
}


function generateInlineObject(
  schema:
    JsonSchema,

  context:
    GenerationContext,
): string {

  const properties =
    readSchemaObject(
      schema.properties,
      "properties",
    );

  const required =
    collectRequiredProperties(
      schema,
    );

  const members:
    string[] =
    [];

  for (
    const propertyName
    of Object.keys(
      properties,
    )
  ) {
    const propertySchema =
      properties[
        propertyName
      ];

if (propertySchema === undefined) {
  throw new Error(
    `Missing schema for property "${propertyName}".`,
  );
}

    const optional =
      required.has(
        propertyName,
      )
        ? ""
        : "?";

    members.push(
      [
        `readonly ${renderPropertyName(
          propertyName,
        )}${optional}:`,
        generateType(
          propertySchema,
          context,
        ),
      ].join(
        " ",
      ),
    );
  }

  if (
    isSchemaNode(
      schema.additionalProperties,
    )
  ) {
    members.push(
      [
        "readonly [key: string]:",
        generateType(
          schema.additionalProperties,
          context,
        ),
      ].join(
        " ",
      ),
    );
  }

  if (
    members.length === 0
  ) {
    return schema.additionalProperties
      === false
        ? "Record<string, never>"
        : "Readonly<Record<string, unknown>>";
  }

  return [
    "{",
    ...members.map(
      member =>
        `  ${member};`,
    ),
    "}",
  ].join(
    "\n",
  );
}


function collectRequiredProperties(
  schema:
    JsonSchema,
): ReadonlySet<string> {

  const values =
    new Set<string>();

  addRequiredValues(
    values,
    schema.required,
  );

  const allOf =
    readSchemaArray(
      schema.allOf,
    );

  if (
    allOf !== undefined
  ) {
    for (
      const child
      of allOf
    ) {
      if (
        !isJsonObject(
          child,
        )
      ) {
        continue;
      }

      /*
       * Only unconditional required declarations are collected.
       *
       * Requirements inside if/then/else remain represented conservatively
       * by optional TypeScript fields because the generated declaration
       * cannot encode every conditional object relationship without
       * changing the schema's public type into a large discriminated union.
       */
      if (
        child.if === undefined
      ) {
        addRequiredValues(
          values,
          child.required,
        );
      }
    }
  }

  return values;
}


function addRequiredValues(
  target:
    Set<string>,

  value:
    JsonValue
    | undefined,
): void {

  if (
    !Array.isArray(
      value,
    )
  ) {
    return;
  }

  for (
    const item
    of value
  ) {
    if (
      typeof item === "string"
    ) {
      target.add(
        item,
      );
    }
  }
}


function typeFromReference(
  reference:
    string,

  context:
    GenerationContext,
): string {

  if (
    reference === "#"
  ) {
    return "unknown";
  }

  const prefix =
    "#/$defs/";

  if (
    !reference.startsWith(
      prefix,
    )
  ) {
    throw new Error(
      `External or unsupported $ref: ${reference}`,
    );
  }

  const key =
    decodeJsonPointerSegment(
      reference.slice(
        prefix.length,
      ),
    );

  const typeName =
    context.definitionNames[
      key
    ];

  if (
    typeName === undefined
  ) {
    throw new Error(
      `Unresolved local $ref: ${reference}`,
    );
  }

  return typeName;
}


function readDefinitions(
  schema:
    JsonSchema,

  schemaFile:
    string,
): Readonly<
  Record<
    string,
    JsonSchema
  >
> {

  if (
    schema.$defs === undefined
  ) {
    return Object.freeze({});
  }

  if (
    !isJsonObject(
      schema.$defs,
    )
  ) {
    throw new TypeGenerationError({
      code:
        "SCHEMA_DEFINITIONS_INVALID",

      schemaFile,

      path:
        "$.$defs",

      message:
        "$defs must be an object.",
    });
  }

  const definitions:
    Record<
      string,
      JsonSchema
    > =
    {};

  for (
    const [
      key,
      value,
    ]
    of Object.entries(
      schema.$defs,
    )
  ) {
    if (
      !isJsonObject(
        value,
      )
    ) {
      throw new TypeGenerationError({
        code:
          "SCHEMA_DEFINITION_INVALID",

        schemaFile,

        path:
          `$.$defs.${key}`,

        message:
          "Schema definition must be an object.",
      });
    }

    definitions[
      key
    ] =
      value;
  }

  return Object.freeze(
    definitions,
  );
}


function readSchemaObject(
  value:
    JsonValue
    | undefined,

  keyword:
    string,
): Readonly<
  Record<
    string,
    JsonSchema
  >
> {

  if (
    value === undefined
  ) {
    return Object.freeze({});
  }

  if (
    !isJsonObject(
      value,
    )
  ) {
    throw new Error(
      `${keyword} must be an object.`,
    );
  }

  const result:
    Record<
      string,
      JsonSchema
    > =
    {};

  for (
    const [
      key,
      child,
    ]
    of Object.entries(
      value,
    )
  ) {
    if (
      !isJsonObject(
        child,
      )
    ) {
      throw new Error(
        `${keyword}.${key} must be a schema object.`,
      );
    }

    result[
      key
    ] =
      child;
  }

  return Object.freeze(
    result,
  );
}


function readSchemaArray(
  value:
    JsonValue
    | undefined,
): readonly JsonValue[]
  | undefined {

  return Array.isArray(
    value,
  )
    ? value
    : undefined;
}


function requireSchemaNode(
  value:
    JsonValue,

  keyword:
    string,
): JsonSchema
  | boolean {

  if (
    typeof value === "boolean"
  ) {
    return value;
  }

  if (
    !isJsonObject(
      value,
    )
  ) {
    throw new Error(
      `${keyword} members must be schema objects or booleans.`,
    );
  }

  return value;
}


function isSchemaNode(
  value:
    JsonValue
    | undefined,
): value is JsonSchema
  | boolean {

  return (
    typeof value === "boolean"
    || isJsonObject(
      value,
    )
  );
}


function isObjectSchema(
  schema:
    JsonSchema,
): boolean {

  return (
    schema.type === "object"
    || isJsonObject(
      schema.properties,
    )
  );
}


function literalType(
  value:
    JsonValue,
): string {

  if (
    value === null
    || typeof value === "string"
    || typeof value === "number"
    || typeof value === "boolean"
  ) {
    return JSON.stringify(
      value,
    );
  }

  /*
   * Object and array constants are valid JSON Schema, but the canonical
   * schemas currently use scalar constants. Preserve structural safety
   * without pretending to create exact deeply readonly constant types.
   */
  return "unknown";
}


function joinUnion(
  values:
    readonly string[],
): string {

  const unique =
    [
      ...new Set(
        values,
      ),
    ];

  if (
    unique.length === 0
  ) {
    return "never";
  }

if (
  unique.length === 1
) {
  const onlyType = unique[0];

  if (onlyType === undefined) {
    throw new Error(
      "Expected one type, but none was available.",
    );
  }

  return onlyType;
}

  return unique
    .map(
      parenthesizeType,
    )
    .join(
      "\n| ",
    );
}


function parenthesizeType(
  value:
    string,
): string {

  return (
    value.includes(
      "\n",
    )
    || value.includes(
      " | ",
    )
    || value.includes(
      " & ",
    )
  )
    ? `(${value})`
    : value;
}


function parenthesizeArrayItem(
  value:
    string,
): string {

  return value.includes(
    "\n",
  )
  || value.includes(
    "|",
  )
  || value.includes(
    "&",
  )
    ? `(${value})`
    : value;
}


function generateIndexModule(
  schemas:
    readonly LoadedSchema[],
): string {

  const exports =
    schemas.map(
      item => {
        const moduleName =
          item.source.outputFile
            .replace(
              /\.ts$/,
              "",
            );

        return `export * from "./${moduleName}";`;
      },
    );

  return [
    "/**",
    " * NIMMS / Generated Types",
    " * Public generated-schema type boundary.",
    " *",
    " * This file is generated by scripts/generate-types.ts.",
    " * Do not edit it manually.",
    " */",
    "",
    ...exports,
    "",
  ].join(
    "\n",
  );
}


function generatedHeader(
  schemaFile:
    string,

  schemaId:
    JsonValue
    | undefined,
): string {

  return [
    "/**",
    " * NIMMS / Generated Types",
    ` * Source: schemas/${schemaFile}`,
    ` * Schema ID: ${typeof schemaId === "string"
      ? schemaId
      : "unknown"}`,
    " *",
    " * This file is generated by scripts/generate-types.ts.",
    " * Do not edit it manually.",
    " *",
    " * Generated TypeScript establishes compile-time structure only.",
    " * Runtime data must still be validated against the canonical schema",
    " * or an equivalent canonical runtime validator.",
    " */",
  ].join(
    "\n",
  );
}


function generateDocumentation(
  description:
    string
    | undefined,

  indentation:
    number = 0,
): string {

  if (
    description === undefined
  ) {
    return "";
  }

  const prefix =
    " ".repeat(
      indentation,
    );

  const lines =
    wrapText(
      description,
      Math.max(
        40,
        78 - indentation,
      ),
    );

  return [
    `${prefix}/**`,
    ...lines.map(
      line =>
        `${prefix} * ${line}`,
    ),
    `${prefix} */`,
  ].join(
    "\n",
  );
}


function readDescription(
  schema:
    JsonSchema,
): string
  | undefined {

  return typeof schema.description
    === "string"
    && schema.description.trim().length > 0
      ? schema.description.trim()
      : undefined;
}


function wrapText(
  value:
    string,

  width:
    number,
): readonly string[] {

  const words =
    value
      .replace(
        /\s+/g,
        " ",
      )
      .trim()
      .split(
        " ",
      );

  const lines:
    string[] =
    [];

  let current =
    "";

  for (
    const word
    of words
  ) {
    const candidate =
      current.length === 0
        ? word
        : `${current} ${word}`;

    if (
      candidate.length > width
      && current.length > 0
    ) {
      lines.push(
        current,
      );

      current =
        word;
    } else {
      current =
        candidate;
    }
  }

  if (
    current.length > 0
  ) {
    lines.push(
      current,
    );
  }

  return lines;
}


function renderPropertyName(
  value:
    string,
): string {

  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(
    value,
  )
    ? value
    : JSON.stringify(
        value,
      );
}


function toPascalCase(
  value:
    string,
): string {

  const words =
    value
      .replace(
        /([a-z0-9])([A-Z])/g,
        "$1 $2",
      )
      .split(
        /[^A-Za-z0-9]+/,
      )
      .filter(
        Boolean,
      );

  const result =
    words
      .map(
        word =>
          `${word
            .charAt(
              0,
            )
            .toUpperCase()}${word
              .slice(
                1,
              )}`,
      )
      .join(
        "",
      );

  if (
    result.length === 0
  ) {
    return "GeneratedSchema";
  }

  return /^[0-9]/.test(
    result,
  )
    ? `Schema${result}`
    : result;
}


function toConstantCase(
  value:
    string,
): string {

  return value
    .replace(
      /([a-z0-9])([A-Z])/g,
      "$1_$2",
    )
    .replace(
      /[^A-Za-z0-9]+/g,
      "_",
    )
    .replace(
      /^_+|_+$/g,
      "",
    )
    .toUpperCase();
}


function indentBlock(
  value:
    string,

  amount:
    number,
): string {

  const indentation =
    " ".repeat(
      amount,
    );

  return value
    .split(
      "\n",
    )
    .map(
      line =>
        `${indentation}${line}`,
    )
    .join(
      "\n",
    );
}


function decodeJsonPointerSegment(
  value:
    string,
): string {

  return value
    .replace(
      /~1/g,
      "/",
    )
    .replace(
      /~0/g,
      "~",
    );
}


async function writeGeneratedFile(
  path:
    string,

  content:
    string,
): Promise<void> {

  let existing:
    string
    | undefined;

  try {
    existing =
      await readFile(
        path,
        "utf8",
      );
  } catch {
    existing =
      undefined;
  }

  if (
    existing === content
  ) {
    console.log(
      `UNCHANGED ${relativeRepositoryPath(
        path,
      )}`,
    );

    return;
  }

  await writeFile(
    path,
    content,
    "utf8",
  );

  console.log(
    `GENERATED ${relativeRepositoryPath(
      path,
    )}`,
  );
}


function relativeRepositoryPath(
  path:
    string,
): string {

  return path
    .slice(
      REPOSITORY_ROOT.length,
    )
    .replace(
      /^[/\\]+/,
      "",
    )
    .replace(
      /\\/g,
      "/",
    );
}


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


export type TypeGenerationErrorCode =
  | "SCHEMA_READ_FAILED"
  | "SCHEMA_JSON_INVALID"
  | "SCHEMA_ROOT_INVALID"
  | "SCHEMA_ID_MISSING"
  | "SCHEMA_ID_DUPLICATE"
  | "SCHEMA_DEFINITIONS_INVALID"
  | "SCHEMA_DEFINITION_INVALID";


export interface TypeGenerationErrorOptions {
  readonly code:
    TypeGenerationErrorCode;

  readonly schemaFile:
    string;

  readonly path:
    string;

  readonly message:
    string;

  readonly cause?:
    unknown;
}


export class TypeGenerationError
  extends Error {

  readonly code:
    TypeGenerationErrorCode;

  readonly schemaFile:
    string;

  readonly path:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      TypeGenerationErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "TypeGenerationError";

    this.code =
      options.code;

    this.schemaFile =
      options.schemaFile;

    this.path =
      options.path;

    if (
      options.cause !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


try {
  await main();
} catch (
  error:
    unknown
) {
  console.error(
    "Type generation failed.",
  );

  if (
    error instanceof TypeGenerationError
  ) {
    console.error(
      [
        `[${error.code}]`,
        error.schemaFile,
        error.path,
        error.message,
      ].join(
        " ",
      ),
    );
  } else {
    console.error(
      error instanceof Error
        ? error.stack
          ?? error.message
        : String(
            error,
          ),
    );
  }

  process.exitCode =
    1;
}
