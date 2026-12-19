/**
 * NIMMS / SAI
 * Runtime environment boundary.
 *
 * This module defines the source-owned environment contract used by
 * the application.
 *
 * Cloudflare / Wrangler generates runtime binding types separately.
 * Those generated types describe what Cloudflare provides.
 *
 * This file describes what NIMMS / SAI expects.
 *
 * Important distinction:
 *
 *   generated Worker types
 *       describe platform bindings
 *
 *   Environment
 *       describes application dependencies
 *
 *   bootstrap
 *       determines installed capabilities
 *
 *   OpenIAM / OpenRisk
 *       determine authority and permission
 *
 * The existence of a binding therefore does not grant permission to
 * use that binding.
 */


/**
 * Deployment environment.
 *
 * Values are deliberately explicit rather than inferred from hostname
 * or Worker name.
 */
export type DeploymentEnvironment =
  | "development"
  | "staging"
  | "production"
  | "test";


/**
 * Runtime mode.
 *
 * "model-free" is the default and canonical baseline.
 *
 * Installing a model adapter later changes capability availability,
 * never SAI authority.
 */
export type RuntimeMode =
  | "model-free"
  | "model-assisted";


/**
 * Generic KV contract required by the application.
 *
 * This intentionally represents only operations the application may
 * need. Cloudflare-specific overloads remain outside the SAI core.
 */
export interface KeyValueBinding {
  get(
    key: string,
  ): Promise<string | null>;

  put(
    key: string,
    value: string,
    options?: {
      readonly expiration?: number;
      readonly expirationTtl?: number;
    },
  ): Promise<void>;

  delete(
    key: string,
  ): Promise<void>;
}


/**
 * Minimal D1 result shape.
 */
export interface DatabaseResult<T = unknown> {
  readonly success: boolean;
  readonly results?: readonly T[];
  readonly meta?: Readonly<
    Record<string, unknown>
  >;
  readonly error?: string;
}


/**
 * Prepared database statement.
 */
export interface DatabaseStatement {
  bind(
    ...values: readonly unknown[]
  ): DatabaseStatement;

  first<T = unknown>(): Promise<T | null>;

  all<T = unknown>(): Promise<
    DatabaseResult<T>
  >;

  run<T = unknown>(): Promise<
    DatabaseResult<T>
  >;
}


/**
 * SQL persistence boundary.
 *
 * Only the narrow prepared-statement capability is exposed here.
 */
export interface DatabaseBinding {
  prepare(
    query: string,
  ): DatabaseStatement;
}


/**
 * Object-storage write options used by the application.
 */
export interface ObjectWriteOptions {
  readonly httpMetadata?: Readonly<
    Record<string, string>
  >;

  readonly customMetadata?: Readonly<
    Record<string, string>
  >;
}


/**
 * Object returned from evidence storage.
 *
 * The application receives the stored body and attributable metadata
 * without depending on provider-specific classes.
 */
export interface StoredObject {
  readonly key: string;
  readonly size: number;

  readonly body: ReadableStream<Uint8Array>;

  readonly customMetadata?: Readonly<
    Record<string, string>
  >;
}


/**
 * Large evidence-object storage.
 */
export interface ObjectStorageBinding {
  get(
    key: string,
  ): Promise<StoredObject | null>;

  put(
    key: string,
    value:
      | string
      | ArrayBuffer
      | ArrayBufferView
      | ReadableStream,
    options?: ObjectWriteOptions,
  ): Promise<unknown>;

  delete(
    key: string,
  ): Promise<void>;
}


/**
 * Durable Object identifier.
 */
export interface DurableObjectId {
  toString(): string;
}


/**
 * Durable Object stub.
 *
 * RPC methods may eventually be represented by more specific typed
 * contracts. The fetch boundary is sufficient for the initial
 * application environment.
 */
export interface DurableObjectStub {
  fetch(
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response>;
}


/**
 * Durable Object namespace.
 */
export interface DurableObjectNamespaceBinding {
  idFromName(
    name: string,
  ): DurableObjectId;

  get(
    id: DurableObjectId,
  ): DurableObjectStub;
}


/**
 * Queue sender.
 *
 * Queue consumers belong to the application/queue boundary rather
 * than this environment declaration.
 */
export interface QueueBinding<T = unknown> {
  send(
    message: T,
  ): Promise<void>;

  sendBatch?(
    messages: readonly {
      readonly body: T;
    }[],
  ): Promise<void>;
}


/**
 * Optional Workers AI capability.
 *
 * It is deliberately opaque here.
 *
 * Model-specific request/response contracts belong beneath
 * src/models/ and src/openloop/llm/, not in the application
 * environment.
 */
export interface AiBinding {
  run(
    model: string,
    input: unknown,
    options?: Readonly<
      Record<string, unknown>
    >,
  ): Promise<unknown>;
}


/**
 * Runtime feature switches.
 *
 * These describe whether optional integrations may be installed.
 *
 * They do not authorize operations.
 */
export interface EnvironmentFeatures {
  readonly persistence: boolean;
  readonly durableSessions: boolean;
  readonly queues: boolean;
  readonly models: boolean;
}


/**
 * Source-owned NIMMS environment contract.
 *
 * Required variables describe runtime identity.
 *
 * Storage, queues, Durable Objects, and model bindings remain optional
 * because the model-free SAI core must be able to boot without them.
 */
export interface Environment {
  /**
   * Stable service identifier.
   */
  readonly NIMMS_SERVICE_NAME: string;

  /**
   * Explicit deployment environment.
   */
  readonly NIMMS_ENVIRONMENT:
    DeploymentEnvironment;

  /**
   * Runtime architecture mode.
   *
   * Default expectation:
   *
   *   model-free
   */
  readonly NIMMS_RUNTIME_MODE:
    RuntimeMode;

  // ---------------------------------------------------------
  // Existing / transitional bindings
  // ---------------------------------------------------------

  /**
   * Existing OAuth KV binding.
   *
   * Retained while the current OAuth/MCP infrastructure is migrated
   * behind the new application boundaries.
   */
  readonly OAUTH_KV?: KeyValueBinding;


  // ---------------------------------------------------------
  // SAI persistence
  // ---------------------------------------------------------

  /**
   * Structural database:
   *
   * observations
   * relations
   * states
   * decisions
   * lineage indexes
   */
  readonly SAI_DB?: DatabaseBinding;

  /**
   * Large attributable evidence artifacts and exported snapshots.
   */
  readonly SAI_EVIDENCE?: ObjectStorageBinding;


  // ---------------------------------------------------------
  // Coordinated state
  // ---------------------------------------------------------

  /**
   * Active SAI session state.
   */
  readonly SAI_SESSION?: DurableObjectNamespaceBinding;

  /**
   * Optional coordinated append-only ledger state.
   */
  readonly SAI_LEDGER?: DurableObjectNamespaceBinding;


  // ---------------------------------------------------------
  // Asynchronous work
  // ---------------------------------------------------------

  /**
   * Background structural work.
   *
   * Queue messages must still pass through the same SAI/OpenLoop
   * boundaries when consumed.
   */
  readonly SAI_QUEUE?: QueueBinding;


  // ---------------------------------------------------------
  // Optional model bay
  // ---------------------------------------------------------

  /**
   * Optional model capability.
   *
   * Absence is valid.
   *
   * Presence grants capability only.
   * It grants no authority.
   */
  readonly AI?: AiBinding;


  // ---------------------------------------------------------
  // Optional environment configuration
  // ---------------------------------------------------------

  /**
   * Optional model adapter identifier.
   *
   * Examples:
   *
   *   null
   *   workers-ai
   *
   * This value is descriptive configuration only.
   */
  readonly NIMMS_MODEL_ADAPTER?: string;

  /**
   * Optional externally visible base URL.
   *
   * This should be declared rather than inferred from Request.url when
   * canonical service identity matters.
   */
  readonly NIMMS_PUBLIC_URL?: string;
}


/**
 * Validated environment exposed to application services.
 *
 * This converts untrusted string configuration into explicit runtime
 * values exactly once.
 */
export interface ValidatedEnvironment {
  readonly serviceName: string;
  readonly deployment:
    DeploymentEnvironment;
  readonly runtimeMode:
    RuntimeMode;

  readonly publicUrl?: string;

  readonly features:
    EnvironmentFeatures;

  readonly bindings: {
    readonly oauth?: KeyValueBinding;

    readonly database?: DatabaseBinding;
    readonly evidence?: ObjectStorageBinding;

    readonly sessions?:
      DurableObjectNamespaceBinding;

    readonly ledger?:
      DurableObjectNamespaceBinding;

    readonly queue?: QueueBinding;

    readonly ai?: AiBinding;
  };

  readonly model: {
    readonly adapter: string;
    readonly available: boolean;
    readonly required: false;
  };
}


/**
 * Validate and normalize raw Worker environment bindings.
 *
 * Environment validation answers only:
 *
 *   "What runtime capabilities are physically available?"
 *
 * It does not answer:
 *
 *   "May the current operation use them?"
 */
export function validateEnvironment(
  env: Environment,
): ValidatedEnvironment {

if (typeof env.NIMMS_SERVICE_NAME !== "string") {
  throw new EnvironmentError(
    "INVALID_SERVICE_NAME",
    "NIMMS_SERVICE_NAME must be a string.",
  );
}
  const serviceName =
    requireNonEmpty(
      env.NIMMS_SERVICE_NAME,
      "NIMMS_SERVICE_NAME",
    );

if (typeof env.NIMMS_ENVIRONMENT !== "string") {
  throw new EnvironmentError(
    "INVALID_DEPLOYMENT_ENVIRONMENT",
    "NIMMS_ENVIRONMENT must be a string.",
  );
}

if (typeof env.NIMMS_RUNTIME_MODE !== "string") {
  throw new EnvironmentError(
    "INVALID_RUNTIME_MODE",
    "NIMMS_RUNTIME_MODE must be a string.",
  );
}

  const deployment =
    validateDeploymentEnvironment(
      env.NIMMS_ENVIRONMENT,
    );

  const runtimeMode =
    validateRuntimeMode(
      env.NIMMS_RUNTIME_MODE,
    );

if (
  env.NIMMS_MODEL_ADAPTER !== undefined
  && typeof env.NIMMS_MODEL_ADAPTER !== "string"
) {
  throw new EnvironmentError(
    "INVALID_MODEL_ADAPTER",
    "NIMMS_MODEL_ADAPTER must be a string when provided.",
  );
}

  const modelAdapter =
    normalizeOptionalString(
      env.NIMMS_MODEL_ADAPTER,
    )
    ?? "null";

if (
  env.NIMMS_PUBLIC_URL !== undefined
  && typeof env.NIMMS_PUBLIC_URL !== "string"
) {
  throw new EnvironmentError(
    "INVALID_PUBLIC_URL",
    "NIMMS_PUBLIC_URL must be a string when provided.",
  );
}

  const publicUrl =
    normalizePublicUrl(
      env.NIMMS_PUBLIC_URL,
    );

  const modelAvailable =
    env.AI !== undefined
    && modelAdapter !== "null";

  validateModelConfiguration({
    runtimeMode,
    modelAdapter,
    aiAvailable:
      env.AI !== undefined,
  });

  const validated:
    ValidatedEnvironment = {
      serviceName,
      deployment,
      runtimeMode,

      ...(publicUrl !== undefined
        ? {
            publicUrl,
          }
        : {}),

      features:
        Object.freeze({
          persistence:
            env.SAI_DB !== undefined
            || env.SAI_EVIDENCE !== undefined,

          durableSessions:
            env.SAI_SESSION !== undefined
            || env.SAI_LEDGER !== undefined,

          queues:
            env.SAI_QUEUE !== undefined,

          models:
            modelAvailable,
        }),

      bindings:
        Object.freeze({
          ...(env.OAUTH_KV !== undefined
            ? {
                oauth:
                  env.OAUTH_KV,
              }
            : {}),

          ...(env.SAI_DB !== undefined
            ? {
                database:
                  env.SAI_DB,
              }
            : {}),

          ...(env.SAI_EVIDENCE !== undefined
            ? {
                evidence:
                  env.SAI_EVIDENCE,
              }
            : {}),

          ...(env.SAI_SESSION !== undefined
            ? {
                sessions:
                  env.SAI_SESSION,
              }
            : {}),

          ...(env.SAI_LEDGER !== undefined
            ? {
                ledger:
                  env.SAI_LEDGER,
              }
            : {}),

          ...(env.SAI_QUEUE !== undefined
            ? {
                queue:
                  env.SAI_QUEUE,
              }
            : {}),

          ...(env.AI !== undefined
            ? {
                ai:
                  env.AI,
              }
            : {}),
        }),

      model:
        Object.freeze({
          adapter:
            modelAdapter,

          available:
            modelAvailable,

          required:
            false as const,
        }),
    };

  return deepFreeze(validated);
}


/**
 * Validate model configuration while preserving the model-free
 * invariant.
 */
function validateModelConfiguration(
  input: {
    readonly runtimeMode:
      RuntimeMode;

    readonly modelAdapter:
      string;

    readonly aiAvailable:
      boolean;
  },
): void {
  if (
    input.runtimeMode === "model-free"
    && input.modelAdapter !== "null"
  ) {
    throw new EnvironmentError(
      "MODEL_ADAPTER_IN_MODEL_FREE_MODE",
      "Model-free runtime requires the null model adapter.",
    );
  }

  if (
    input.modelAdapter === "null"
    && input.runtimeMode === "model-assisted"
  ) {
    throw new EnvironmentError(
      "MODEL_ADAPTER_REQUIRED",
      "Model-assisted mode requires a non-null model adapter.",
    );
  }

  if (
    input.modelAdapter !== "null"
    && !input.aiAvailable
  ) {
    throw new EnvironmentError(
      "MODEL_BINDING_UNAVAILABLE",
      "A model adapter was declared without an AI binding.",
    );
  }

  /*
   * An AI binding may physically exist while the runtime remains
   * model-free.
   *
   * In that case it is intentionally unavailable to the application
   * because the selected adapter is null.
   *
   * Existence != installation != authority.
   */
}


/**
 * Validate the declared deployment environment.
 */
function validateDeploymentEnvironment(
  value: string,
): DeploymentEnvironment {
  switch (value) {
    case "development":
    case "staging":
    case "production":
    case "test":
      return value;

    default:
      throw new EnvironmentError(
        "INVALID_DEPLOYMENT_ENVIRONMENT",
        "NIMMS_ENVIRONMENT must be development, staging, production, or test.",
      );
  }
}


/**
 * Validate the declared runtime architecture.
 */
function validateRuntimeMode(
  value: string,
): RuntimeMode {
  switch (value) {
    case "model-free":
    case "model-assisted":
      return value;

    default:
      throw new EnvironmentError(
        "INVALID_RUNTIME_MODE",
        "NIMMS_RUNTIME_MODE must be model-free or model-assisted.",
      );
  }
}


/**
 * Require a non-empty configuration value.
 */
function requireNonEmpty(
  value: string,
  field: string,
): string {
  const normalized =
    value.trim();

  if (normalized.length === 0) {
    throw new EnvironmentError(
      "MISSING_ENVIRONMENT_VALUE",
      `${field} cannot be empty.`,
    );
  }

  return normalized;
}


/**
 * Normalize an optional string.
 *
 * Empty optional values are treated as absent rather than meaningful
 * configuration.
 */
function normalizeOptionalString(
  value: string | undefined,
): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  const normalized =
    value.trim();

  return normalized.length > 0
    ? normalized
    : undefined;
}


/**
 * Validate and normalize the canonical public URL.
 */
function normalizePublicUrl(
  value: string | undefined,
): string | undefined {
  const normalized =
    normalizeOptionalString(value);

  if (normalized === undefined) {
    return undefined;
  }

  let parsed: URL;

  try {
    parsed = new URL(normalized);
  } catch {
    throw new EnvironmentError(
      "INVALID_PUBLIC_URL",
      "NIMMS_PUBLIC_URL must be a valid absolute URL.",
    );
  }

  if (
    parsed.protocol !== "https:"
    && parsed.protocol !== "http:"
  ) {
    throw new EnvironmentError(
      "INVALID_PUBLIC_URL",
      "NIMMS_PUBLIC_URL must use HTTP or HTTPS.",
    );
  }

  /*
   * Remove a trailing slash to keep canonical URL composition stable.
   */
  return parsed.toString().replace(
    /\/$/,
    "",
  );
}


/**
 * EnvironmentError identifies invalid runtime composition.
 *
 * It is not:
 *
 *   - an OpenIAM denial;
 *   - an OpenRisk classification;
 *   - a failed SAI operator;
 *   - an evidence conflict;
 *   - a model evaluation result.
 *
 * Environment errors mean the runtime itself was configured
 * inconsistently.
 */
export class EnvironmentError extends Error {
  readonly code: string;

  constructor(
    code: string,
    message: string,
  ) {
    super(message);

    this.name =
      "EnvironmentError";

    this.code =
      code;
  }
}


/**
 * Recursively freeze normalized environment state.
 *
 * Bindings themselves remain provider objects, but the application's
 * view of which bindings are installed cannot silently change after
 * validation.
 */
function deepFreeze<T>(
  value: T,
): T {
  if (
    value === null
    || typeof value !== "object"
  ) {
    return value;
  }

  /*
   * Runtime bindings are host objects and should not themselves be
   * recursively frozen. Freeze only ordinary records and arrays owned
   * by this module.
   */
  const prototype =
    Object.getPrototypeOf(value);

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
      value as Record<string, unknown>,
    )
  ) {
    deepFreeze(child);
  }

  return Object.freeze(value);
}
