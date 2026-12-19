/**
 * NIMMS / Tools
 * Canonical null tool.
 *
 * The Null Tool is a valid Tool implementation that performs no external
 * operation and produces an explicit no-op result.
 *
 * It is useful for:
 *
 *   - deterministic tests;
 *   - dry composition;
 *   - dependency defaults;
 *   - explicit no-op execution;
 *   - pipeline validation;
 *   - boundary testing.
 *
 * It does NOT:
 *
 *   - stand in for a missing capability silently;
 *   - imply that the requested operation occurred;
 *   - perform persistence;
 *   - perform filesystem access;
 *   - perform network access;
 *   - communicate externally;
 *   - schedule work;
 *   - mutate externally observable state;
 *   - authorize another tool;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   null tool available    != requested capability available
 *   null tool executed     != requested action performed
 *   successful invocation  != external effect
 *   input returned         != input interpreted
 *   no side effect         != authorization granted
 *   deterministic          != semantically useful
 */

import type {
  Tool,
  ToolDefinition,
  ToolExecutionContext,
  ToolValue,
} from "./tool";

import {
  createTool,
  createToolDefinition,
} from "./tool";


/**
 * Stable Null Tool identity and callable name.
 */
export const NULL_TOOL_ID =
  "nimms.tool.null" as const;


export const NULL_TOOL_NAME =
  "null" as const;


export const NULL_TOOL_VERSION =
  "1.0.0" as const;


/**
 * Structural output discriminator.
 */
export const NULL_TOOL_RESULT_TYPE =
  "nimms-null-tool-result" as const;


/**
 * Canonical Null Tool output.
 *
 * The original portable input is echoed for inspectability. No semantic
 * interpretation of that input is performed.
 */
export interface NullToolOutput {
  readonly [key: string]: ToolValue;

  readonly type:
    typeof NULL_TOOL_RESULT_TYPE;

  readonly performed:
    false;

  readonly reason:
    string;

  readonly input:
    ToolValue;

  readonly unknowns:
    readonly string[];
}


/**
 * Null Tool construction options.
 */
export interface CreateNullToolOptions {
  /**
   * Human-readable explanation returned by execution.
   */
  readonly reason?:
    string;

  /**
   * Additional explicit unknowns exposed by the no-op result.
   */
  readonly unknowns?:
    readonly string[];
}


/**
 * Canonical Null Tool definition.
 *
 * The input schema intentionally accepts any portable JSON value.
 * Output remains structurally explicit so downstream code can
 * distinguish a no-op from an external action result.
 */
export const NULL_TOOL_DEFINITION:
  ToolDefinition =
  createToolDefinition({
    id:
      NULL_TOOL_ID,

    name:
      NULL_TOOL_NAME,

    title:
      "Null Tool",

    description:
      "Performs no external operation and returns an explicit no-op result.",

    version:
      NULL_TOOL_VERSION,

    capabilities: [
      "compute",
    ],

    inputSchema: {
      description:
        "Any portable tool input.",
    },

    outputSchema: {
      type:
        "object",

      required: [
        "type",
        "performed",
        "reason",
        "input",
        "unknowns",
      ],

      properties: {
        type: {
          const:
            NULL_TOOL_RESULT_TYPE,
        },

        performed: {
          const:
            false,
        },

        reason: {
          type:
            "string",
        },

        input: {},

        unknowns: {
          type:
            "array",

          items: {
            type:
              "string",
          },
        },
      },

      additionalProperties:
        false,
    },

    characteristics: {
      deterministic:
        true,

      idempotent:
        true,

      retryable:
        true,

      streaming:
        false,

      sideEffects: [
        {
          kind:
            "none",

          description:
            "The Null Tool performs no externally observable mutation.",

          mutating:
            false,

          unknowns:
            [],
        },
      ],
    },

    tags: [
      "null",
      "noop",
      "testing",
    ],

    unknowns: [],
  });


/**
 * Shared default Null Tool.
 */
export const NULL_TOOL:
  Tool =
  createNullTool();


/**
 * Create a Null Tool.
 *
 * Every created instance uses the same stable definition identity. The
 * optional reason and unknowns customize only the explicit no-op output.
 */
export function createNullTool(
  options:
    CreateNullToolOptions = {},
): Tool {
  validateOptions(
    options,
  );

  const reason =
    options.reason
    ?? "No external operation was performed.";

  const unknowns =
    frozenStrings(
      options.unknowns
      ?? [
        "Null Tool execution does not establish that any requested external action occurred.",
      ],
    );

  return createTool(
    NULL_TOOL_DEFINITION,

    (
      input:
        ToolValue,

      _context:
        ToolExecutionContext,
    ): ToolValue => {
      const output:
        NullToolOutput = {
        type:
          NULL_TOOL_RESULT_TYPE,

        performed:
          false,

        reason,

        input:
          cloneToolValue(
            input,
          ),

        unknowns,
      };

      assertNullToolOutput(
        output,
      );

      return deepFreeze(
        output,
      ) as ToolValue;
    },
  );
}


/**
 * Return whether a tool is the canonical Null Tool.
 *
 * Identity is checked by both stable ID and callable name.
 */
export function isNullTool(
  value:
    Tool,
): boolean {
  return (
    value.definition.id
      === NULL_TOOL_ID
    && value.definition.name
      === NULL_TOOL_NAME
  );
}


/**
 * Validate one Null Tool output.
 */
export function assertNullToolOutput(
  value:
    unknown,
): asserts value is NullToolOutput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw nullToolError(
      "INVALID_NULL_TOOL_OUTPUT",
      "Null Tool output must be an ordinary object.",
    );
  }

  if (
    value.type
    !== NULL_TOOL_RESULT_TYPE
  ) {
    throw nullToolError(
      "INVALID_NULL_TOOL_RESULT_TYPE",
      "Null Tool output has an invalid type discriminator.",
    );
  }

  if (
    value.performed !== false
  ) {
    throw nullToolError(
      "INVALID_NULL_TOOL_PERFORMED_STATE",
      "Null Tool output must explicitly report performed as false.",
    );
  }

  validateRequiredString(
    value.reason,
    "nullToolOutput.reason",
  );

  if (
    !isPortableValue(
      value.input,
    )
  ) {
    throw nullToolError(
      "INVALID_NULL_TOOL_INPUT",
      "Null Tool output input must remain portable.",
    );
  }

  validateStringCollection(
    value.unknowns,
    "nullToolOutput.unknowns",
  );
}


/**
 * Non-throwing output guard.
 */
export function isNullToolOutput(
  value:
    unknown,
): value is NullToolOutput {
  try {
    assertNullToolOutput(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Error vocabulary.
 */
export type NullToolErrorCode =
  | "INVALID_NULL_TOOL_OPTIONS"
  | "INVALID_NULL_TOOL_OUTPUT"
  | "INVALID_NULL_TOOL_RESULT_TYPE"
  | "INVALID_NULL_TOOL_PERFORMED_STATE"
  | "INVALID_NULL_TOOL_INPUT"
  | "INVALID_NULL_TOOL_FIELD"
  | "DUPLICATE_NULL_TOOL_VALUE";


/**
 * Canonical Null Tool structural failure.
 */
export class NullToolError
  extends Error {

  readonly code:
    NullToolErrorCode;

  constructor(
    code:
      NullToolErrorCode,

    message:
      string,
  ) {
    super(
      message,
    );

    this.name =
      "NullToolError";

    this.code =
      code;
  }
}


function nullToolError(
  code:
    NullToolErrorCode,

  message:
    string,
): NullToolError {
  return new NullToolError(
    code,
    message,
  );
}


/**
 * Construction validation.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateNullToolOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw nullToolError(
      "INVALID_NULL_TOOL_OPTIONS",
      "Null Tool options must be an ordinary object.",
    );
  }

  if (
    value.reason !== undefined
  ) {
    validateRequiredString(
      value.reason,
      "nullTool.reason",
    );
  }

  if (
    value.unknowns !== undefined
  ) {
    validateStringCollection(
      value.unknowns,
      "nullTool.unknowns",
    );
  }
}


/**
 * Portable-value handling.
 *
 * This mirrors the canonical ToolValue boundary without giving the Null
 * Tool any interpretation of the value.
 */
function isPortableValue(
  value:
    unknown,
): value is ToolValue {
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


function cloneToolValue(
  value:
    ToolValue,
): ToolValue {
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
        cloneToolValue,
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
          cloneToolValue(
            item,
          ),
        ],
      ),
    ),
  );
}


/**
 * Shared structural helpers.
 */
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
    throw nullToolError(
      "INVALID_NULL_TOOL_FIELD",
      `${path} must be an array.`,
    );
  }

  const seen =
    new Set<string>();

  for (
    const item
    of value
  ) {
    validateRequiredString(
      item,
      path,
    );

    if (
      seen.has(
        item,
      )
    ) {
      throw nullToolError(
        "DUPLICATE_NULL_TOOL_VALUE",
        `${path} contains duplicate values.`,
      );
    }

    seen.add(
      item,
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
    throw nullToolError(
      "INVALID_NULL_TOOL_FIELD",
      `${path} cannot be empty.`,
    );
  }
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
