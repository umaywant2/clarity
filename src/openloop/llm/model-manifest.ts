/**
 * NIMMS / OpenLoop LLM
 * Canonical model manifest.
 *
 * An LLMModelManifest is an independently versioned, attributable
 * declaration describing one language model and its operating
 * capabilities.
 *
 * It preserves:
 *
 *   - stable manifest and model identity;
 *   - provider and model-version identity;
 *   - lifecycle and availability declarations;
 *   - declared modalities and capabilities;
 *   - context and output limits;
 *   - architecture and deployment metadata;
 *   - training, knowledge, and release declarations;
 *   - licenses, terms, and governing references;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - attribution, validity, and supersession lineage.
 *
 * It does NOT:
 *
 *   - prove that a capability exists;
 *   - test model behavior;
 *   - measure model quality;
 *   - establish factual correctness;
 *   - establish safety;
 *   - establish consciousness or intent;
 *   - authorize use;
 *   - execute inference;
 *   - execute tool calls;
 *   - convert a provider claim into verified evidence;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   manifest             != model
 *   declaration          != observation
 *   capability declared  != capability verified
 *   model version        != manifest version
 *   available            != appropriate
 *   context limit        != usable context
 *   knowledge cutoff     != complete knowledge
 *   benchmark reference  != benchmark verification
 *   license declared     != legal permission established
 *   provider identified  != provider trusted
 *   evidence attached    != evidence true
 *   superseded           != erased
 */

import type {
  LLMBackend,
  LLMModel,
  LLMModelCapabilities,
  LLMModelId,
  LLMModelStatus,
  LLMModality,
} from "./adapter";

import {
  isLLMBackend,
  isLLMModelStatus,
  isLLMModality,
} from "./adapter";


/**
 * Structural discriminator.
 */
export const LLM_MODEL_MANIFEST_TYPE =
  "openloop-llm-model-manifest" as const;


/**
 * Stable manifest identity.
 */
export type LLMModelManifestId =
  string;


/**
 * Manifest lifecycle.
 */
export const LLM_MODEL_MANIFEST_STATUSES =
  Object.freeze([
    "draft",
    "active",
    "expired",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type LLMModelManifestStatus =
  typeof LLM_MODEL_MANIFEST_STATUSES[number];


/**
 * Manifest provenance classes.
 */
export const LLM_MODEL_MANIFEST_SOURCE_KINDS =
  Object.freeze([
    "provider",
    "operator",
    "repository",
    "registry",
    "documentation",
    "observation",
    "external",
    "unknown",
  ] as const);


export type LLMModelManifestSourceKind =
  typeof LLM_MODEL_MANIFEST_SOURCE_KINDS[number];


/**
 * Deployment classes.
 */
export const LLM_MODEL_DEPLOYMENT_KINDS =
  Object.freeze([
    "hosted",
    "managed",
    "self-hosted",
    "local",
    "embedded",
    "hybrid",
    "external",
    "unknown",
  ] as const);


export type LLMModelDeploymentKind =
  typeof LLM_MODEL_DEPLOYMENT_KINDS[number];


/**
 * Model architecture families.
 *
 * These are descriptive categories. They do not establish internal
 * implementation details that have not been disclosed.
 */
export const LLM_MODEL_ARCHITECTURE_KINDS =
  Object.freeze([
    "decoder-only",
    "encoder-decoder",
    "encoder-only",
    "mixture-of-experts",
    "multimodal",
    "retrieval-augmented",
    "hybrid",
    "proprietary",
    "external",
    "unknown",
  ] as const);


export type LLMModelArchitectureKind =
  typeof LLM_MODEL_ARCHITECTURE_KINDS[number];


/**
 * Weight-availability declarations.
 */
export const LLM_MODEL_WEIGHT_ACCESS =
  Object.freeze([
    "open",
    "restricted",
    "provider-only",
    "unavailable",
    "unknown",
  ] as const);


export type LLMModelWeightAccess =
  typeof LLM_MODEL_WEIGHT_ACCESS[number];


/**
 * Model identity retained by the manifest.
 */
export interface LLMManifestModelIdentity {
  readonly id:
    LLMModelId;

  readonly name:
    string;

  readonly provider:
    string;

  /**
   * Provider/model release identity.
   *
   * This is distinct from manifestVersion.
   */
  readonly version?:
    string;

  readonly family?:
    string;

  readonly aliases:
    readonly string[];

  readonly reference?:
    string;
}


/**
 * Manifest-declared model limits.
 *
 * Limits absent from the source remain absent rather than being inferred.
 */
export interface LLMManifestLimits {
  readonly maximumContextTokens?:
    number;

  readonly maximumInputTokens?:
    number;

  readonly maximumOutputTokens?:
    number;

  readonly maximumToolDefinitions?:
    number;

  readonly maximumParallelToolCalls?:
    number;

  readonly maximumImages?:
    number;

  readonly maximumDocumentBytes?:
    number;
}


/**
 * Architecture declaration.
 */
export interface LLMManifestArchitecture {
  readonly kind:
    LLMModelArchitectureKind;

  readonly name?:
    string;

  readonly parameterCount?:
    number;

  readonly activeParameterCount?:
    number;

  readonly contextMechanism?:
    string;

  readonly tokenizer?:
    string;

  readonly weightAccess:
    LLMModelWeightAccess;

  readonly reference?:
    string;
}


/**
 * Deployment declaration.
 */
export interface LLMManifestDeployment {
  readonly kind:
    LLMModelDeploymentKind;

  readonly backend:
    LLMBackend;

  readonly providerId?:
    string;

  readonly region?:
    string;

  readonly endpointReference?:
    string;

  readonly dataResidency?:
    string;

  readonly limitations:
    readonly string[];
}


/**
 * Training and knowledge declarations.
 *
 * Dates are retained only when explicitly supplied. They do not imply
 * knowledge completeness or absence after the declared cutoff.
 */
export interface LLMManifestTraining {
  readonly knowledgeCutoff?:
    string;

  readonly trainingCompletedAt?:
    string;

  readonly releasedAt?:
    string;

  readonly trainingDescription?:
    string;

  readonly dataReferences:
    readonly string[];

  readonly excludedDataReferences:
    readonly string[];

  readonly limitations:
    readonly string[];
}


/**
 * Legal or governing reference.
 *
 * Recording a reference does not determine legal applicability.
 */
export interface LLMManifestGoverningReference {
  readonly id:
    string;

  readonly kind:
    "license"
    | "terms"
    | "policy"
    | "model-card"
    | "system-card"
    | "documentation"
    | "standard"
    | "external"
    | "unknown";

  readonly name:
    string;

  readonly version?:
    string;

  readonly reference?:
    string;

  readonly applicability:
    "declared"
    | "applicable"
    | "not-applicable"
    | "pending"
    | "unknown";

  readonly evidenceIds:
    readonly string[];
}


/**
 * Benchmark or evaluation reference.
 *
 * The manifest records the claim/reference without asserting independent
 * reproduction.
 */
export interface LLMManifestEvaluationReference {
  readonly id:
    string;

  readonly name:
    string;

  readonly version?:
    string;

  readonly metric?:
    string;

  readonly value?:
    number;

  readonly unit?:
    string;

  readonly conditions?:
    string;

  readonly reference?:
    string;

  readonly independentlyVerified:
    boolean;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Manifest source.
 */
export interface LLMModelManifestSource {
  readonly id:
    string;

  readonly kind:
    LLMModelManifestSourceKind;

  readonly providerId?:
    string;

  readonly reference?:
    string;

  readonly retrievedAt?:
    string;
}


/**
 * Manifest attribution.
 */
export interface LLMModelManifestAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;

  readonly providerId?:
    string;
}


/**
 * Canonical immutable model manifest.
 */
export interface LLMModelManifest {
  readonly id:
    LLMModelManifestId;

  readonly type:
    typeof LLM_MODEL_MANIFEST_TYPE;

  readonly status:
    LLMModelManifestStatus;

  /**
   * Version of this manifest structure/content.
   *
   * This is not the model version.
   */
  readonly manifestVersion:
    string;

  readonly model:
    LLMManifestModelIdentity;

  readonly modelStatus:
    LLMModelStatus;

  readonly capabilities:
    LLMModelCapabilities;

  readonly limits:
    LLMManifestLimits;

  readonly architecture:
    LLMManifestArchitecture;

  readonly deployments:
    readonly LLMManifestDeployment[];

  readonly training:
    LLMManifestTraining;

  readonly governingReferences:
    readonly LLMManifestGoverningReference[];

  readonly evaluationReferences:
    readonly LLMManifestEvaluationReference[];

  readonly sources:
    readonly LLMModelManifestSource[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptions:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly labels:
    readonly string[];

  readonly attribution:
    LLMModelManifestAttribution;

  readonly createdAt:
    string;

  readonly validFrom:
    string;

  readonly validUntil?:
    string;

  readonly supersedes:
    readonly LLMModelManifestId[];

  readonly supersededBy:
    readonly LLMModelManifestId[];
}


/**
 * Input accepted by createLLMModelManifest().
 */
export interface CreateLLMModelManifestInput {
  readonly id:
    LLMModelManifestId;

  readonly status?:
    LLMModelManifestStatus;

  readonly manifestVersion:
    string;

  readonly model:
    LLMManifestModelIdentity;

  readonly modelStatus:
    LLMModelStatus;

  readonly capabilities:
    LLMModelCapabilities;

  readonly limits?:
    LLMManifestLimits;

  readonly architecture:
    LLMManifestArchitecture;

  readonly deployments?:
    readonly LLMManifestDeployment[];

  readonly training?:
    Partial<
      LLMManifestTraining
    >;

  readonly governingReferences?:
    readonly LLMManifestGoverningReference[];

  readonly evaluationReferences?:
    readonly LLMManifestEvaluationReference[];

  readonly sources:
    readonly LLMModelManifestSource[];

  readonly evidenceIds?:
    readonly string[];

  readonly assumptions?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly labels?:
    readonly string[];

  readonly attribution:
    LLMModelManifestAttribution;

  readonly createdAt:
    string;

  readonly validFrom:
    string;

  readonly validUntil?:
    string;

  readonly supersedes?:
    readonly LLMModelManifestId[];

  readonly supersededBy?:
    readonly LLMModelManifestId[];
}


/**
 * Create one canonical immutable model manifest.
 */
export function createLLMModelManifest(
  input:
    CreateLLMModelManifestInput,
): LLMModelManifest {
  validateCreateInput(
    input,
  );

  const manifest:
    LLMModelManifest = {
      id:
        input.id,

      type:
        LLM_MODEL_MANIFEST_TYPE,

      status:
        input.status
        ?? "active",

      manifestVersion:
        input.manifestVersion,

      model:
        freezeModelIdentity(
          input.model,
        ),

      modelStatus:
        input.modelStatus,

      capabilities:
        freezeCapabilities(
          input.capabilities,
        ),

      limits:
        freezeLimits(
          input.limits
          ?? {},
        ),

      architecture:
        freezeArchitecture(
          input.architecture,
        ),

      deployments:
        Object.freeze(
          (
            input.deployments
            ?? []
          ).map(
            freezeDeployment,
          ),
        ),

      training:
        freezeTraining(
          input.training
          ?? {},
        ),

      governingReferences:
        Object.freeze(
          (
            input.governingReferences
            ?? []
          ).map(
            freezeGoverningReference,
          ),
        ),

      evaluationReferences:
        Object.freeze(
          (
            input.evaluationReferences
            ?? []
          ).map(
            freezeEvaluationReference,
          ),
        ),

      sources:
        Object.freeze(
          input.sources.map(
            freezeSource,
          ),
        ),

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...(
            input.governingReferences
            ?? []
          ).flatMap(
            reference =>
              reference.evidenceIds,
          ),

          ...(
            input.evaluationReferences
            ?? []
          ).flatMap(
            evaluation =>
              evaluation.evidenceIds,
          ),
        ]),

      assumptions:
        frozenStrings(
          input.assumptions
          ?? [],
        ),

      unknowns:
        frozenStrings(
          input.unknowns
          ?? [],
        ),

      conflicts:
        frozenStrings(
          input.conflicts
          ?? [],
        ),

      labels:
        frozenStrings(
          input.labels
          ?? [],
        ),

      attribution:
        freezeAttribution(
          input.attribution,
        ),

      createdAt:
        input.createdAt,

      validFrom:
        input.validFrom,

      ...(input.validUntil
        !== undefined
        ? {
            validUntil:
              input.validUntil,
          }
        : {}),

      supersedes:
        frozenStrings(
          input.supersedes
          ?? [],
        ),

      supersededBy:
        frozenStrings(
          input.supersededBy
          ?? [],
        ),
    };

  assertLLMModelManifest(
    manifest,
  );

  return deepFreeze(
    manifest,
  );
}


/**
 * Validate a model manifest crossing provider, repository, transport,
 * composition, or test boundaries.
 */
export function assertLLMModelManifest(
  value:
    unknown,
): asserts value is LLMModelManifest {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw manifestError(
      "INVALID_LLM_MODEL_MANIFEST",
      "LLM model manifest must be an ordinary object.",
    );
  }

  if (
    value.type
    !== LLM_MODEL_MANIFEST_TYPE
  ) {
    throw manifestError(
      "INVALID_LLM_MODEL_MANIFEST_TYPE",
      "LLM model manifest has an invalid type discriminator.",
      "llmModelManifest.type",
    );
  }

  validateRequiredString(
    value.id,
    "llmModelManifest.id",
  );

  if (
    !isLLMModelManifestStatus(
      value.status,
    )
  ) {
    throw manifestError(
      "INVALID_LLM_MODEL_MANIFEST_STATUS",
      "LLM model manifest has an unsupported status.",
      "llmModelManifest.status",
    );
  }

  validateVersion(
    value.manifestVersion,
    "llmModelManifest.manifestVersion",
  );

  validateModelIdentity(
    value.model,
  );

  if (
    !isLLMModelStatus(
      value.modelStatus,
    )
  ) {
    throw manifestError(
      "INVALID_LLM_MANIFEST_MODEL_STATUS",
      "Manifest has an unsupported model status.",
      "llmModelManifest.modelStatus",
    );
  }

  validateCapabilities(
    value.capabilities,
  );

  validateLimits(
    value.limits,
  );

  validateArchitecture(
    value.architecture,
  );

  validateDeployments(
    value.deployments,
  );

  validateTraining(
    value.training,
  );

  validateGoverningReferences(
    value.governingReferences,
  );

  validateEvaluationReferences(
    value.evaluationReferences,
  );

  validateSources(
    value.sources,
  );

  validateStringCollection(
    value.evidenceIds,
    "llmModelManifest.evidenceIds",
  );

  validateStringCollection(
    value.assumptions,
    "llmModelManifest.assumptions",
  );

  validateStringCollection(
    value.unknowns,
    "llmModelManifest.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "llmModelManifest.conflicts",
  );

  validateStringCollection(
    value.labels,
    "llmModelManifest.labels",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.createdAt,
    "llmModelManifest.createdAt",
  );

  validateTimestamp(
    value.validFrom,
    "llmModelManifest.validFrom",
  );

  if (
    value.validUntil !== undefined
  ) {
    validateTimestamp(
      value.validUntil,
      "llmModelManifest.validUntil",
    );
  }

  validateStringCollection(
    value.supersedes,
    "llmModelManifest.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "llmModelManifest.supersededBy",
  );

  validateManifestSemantics(
    value as unknown as
      LLMModelManifest,
  );
}


/**
 * Non-throwing manifest guard.
 */
export function isLLMModelManifest(
  value:
    unknown,
): value is LLMModelManifest {
  try {
    assertLLMModelManifest(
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
export function isLLMModelManifestStatus(
  value:
    unknown,
): value is LLMModelManifestStatus {
  return includesString(
    LLM_MODEL_MANIFEST_STATUSES,
    value,
  );
}


export function isLLMModelManifestSourceKind(
  value:
    unknown,
): value is LLMModelManifestSourceKind {
  return includesString(
    LLM_MODEL_MANIFEST_SOURCE_KINDS,
    value,
  );
}


export function isLLMModelDeploymentKind(
  value:
    unknown,
): value is LLMModelDeploymentKind {
  return includesString(
    LLM_MODEL_DEPLOYMENT_KINDS,
    value,
  );
}


export function isLLMModelArchitectureKind(
  value:
    unknown,
): value is LLMModelArchitectureKind {
  return includesString(
    LLM_MODEL_ARCHITECTURE_KINDS,
    value,
  );
}


export function isLLMModelWeightAccess(
  value:
    unknown,
): value is LLMModelWeightAccess {
  return includesString(
    LLM_MODEL_WEIGHT_ACCESS,
    value,
  );
}


/**
 * Return whether the manifest is current at one timestamp.
 *
 * Currentness describes manifest lifecycle and validity. It does not
 * establish that the represented model endpoint is reachable.
 */
export function isLLMModelManifestCurrent(
  manifest:
    LLMModelManifest,

  at:
    string,
): boolean {
  assertLLMModelManifest(
    manifest,
  );

  validateTimestamp(
    at,
    "manifest evaluation time",
  );

  if (
    manifest.status !== "active"
  ) {
    return false;
  }

  const time =
    Date.parse(
      at,
    );

  return (
    time >= Date.parse(
      manifest.validFrom,
    )
    && (
      manifest.validUntil
      === undefined
      || time < Date.parse(
        manifest.validUntil,
      )
    )
  );
}


/**
 * Return whether unresolved manifest structure remains.
 */
export function hasUnresolvedLLMModelManifest(
  manifest:
    LLMModelManifest,
): boolean {
  assertLLMModelManifest(
    manifest,
  );

  return (
    manifest.modelStatus === "unknown"
    || manifest.architecture.kind
      === "unknown"
    || manifest.architecture.weightAccess
      === "unknown"
    || manifest.deployments.some(
      deployment =>
        deployment.kind === "unknown"
        || deployment.backend
          === "unknown",
    )
    || manifest.sources.some(
      source =>
        source.kind === "unknown",
    )
    || manifest.governingReferences
      .some(
        reference =>
          reference.kind === "unknown"
          || reference.applicability
            === "unknown"
          || reference.applicability
            === "pending",
      )
    || manifest.capabilities
      .inputModalities
      .includes(
        "unknown",
      )
    || manifest.capabilities
      .outputModalities
      .includes(
        "unknown",
      )
    || manifest.unknowns.length > 0
    || manifest.conflicts.length > 0
  );
}


/**
 * Convert one active manifest into the runtime-facing model declaration
 * expected by adapter.ts.
 *
 * The manifest remains the richer source record. The returned LLMModel
 * is a bounded adapter projection.
 */
export function toLLMModel(
  manifest:
    LLMModelManifest,
): LLMModel {
  assertLLMModelManifest(
    manifest,
  );

  if (
    manifest.status !== "active"
  ) {
    throw manifestError(
      "INACTIVE_LLM_MODEL_MANIFEST",
      "Only an active model manifest may become an adapter model.",
      "llmModelManifest.status",
    );
  }

  return deepFreeze({
    id:
      manifest.model.id,

    name:
      manifest.model.name,

    provider:
      manifest.model.provider,

    ...(manifest.model.version
      !== undefined
      ? {
          version:
            manifest.model.version,
        }
      : {}),

    status:
      manifest.modelStatus,

    capabilities:
      freezeCapabilities(
        manifest.capabilities,
      ),

    evidenceIds:
      manifest.evidenceIds,

    unknowns:
      manifest.unknowns,

    conflicts:
      manifest.conflicts,
  });
}


/**
 * Return whether a runtime model corresponds to this manifest.
 *
 * Correspondence checks declared identity only. It does not prove that
 * the runtime model actually implements the manifest.
 */
export function matchesLLMModelManifest(
  manifest:
    LLMModelManifest,

  model:
    LLMModel,
): boolean {
  assertLLMModelManifest(
    manifest,
  );

  return (
    manifest.model.id === model.id
    && manifest.model.name
      === model.name
    && manifest.model.provider
      === model.provider
    && manifest.model.version
      === model.version
  );
}


/**
 * Validate factory input.
 */
function validateCreateInput(
  input:
    CreateLLMModelManifestInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw manifestError(
      "INVALID_LLM_MODEL_MANIFEST_INPUT",
      "LLM model-manifest input must be an ordinary object.",
    );
  }

  const normalized:
    LLMModelManifest = {
      id:
        input.id,

      type:
        LLM_MODEL_MANIFEST_TYPE,

      status:
        input.status
        ?? "active",

      manifestVersion:
        input.manifestVersion,

      model:
        input.model,

      modelStatus:
        input.modelStatus,

      capabilities:
        input.capabilities,

      limits:
        input.limits
        ?? {},

      architecture:
        input.architecture,

      deployments:
        input.deployments
        ?? [],

      training: {
        ...(input.training?.knowledgeCutoff !== undefined
          ? { knowledgeCutoff: input.training.knowledgeCutoff }
          : {}),

        ...(input.training?.trainingCompletedAt !== undefined
          ? { trainingCompletedAt: input.training.trainingCompletedAt }
          : {}),

        ...(input.training?.releasedAt !== undefined
          ? { releasedAt: input.training.releasedAt }
          : {}),

        ...(input.training?.trainingDescription !== undefined
          ? { trainingDescription: input.training.trainingDescription }
          : {}),

        dataReferences:
          input.training?.dataReferences ?? [],

        excludedDataReferences:
          input.training?.excludedDataReferences ?? [],

        limitations:
          input.training?.limitations ?? [],
      },

      governingReferences:
        input.governingReferences
        ?? [],

      evaluationReferences:
        input.evaluationReferences
        ?? [],

      sources:
        input.sources,

      evidenceIds:
        input.evidenceIds
        ?? [],

      assumptions:
        input.assumptions
        ?? [],

      unknowns:
        input.unknowns
        ?? [],

      conflicts:
        input.conflicts
        ?? [],

      labels:
        input.labels
        ?? [],

      attribution:
        input.attribution,

      createdAt:
        input.createdAt,

      validFrom:
        input.validFrom,

      ...(input.validUntil
        !== undefined
        ? {
            validUntil:
              input.validUntil,
          }
        : {}),

      supersedes:
        input.supersedes
        ?? [],

      supersededBy:
        input.supersededBy
        ?? [],
    };

  assertLLMModelManifest(
    normalized,
  );
}


/**
 * Validate model identity.
 */
function validateModelIdentity(
  value:
    unknown,
): asserts value is LLMManifestModelIdentity {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw manifestError(
      "INVALID_LLM_MANIFEST_MODEL_IDENTITY",
      "Manifest model identity must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "llmModelManifest.model.id",
  );

  validateRequiredString(
    value.name,
    "llmModelManifest.model.name",
  );

  validateRequiredString(
    value.provider,
    "llmModelManifest.model.provider",
  );

  validateOptionalStrings(
    value,
    [
      "version",
      "family",
      "reference",
    ],
    "llmModelManifest.model",
  );

  validateStringCollection(
    value.aliases,
    "llmModelManifest.model.aliases",
  );
}


/**
 * Validate adapter-compatible capabilities.
 */
function validateCapabilities(
  value:
    unknown,
): asserts value is LLMModelCapabilities {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw manifestError(
      "INVALID_LLM_MANIFEST_CAPABILITIES",
      "Manifest capabilities must be an ordinary object.",
    );
  }

  validateModalities(
    value.inputModalities,
    "llmModelManifest.capabilities.inputModalities",
  );

  validateModalities(
    value.outputModalities,
    "llmModelManifest.capabilities.outputModalities",
  );

  if (
    value.maximumContextTokens
    !== undefined
  ) {
    validatePositiveInteger(
      value.maximumContextTokens,
      "llmModelManifest.capabilities.maximumContextTokens",
    );
  }

  if (
    value.maximumOutputTokens
    !== undefined
  ) {
    validatePositiveInteger(
      value.maximumOutputTokens,
      "llmModelManifest.capabilities.maximumOutputTokens",
    );
  }

  for (
    const flag
    of [
      value.supportsSystemMessages,
      value.supportsDeveloperMessages,
      value.supportsToolCalls,
      value.supportsParallelToolCalls,
      value.supportsJsonOutput,
      value.supportsJsonSchema,
      value.supportsSeed,
      value.supportsStreaming,
    ]
  ) {
    if (
      typeof flag !== "boolean"
    ) {
      throw manifestError(
        "INVALID_LLM_MANIFEST_CAPABILITIES",
        "Manifest capability flags must be boolean.",
      );
    }
  }

  if (
    value.supportsParallelToolCalls
    && !value.supportsToolCalls
  ) {
    throw manifestError(
      "INVALID_LLM_MANIFEST_CAPABILITIES",
      "Parallel tool calls require tool-call support.",
    );
  }

  if (
    value.supportsJsonSchema
    && !value.supportsJsonOutput
  ) {
    throw manifestError(
      "INVALID_LLM_MANIFEST_CAPABILITIES",
      "JSON Schema support requires JSON-output support.",
    );
  }

  validateStringCollection(
    value.features,
    "llmModelManifest.capabilities.features",
  );

  validateStringCollection(
    value.limitations,
    "llmModelManifest.capabilities.limitations",
  );
}


/**
 * Validate manifest limits.
 */
function validateLimits(
  value:
    unknown,
): asserts value is LLMManifestLimits {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw manifestError(
      "INVALID_LLM_MANIFEST_LIMITS",
      "Manifest limits must be an ordinary object.",
    );
  }

  for (
    const item
    of [
      value.maximumContextTokens,
      value.maximumInputTokens,
      value.maximumOutputTokens,
      value.maximumToolDefinitions,
      value.maximumParallelToolCalls,
      value.maximumImages,
      value.maximumDocumentBytes,
    ]
  ) {
    if (
      item !== undefined
    ) {
      validatePositiveInteger(
        item,
        "llmModelManifest.limits",
      );
    }
  }
}


/**
 * Validate architecture.
 */
function validateArchitecture(
  value:
    unknown,
): asserts value is LLMManifestArchitecture {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw manifestError(
      "INVALID_LLM_MANIFEST_ARCHITECTURE",
      "Manifest architecture must be an ordinary object.",
    );
  }

  if (
    !isLLMModelArchitectureKind(
      value.kind,
    )
  ) {
    throw manifestError(
      "INVALID_LLM_MANIFEST_ARCHITECTURE_KIND",
      "Manifest has an unsupported architecture kind.",
    );
  }

  if (
    !isLLMModelWeightAccess(
      value.weightAccess,
    )
  ) {
    throw manifestError(
      "INVALID_LLM_MANIFEST_WEIGHT_ACCESS",
      "Manifest has unsupported weight access.",
    );
  }

  validateOptionalStrings(
    value,
    [
      "name",
      "contextMechanism",
      "tokenizer",
      "reference",
    ],
    "llmModelManifest.architecture",
  );

  if (
    value.parameterCount !== undefined
  ) {
    validatePositiveInteger(
      value.parameterCount,
      "llmModelManifest.architecture.parameterCount",
    );
  }

  if (
    value.activeParameterCount
    !== undefined
  ) {
    validatePositiveInteger(
      value.activeParameterCount,
      "llmModelManifest.architecture.activeParameterCount",
    );
  }
}


/**
 * Validate deployment collection.
 */
function validateDeployments(
  value:
    unknown,
): asserts value is readonly LLMManifestDeployment[] {
  validateObjectArray(
    value,
    "llmModelManifest.deployments",
  );

  for (
    const deployment
    of value
  ) {
    if (
      !isLLMModelDeploymentKind(
        deployment.kind,
      )
    ) {
      throw manifestError(
        "INVALID_LLM_MANIFEST_DEPLOYMENT_KIND",
        "Manifest deployment has an unsupported kind.",
      );
    }

    if (
      !isLLMBackend(
        deployment.backend,
      )
    ) {
      throw manifestError(
        "INVALID_LLM_MANIFEST_DEPLOYMENT_BACKEND",
        "Manifest deployment has an unsupported backend.",
      );
    }

    validateOptionalStrings(
      deployment,
      [
        "providerId",
        "region",
        "endpointReference",
        "dataResidency",
      ],
      "llmModelManifest.deployments",
    );

    validateStringCollection(
      deployment.limitations,
      "llmModelManifest.deployments.limitations",
    );
  }
}


/**
 * Validate training declaration.
 */
function validateTraining(
  value:
    unknown,
): asserts value is LLMManifestTraining {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw manifestError(
      "INVALID_LLM_MANIFEST_TRAINING",
      "Manifest training declaration must be an ordinary object.",
    );
  }

  for (
    const name
    of [
      "knowledgeCutoff",
      "trainingCompletedAt",
      "releasedAt",
    ] as const
  ) {
    if (
      value[name] !== undefined
    ) {
      validateTimestamp(
        value[name],
        `llmModelManifest.training.${name}`,
      );
    }
  }

  if (
    value.trainingDescription
    !== undefined
  ) {
    validateRequiredString(
      value.trainingDescription,
      "llmModelManifest.training.trainingDescription",
    );
  }

  validateStringCollection(
    value.dataReferences,
    "llmModelManifest.training.dataReferences",
  );

  validateStringCollection(
    value.excludedDataReferences,
    "llmModelManifest.training.excludedDataReferences",
  );

  validateStringCollection(
    value.limitations,
    "llmModelManifest.training.limitations",
  );
}


/**
 * Validate governing references.
 */
function validateGoverningReferences(
  value:
    unknown,
): asserts value is readonly LLMManifestGoverningReference[] {
  validateObjectArray(
    value,
    "llmModelManifest.governingReferences",
  );

  const ids:
    string[] = [];

  for (
    const reference
    of value
  ) {
    validateRequiredString(
      reference.id,
      "llmModelManifest.governingReferences.id",
    );

    validateRequiredString(
      reference.name,
      "llmModelManifest.governingReferences.name",
    );

    if (
      reference.kind !== "license"
      && reference.kind !== "terms"
      && reference.kind !== "policy"
      && reference.kind !== "model-card"
      && reference.kind !== "system-card"
      && reference.kind !== "documentation"
      && reference.kind !== "standard"
      && reference.kind !== "external"
      && reference.kind !== "unknown"
    ) {
      throw manifestError(
        "INVALID_LLM_MANIFEST_GOVERNING_REFERENCE",
        "Manifest has an unsupported governing-reference kind.",
      );
    }

    if (
      reference.applicability
      !== "declared"
      && reference.applicability
      !== "applicable"
      && reference.applicability
      !== "not-applicable"
      && reference.applicability
      !== "pending"
      && reference.applicability
      !== "unknown"
    ) {
      throw manifestError(
        "INVALID_LLM_MANIFEST_APPLICABILITY",
        "Manifest has unsupported governing applicability.",
      );
    }

    validateOptionalStrings(
      reference,
      [
        "version",
        "reference",
      ],
      "llmModelManifest.governingReferences",
    );

    validateStringCollection(
      reference.evidenceIds,
      "llmModelManifest.governingReferences.evidenceIds",
    );

    ids.push(
      reference.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "llmModelManifest.governingReferences",
  );
}


/**
 * Validate evaluation references.
 */
function validateEvaluationReferences(
  value:
    unknown,
): asserts value is readonly LLMManifestEvaluationReference[] {
  validateObjectArray(
    value,
    "llmModelManifest.evaluationReferences",
  );

  const ids:
    string[] = [];

  for (
    const evaluation
    of value
  ) {
    validateRequiredString(
      evaluation.id,
      "llmModelManifest.evaluationReferences.id",
    );

    validateRequiredString(
      evaluation.name,
      "llmModelManifest.evaluationReferences.name",
    );

    validateOptionalStrings(
      evaluation,
      [
        "version",
        "metric",
        "unit",
        "conditions",
        "reference",
      ],
      "llmModelManifest.evaluationReferences",
    );

    if (
      evaluation.value !== undefined
      && (
        typeof evaluation.value
        !== "number"
        || !Number.isFinite(
          evaluation.value,
        )
      )
    ) {
      throw manifestError(
        "INVALID_LLM_MANIFEST_EVALUATION_VALUE",
        "Evaluation value must be finite.",
      );
    }

    if (
      typeof evaluation
        .independentlyVerified
      !== "boolean"
    ) {
      throw manifestError(
        "INVALID_LLM_MANIFEST_EVALUATION",
        "Evaluation verification flag must be boolean.",
      );
    }

    validateStringCollection(
      evaluation.evidenceIds,
      "llmModelManifest.evaluationReferences.evidenceIds",
    );

    ids.push(
      evaluation.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "llmModelManifest.evaluationReferences",
  );
}


/**
 * Validate source collection.
 */
function validateSources(
  value:
    unknown,
): asserts value is readonly LLMModelManifestSource[] {
  validateObjectArray(
    value,
    "llmModelManifest.sources",
  );

  if (
    value.length === 0
  ) {
    throw manifestError(
      "EMPTY_LLM_MODEL_MANIFEST_SOURCES",
      "Model manifest requires at least one source.",
    );
  }

  const ids:
    string[] = [];

  for (
    const source
    of value
  ) {
    validateRequiredString(
      source.id,
      "llmModelManifest.sources.id",
    );

    if (
      !isLLMModelManifestSourceKind(
        source.kind,
      )
    ) {
      throw manifestError(
        "INVALID_LLM_MODEL_MANIFEST_SOURCE_KIND",
        "Manifest source has an unsupported kind.",
      );
    }

    validateOptionalStrings(
      source,
      [
        "providerId",
        "reference",
      ],
      "llmModelManifest.sources",
    );

    if (
      source.retrievedAt !== undefined
    ) {
      validateTimestamp(
        source.retrievedAt,
        "llmModelManifest.sources.retrievedAt",
      );
    }

    ids.push(
      source.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "llmModelManifest.sources",
  );
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is LLMModelManifestAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw manifestError(
      "INVALID_LLM_MODEL_MANIFEST_ATTRIBUTION",
      "Manifest attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "llmModelManifest.attribution.observerContextId",
  );

  validateOptionalStrings(
    value,
    [
      "operationId",
      "contextId",
      "providerId",
    ],
    "llmModelManifest.attribution",
  );
}


/**
 * Validate cross-field semantics.
 */
function validateManifestSemantics(
  manifest:
    LLMModelManifest,
): void {
  if (
    manifest.id === manifest.model.id
  ) {
    throw manifestError(
      "MANIFEST_MODEL_ID_COLLISION",
      "Manifest and model require distinct identifiers.",
    );
  }

  if (
    manifest.validUntil !== undefined
    && Date.parse(
      manifest.validUntil,
    ) <= Date.parse(
      manifest.validFrom,
    )
  ) {
    throw manifestError(
      "INVALID_LLM_MODEL_MANIFEST_VALIDITY",
      "Manifest validity must extend beyond validFrom.",
    );
  }

  if (
    Date.parse(
      manifest.validFrom,
    ) < Date.parse(
      manifest.createdAt,
    )
  ) {
    throw manifestError(
      "MANIFEST_VALID_BEFORE_CREATION",
      "Manifest cannot become valid before creation.",
    );
  }

  if (
    manifest.status === "expired"
    && manifest.validUntil
      === undefined
  ) {
    throw manifestError(
      "EXPIRED_MANIFEST_WITHOUT_VALIDITY_BOUNDARY",
      "Expired manifest requires validUntil.",
    );
  }

  if (
    manifest.architecture.kind
      === "unknown"
    && manifest.unknowns.length
      === 0
  ) {
    throw manifestError(
      "UNKNOWN_MANIFEST_STRUCTURE_WITHOUT_UNKNOWN",
      "Unknown architecture requires an explicit unknown.",
    );
  }

  if (
    manifest.architecture
      .activeParameterCount
    !== undefined
    && manifest.architecture
      .parameterCount
    !== undefined
    && manifest.architecture
      .activeParameterCount
    > manifest.architecture
      .parameterCount
  ) {
    throw manifestError(
      "ACTIVE_PARAMETERS_EXCEED_TOTAL",
      "Active parameter count cannot exceed total parameter count.",
    );
  }

  if (
    manifest.limits
      .maximumOutputTokens
    !== undefined
    && manifest.capabilities
      .maximumOutputTokens
    !== undefined
    && manifest.limits
      .maximumOutputTokens
    !== manifest.capabilities
      .maximumOutputTokens
  ) {
    throw manifestError(
      "CONFLICTING_MANIFEST_OUTPUT_LIMIT",
      "Manifest and capability output-token limits disagree.",
    );
  }

  if (
    manifest.limits
      .maximumContextTokens
    !== undefined
    && manifest.capabilities
      .maximumContextTokens
    !== undefined
    && manifest.limits
      .maximumContextTokens
    !== manifest.capabilities
      .maximumContextTokens
  ) {
    throw manifestError(
      "CONFLICTING_MANIFEST_CONTEXT_LIMIT",
      "Manifest and capability context-token limits disagree.",
    );
  }

  if (
    manifest.supersedes.includes(
      manifest.id,
    )
    || manifest.supersededBy
      .includes(
        manifest.id,
      )
  ) {
    throw manifestError(
      "SELF_SUPERSESSION",
      "Model manifest cannot supersede itself.",
    );
  }

  assertNoOverlap(
    manifest.supersedes,
    manifest.supersededBy,
  );

  if (
    manifest.status === "superseded"
    && manifest.supersededBy.length
      === 0
  ) {
    throw manifestError(
      "SUPERSEDED_MANIFEST_WITHOUT_SUCCESSOR",
      "Superseded manifest must identify a successor.",
    );
  }

  if (
    manifest.status !== "superseded"
    && manifest.supersededBy.length
      > 0
  ) {
    throw manifestError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded manifest may identify a successor.",
    );
  }
}


/**
 * Freeze owned structures.
 */
function freezeModelIdentity(
  value:
    LLMManifestModelIdentity,
): LLMManifestModelIdentity {
  return Object.freeze({
    ...value,

    aliases:
      frozenStrings(
        value.aliases,
      ),
  });
}


function freezeCapabilities(
  value:
    LLMModelCapabilities,
): LLMModelCapabilities {
  return deepFreeze({
    ...value,

    inputModalities: [
      ...value.inputModalities,
    ],

    outputModalities: [
      ...value.outputModalities,
    ],

    features: [
      ...value.features,
    ],

    limitations: [
      ...value.limitations,
    ],
  });
}


function freezeLimits(
  value:
    LLMManifestLimits,
): LLMManifestLimits {
  return Object.freeze({
    ...value,
  });
}


function freezeArchitecture(
  value:
    LLMManifestArchitecture,
): LLMManifestArchitecture {
  return Object.freeze({
    ...value,
  });
}


function freezeDeployment(
  value:
    LLMManifestDeployment,
): LLMManifestDeployment {
  return Object.freeze({
    ...value,

    limitations:
      frozenStrings(
        value.limitations,
      ),
  });
}


function freezeTraining(
  value:
    Partial<
      LLMManifestTraining
    >,
): LLMManifestTraining {
  return Object.freeze({
    ...(value.knowledgeCutoff
      !== undefined
      ? {
          knowledgeCutoff:
            value.knowledgeCutoff,
        }
      : {}),

    ...(value.trainingCompletedAt
      !== undefined
      ? {
          trainingCompletedAt:
            value.trainingCompletedAt,
        }
      : {}),

    ...(value.releasedAt
      !== undefined
      ? {
          releasedAt:
            value.releasedAt,
        }
      : {}),

    ...(value.trainingDescription
      !== undefined
      ? {
          trainingDescription:
            value.trainingDescription,
        }
      : {}),

    dataReferences:
      frozenStrings(
        value.dataReferences
        ?? [],
      ),

    excludedDataReferences:
      frozenStrings(
        value.excludedDataReferences
        ?? [],
      ),

    limitations:
      frozenStrings(
        value.limitations
        ?? [],
      ),
  });
}


function freezeGoverningReference(
  value:
    LLMManifestGoverningReference,
): LLMManifestGoverningReference {
  return Object.freeze({
    ...value,

    evidenceIds:
      frozenStrings(
        value.evidenceIds,
      ),
  });
}


function freezeEvaluationReference(
  value:
    LLMManifestEvaluationReference,
): LLMManifestEvaluationReference {
  return Object.freeze({
    ...value,

    evidenceIds:
      frozenStrings(
        value.evidenceIds,
      ),
  });
}


function freezeSource(
  value:
    LLMModelManifestSource,
): LLMModelManifestSource {
  return Object.freeze({
    ...value,
  });
}


function freezeAttribution(
  value:
    LLMModelManifestAttribution,
): LLMModelManifestAttribution {
  return Object.freeze({
    ...value,
  });
}


/**
 * Manifest structural failure vocabulary.
 */
export type LLMModelManifestErrorCode =
  | "INVALID_LLM_MODEL_MANIFEST_INPUT"
  | "INVALID_LLM_MODEL_MANIFEST"
  | "INVALID_LLM_MODEL_MANIFEST_TYPE"
  | "INVALID_LLM_MODEL_MANIFEST_STATUS"
  | "INVALID_LLM_MANIFEST_MODEL_IDENTITY"
  | "INVALID_LLM_MANIFEST_MODEL_STATUS"
  | "INVALID_LLM_MANIFEST_CAPABILITIES"
  | "INVALID_LLM_MANIFEST_LIMITS"
  | "INVALID_LLM_MANIFEST_ARCHITECTURE"
  | "INVALID_LLM_MANIFEST_ARCHITECTURE_KIND"
  | "INVALID_LLM_MANIFEST_WEIGHT_ACCESS"
  | "INVALID_LLM_MANIFEST_DEPLOYMENT_KIND"
  | "INVALID_LLM_MANIFEST_DEPLOYMENT_BACKEND"
  | "INVALID_LLM_MANIFEST_TRAINING"
  | "INVALID_LLM_MANIFEST_GOVERNING_REFERENCE"
  | "INVALID_LLM_MANIFEST_APPLICABILITY"
  | "INVALID_LLM_MANIFEST_EVALUATION"
  | "INVALID_LLM_MANIFEST_EVALUATION_VALUE"
  | "EMPTY_LLM_MODEL_MANIFEST_SOURCES"
  | "INVALID_LLM_MODEL_MANIFEST_SOURCE_KIND"
  | "INVALID_LLM_MODEL_MANIFEST_ATTRIBUTION"
  | "MANIFEST_MODEL_ID_COLLISION"
  | "INVALID_LLM_MODEL_MANIFEST_VALIDITY"
  | "MANIFEST_VALID_BEFORE_CREATION"
  | "EXPIRED_MANIFEST_WITHOUT_VALIDITY_BOUNDARY"
  | "UNKNOWN_MANIFEST_STRUCTURE_WITHOUT_UNKNOWN"
  | "ACTIVE_PARAMETERS_EXCEED_TOTAL"
  | "CONFLICTING_MANIFEST_OUTPUT_LIMIT"
  | "CONFLICTING_MANIFEST_CONTEXT_LIMIT"
  | "INACTIVE_LLM_MODEL_MANIFEST"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_MANIFEST_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "OVERLAPPING_LLM_MODEL_MANIFEST_VALUES"
  | "INVALID_LLM_MODEL_MANIFEST_VERSION"
  | "INVALID_LLM_MODEL_MANIFEST_TIMESTAMP"
  | "INVALID_LLM_MODEL_MANIFEST_VALUE"
  | "INVALID_LLM_MODEL_MANIFEST_COUNT"
  | "DUPLICATE_LLM_MODEL_MANIFEST_VALUE";


export interface LLMModelManifestErrorOptions {
  readonly code:
    LLMModelManifestErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical manifest structural failure.
 */
export class LLMModelManifestError
  extends Error {

  readonly code:
    LLMModelManifestErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      LLMModelManifestErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "LLMModelManifestError";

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


function manifestError(
  code:
    LLMModelManifestErrorCode,

  message:
    string,

  path?:
    string,
): LLMModelManifestError {
  return new LLMModelManifestError({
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
 * Shared structural helpers.
 */
function validateObjectArray(
  value:
    unknown,

  path:
    string,
): asserts value is readonly Record<
  string,
  any
>[] {
  if (
    !Array.isArray(
      value,
    )
    || value.some(
      item =>
        !isOrdinaryRecord(
          item,
        ),
    )
  ) {
    throw manifestError(
      "INVALID_LLM_MODEL_MANIFEST_VALUE",
      `${path} must be an array of ordinary objects.`,
      path,
    );
  }
}


function validateOptionalStrings(
  value:
    Record<
      string,
      any
    >,

  names:
    readonly string[],

  path:
    string,
): void {
  for (
    const name
    of names
  ) {
    if (
      value[name] !== undefined
    ) {
      validateRequiredString(
        value[name],
        `${path}.${name}`,
      );
    }
  }
}


function validateModalities(
  value:
    unknown,

  path:
    string,
): asserts value is readonly LLMModality[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw manifestError(
      "INVALID_LLM_MODEL_MANIFEST_VALUE",
      `${path} must be an array.`,
      path,
    );
  }

  for (
    const modality
    of value
  ) {
    if (
      !isLLMModality(
        modality,
      )
    ) {
      throw manifestError(
        "INVALID_LLM_MODEL_MANIFEST_VALUE",
        `${path} contains an unsupported modality.`,
        path,
      );
    }
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
}


function validateVersion(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || !/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(
      value,
    )
  ) {
    throw manifestError(
      "INVALID_LLM_MODEL_MANIFEST_VERSION",
      `${path} must use semantic version structure.`,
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
    throw manifestError(
      "INVALID_LLM_MODEL_MANIFEST_COUNT",
      `${path} must be a positive safe integer.`,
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
    throw manifestError(
      "INVALID_LLM_MODEL_MANIFEST_VALUE",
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
    throw manifestError(
      "INVALID_LLM_MODEL_MANIFEST_VALUE",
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
    throw manifestError(
      "INVALID_LLM_MODEL_MANIFEST_TIMESTAMP",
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
      throw manifestError(
        "DUPLICATE_LLM_MODEL_MANIFEST_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


function assertNoOverlap(
  first:
    readonly string[],

  second:
    readonly string[],
): void {
  const right =
    new Set(
      second,
    );

  if (
    first.some(
      value =>
        right.has(
          value,
        ),
    )
  ) {
    throw manifestError(
      "OVERLAPPING_LLM_MODEL_MANIFEST_VALUES",
      "Manifest cannot both supersede and be superseded by the same record.",
    );
  }
}


function uniqueStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...new Set(
      values,
    ),
  ]);
}


function frozenStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...values,
  ]);
}


function includesString<
  T extends readonly string[],
>(
  values:
    T,

  value:
    unknown,
): value is T[number] {
  return (
    typeof value === "string"
    && (
      values as readonly string[]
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


/**
 * Freeze ordinary manifest-owned structure.
 */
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
