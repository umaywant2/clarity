/**
 * NIMMS / OpenLoop
 * Canonical OpenLoop component signature.
 *
 * An OpenLoopSignature describes the structural identity and declared
 * compatibility of one OpenLoop component.
 *
 * A signature records:
 *
 *   - stable component identity;
 *   - component kind;
 *   - implementation/version identity;
 *   - OpenLoop API compatibility;
 *   - SAI compatibility where applicable;
 *   - declared capabilities;
 *   - declared requirements;
 *   - optional dependencies;
 *   - provider and implementation metadata;
 *   - optional integrity information;
 *   - attribution and creation time.
 *
 * It does NOT:
 *
 *   - instantiate a component;
 *   - discover a component;
 *   - activate a component;
 *   - verify authority;
 *   - evaluate OpenRisk;
 *   - prove a capability works;
 *   - prove compatibility at runtime;
 *   - prove semantic correctness;
 *   - call a model, tool, service, or adapter;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   signature valid        != component available
 *   component available    != component permitted
 *   capability declared    != capability verified
 *   compatibility declared != runtime compatible
 *   version newer          != version preferable
 *   provider identified    != provider trusted
 *   dependency declared    != dependency loaded
 *   integrity declared     != semantic truth
 */


/**
 * Structural discriminator.
 */
export const OPENLOOP_SIGNATURE_TYPE =
  "openloop-signature" as const;


/**
 * Signature identity.
 */
export type OpenLoopSignatureId =
  string;


/**
 * OpenLoop component families.
 *
 * `core`
 *     OpenLoop orchestration itself.
 *
 * `data`
 * `geo`
 * `gpu`
 * `iam`
 * `llm`
 * `risk`
 *     Current sibling capability families exposed by the OpenLoop
 *     public boundary.
 *
 * `application`
 *     Application-owned integration above OpenLoop.
 *
 * `adapter`
 *     Generic bounded external adapter that does not belong to one
 *     named sibling family.
 *
 * `extension`
 *     Additional OpenLoop-compatible extension.
 */
export const OPENLOOP_COMPONENT_KINDS =
  Object.freeze([
    "core",
    "data",
    "geo",
    "gpu",
    "iam",
    "llm",
    "risk",
    "application",
    "adapter",
    "extension",
  ] as const);


export type OpenLoopComponentKind =
  typeof OPENLOOP_COMPONENT_KINDS[number];


/**
 * Signature lifecycle.
 *
 * Lifecycle describes the signature declaration only.
 */
export const OPENLOOP_SIGNATURE_STATUSES =
  Object.freeze([
    "draft",
    "active",
    "preserved",
    "deprecated",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type OpenLoopSignatureStatus =
  typeof OPENLOOP_SIGNATURE_STATUSES[number];


/**
 * Dependency requirement.
 *
 * `required`
 *     Component declares the dependency as necessary for its intended
 *     operation.
 *
 * `optional`
 *     Component may use the dependency when available.
 *
 * `alternative`
 *     Dependency is one declared member of a replaceable capability set.
 *
 * Declaration does not load or activate the dependency.
 */
export const OPENLOOP_DEPENDENCY_REQUIREMENTS =
  Object.freeze([
    "required",
    "optional",
    "alternative",
  ] as const);


export type OpenLoopDependencyRequirement =
  typeof OPENLOOP_DEPENDENCY_REQUIREMENTS[number];


/**
 * Compatibility boundary.
 *
 * Versions use exact semantic versions.
 *
 * `minimum`
 *     Lowest compatible version.
 *
 * `maximumExclusive`
 *     First incompatible version above the admitted range.
 *
 * Either boundary may be omitted.
 */
export interface OpenLoopVersionRange {
  readonly minimum?:
    string;

  readonly maximumExclusive?:
    string;
}


/**
 * Declared OpenLoop / SAI compatibility.
 *
 * The signature records compatibility claims. Runtime composition remains
 * responsible for determining whether all required components are
 * actually present.
 */
export interface OpenLoopCompatibility {
  readonly openloop:
    OpenLoopVersionRange;

  readonly sai?:
    OpenLoopVersionRange;
}


/**
 * One declared capability.
 *
 * Capability names are structural identifiers rather than executable
 * function references.
 */
export interface OpenLoopCapability {
  readonly id:
    string;

  readonly version:
    string;

  readonly optional:
    boolean;

  readonly description?:
    string;
}


/**
 * Input accepted for one capability.
 */
export interface CreateOpenLoopCapabilityInput {
  readonly id:
    string;

  readonly version:
    string;

  readonly optional?:
    boolean;

  readonly description?:
    string;
}


/**
 * One declared component dependency.
 */
export interface OpenLoopDependency {
  readonly id:
    string;

  readonly kind:
    OpenLoopComponentKind;

  readonly requirement:
    OpenLoopDependencyRequirement;

  readonly compatibility:
    OpenLoopVersionRange;

  /**
   * Capabilities expected from this dependency.
   */
  readonly capabilityIds:
    readonly string[];
}


/**
 * Input accepted for one dependency.
 */
export interface CreateOpenLoopDependencyInput {
  readonly id:
    string;

  readonly kind:
    OpenLoopComponentKind;

  readonly requirement?:
    OpenLoopDependencyRequirement;

  readonly compatibility?:
    OpenLoopVersionRange;

  readonly capabilityIds?:
    readonly string[];
}


/**
 * Provider / implementation attribution.
 *
 * Provider metadata says who or what implementation identifies itself as
 * providing the component. It does not establish trust.
 */
export interface OpenLoopProviderMetadata {
  readonly id:
    string;

  readonly name:
    string;

  readonly implementation:
    string;

  readonly reference?:
    string;
}


/**
 * Optional integrity metadata.
 *
 * Integrity validates declared bytes or identifiers only. It does not
 * establish semantic correctness, provider trust, or capability.
 */
export const OPENLOOP_SIGNATURE_INTEGRITY_ALGORITHMS =
  Object.freeze([
    "sha256",
    "sha384",
    "sha512",
  ] as const);


export type OpenLoopSignatureIntegrityAlgorithm =
  typeof OPENLOOP_SIGNATURE_INTEGRITY_ALGORITHMS[number];


export interface OpenLoopSignatureIntegrity {
  readonly algorithm:
    OpenLoopSignatureIntegrityAlgorithm;

  readonly digest:
    string;
}


/**
 * Signature attribution.
 */
export interface OpenLoopSignatureAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;
}


/**
 * Canonical immutable OpenLoop component signature.
 */
export interface OpenLoopSignature {
  readonly id:
    OpenLoopSignatureId;

  readonly type:
    typeof OPENLOOP_SIGNATURE_TYPE;

  readonly status:
    OpenLoopSignatureStatus;

  readonly componentId:
    string;

  readonly kind:
    OpenLoopComponentKind;

  readonly name:
    string;

  readonly version:
    string;

  readonly compatibility:
    OpenLoopCompatibility;

  readonly capabilities:
    readonly OpenLoopCapability[];

  readonly dependencies:
    readonly OpenLoopDependency[];

  readonly provider?:
    OpenLoopProviderMetadata;

  readonly labels:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    OpenLoopSignatureAttribution;

  readonly integrity?:
    OpenLoopSignatureIntegrity;

  readonly createdAt:
    string;

  readonly effectiveAt?:
    string;

  readonly expiresAt?:
    string;

  readonly supersedes:
    readonly OpenLoopSignatureId[];

  readonly supersededBy:
    readonly OpenLoopSignatureId[];
}


/**
 * Input accepted by createOpenLoopSignature().
 */
export interface CreateOpenLoopSignatureInput {
  readonly id:
    OpenLoopSignatureId;

  readonly status?:
    OpenLoopSignatureStatus;

  readonly componentId:
    string;

  readonly kind:
    OpenLoopComponentKind;

  readonly name:
    string;

  readonly version:
    string;

  readonly compatibility:
    {
      readonly openloop?:
        OpenLoopVersionRange;

      readonly sai?:
        OpenLoopVersionRange;
    };

  readonly capabilities?:
    readonly CreateOpenLoopCapabilityInput[];

  readonly dependencies?:
    readonly CreateOpenLoopDependencyInput[];

  readonly provider?:
    OpenLoopProviderMetadata;

  readonly labels?:
    readonly string[];

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly attribution:
    OpenLoopSignatureAttribution;

  readonly integrity?:
    OpenLoopSignatureIntegrity;

  readonly createdAt:
    string;

  readonly effectiveAt?:
    string;

  readonly expiresAt?:
    string;

  readonly supersedes?:
    readonly OpenLoopSignatureId[];

  readonly supersededBy?:
    readonly OpenLoopSignatureId[];
}


/**
 * Compatibility result.
 *
 * This represents declared version compatibility only.
 */
export interface OpenLoopCompatibilityResult {
  readonly compatible:
    boolean;

  readonly componentId:
    string;

  readonly dependencyId:
    string;

  readonly requiredVersion:
    OpenLoopVersionRange;

  readonly actualVersion:
    string;

  readonly missingCapabilityIds:
    readonly string[];

  readonly reasons:
    readonly string[];
}


/**
 * Create one canonical immutable signature.
 */
export function createOpenLoopSignature(
  input:
    CreateOpenLoopSignatureInput,
): OpenLoopSignature {
  validateCreateInput(
    input,
  );

  const capabilities =
    Object.freeze(
      (
        input.capabilities
        ?? []
      ).map(
        capability =>
          Object.freeze({
            id:
              capability.id,

            version:
              capability.version,

            optional:
              capability.optional
              ?? false,

            ...(capability.description
              !== undefined
              ? {
                  description:
                    capability
                      .description,
                }
              : {}),
          }),
      ),
    );

  const dependencies =
    Object.freeze(
      (
        input.dependencies
        ?? []
      ).map(
        dependency =>
          Object.freeze({
            id:
              dependency.id,

            kind:
              dependency.kind,

            requirement:
              dependency.requirement
              ?? "required",

            compatibility:
              freezeVersionRange(
                dependency.compatibility
                ?? {},
              ),

            capabilityIds:
              frozenStrings(
                dependency.capabilityIds
                ?? [],
              ),
          }),
      ),
    );

  const signature:
    OpenLoopSignature = {
      id:
        input.id,

      type:
        OPENLOOP_SIGNATURE_TYPE,

      status:
        input.status
        ?? "draft",

      componentId:
        input.componentId,

      kind:
        input.kind,

      name:
        input.name,

      version:
        input.version,

      compatibility:
        Object.freeze({
          openloop:
            freezeVersionRange(
              input.compatibility
                .openloop
              ?? {},
            ),

          ...(input.compatibility.sai
            !== undefined
            ? {
                sai:
                  freezeVersionRange(
                    input.compatibility
                      .sai,
                  ),
              }
            : {}),
        }),

      capabilities,

      dependencies,

      ...(input.provider
        !== undefined
        ? {
            provider:
              freezeProvider(
                input.provider,
              ),
          }
        : {}),

      labels:
        frozenStrings(
          input.labels
          ?? [],
        ),

      evidenceIds:
        frozenStrings(
          input.evidenceIds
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

      attribution:
        freezeAttribution(
          input.attribution,
        ),

      ...(input.integrity
        !== undefined
        ? {
            integrity:
              freezeIntegrity(
                input.integrity,
              ),
          }
        : {}),

      createdAt:
        input.createdAt,

      ...(input.effectiveAt
        !== undefined
        ? {
            effectiveAt:
              input.effectiveAt,
          }
        : {}),

      ...(input.expiresAt
        !== undefined
        ? {
            expiresAt:
              input.expiresAt,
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

  assertOpenLoopSignature(
    signature,
  );

  return deepFreeze(
    signature,
  );
}


/**
 * Validate a signature crossing configuration, repository, transport,
 * composition, or test boundaries.
 */
export function assertOpenLoopSignature(
  value:
    unknown,
): asserts value is OpenLoopSignature {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_SIGNATURE",
      "OpenLoop signature must be an ordinary object.",
    );
  }

  if (
    value.type
    !== OPENLOOP_SIGNATURE_TYPE
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_SIGNATURE_TYPE",
      "OpenLoop signature has an invalid type discriminator.",
      "signature.type",
    );
  }

  validateRequiredString(
    value.id,
    "signature.id",
  );

  if (
    !isOpenLoopSignatureStatus(
      value.status,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_SIGNATURE_STATUS",
      "OpenLoop signature has an unsupported lifecycle status.",
      "signature.status",
    );
  }

  validateStructuralName(
    value.componentId,
    "signature.componentId",
  );

  if (
    !isOpenLoopComponentKind(
      value.kind,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_COMPONENT_KIND",
      "OpenLoop signature has an unsupported component kind.",
      "signature.kind",
    );
  }

  validateRequiredString(
    value.name,
    "signature.name",
  );

  validateVersion(
    value.version,
    "signature.version",
  );

  validateCompatibility(
    value.compatibility,
  );

  validateCapabilities(
    value.capabilities,
  );

  validateDependencies(
    value.dependencies,
  );

  if (
    value.provider !== undefined
  ) {
    validateProvider(
      value.provider,
    );
  }

  validateStringCollection(
    value.labels,
    "signature.labels",
  );

  validateStringCollection(
    value.evidenceIds,
    "signature.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "signature.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "signature.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  if (
    value.integrity !== undefined
  ) {
    validateIntegrity(
      value.integrity,
      "signature.integrity",
    );
  }

  validateTimestamp(
    value.createdAt,
    "signature.createdAt",
  );

  if (
    value.effectiveAt
    !== undefined
  ) {
    validateTimestamp(
      value.effectiveAt,
      "signature.effectiveAt",
    );
  }

  if (
    value.expiresAt !== undefined
  ) {
    validateTimestamp(
      value.expiresAt,
      "signature.expiresAt",
    );
  }

  validateStringCollection(
    value.supersedes,
    "signature.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "signature.supersededBy",
  );

  validateSignatureSemantics(
    value as unknown as
      OpenLoopSignature,
  );
}


/**
 * Non-throwing signature guard.
 */
export function isOpenLoopSignature(
  value:
    unknown,
): value is OpenLoopSignature {
  try {
    assertOpenLoopSignature(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Runtime vocabulary guards.
 */
export function isOpenLoopComponentKind(
  value:
    unknown,
): value is OpenLoopComponentKind {
  return includesString(
    OPENLOOP_COMPONENT_KINDS,
    value,
  );
}


export function isOpenLoopSignatureStatus(
  value:
    unknown,
): value is OpenLoopSignatureStatus {
  return includesString(
    OPENLOOP_SIGNATURE_STATUSES,
    value,
  );
}


export function isOpenLoopDependencyRequirement(
  value:
    unknown,
): value is OpenLoopDependencyRequirement {
  return includesString(
    OPENLOOP_DEPENDENCY_REQUIREMENTS,
    value,
  );
}


export function isOpenLoopSignatureIntegrityAlgorithm(
  value:
    unknown,
): value is OpenLoopSignatureIntegrityAlgorithm {
  return includesString(
    OPENLOOP_SIGNATURE_INTEGRITY_ALGORITHMS,
    value,
  );
}


/**
 * Return whether a signature explicitly declares one capability.
 *
 * This answers metadata only. It does not probe the component.
 */
export function hasOpenLoopCapability(
  signature:
    OpenLoopSignature,

  capabilityId:
    string,
): boolean {
  assertOpenLoopSignature(
    signature,
  );

  validateStructuralName(
    capabilityId,
    "capabilityId",
  );

  return signature.capabilities
    .some(
      capability =>
        capability.id
        === capabilityId,
    );
}


/**
 * Return one declared capability.
 */
export function getOpenLoopCapability(
  signature:
    OpenLoopSignature,

  capabilityId:
    string,
): OpenLoopCapability
  | undefined {
  assertOpenLoopSignature(
    signature,
  );

  validateStructuralName(
    capabilityId,
    "capabilityId",
  );

  return signature.capabilities
    .find(
      capability =>
        capability.id
        === capabilityId,
    );
}


/**
 * Test whether one signature satisfies one dependency declaration.
 *
 * Compatibility here means:
 *
 *   - component identity matches;
 *   - component kind matches;
 *   - version lies inside the declared range;
 *   - every required capability is declared.
 *
 * It does NOT test runtime availability, service health, permission,
 * provider trust, or behavioral correctness.
 */
export function checkOpenLoopDependency(
  dependency:
    OpenLoopDependency,

  candidate:
    OpenLoopSignature,
): OpenLoopCompatibilityResult {
  validateDependency(
    dependency,
  );

  assertOpenLoopSignature(
    candidate,
  );

  const reasons:
    string[] = [];

  if (
    candidate.componentId
    !== dependency.id
  ) {
    reasons.push(
      "component-id-mismatch",
    );
  }

  if (
    candidate.kind
    !== dependency.kind
  ) {
    reasons.push(
      "component-kind-mismatch",
    );
  }

  if (
    !isVersionInRange(
      candidate.version,
      dependency.compatibility,
    )
  ) {
    reasons.push(
      "version-outside-range",
    );
  }

  const missingCapabilityIds =
    dependency.capabilityIds
      .filter(
        capabilityId =>
          !candidate.capabilities
            .some(
              capability =>
                capability.id
                === capabilityId,
            ),
      );

  if (
    missingCapabilityIds.length
    > 0
  ) {
    reasons.push(
      "required-capability-missing",
    );
  }

  return Object.freeze({
    compatible:
      reasons.length === 0,

    componentId:
      candidate.componentId,

    dependencyId:
      dependency.id,

    requiredVersion:
      dependency.compatibility,

    actualVersion:
      candidate.version,

    missingCapabilityIds:
      Object.freeze([
        ...missingCapabilityIds,
      ]),

    reasons:
      Object.freeze([
        ...reasons,
      ]),
  });
}


/**
 * Test whether one exact semantic version lies inside a declared range.
 */
export function isVersionInRange(
  version:
    string,

  range:
    OpenLoopVersionRange,
): boolean {
  validateVersion(
    version,
    "version",
  );

  validateVersionRange(
    range,
    "versionRange",
  );

  if (
    range.minimum !== undefined
    && compareSemanticVersions(
      version,
      range.minimum,
    ) < 0
  ) {
    return false;
  }

  if (
    range.maximumExclusive
    !== undefined
    && compareSemanticVersions(
      version,
      range.maximumExclusive,
    ) >= 0
  ) {
    return false;
  }

  return true;
}


/**
 * Compare semantic versions.
 *
 * Returns:
 *
 *   -1 when first is lower;
 *    0 when equal precedence;
 *    1 when first is higher.
 *
 * Build metadata does not affect precedence.
 */
export function compareSemanticVersions(
  first:
    string,

  second:
    string,
):
  | -1
  | 0
  | 1 {
  const left =
    parseSemanticVersion(
      first,
    );

  const right =
    parseSemanticVersion(
      second,
    );

  for (
    const key
    of [
      "major",
      "minor",
      "patch",
    ] as const
  ) {
    if (
      left[key] !== right[key]
    ) {
      return left[key]
        > right[key]
        ? 1
        : -1;
    }
  }

  return comparePrerelease(
    left.prerelease,
    right.prerelease,
  );
}


/**
 * Validate factory input through the canonical assertion boundary.
 */
function validateCreateInput(
  input:
    CreateOpenLoopSignatureInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_SIGNATURE_INPUT",
      "OpenLoop signature input must be an ordinary object.",
    );
  }

  const normalized:
    OpenLoopSignature = {
      id:
        input.id,

      type:
        OPENLOOP_SIGNATURE_TYPE,

      status:
        input.status
        ?? "draft",

      componentId:
        input.componentId,

      kind:
        input.kind,

      name:
        input.name,

      version:
        input.version,

      compatibility: {
        openloop:
          input.compatibility
            .openloop
          ?? {},

        ...(input.compatibility.sai
          !== undefined
          ? {
              sai:
                input.compatibility.sai,
            }
          : {}),
      },

      capabilities:
        (
          input.capabilities
          ?? []
        ).map(
          capability => ({
            id:
              capability.id,

            version:
              capability.version,

            optional:
              capability.optional
              ?? false,

            ...(capability.description
              !== undefined
              ? {
                  description:
                    capability
                      .description,
                }
              : {}),
          }),
        ),

      dependencies:
        (
          input.dependencies
          ?? []
        ).map(
          dependency => ({
            id:
              dependency.id,

            kind:
              dependency.kind,

            requirement:
              dependency.requirement
              ?? "required",

            compatibility:
              dependency.compatibility
              ?? {},

            capabilityIds:
              dependency.capabilityIds
              ?? [],
          }),
        ),

      ...(input.provider
        !== undefined
        ? {
            provider:
              input.provider,
          }
        : {}),

      labels:
        input.labels
        ?? [],

      evidenceIds:
        input.evidenceIds
        ?? [],

      unknowns:
        input.unknowns
        ?? [],

      conflicts:
        input.conflicts
        ?? [],

      attribution:
        input.attribution,

      ...(input.integrity
        !== undefined
        ? {
            integrity:
              input.integrity,
          }
        : {}),

      createdAt:
        input.createdAt,

      ...(input.effectiveAt
        !== undefined
        ? {
            effectiveAt:
              input.effectiveAt,
          }
        : {}),

      ...(input.expiresAt
        !== undefined
        ? {
            expiresAt:
              input.expiresAt,
          }
        : {}),

      supersedes:
        input.supersedes
        ?? [],

      supersededBy:
        input.supersededBy
        ?? [],
    };

  assertOpenLoopSignature(
    normalized,
  );
}


/**
 * Validate compatibility declaration.
 */
function validateCompatibility(
  value:
    unknown,
): asserts value is OpenLoopCompatibility {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_COMPATIBILITY",
      "OpenLoop compatibility must be an ordinary object.",
      "signature.compatibility",
    );
  }

  validateVersionRange(
    value.openloop,
    "signature.compatibility.openloop",
  );

  if (
    value.sai !== undefined
  ) {
    validateVersionRange(
      value.sai,
      "signature.compatibility.sai",
    );
  }
}


/**
 * Validate one version range.
 */
function validateVersionRange(
  value:
    unknown,

  path:
    string,
): asserts value is OpenLoopVersionRange {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_VERSION_RANGE",
      "Version range must be an ordinary object.",
      path,
    );
  }

  if (
    value.minimum !== undefined
  ) {
    validateVersion(
      value.minimum,
      `${path}.minimum`,
    );
  }

  if (
    value.maximumExclusive
    !== undefined
  ) {
    validateVersion(
      value.maximumExclusive,
      `${path}.maximumExclusive`,
    );
  }

  if (
    value.minimum !== undefined
    && value.maximumExclusive
    !== undefined
    && compareSemanticVersions(
      value.minimum as string,
      value.maximumExclusive as string,
    ) >= 0
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_VERSION_RANGE_ORDER",
      "Version-range minimum must be lower than maximumExclusive.",
      path,
    );
  }
}


/**
 * Validate capability collection.
 */
function validateCapabilities(
  value:
    unknown,
): asserts value is readonly OpenLoopCapability[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_CAPABILITIES",
      "OpenLoop capabilities must be an array.",
      "signature.capabilities",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const capability
    of value
  ) {
    if (
      !isOrdinaryRecord(
        capability,
      )
    ) {
      throw signatureError(
        "INVALID_OPENLOOP_CAPABILITY",
        "OpenLoop capability must be an ordinary object.",
        "signature.capabilities",
      );
    }

    validateStructuralName(
      capability.id,
      "signature.capabilities.id",
    );

    validateVersion(
      capability.version,
      "signature.capabilities.version",
    );

    if (
      typeof capability.optional
      !== "boolean"
    ) {
      throw signatureError(
        "INVALID_OPENLOOP_CAPABILITY",
        "OpenLoop capability optional flag must be boolean.",
        "signature.capabilities.optional",
      );
    }

    if (
      capability.description
      !== undefined
    ) {
      validateRequiredString(
        capability.description,
        "signature.capabilities.description",
      );
    }

    identifiers.push(
      capability.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "signature.capabilities",
  );
}


/**
 * Validate dependency collection.
 */
function validateDependencies(
  value:
    unknown,
): asserts value is readonly OpenLoopDependency[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_DEPENDENCIES",
      "OpenLoop dependencies must be an array.",
      "signature.dependencies",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const dependency
    of value
  ) {
    validateDependency(
      dependency,
    );

    identifiers.push(
      (
        dependency as
          OpenLoopDependency
      ).id,
    );
  }

  assertUniqueStrings(
    identifiers,
    "signature.dependencies",
  );
}


/**
 * Validate one dependency.
 */
function validateDependency(
  value:
    unknown,
): asserts value is OpenLoopDependency {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_DEPENDENCY",
      "OpenLoop dependency must be an ordinary object.",
      "signature.dependencies",
    );
  }

  validateStructuralName(
    value.id,
    "signature.dependencies.id",
  );

  if (
    !isOpenLoopComponentKind(
      value.kind,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_COMPONENT_KIND",
      "OpenLoop dependency has an unsupported component kind.",
      "signature.dependencies.kind",
    );
  }

  if (
    !isOpenLoopDependencyRequirement(
      value.requirement,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_DEPENDENCY_REQUIREMENT",
      "OpenLoop dependency has an unsupported requirement.",
      "signature.dependencies.requirement",
    );
  }

  validateVersionRange(
    value.compatibility,
    "signature.dependencies.compatibility",
  );

  validateStringCollection(
    value.capabilityIds,
    "signature.dependencies.capabilityIds",
  );

  for (
    const capabilityId
    of value.capabilityIds as
      readonly string[]
  ) {
    validateStructuralName(
      capabilityId,
      "signature.dependencies.capabilityIds",
    );
  }
}


/**
 * Validate provider metadata.
 */
function validateProvider(
  value:
    unknown,
): asserts value is OpenLoopProviderMetadata {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_PROVIDER",
      "OpenLoop provider metadata must be an ordinary object.",
      "signature.provider",
    );
  }

  validateStructuralName(
    value.id,
    "signature.provider.id",
  );

  validateRequiredString(
    value.name,
    "signature.provider.name",
  );

  validateRequiredString(
    value.implementation,
    "signature.provider.implementation",
  );

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "signature.provider.reference",
    );
  }
}


/**
 * Validate signature attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is OpenLoopSignatureAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_SIGNATURE_ATTRIBUTION",
      "Signature attribution must be an ordinary object.",
      "signature.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "signature.attribution.observerContextId",
  );

  if (
    value.operationId
    !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "signature.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "signature.attribution.contextId",
    );
  }
}


/**
 * Validate signature integrity.
 */
function validateIntegrity(
  value:
    unknown,

  path:
    string,
): asserts value is OpenLoopSignatureIntegrity {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_SIGNATURE_INTEGRITY",
      "Signature integrity must be an ordinary object.",
      path,
    );
  }

  if (
    !isOpenLoopSignatureIntegrityAlgorithm(
      value.algorithm,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_SIGNATURE_INTEGRITY_ALGORITHM",
      "Signature integrity has an unsupported algorithm.",
      `${path}.algorithm`,
    );
  }

  validateRequiredString(
    value.digest,
    `${path}.digest`,
  );

  const expectedLength =
    value.algorithm === "sha256"
      ? 64
      : value.algorithm === "sha384"
        ? 96
        : 128;

  if (
    !new RegExp(
      `^[A-Fa-f0-9]{${expectedLength}}$`,
    ).test(
      value.digest as string,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_SIGNATURE_INTEGRITY_DIGEST",
      "Signature integrity digest does not match the declared algorithm.",
      `${path}.digest`,
    );
  }
}


/**
 * Validate cross-field signature semantics.
 */
function validateSignatureSemantics(
  signature:
    OpenLoopSignature,
): void {
  if (
    signature.supersedes.includes(
      signature.id,
    )
    || signature.supersededBy
      .includes(
        signature.id,
      )
  ) {
    throw signatureError(
      "SELF_SUPERSESSION",
      "An OpenLoop signature cannot supersede itself.",
      "signature",
      [
        signature.id,
      ],
    );
  }

  assertNoOverlap(
    signature.supersedes,
    signature.supersededBy,
    "A signature cannot both supersede and be superseded by the same signature.",
    "signature",
  );

  if (
    signature.status === "superseded"
    && signature.supersededBy
      .length === 0
  ) {
    throw signatureError(
      "SUPERSEDED_SIGNATURE_WITHOUT_SUCCESSOR",
      "A superseded OpenLoop signature must identify a successor.",
      "signature.supersededBy",
    );
  }

  if (
    signature.status !== "superseded"
    && signature.supersededBy
      .length > 0
  ) {
    throw signatureError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded OpenLoop signature may identify a successor.",
      "signature.status",
    );
  }

  if (
    signature.dependencies.some(
      dependency =>
        dependency.id
        === signature.componentId
        && dependency.kind
        === signature.kind,
    )
  ) {
    throw signatureError(
      "SELF_DEPENDENCY",
      "An OpenLoop component cannot declare itself as a dependency.",
      "signature.dependencies",
      [
        signature.componentId,
      ],
    );
  }

  if (
    signature.effectiveAt
    !== undefined
    && Date.parse(
      signature.effectiveAt,
    ) < Date.parse(
      signature.createdAt,
    )
  ) {
    throw signatureError(
      "SIGNATURE_EFFECTIVE_BEFORE_CREATION",
      "OpenLoop signature cannot become effective before creation.",
      "signature.effectiveAt",
    );
  }

  if (
    signature.expiresAt
    !== undefined
    && Date.parse(
      signature.expiresAt,
    ) <= Date.parse(
      signature.effectiveAt
      ?? signature.createdAt,
    )
  ) {
    throw signatureError(
      "INVALID_SIGNATURE_EXPIRATION",
      "OpenLoop signature expiration must follow its effective boundary.",
      "signature.expiresAt",
    );
  }
}


/**
 * Freeze a version range.
 */
function freezeVersionRange(
  value:
    OpenLoopVersionRange,
): OpenLoopVersionRange {
  return Object.freeze({
    ...(value.minimum !== undefined
      ? {
          minimum:
            value.minimum,
        }
      : {}),

    ...(value.maximumExclusive
      !== undefined
      ? {
          maximumExclusive:
            value.maximumExclusive,
        }
      : {}),
  });
}


/**
 * Freeze provider metadata.
 */
function freezeProvider(
  value:
    OpenLoopProviderMetadata,
): OpenLoopProviderMetadata {
  return Object.freeze({
    id:
      value.id,

    name:
      value.name,

    implementation:
      value.implementation,

    ...(value.reference
      !== undefined
      ? {
          reference:
            value.reference,
        }
      : {}),
  });
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    OpenLoopSignatureAttribution,
): OpenLoopSignatureAttribution {
  return Object.freeze({
    observerContextId:
      value.observerContextId,

    ...(value.operationId
      !== undefined
      ? {
          operationId:
            value.operationId,
        }
      : {}),

    ...(value.contextId
      !== undefined
      ? {
          contextId:
            value.contextId,
        }
      : {}),
  });
}


/**
 * Freeze integrity metadata.
 */
function freezeIntegrity(
  value:
    OpenLoopSignatureIntegrity,
): OpenLoopSignatureIntegrity {
  return Object.freeze({
    algorithm:
      value.algorithm,

    digest:
      value.digest.toLowerCase(),
  });
}


/**
 * Parsed semantic version.
 */
interface ParsedSemanticVersion {
  readonly major:
    number;

  readonly minor:
    number;

  readonly patch:
    number;

  readonly prerelease:
    readonly string[];
}


/**
 * Parse one validated semantic version.
 */
function parseSemanticVersion(
  value:
    string,
): ParsedSemanticVersion {
  validateVersion(
    value,
    "semanticVersion",
  );

  const withoutBuild =
    value.split(
      "+",
      1,
    )[0];

  const [
    core,
    prereleasePart,
  ] =
    withoutBuild.split(
      "-",
      2,
    );

  const [
    major,
    minor,
    patch,
  ] =
    core.split(".")
      .map(
        part =>
          Number.parseInt(
            part,
            10,
          ),
      );

  return {
    major,
    minor,
    patch,

    prerelease:
      prereleasePart
        ?.split(".")
      ?? [],
  };
}


/**
 * Compare prerelease identifiers according to semantic-version
 * precedence.
 */
function comparePrerelease(
  first:
    readonly string[],

  second:
    readonly string[],
):
  | -1
  | 0
  | 1 {
  if (
    first.length === 0
    && second.length === 0
  ) {
    return 0;
  }

  if (
    first.length === 0
  ) {
    return 1;
  }

  if (
    second.length === 0
  ) {
    return -1;
  }

  const length =
    Math.max(
      first.length,
      second.length,
    );

  for (
    let index = 0;
    index < length;
    index += 1
  ) {
    const left =
      first[index];

    const right =
      second[index];

    if (
      left === undefined
    ) {
      return -1;
    }

    if (
      right === undefined
    ) {
      return 1;
    }

    if (
      left === right
    ) {
      continue;
    }

    const leftNumeric =
      /^[0-9]+$/.test(
        left,
      );

    const rightNumeric =
      /^[0-9]+$/.test(
        right,
      );

    if (
      leftNumeric
      && rightNumeric
    ) {
      const leftNumber =
        Number.parseInt(
          left,
          10,
        );

      const rightNumber =
        Number.parseInt(
          right,
          10,
        );

      return leftNumber
        > rightNumber
        ? 1
        : -1;
    }

    if (
      leftNumeric
    ) {
      return -1;
    }

    if (
      rightNumeric
    ) {
      return 1;
    }

    return left > right
      ? 1
      : -1;
  }

  return 0;
}


/**
 * Signature error vocabulary.
 *
 * These failures represent malformed metadata.
 *
 * They do NOT mean:
 *
 *   - the component failed at runtime;
 *   - a provider is untrusted;
 *   - a capability is unavailable;
 *   - authority was denied;
 *   - OpenRisk denied execution;
 *   - a dependency could not be loaded.
 */
export type OpenLoopSignatureErrorCode =
  | "INVALID_OPENLOOP_SIGNATURE_INPUT"
  | "INVALID_OPENLOOP_SIGNATURE"
  | "INVALID_OPENLOOP_SIGNATURE_TYPE"
  | "INVALID_OPENLOOP_SIGNATURE_STATUS"
  | "INVALID_OPENLOOP_COMPONENT_KIND"
  | "INVALID_OPENLOOP_COMPATIBILITY"
  | "INVALID_OPENLOOP_VERSION"
  | "INVALID_OPENLOOP_VERSION_RANGE"
  | "INVALID_OPENLOOP_VERSION_RANGE_ORDER"
  | "INVALID_OPENLOOP_CAPABILITIES"
  | "INVALID_OPENLOOP_CAPABILITY"
  | "INVALID_OPENLOOP_DEPENDENCIES"
  | "INVALID_OPENLOOP_DEPENDENCY"
  | "INVALID_OPENLOOP_DEPENDENCY_REQUIREMENT"
  | "INVALID_OPENLOOP_PROVIDER"
  | "INVALID_OPENLOOP_SIGNATURE_ATTRIBUTION"
  | "INVALID_OPENLOOP_SIGNATURE_INTEGRITY"
  | "INVALID_OPENLOOP_SIGNATURE_INTEGRITY_ALGORITHM"
  | "INVALID_OPENLOOP_SIGNATURE_INTEGRITY_DIGEST"
  | "SELF_DEPENDENCY"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_SIGNATURE_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "SIGNATURE_EFFECTIVE_BEFORE_CREATION"
  | "INVALID_SIGNATURE_EXPIRATION"
  | "INVALID_OPENLOOP_SIGNATURE_TIMESTAMP"
  | "INVALID_OPENLOOP_SIGNATURE_VALUE"
  | "DUPLICATE_OPENLOOP_SIGNATURE_VALUE"
  | "OVERLAPPING_OPENLOOP_SIGNATURE_VALUES";


export interface OpenLoopSignatureErrorOptions {
  readonly code:
    OpenLoopSignatureErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  readonly cause?:
    unknown;
}


/**
 * Canonical signature structural failure.
 */
export class OpenLoopSignatureError
  extends Error {

  readonly code:
    OpenLoopSignatureErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      OpenLoopSignatureErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "OpenLoopSignatureError";

    this.code =
      options.code;

    if (
      options.path !== undefined
    ) {
      this.path =
        options.path;
    }

    if (
      options.identifiers
      !== undefined
    ) {
      this.identifiers =
        Object.freeze([
          ...options.identifiers,
        ]);
    }

    if (
      options.cause !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


/**
 * Construct bounded signature error.
 */
function signatureError(
  code:
    OpenLoopSignatureErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): OpenLoopSignatureError {
  return new OpenLoopSignatureError({
    code,
    message,

    ...(path !== undefined
      ? {
          path,
        }
      : {}),

    ...(identifiers !== undefined
      ? {
          identifiers:
            Object.freeze([
              ...identifiers,
            ]),
        }
      : {}),
  });
}


/**
 * Validate semantic version.
 */
function validateVersion(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || !/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-(?:0|[1-9][0-9]*|[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9][0-9]*|[A-Za-z-][0-9A-Za-z-]*))*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/.test(
      value,
    )
  ) {
    throw signatureError(
      "INVALID_OPENLOOP_VERSION",
      `${path} must be a valid semantic version.`,
      path,
    );
  }
}


/**
 * Validate structural identifier.
 */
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
    throw signatureError(
      "INVALID_OPENLOOP_SIGNATURE_VALUE",
      `${path} contains unsupported characters.`,
      path,
    );
  }
}


/**
 * Validate string collection.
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
    throw signatureError(
      "INVALID_OPENLOOP_SIGNATURE_VALUE",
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


/**
 * Validate required string.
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
    throw signatureError(
      "INVALID_OPENLOOP_SIGNATURE_VALUE",
      `${path} cannot be empty.`,
      path,
    );
  }
}


/**
 * Validate timestamp.
 */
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
    throw signatureError(
      "INVALID_OPENLOOP_SIGNATURE_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


/**
 * Ensure values are unique.
 */
function assertUniqueStrings(
  values:
    readonly string[],

  path:
    string,
): void {
  const duplicates =
    duplicateValues(
      values,
    );

  if (
    duplicates.length > 0
  ) {
    throw signatureError(
      "DUPLICATE_OPENLOOP_SIGNATURE_VALUE",
      `${path} contains duplicate values.`,
      path,
      duplicates,
    );
  }
}


/**
 * Ensure collections do not overlap.
 */
function assertNoOverlap(
  first:
    readonly string[],

  second:
    readonly string[],

  message:
    string,

  path:
    string,
): void {
  const secondSet =
    new Set(
      second,
    );

  const overlap =
    [
      ...new Set(
        first.filter(
          identifier =>
            secondSet.has(
              identifier,
            ),
        ),
      ),
    ];

  if (
    overlap.length > 0
  ) {
    throw signatureError(
      "OVERLAPPING_OPENLOOP_SIGNATURE_VALUES",
      message,
      path,
      overlap,
    );
  }
}


/**
 * Return duplicate values while preserving first duplicate order.
 */
function duplicateValues(
  values:
    readonly string[],
): readonly string[] {
  const seen =
    new Set<string>();

  const duplicates:
    string[] = [];

  for (
    const value
    of values
  ) {
    if (
      seen.has(
        value,
      )
      && !duplicates.includes(
        value,
      )
    ) {
      duplicates.push(
        value,
      );
    }

    seen.add(
      value,
    );
  }

  return duplicates;
}


/**
 * Copy and freeze strings.
 */
function frozenStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...values,
  ]);
}


/**
 * Generic tuple-membership guard.
 */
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
      vocabulary as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Ordinary-object guard.
 */
function isOrdinaryRecord(
  value:
    unknown,
): value is Record<
  string,
  unknown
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
 * Freeze ordinary signature-owned data.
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
