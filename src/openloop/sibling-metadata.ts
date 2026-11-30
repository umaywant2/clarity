/**
 * NIMMS / OpenLoop
 * Canonical sibling metadata.
 *
 * OpenLoopSiblingMetadata describes how one signed component participates
 * as a sibling capability within OpenLoop.
 *
 * The component signature answers:
 *
 *   "What does this component claim to be, provide, require, and
 *    support?"
 *
 * Sibling metadata answers:
 *
 *   "How may this component be discovered, composed, ordered, isolated,
 *    and presented inside OpenLoop?"
 *
 * It records:
 *
 *   - stable sibling identity;
 *   - the component signature being described;
 *   - sibling lifecycle and availability posture;
 *   - composition role;
 *   - declared entry points;
 *   - lifecycle phase participation;
 *   - ordering relationships;
 *   - isolation and failure policy;
 *   - configuration and secret requirements;
 *   - health-check metadata;
 *   - evidence, attribution, and temporal validity.
 *
 * It does NOT:
 *
 *   - instantiate the sibling;
 *   - load the sibling;
 *   - activate the sibling;
 *   - call an entry point;
 *   - verify a capability;
 *   - resolve configuration;
 *   - retrieve secrets;
 *   - perform a health check;
 *   - grant execution authority;
 *   - evaluate OpenRisk;
 *   - prove compatibility at runtime;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   metadata valid       != sibling installed
 *   sibling installed    != sibling active
 *   sibling active       != sibling permitted
 *   entry point declared != entry point invoked
 *   health check declared != sibling healthy
 *   secret required      != secret available
 *   ordering declared    != ordering executed
 *   isolated             != harmless
 *   optional             != available
 *   signature present    != runtime compatible
 */

import type {
  OpenLoopComponentKind,
  OpenLoopSignature,
} from "./signature";

import {
  assertOpenLoopSignature,
  isOpenLoopComponentKind,
} from "./signature";


/**
 * Structural discriminator.
 */
export const OPENLOOP_SIBLING_METADATA_TYPE =
  "openloop-sibling-metadata" as const;


/**
 * Sibling-metadata identity.
 */
export type OpenLoopSiblingMetadataId =
  string;


/**
 * Sibling metadata lifecycle.
 *
 * This lifecycle describes the metadata representation, not the runtime
 * process or service represented by it.
 */
export const OPENLOOP_SIBLING_METADATA_STATUSES =
  Object.freeze([
    "draft",
    "active",
    "preserved",
    "deprecated",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type OpenLoopSiblingMetadataStatus =
  typeof OPENLOOP_SIBLING_METADATA_STATUSES[number];


/**
 * Declared runtime availability.
 *
 * `declared`
 *     Metadata represents the sibling, but availability has not been
 *     checked.
 *
 * `available`
 *     An external composition layer reports that the sibling is
 *     available.
 *
 * `unavailable`
 *     An external composition layer reports that the sibling is not
 *     available.
 *
 * `degraded`
 *     The sibling is represented as available with reduced capability.
 *
 * `disabled`
 *     The sibling has been intentionally disabled.
 *
 * `unknown`
 *     Availability cannot currently be determined.
 *
 * This module records availability declarations but does not probe them.
 */
export const OPENLOOP_SIBLING_AVAILABILITY_STATES =
  Object.freeze([
    "declared",
    "available",
    "unavailable",
    "degraded",
    "disabled",
    "unknown",
  ] as const);


export type OpenLoopSiblingAvailability =
  typeof OPENLOOP_SIBLING_AVAILABILITY_STATES[number];


/**
 * Sibling composition role.
 *
 * `required`
 *     OpenLoop composition declares the sibling necessary.
 *
 * `optional`
 *     OpenLoop may operate without the sibling.
 *
 * `alternative`
 *     The sibling is one member of a replaceable capability set.
 *
 * `fallback`
 *     The sibling is intended only when a preferred sibling is
 *     unavailable or unsuitable.
 *
 * `observer`
 *     The sibling contributes observations without controlling cycle
 *     progression.
 */
export const OPENLOOP_SIBLING_ROLES =
  Object.freeze([
    "required",
    "optional",
    "alternative",
    "fallback",
    "observer",
  ] as const);


export type OpenLoopSiblingRole =
  typeof OPENLOOP_SIBLING_ROLES[number];


/**
 * OpenLoop lifecycle phases in which a sibling may participate.
 *
 * Participation metadata declares possible involvement only. It does not
 * invoke the sibling.
 */
export const OPENLOOP_SIBLING_PHASES =
  Object.freeze([
    "prepare",
    "authority",
    "risk",
    "dispatch-before",
    "dispatch-after",
    "persist",
    "complete",
    "failure",
  ] as const);


export type OpenLoopSiblingPhase =
  typeof OPENLOOP_SIBLING_PHASES[number];


/**
 * Entry-point protocol.
 *
 * The protocol describes the application-facing invocation boundary.
 * It does not provide transport or execute the endpoint.
 */
export const OPENLOOP_ENTRY_POINT_PROTOCOLS =
  Object.freeze([
    "module",
    "http",
    "queue",
    "event",
    "rpc",
    "worker",
    "local",
    "external",
  ] as const);


export type OpenLoopEntryPointProtocol =
  typeof OPENLOOP_ENTRY_POINT_PROTOCOLS[number];


/**
 * Failure behavior declared for one sibling.
 *
 * `fail-cycle`
 *     Unexpected sibling failure should stop the cycle.
 *
 * `defer-cycle`
 *     Unexpected sibling failure should produce a deferred cycle.
 *
 * `continue`
 *     Composition may continue while retaining the failure.
 *
 * `fallback`
 *     Composition should attempt an explicitly declared fallback.
 *
 * This module records the policy. It does not enforce it.
 */
export const OPENLOOP_SIBLING_FAILURE_POLICIES =
  Object.freeze([
    "fail-cycle",
    "defer-cycle",
    "continue",
    "fallback",
  ] as const);


export type OpenLoopSiblingFailurePolicy =
  typeof OPENLOOP_SIBLING_FAILURE_POLICIES[number];


/**
 * Isolation posture.
 *
 * Isolation describes the declared containment boundary.
 */
export const OPENLOOP_SIBLING_ISOLATION_MODES =
  Object.freeze([
    "in-process",
    "worker",
    "process",
    "service",
    "remote",
    "unknown",
  ] as const);


export type OpenLoopSiblingIsolationMode =
  typeof OPENLOOP_SIBLING_ISOLATION_MODES[number];


/**
 * One declared sibling entry point.
 */
export interface OpenLoopSiblingEntryPoint {
  readonly id:
    string;

  readonly protocol:
    OpenLoopEntryPointProtocol;

  /**
   * Application-level module, route, queue, binding, or service
   * reference.
   *
   * This module records the reference but does not dereference it.
   */
  readonly reference:
    string;

  readonly phases:
    readonly OpenLoopSiblingPhase[];

  readonly capabilityIds:
    readonly string[];

  readonly optional:
    boolean;
}


/**
 * Input accepted for one entry point.
 */
export interface CreateOpenLoopSiblingEntryPointInput {
  readonly id:
    string;

  readonly protocol:
    OpenLoopEntryPointProtocol;

  readonly reference:
    string;

  readonly phases:
    readonly OpenLoopSiblingPhase[];

  readonly capabilityIds?:
    readonly string[];

  readonly optional?:
    boolean;
}


/**
 * Configuration expected by the sibling.
 *
 * Configuration keys are names only. Values do not belong in metadata.
 */
export interface OpenLoopSiblingConfiguration {
  readonly requiredKeys:
    readonly string[];

  readonly optionalKeys:
    readonly string[];

  /**
   * Secret names or binding identifiers.
   *
   * Secret values must never be embedded in sibling metadata.
   */
  readonly secretKeys:
    readonly string[];
}


/**
 * Input accepted for configuration metadata.
 */
export interface CreateOpenLoopSiblingConfigurationInput {
  readonly requiredKeys?:
    readonly string[];

  readonly optionalKeys?:
    readonly string[];

  readonly secretKeys?:
    readonly string[];
}


/**
 * Declared health-check metadata.
 *
 * This is a description of a probe boundary, not a probe result.
 */
export interface OpenLoopSiblingHealthCheck {
  readonly enabled:
    boolean;

  readonly protocol?:
    OpenLoopEntryPointProtocol;

  readonly reference?:
    string;

  readonly timeoutMilliseconds?:
    number;

  readonly intervalMilliseconds?:
    number;
}


/**
 * Input accepted for health-check metadata.
 */
export interface CreateOpenLoopSiblingHealthCheckInput {
  readonly enabled?:
    boolean;

  readonly protocol?:
    OpenLoopEntryPointProtocol;

  readonly reference?:
    string;

  readonly timeoutMilliseconds?:
    number;

  readonly intervalMilliseconds?:
    number;
}


/**
 * Declared ordering relationships.
 *
 * These identifiers refer to sibling component IDs.
 *
 * Ordering describes composition intent only. It does not independently
 * establish a complete or acyclic system-wide ordering graph.
 */
export interface OpenLoopSiblingOrdering {
  readonly before:
    readonly string[];

  readonly after:
    readonly string[];
}


/**
 * Sibling metadata attribution.
 */
export interface OpenLoopSiblingMetadataAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;
}


/**
 * Canonical immutable sibling metadata.
 */
export interface OpenLoopSiblingMetadata {
  readonly id:
    OpenLoopSiblingMetadataId;

  readonly type:
    typeof OPENLOOP_SIBLING_METADATA_TYPE;

  readonly status:
    OpenLoopSiblingMetadataStatus;

  readonly siblingId:
    string;

  readonly signature:
    OpenLoopSignature;

  readonly signatureId:
    string;

  readonly componentId:
    string;

  readonly kind:
    OpenLoopComponentKind;

  readonly role:
    OpenLoopSiblingRole;

  readonly availability:
    OpenLoopSiblingAvailability;

  readonly entryPoints:
    readonly OpenLoopSiblingEntryPoint[];

  readonly phases:
    readonly OpenLoopSiblingPhase[];

  readonly ordering:
    OpenLoopSiblingOrdering;

  readonly isolation:
    OpenLoopSiblingIsolationMode;

  readonly failurePolicy:
    OpenLoopSiblingFailurePolicy;

  /**
   * Required when failurePolicy is fallback.
   */
  readonly fallbackSiblingIds:
    readonly string[];

  readonly configuration:
    OpenLoopSiblingConfiguration;

  readonly healthCheck:
    OpenLoopSiblingHealthCheck;

  readonly labels:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    OpenLoopSiblingMetadataAttribution;

  readonly createdAt:
    string;

  readonly effectiveAt?:
    string;

  readonly expiresAt?:
    string;

  readonly supersedes:
    readonly OpenLoopSiblingMetadataId[];

  readonly supersededBy:
    readonly OpenLoopSiblingMetadataId[];
}


/**
 * Input accepted by createOpenLoopSiblingMetadata().
 */
export interface CreateOpenLoopSiblingMetadataInput {
  readonly id:
    OpenLoopSiblingMetadataId;

  readonly status?:
    OpenLoopSiblingMetadataStatus;

  readonly siblingId:
    string;

  readonly signature:
    OpenLoopSignature;

  readonly role:
    OpenLoopSiblingRole;

  readonly availability?:
    OpenLoopSiblingAvailability;

  readonly entryPoints?:
    readonly CreateOpenLoopSiblingEntryPointInput[];

  /**
   * Additional lifecycle phases not attached to one entry point.
   */
  readonly phases?:
    readonly OpenLoopSiblingPhase[];

  readonly ordering?:
    {
      readonly before?:
        readonly string[];

      readonly after?:
        readonly string[];
    };

  readonly isolation?:
    OpenLoopSiblingIsolationMode;

  readonly failurePolicy?:
    OpenLoopSiblingFailurePolicy;

  readonly fallbackSiblingIds?:
    readonly string[];

  readonly configuration?:
    CreateOpenLoopSiblingConfigurationInput;

  readonly healthCheck?:
    CreateOpenLoopSiblingHealthCheckInput;

  readonly labels?:
    readonly string[];

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly attribution:
    OpenLoopSiblingMetadataAttribution;

  readonly createdAt:
    string;

  readonly effectiveAt?:
    string;

  readonly expiresAt?:
    string;

  readonly supersedes?:
    readonly OpenLoopSiblingMetadataId[];

  readonly supersededBy?:
    readonly OpenLoopSiblingMetadataId[];
}


/**
 * Create one canonical immutable sibling-metadata declaration.
 */
export function createOpenLoopSiblingMetadata(
  input:
    CreateOpenLoopSiblingMetadataInput,
): OpenLoopSiblingMetadata {
  validateCreateInput(
    input,
  );

  const entryPoints =
    Object.freeze(
      (
        input.entryPoints
        ?? []
      ).map(
        entryPoint =>
          Object.freeze({
            id:
              entryPoint.id,

            protocol:
              entryPoint.protocol,

            reference:
              entryPoint.reference,

            phases:
              Object.freeze([
                ...entryPoint.phases,
              ]),

            capabilityIds:
              frozenStrings(
                entryPoint.capabilityIds
                ?? [],
              ),

            optional:
              entryPoint.optional
              ?? false,
          }),
      ),
    );

  const phases =
    uniqueStrings([
      ...(input.phases
        ?? []),

      ...entryPoints.flatMap(
        entryPoint =>
          entryPoint.phases,
      ),
    ]) as readonly OpenLoopSiblingPhase[];

  const metadata:
    OpenLoopSiblingMetadata = {
      id:
        input.id,

      type:
        OPENLOOP_SIBLING_METADATA_TYPE,

      status:
        input.status
        ?? "draft",

      siblingId:
        input.siblingId,

      signature:
        input.signature,

      signatureId:
        input.signature.id,

      componentId:
        input.signature.componentId,

      kind:
        input.signature.kind,

      role:
        input.role,

      availability:
        input.availability
        ?? "declared",

      entryPoints,

      phases,

      ordering:
        Object.freeze({
          before:
            frozenStrings(
              input.ordering
                ?.before
              ?? [],
            ),

          after:
            frozenStrings(
              input.ordering
                ?.after
              ?? [],
            ),
        }),

      isolation:
        input.isolation
        ?? "unknown",

      failurePolicy:
        input.failurePolicy
        ?? (
          input.role === "required"
            ? "fail-cycle"
            : "continue"
        ),

      fallbackSiblingIds:
        frozenStrings(
          input.fallbackSiblingIds
          ?? [],
        ),

      configuration:
        Object.freeze({
          requiredKeys:
            frozenStrings(
              input.configuration
                ?.requiredKeys
              ?? [],
            ),

          optionalKeys:
            frozenStrings(
              input.configuration
                ?.optionalKeys
              ?? [],
            ),

          secretKeys:
            frozenStrings(
              input.configuration
                ?.secretKeys
              ?? [],
            ),
        }),

      healthCheck:
        freezeHealthCheck(
          input.healthCheck
          ?? {},
        ),

      labels:
        uniqueStrings([
          ...input.signature.labels,

          ...(input.labels
            ?? []),
        ]),

      evidenceIds:
        uniqueStrings([
          ...input.signature
            .evidenceIds,

          ...(input.evidenceIds
            ?? []),
        ]),

      unknowns:
        uniqueStrings([
          ...input.signature
            .unknowns,

          ...(input.unknowns
            ?? []),
        ]),

      conflicts:
        uniqueStrings([
          ...input.signature
            .conflicts,

          ...(input.conflicts
            ?? []),
        ]),

      attribution:
        freezeAttribution(
          input.attribution,
        ),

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

  assertOpenLoopSiblingMetadata(
    metadata,
  );

  return deepFreeze(
    metadata,
  );
}


/**
 * Validate sibling metadata crossing configuration, transport,
 * repository, composition, or test boundaries.
 */
export function assertOpenLoopSiblingMetadata(
  value:
    unknown,
): asserts value is OpenLoopSiblingMetadata {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_METADATA",
      "OpenLoop sibling metadata must be an ordinary object.",
    );
  }

  if (
    value.type
    !== OPENLOOP_SIBLING_METADATA_TYPE
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_METADATA_TYPE",
      "OpenLoop sibling metadata has an invalid type discriminator.",
      "siblingMetadata.type",
    );
  }

  validateRequiredString(
    value.id,
    "siblingMetadata.id",
  );

  if (
    !isOpenLoopSiblingMetadataStatus(
      value.status,
    )
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_METADATA_STATUS",
      "OpenLoop sibling metadata has an unsupported lifecycle status.",
      "siblingMetadata.status",
    );
  }

  validateStructuralName(
    value.siblingId,
    "siblingMetadata.siblingId",
  );

  assertOpenLoopSignature(
    value.signature,
  );

  validateRequiredString(
    value.signatureId,
    "siblingMetadata.signatureId",
  );

  validateStructuralName(
    value.componentId,
    "siblingMetadata.componentId",
  );

  if (
    !isOpenLoopComponentKind(
      value.kind,
    )
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_KIND",
      "OpenLoop sibling metadata has an unsupported component kind.",
      "siblingMetadata.kind",
    );
  }

  if (
    !isOpenLoopSiblingRole(
      value.role,
    )
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_ROLE",
      "OpenLoop sibling metadata has an unsupported role.",
      "siblingMetadata.role",
    );
  }

  if (
    !isOpenLoopSiblingAvailability(
      value.availability,
    )
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_AVAILABILITY",
      "OpenLoop sibling metadata has an unsupported availability state.",
      "siblingMetadata.availability",
    );
  }

  validateEntryPoints(
    value.entryPoints,
  );

  validatePhases(
    value.phases,
    "siblingMetadata.phases",
  );

  validateOrdering(
    value.ordering,
  );

  if (
    !isOpenLoopSiblingIsolationMode(
      value.isolation,
    )
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_ISOLATION",
      "OpenLoop sibling metadata has an unsupported isolation mode.",
      "siblingMetadata.isolation",
    );
  }

  if (
    !isOpenLoopSiblingFailurePolicy(
      value.failurePolicy,
    )
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_FAILURE_POLICY",
      "OpenLoop sibling metadata has an unsupported failure policy.",
      "siblingMetadata.failurePolicy",
    );
  }

  validateStringCollection(
    value.fallbackSiblingIds,
    "siblingMetadata.fallbackSiblingIds",
  );

  validateConfiguration(
    value.configuration,
  );

  validateHealthCheck(
    value.healthCheck,
  );

  validateStringCollection(
    value.labels,
    "siblingMetadata.labels",
  );

  validateStringCollection(
    value.evidenceIds,
    "siblingMetadata.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "siblingMetadata.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "siblingMetadata.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.createdAt,
    "siblingMetadata.createdAt",
  );

  if (
    value.effectiveAt
    !== undefined
  ) {
    validateTimestamp(
      value.effectiveAt,
      "siblingMetadata.effectiveAt",
    );
  }

  if (
    value.expiresAt !== undefined
  ) {
    validateTimestamp(
      value.expiresAt,
      "siblingMetadata.expiresAt",
    );
  }

  validateStringCollection(
    value.supersedes,
    "siblingMetadata.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "siblingMetadata.supersededBy",
  );

  validateMetadataSemantics(
    value as unknown as
      OpenLoopSiblingMetadata,
  );
}


/**
 * Non-throwing metadata guard.
 */
export function isOpenLoopSiblingMetadata(
  value:
    unknown,
): value is OpenLoopSiblingMetadata {
  try {
    assertOpenLoopSiblingMetadata(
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
export function isOpenLoopSiblingMetadataStatus(
  value:
    unknown,
): value is OpenLoopSiblingMetadataStatus {
  return includesString(
    OPENLOOP_SIBLING_METADATA_STATUSES,
    value,
  );
}


export function isOpenLoopSiblingAvailability(
  value:
    unknown,
): value is OpenLoopSiblingAvailability {
  return includesString(
    OPENLOOP_SIBLING_AVAILABILITY_STATES,
    value,
  );
}


export function isOpenLoopSiblingRole(
  value:
    unknown,
): value is OpenLoopSiblingRole {
  return includesString(
    OPENLOOP_SIBLING_ROLES,
    value,
  );
}


export function isOpenLoopSiblingPhase(
  value:
    unknown,
): value is OpenLoopSiblingPhase {
  return includesString(
    OPENLOOP_SIBLING_PHASES,
    value,
  );
}


export function isOpenLoopEntryPointProtocol(
  value:
    unknown,
): value is OpenLoopEntryPointProtocol {
  return includesString(
    OPENLOOP_ENTRY_POINT_PROTOCOLS,
    value,
  );
}


export function isOpenLoopSiblingFailurePolicy(
  value:
    unknown,
): value is OpenLoopSiblingFailurePolicy {
  return includesString(
    OPENLOOP_SIBLING_FAILURE_POLICIES,
    value,
  );
}


export function isOpenLoopSiblingIsolationMode(
  value:
    unknown,
): value is OpenLoopSiblingIsolationMode {
  return includesString(
    OPENLOOP_SIBLING_ISOLATION_MODES,
    value,
  );
}


/**
 * Return whether the sibling declares participation in one lifecycle
 * phase.
 *
 * This does not invoke an entry point.
 */
export function participatesInOpenLoopPhase(
  metadata:
    OpenLoopSiblingMetadata,

  phase:
    OpenLoopSiblingPhase,
): boolean {
  assertOpenLoopSiblingMetadata(
    metadata,
  );

  if (
    !isOpenLoopSiblingPhase(
      phase,
    )
  ) {
    return false;
  }

  return metadata.phases.includes(
    phase,
  );
}


/**
 * Return entry points participating in one lifecycle phase.
 */
export function getOpenLoopSiblingEntryPoints(
  metadata:
    OpenLoopSiblingMetadata,

  phase:
    OpenLoopSiblingPhase,
): readonly OpenLoopSiblingEntryPoint[] {
  assertOpenLoopSiblingMetadata(
    metadata,
  );

  if (
    !isOpenLoopSiblingPhase(
      phase,
    )
  ) {
    return Object.freeze([]);
  }

  return Object.freeze(
    metadata.entryPoints.filter(
      entryPoint =>
        entryPoint.phases.includes(
          phase,
        ),
    ),
  );
}


/**
 * Return whether metadata declares one capability entry point.
 *
 * The capability must also exist in the component signature.
 */
export function exposesSiblingCapability(
  metadata:
    OpenLoopSiblingMetadata,

  capabilityId:
    string,
): boolean {
  assertOpenLoopSiblingMetadata(
    metadata,
  );

  validateStructuralName(
    capabilityId,
    "capabilityId",
  );

  return metadata.entryPoints.some(
    entryPoint =>
      entryPoint.capabilityIds
        .includes(
          capabilityId,
        ),
  );
}


/**
 * Return whether the sibling is represented as runtime-available.
 *
 * This reads metadata only. It performs no health or availability probe.
 */
export function isOpenLoopSiblingAvailable(
  metadata:
    OpenLoopSiblingMetadata,
): boolean {
  assertOpenLoopSiblingMetadata(
    metadata,
  );

  return (
    metadata.status === "active"
    && (
      metadata.availability
      === "available"
      || metadata.availability
      === "degraded"
    )
  );
}


/**
 * Return whether the sibling metadata is effective at one timestamp.
 *
 * This answers metadata lifecycle only.
 */
export function isOpenLoopSiblingMetadataEffective(
  metadata:
    OpenLoopSiblingMetadata,

  at:
    string,
): boolean {
  assertOpenLoopSiblingMetadata(
    metadata,
  );

  validateTimestamp(
    at,
    "siblingMetadata.evaluationTime",
  );

  const time =
    Date.parse(
      at,
    );

  const effective =
    metadata.effectiveAt
    ?? metadata.createdAt;

  return (
    metadata.status === "active"
    && time >= Date.parse(
      effective,
    )
    && (
      metadata.expiresAt
      === undefined
      || time < Date.parse(
        metadata.expiresAt,
      )
    )
  );
}


/**
 * Validate factory input.
 */
function validateCreateInput(
  input:
    CreateOpenLoopSiblingMetadataInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_METADATA_INPUT",
      "OpenLoop sibling metadata input must be an ordinary object.",
    );
  }

  assertOpenLoopSignature(
    input.signature,
  );

  const entryPoints =
    (
      input.entryPoints
      ?? []
    ).map(
      entryPoint => ({
        id:
          entryPoint.id,

        protocol:
          entryPoint.protocol,

        reference:
          entryPoint.reference,

        phases:
          entryPoint.phases,

        capabilityIds:
          entryPoint.capabilityIds
          ?? [],

        optional:
          entryPoint.optional
          ?? false,
      }),
    );

  const normalized:
    OpenLoopSiblingMetadata = {
      id:
        input.id,

      type:
        OPENLOOP_SIBLING_METADATA_TYPE,

      status:
        input.status
        ?? "draft",

      siblingId:
        input.siblingId,

      signature:
        input.signature,

      signatureId:
        input.signature.id,

      componentId:
        input.signature.componentId,

      kind:
        input.signature.kind,

      role:
        input.role,

      availability:
        input.availability
        ?? "declared",

      entryPoints,

      phases:
        [
          ...new Set([
            ...(input.phases
              ?? []),

            ...entryPoints.flatMap(
              entryPoint =>
                entryPoint.phases,
            ),
          ]),
        ],

      ordering: {
        before:
          input.ordering
            ?.before
          ?? [],

        after:
          input.ordering
            ?.after
          ?? [],
      },

      isolation:
        input.isolation
        ?? "unknown",

      failurePolicy:
        input.failurePolicy
        ?? (
          input.role === "required"
            ? "fail-cycle"
            : "continue"
        ),

      fallbackSiblingIds:
        input.fallbackSiblingIds
        ?? [],

      configuration: {
        requiredKeys:
          input.configuration
            ?.requiredKeys
          ?? [],

        optionalKeys:
          input.configuration
            ?.optionalKeys
          ?? [],

        secretKeys:
          input.configuration
            ?.secretKeys
          ?? [],
      },

      healthCheck: {
        enabled:
          input.healthCheck
            ?.enabled
          ?? false,

        ...(input.healthCheck
          ?.protocol
          !== undefined
          ? {
              protocol:
                input.healthCheck
                  .protocol,
            }
          : {}),

        ...(input.healthCheck
          ?.reference
          !== undefined
          ? {
              reference:
                input.healthCheck
                  .reference,
            }
          : {}),

        ...(input.healthCheck
          ?.timeoutMilliseconds
          !== undefined
          ? {
              timeoutMilliseconds:
                input.healthCheck
                  .timeoutMilliseconds,
            }
          : {}),

        ...(input.healthCheck
          ?.intervalMilliseconds
          !== undefined
          ? {
              intervalMilliseconds:
                input.healthCheck
                  .intervalMilliseconds,
            }
          : {}),
      },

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

  assertOpenLoopSiblingMetadata(
    normalized,
  );
}


/**
 * Validate entry-point collection.
 */
function validateEntryPoints(
  value:
    unknown,
): asserts value is readonly OpenLoopSiblingEntryPoint[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_ENTRY_POINTS",
      "OpenLoop sibling entry points must be an array.",
      "siblingMetadata.entryPoints",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const entryPoint
    of value
  ) {
    if (
      !isOrdinaryRecord(
        entryPoint,
      )
    ) {
      throw siblingMetadataError(
        "INVALID_OPENLOOP_SIBLING_ENTRY_POINT",
        "OpenLoop sibling entry point must be an ordinary object.",
        "siblingMetadata.entryPoints",
      );
    }

    validateStructuralName(
      entryPoint.id,
      "siblingMetadata.entryPoints.id",
    );

    if (
      !isOpenLoopEntryPointProtocol(
        entryPoint.protocol,
      )
    ) {
      throw siblingMetadataError(
        "INVALID_OPENLOOP_ENTRY_POINT_PROTOCOL",
        "OpenLoop sibling entry point has an unsupported protocol.",
        "siblingMetadata.entryPoints.protocol",
      );
    }

    validateRequiredString(
      entryPoint.reference,
      "siblingMetadata.entryPoints.reference",
    );

    validatePhases(
      entryPoint.phases,
      "siblingMetadata.entryPoints.phases",
    );

    if (
      entryPoint.phases.length === 0
    ) {
      throw siblingMetadataError(
        "ENTRY_POINT_WITHOUT_PHASE",
        "OpenLoop sibling entry point requires at least one lifecycle phase.",
        "siblingMetadata.entryPoints.phases",
      );
    }

    validateStringCollection(
      entryPoint.capabilityIds,
      "siblingMetadata.entryPoints.capabilityIds",
    );

    for (
      const capabilityId
      of entryPoint.capabilityIds as
        readonly string[]
    ) {
      validateStructuralName(
        capabilityId,
        "siblingMetadata.entryPoints.capabilityIds",
      );
    }

    if (
      typeof entryPoint.optional
      !== "boolean"
    ) {
      throw siblingMetadataError(
        "INVALID_OPENLOOP_SIBLING_ENTRY_POINT",
        "OpenLoop sibling entry-point optional flag must be boolean.",
        "siblingMetadata.entryPoints.optional",
      );
    }

    identifiers.push(
      entryPoint.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "siblingMetadata.entryPoints",
  );
}


/**
 * Validate lifecycle phases.
 */
function validatePhases(
  value:
    unknown,

  path:
    string,
): asserts value is readonly OpenLoopSiblingPhase[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_PHASES",
      `${path} must be an array.`,
      path,
    );
  }

  for (
    const phase
    of value
  ) {
    if (
      !isOpenLoopSiblingPhase(
        phase,
      )
    ) {
      throw siblingMetadataError(
        "INVALID_OPENLOOP_SIBLING_PHASE",
        `${path} contains an unsupported lifecycle phase.`,
        path,
      );
    }
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
}


/**
 * Validate ordering declarations.
 */
function validateOrdering(
  value:
    unknown,
): asserts value is OpenLoopSiblingOrdering {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_ORDERING",
      "OpenLoop sibling ordering must be an ordinary object.",
      "siblingMetadata.ordering",
    );
  }

  validateStringCollection(
    value.before,
    "siblingMetadata.ordering.before",
  );

  validateStringCollection(
    value.after,
    "siblingMetadata.ordering.after",
  );

  assertNoOverlap(
    value.before as
      readonly string[],
    value.after as
      readonly string[],
    "A sibling cannot be declared both before and after the same sibling.",
    "siblingMetadata.ordering",
  );
}


/**
 * Validate configuration-key declarations.
 */
function validateConfiguration(
  value:
    unknown,
): asserts value is OpenLoopSiblingConfiguration {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_CONFIGURATION",
      "OpenLoop sibling configuration must be an ordinary object.",
      "siblingMetadata.configuration",
    );
  }

  validateConfigurationKeys(
    value.requiredKeys,
    "siblingMetadata.configuration.requiredKeys",
  );

  validateConfigurationKeys(
    value.optionalKeys,
    "siblingMetadata.configuration.optionalKeys",
  );

  validateConfigurationKeys(
    value.secretKeys,
    "siblingMetadata.configuration.secretKeys",
  );

  assertNoOverlap(
    value.requiredKeys as
      readonly string[],
    value.optionalKeys as
      readonly string[],
    "Configuration key cannot be both required and optional.",
    "siblingMetadata.configuration",
  );

  assertNoOverlap(
    value.secretKeys as
      readonly string[],
    value.optionalKeys as
      readonly string[],
    "Secret configuration keys cannot be declared as ordinary optional keys.",
    "siblingMetadata.configuration",
  );
}


/**
 * Validate configuration-key identifiers.
 */
function validateConfigurationKeys(
  value:
    unknown,

  path:
    string,
): asserts value is readonly string[] {
  validateStringCollection(
    value,
    path,
  );

  for (
    const key
    of value
  ) {
    if (
      !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
        key,
      )
    ) {
      throw siblingMetadataError(
        "INVALID_OPENLOOP_CONFIGURATION_KEY",
        `${path} contains an unsupported configuration key.`,
        path,
        [
          key,
        ],
      );
    }
  }
}


/**
 * Validate health-check metadata.
 */
function validateHealthCheck(
  value:
    unknown,
): asserts value is OpenLoopSiblingHealthCheck {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_HEALTH_CHECK",
      "OpenLoop sibling health check must be an ordinary object.",
      "siblingMetadata.healthCheck",
    );
  }

  if (
    typeof value.enabled
    !== "boolean"
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_HEALTH_CHECK",
      "OpenLoop sibling health-check enabled flag must be boolean.",
      "siblingMetadata.healthCheck.enabled",
    );
  }

  if (
    value.protocol !== undefined
    && !isOpenLoopEntryPointProtocol(
      value.protocol,
    )
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_ENTRY_POINT_PROTOCOL",
      "OpenLoop sibling health check has an unsupported protocol.",
      "siblingMetadata.healthCheck.protocol",
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "siblingMetadata.healthCheck.reference",
    );
  }

  if (
    value.timeoutMilliseconds
    !== undefined
  ) {
    validatePositiveInteger(
      value.timeoutMilliseconds,
      "siblingMetadata.healthCheck.timeoutMilliseconds",
    );
  }

  if (
    value.intervalMilliseconds
    !== undefined
  ) {
    validatePositiveInteger(
      value.intervalMilliseconds,
      "siblingMetadata.healthCheck.intervalMilliseconds",
    );
  }

  if (
    value.enabled
    && (
      value.protocol === undefined
      || value.reference === undefined
    )
  ) {
    throw siblingMetadataError(
      "ENABLED_HEALTH_CHECK_WITHOUT_ENDPOINT",
      "Enabled health check requires protocol and reference.",
      "siblingMetadata.healthCheck",
    );
  }

  if (
    !value.enabled
    && (
      value.protocol !== undefined
      || value.reference !== undefined
      || value.timeoutMilliseconds
        !== undefined
      || value.intervalMilliseconds
        !== undefined
    )
  ) {
    throw siblingMetadataError(
      "DISABLED_HEALTH_CHECK_WITH_CONFIGURATION",
      "Disabled health check cannot retain probe configuration.",
      "siblingMetadata.healthCheck",
    );
  }
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is OpenLoopSiblingMetadataAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_ATTRIBUTION",
      "OpenLoop sibling attribution must be an ordinary object.",
      "siblingMetadata.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "siblingMetadata.attribution.observerContextId",
  );

  if (
    value.operationId
    !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "siblingMetadata.attribution.operationId",
    );
  }

  if (
    value.contextId
    !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "siblingMetadata.attribution.contextId",
    );
  }
}


/**
 * Validate cross-field metadata semantics.
 */
function validateMetadataSemantics(
  metadata:
    OpenLoopSiblingMetadata,
): void {
  if (
    metadata.id
    === metadata.siblingId
  ) {
    throw siblingMetadataError(
      "SIBLING_METADATA_ID_COLLISION",
      "Sibling metadata and sibling require distinct identifiers.",
      "siblingMetadata.id",
      [
        metadata.id,
      ],
    );
  }

  if (
    metadata.signatureId
    !== metadata.signature.id
  ) {
    throw siblingMetadataError(
      "SIBLING_SIGNATURE_ID_MISMATCH",
      "Sibling signature identity does not match the embedded signature.",
      "siblingMetadata.signatureId",
    );
  }

  if (
    metadata.componentId
    !== metadata.signature
      .componentId
  ) {
    throw siblingMetadataError(
      "SIBLING_COMPONENT_ID_MISMATCH",
      "Sibling component identity does not match the embedded signature.",
      "siblingMetadata.componentId",
    );
  }

  if (
    metadata.kind
    !== metadata.signature.kind
  ) {
    throw siblingMetadataError(
      "SIBLING_COMPONENT_KIND_MISMATCH",
      "Sibling component kind does not match the embedded signature.",
      "siblingMetadata.kind",
    );
  }

  const signatureCapabilityIds =
    new Set(
      metadata.signature
        .capabilities
        .map(
          capability =>
            capability.id,
        ),
    );

  for (
    const entryPoint
    of metadata.entryPoints
  ) {
    const unknownCapabilityIds =
      entryPoint.capabilityIds
        .filter(
          capabilityId =>
            !signatureCapabilityIds.has(
              capabilityId,
            ),
        );

    if (
      unknownCapabilityIds.length
      > 0
    ) {
      throw siblingMetadataError(
        "ENTRY_POINT_CAPABILITY_NOT_SIGNED",
        "Sibling entry point references capabilities absent from the component signature.",
        "siblingMetadata.entryPoints.capabilityIds",
        unknownCapabilityIds,
      );
    }
  }

  const selfOrdering =
    [
      ...metadata.ordering.before,
      ...metadata.ordering.after,
    ].filter(
      siblingId =>
        siblingId
        === metadata.componentId
        || siblingId
        === metadata.siblingId,
    );

  if (
    selfOrdering.length > 0
  ) {
    throw siblingMetadataError(
      "SELF_REFERENTIAL_SIBLING_ORDERING",
      "A sibling cannot be ordered relative to itself.",
      "siblingMetadata.ordering",
      selfOrdering,
    );
  }

  if (
    metadata.fallbackSiblingIds
      .includes(
        metadata.siblingId,
      )
    || metadata
      .fallbackSiblingIds
      .includes(
        metadata.componentId,
      )
  ) {
    throw siblingMetadataError(
      "SELF_REFERENTIAL_SIBLING_FALLBACK",
      "A sibling cannot use itself as a fallback.",
      "siblingMetadata.fallbackSiblingIds",
    );
  }

  if (
    metadata.failurePolicy
    === "fallback"
    && metadata.fallbackSiblingIds
      .length === 0
  ) {
    throw siblingMetadataError(
      "FALLBACK_POLICY_WITHOUT_SIBLING",
      "Fallback failure policy requires at least one fallback sibling.",
      "siblingMetadata.fallbackSiblingIds",
    );
  }

  if (
    metadata.failurePolicy
    !== "fallback"
    && metadata.fallbackSiblingIds
      .length > 0
  ) {
    throw siblingMetadataError(
      "FALLBACK_SIBLINGS_WITHOUT_POLICY",
      "Fallback siblings require fallback failure policy.",
      "siblingMetadata.failurePolicy",
    );
  }

  if (
    metadata.role === "fallback"
    && metadata.failurePolicy
    === "fallback"
  ) {
    throw siblingMetadataError(
      "RECURSIVE_FALLBACK_ROLE",
      "A fallback sibling cannot require another fallback as its own failure policy.",
      "siblingMetadata",
    );
  }

  if (
    metadata.availability === "unknown"
    && metadata.unknowns.length
    === 0
  ) {
    throw siblingMetadataError(
      "UNKNOWN_AVAILABILITY_WITHOUT_UNKNOWN",
      "Unknown sibling availability requires an explicit unknown.",
      "siblingMetadata.unknowns",
    );
  }

  if (
    metadata.availability
    === "degraded"
    && metadata.conflicts.length === 0
    && metadata.unknowns.length === 0
  ) {
    throw siblingMetadataError(
      "DEGRADED_SIBLING_WITHOUT_LIMITATION",
      "Degraded sibling availability requires an explicit unknown or conflict.",
      "siblingMetadata",
    );
  }

  if (
    metadata.status === "active"
    && metadata.signature.status
    !== "active"
  ) {
    throw siblingMetadataError(
      "ACTIVE_METADATA_WITH_INACTIVE_SIGNATURE",
      "Active sibling metadata requires an active component signature.",
      "siblingMetadata.signature.status",
    );
  }

  if (
    metadata.supersedes.includes(
      metadata.id,
    )
    || metadata.supersededBy
      .includes(
        metadata.id,
      )
  ) {
    throw siblingMetadataError(
      "SELF_SUPERSESSION",
      "Sibling metadata cannot supersede itself.",
      "siblingMetadata",
      [
        metadata.id,
      ],
    );
  }

  assertNoOverlap(
    metadata.supersedes,
    metadata.supersededBy,
    "Sibling metadata cannot both supersede and be superseded by the same metadata record.",
    "siblingMetadata",
  );

  if (
    metadata.status === "superseded"
    && metadata.supersededBy
      .length === 0
  ) {
    throw siblingMetadataError(
      "SUPERSEDED_METADATA_WITHOUT_SUCCESSOR",
      "Superseded sibling metadata must identify a successor.",
      "siblingMetadata.supersededBy",
    );
  }

  if (
    metadata.status !== "superseded"
    && metadata.supersededBy
      .length > 0
  ) {
    throw siblingMetadataError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only superseded sibling metadata may identify a successor.",
      "siblingMetadata.status",
    );
  }

  if (
    metadata.effectiveAt
    !== undefined
    && Date.parse(
      metadata.effectiveAt,
    ) < Date.parse(
      metadata.createdAt,
    )
  ) {
    throw siblingMetadataError(
      "METADATA_EFFECTIVE_BEFORE_CREATION",
      "Sibling metadata cannot become effective before creation.",
      "siblingMetadata.effectiveAt",
    );
  }

  if (
    metadata.expiresAt
    !== undefined
    && Date.parse(
      metadata.expiresAt,
    ) <= Date.parse(
      metadata.effectiveAt
      ?? metadata.createdAt,
    )
  ) {
    throw siblingMetadataError(
      "INVALID_METADATA_EXPIRATION",
      "Sibling metadata expiration must follow its effective boundary.",
      "siblingMetadata.expiresAt",
    );
  }
}


/**
 * Freeze health-check metadata.
 */
function freezeHealthCheck(
  value:
    CreateOpenLoopSiblingHealthCheckInput,
): OpenLoopSiblingHealthCheck {
  return Object.freeze({
    enabled:
      value.enabled
      ?? false,

    ...(value.protocol !== undefined
      ? {
          protocol:
            value.protocol,
        }
      : {}),

    ...(value.reference !== undefined
      ? {
          reference:
            value.reference,
        }
      : {}),

    ...(value.timeoutMilliseconds
      !== undefined
      ? {
          timeoutMilliseconds:
            value.timeoutMilliseconds,
        }
      : {}),

    ...(value.intervalMilliseconds
      !== undefined
      ? {
          intervalMilliseconds:
            value.intervalMilliseconds,
        }
      : {}),
  });
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    OpenLoopSiblingMetadataAttribution,
): OpenLoopSiblingMetadataAttribution {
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
 * Sibling-metadata structural failure vocabulary.
 *
 * These failures represent malformed metadata.
 *
 * They do NOT mean:
 *
 *   - a sibling failed at runtime;
 *   - a sibling is untrusted;
 *   - authority was denied;
 *   - OpenRisk denied execution;
 *   - a declared entry point could not be invoked;
 *   - a health check failed;
 *   - a required secret was unavailable.
 */
export type OpenLoopSiblingMetadataErrorCode =
  | "INVALID_OPENLOOP_SIBLING_METADATA_INPUT"
  | "INVALID_OPENLOOP_SIBLING_METADATA"
  | "INVALID_OPENLOOP_SIBLING_METADATA_TYPE"
  | "INVALID_OPENLOOP_SIBLING_METADATA_STATUS"
  | "INVALID_OPENLOOP_SIBLING_KIND"
  | "INVALID_OPENLOOP_SIBLING_ROLE"
  | "INVALID_OPENLOOP_SIBLING_AVAILABILITY"
  | "INVALID_OPENLOOP_SIBLING_ENTRY_POINTS"
  | "INVALID_OPENLOOP_SIBLING_ENTRY_POINT"
  | "INVALID_OPENLOOP_ENTRY_POINT_PROTOCOL"
  | "ENTRY_POINT_WITHOUT_PHASE"
  | "ENTRY_POINT_CAPABILITY_NOT_SIGNED"
  | "INVALID_OPENLOOP_SIBLING_PHASES"
  | "INVALID_OPENLOOP_SIBLING_PHASE"
  | "INVALID_OPENLOOP_SIBLING_ORDERING"
  | "SELF_REFERENTIAL_SIBLING_ORDERING"
  | "INVALID_OPENLOOP_SIBLING_ISOLATION"
  | "INVALID_OPENLOOP_SIBLING_FAILURE_POLICY"
  | "SELF_REFERENTIAL_SIBLING_FALLBACK"
  | "FALLBACK_POLICY_WITHOUT_SIBLING"
  | "FALLBACK_SIBLINGS_WITHOUT_POLICY"
  | "RECURSIVE_FALLBACK_ROLE"
  | "INVALID_OPENLOOP_SIBLING_CONFIGURATION"
  | "INVALID_OPENLOOP_CONFIGURATION_KEY"
  | "INVALID_OPENLOOP_HEALTH_CHECK"
  | "ENABLED_HEALTH_CHECK_WITHOUT_ENDPOINT"
  | "DISABLED_HEALTH_CHECK_WITH_CONFIGURATION"
  | "INVALID_OPENLOOP_SIBLING_ATTRIBUTION"
  | "SIBLING_METADATA_ID_COLLISION"
  | "SIBLING_SIGNATURE_ID_MISMATCH"
  | "SIBLING_COMPONENT_ID_MISMATCH"
  | "SIBLING_COMPONENT_KIND_MISMATCH"
  | "UNKNOWN_AVAILABILITY_WITHOUT_UNKNOWN"
  | "DEGRADED_SIBLING_WITHOUT_LIMITATION"
  | "ACTIVE_METADATA_WITH_INACTIVE_SIGNATURE"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_METADATA_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "METADATA_EFFECTIVE_BEFORE_CREATION"
  | "INVALID_METADATA_EXPIRATION"
  | "INVALID_OPENLOOP_SIBLING_TIMESTAMP"
  | "INVALID_OPENLOOP_SIBLING_VALUE"
  | "INVALID_OPENLOOP_SIBLING_COUNT"
  | "DUPLICATE_OPENLOOP_SIBLING_VALUE"
  | "OVERLAPPING_OPENLOOP_SIBLING_VALUES";


export interface OpenLoopSiblingMetadataErrorOptions {
  readonly code:
    OpenLoopSiblingMetadataErrorCode;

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
 * Canonical sibling-metadata structural failure.
 */
export class OpenLoopSiblingMetadataError
  extends Error {

  readonly code:
    OpenLoopSiblingMetadataErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      OpenLoopSiblingMetadataErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "OpenLoopSiblingMetadataError";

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
 * Construct a bounded sibling-metadata error.
 */
function siblingMetadataError(
  code:
    OpenLoopSiblingMetadataErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): OpenLoopSiblingMetadataError {
  return new OpenLoopSiblingMetadataError({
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
 * Validate positive duration/count value.
 */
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
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_COUNT",
      `${path} must be a positive safe integer.`,
      path,
    );
  }
}


/**
 * Validate a structural identifier.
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
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_VALUE",
      `${path} contains unsupported characters.`,
      path,
    );
  }
}


/**
 * Validate a string collection.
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
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_VALUE",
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
 * Validate a required string.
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
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_VALUE",
      `${path} cannot be empty.`,
      path,
    );
  }
}


/**
 * Validate a timestamp.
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
    throw siblingMetadataError(
      "INVALID_OPENLOOP_SIBLING_TIMESTAMP",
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
    throw siblingMetadataError(
      "DUPLICATE_OPENLOOP_SIBLING_VALUE",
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
    throw siblingMetadataError(
      "OVERLAPPING_OPENLOOP_SIBLING_VALUES",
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
 * Return immutable de-duplicated strings.
 */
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


/**
 * Copy and freeze validated strings.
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
 * Freeze ordinary sibling-metadata-owned values.
 *
 * The embedded signature is already immutable and remains structurally
 * shared rather than copied into a competing signature representation.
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
