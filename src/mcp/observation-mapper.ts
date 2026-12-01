/**
 * NIMMS / MCP
 * Canonical observation-to-MCP mapping boundary.
 *
 * The observation mapper translates canonical persisted observations into
 * portable MCP resource representations.
 *
 * It preserves:
 *
 *   - observation identity;
 *   - observation kind and custom kind;
 *   - explicit subject identity;
 *   - observation key and value;
 *   - description;
 *   - source provenance;
 *   - observation time;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - reasoning attribution;
 *   - repository version metadata when supplied;
 *   - portable immutable values.
 *
 * It does NOT:
 *
 *   - infer observations;
 *   - establish factual truth;
 *   - persist observations;
 *   - query repositories;
 *   - rank sources;
 *   - verify provenance;
 *   - resolve conflicts;
 *   - reinterpret timestamps;
 *   - authorize resource access;
 *   - convert observations into model instructions;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   observation mapped       != observation verified
 *   observation exposed      != observation authorized
 *   source preserved         != source trusted
 *   value preserved          != value true
 *   timestamp preserved      != timestamp independently verified
 *   evidence referenced      != evidence verified
 *   MCP resource             != canonical repository
 *   resource contents        != semantic interpretation
 */

import type {
  ObservationRecord,
  ObservationValue,
  StoredObservation,
} from "../persistence/observation-repository";

import {
  assertObservationRecord,
} from "../persistence/observation-repository";

import type {
  ToolValue,
} from "../tools/tool";

import {
  isToolValue,
} from "../tools/tool";


/**
 * URI scheme used for canonical observation resources.
 */
export const MCP_OBSERVATION_URI_SCHEME =
  "nimms-observation" as const;


/**
 * Default observation MIME type.
 */
export const MCP_OBSERVATION_MIME_TYPE =
  "application/vnd.nimms.observation+json" as const;


/**
 * Structural discriminator for the portable observation representation.
 */
export const MCP_OBSERVATION_TYPE =
  "nimms-mcp-observation" as const;


/**
 * MCP-compatible embedded resource.
 *
 * Kept local rather than tied to one SDK package so the canonical MCP
 * layer remains portable.
 */
export interface McpEmbeddedResource {
  readonly type:
    "resource";

  readonly resource:
    McpTextResourceContents;
}


/**
 * MCP-compatible text resource contents.
 */
export interface McpTextResourceContents {
  readonly uri:
    string;

  readonly mimeType?:
    string;

  readonly text:
    string;
}


/**
 * MCP resource descriptor.
 */
export interface McpObservationResource {
  readonly uri:
    string;

  readonly name:
    string;

  readonly title?:
    string;

  readonly description?:
    string;

  readonly mimeType?:
    string;

  readonly annotations?:
    {
      readonly audience?:
        readonly (
          | "user"
          | "assistant"
        )[];

      readonly priority?:
        number;
    };
}


/**
 * Portable observation projection.
 *
 * This projection retains canonical semantic fields without exposing
 * repository implementation behavior.
 */
export interface McpMappedObservation {
  readonly type:
    typeof MCP_OBSERVATION_TYPE;

  readonly id:
    string;

  readonly kind:
    ObservationRecord["kind"];

  readonly customKind?:
    string;

  readonly subject:
    {
      readonly id:
        string;

      readonly kind:
        ObservationRecord["subject"]["kind"];

      readonly customKind?:
        string;

      readonly label?:
        string;
    };

  readonly key:
    string;

  readonly value:
    ObservationValue;

  readonly description:
    string;

  readonly source:
    {
      readonly kind:
        ObservationRecord["source"]["kind"];

      readonly id?:
        string;

      readonly providerReference?:
        string;

      readonly operationReference?:
        string;
    };

  readonly observedAt:
    string;

  readonly tags:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    ObservationRecord["attribution"];

  readonly createdAt:
    string;

  readonly updatedAt:
    string;
}


/**
 * Stored observation projection.
 *
 * Storage version and storedAt remain explicit metadata. They do not
 * replace observedAt.
 */
export interface McpMappedStoredObservation {
  readonly observation:
    McpMappedObservation;

  readonly repositoryVersion:
    string;

  readonly storedAt:
    string;
}


/**
 * Mapping options.
 */
export interface MapObservationOptions {
  /**
   * Optional URI prefix.
   *
   * The default produces:
   *
   *   nimms-observation://<encoded observation ID>
   */
  readonly uriPrefix?:
    string;

  /**
   * Optional resource title override.
   */
  readonly title?:
    string;

  /**
   * Optional MCP audience annotation.
   */
  readonly audience?:
    readonly (
      | "user"
      | "assistant"
    )[];

  /**
   * Optional MCP resource priority.
   *
   * This is presentation metadata and does not rank truth,
   * trustworthiness, or semantic importance.
   */
  readonly priority?:
    number;
}


/**
 * Map one canonical observation into its portable MCP projection.
 */
export function mapObservationToMcp(
  observation:
    ObservationRecord,
): McpMappedObservation {
  assertObservationRecord(
    observation,
  );

  const mapped:
    McpMappedObservation = {
    type:
      MCP_OBSERVATION_TYPE,

    id:
      observation.id,

    kind:
      observation.kind,

    ...(observation.customKind
      !== undefined
      ? {
          customKind:
            observation.customKind,
        }
      : {}),

    subject:
      deepFreeze({
        id:
          observation.subject.id,

        kind:
          observation.subject.kind,

        ...(observation.subject.customKind
          !== undefined
          ? {
              customKind:
                observation.subject.customKind,
            }
          : {}),

        ...(observation.subject.label
          !== undefined
          ? {
              label:
                observation.subject.label,
            }
          : {}),
      }),

    key:
      observation.key,

    value:
      cloneObservationValue(
        observation.value,
      ),

    description:
      observation.description,

    source:
      deepFreeze({
        kind:
          observation.source.kind,

        ...(observation.source.id
          !== undefined
          ? {
              id:
                observation.source.id,
            }
          : {}),

        ...(observation.source.providerReference
          !== undefined
          ? {
              providerReference:
                observation.source
                  .providerReference,
            }
          : {}),

        ...(observation.source.operationReference
          !== undefined
          ? {
              operationReference:
                observation.source
                  .operationReference,
            }
          : {}),
      }),

    observedAt:
      observation.observedAt,

    tags:
      frozenStrings(
        observation.tags,
      ),

    evidenceIds:
      frozenStrings(
        observation.evidenceIds,
      ),

    assumptionIds:
      frozenStrings(
        observation.assumptionIds,
      ),

    unknowns:
      frozenStrings(
        observation.unknowns,
      ),

    conflicts:
      frozenStrings(
        observation.conflicts,
      ),

    attribution:
      deepFreeze({
        ...observation.attribution,
      }),

    createdAt:
      observation.createdAt,

    updatedAt:
      observation.updatedAt,
  };

  assertMcpMappedObservation(
    mapped,
  );

  return deepFreeze(
    mapped,
  );
}


/**
 * Map a stored observation without collapsing storage time or storage
 * version into observation semantics.
 */
export function mapStoredObservationToMcp(
  stored:
    StoredObservation,
): McpMappedStoredObservation {
  validateStoredObservation(
    stored,
  );

  const mapped:
    McpMappedStoredObservation = {
    observation:
      mapObservationToMcp(
        stored.observation,
      ),

    repositoryVersion:
      stored.version,

    storedAt:
      stored.storedAt,
  };

  assertMcpMappedStoredObservation(
    mapped,
  );

  return deepFreeze(
    mapped,
  );
}


/**
 * Map one observation to an MCP resource descriptor.
 */
export function mapObservationToMcpResource(
  observation:
    ObservationRecord,

  options:
    MapObservationOptions = {},
): McpObservationResource {
  assertObservationRecord(
    observation,
  );

  validateMapOptions(
    options,
  );

  const resource:
    McpObservationResource = {
    uri:
      createObservationUri(
        observation.id,
        options.uriPrefix,
      ),

    name:
      observation.key,

    title:
      options.title
      ?? observation.subject.label
      ?? observation.key,

    description:
      observation.description,

    mimeType:
      MCP_OBSERVATION_MIME_TYPE,

    ...(
      options.audience !== undefined
      || options.priority !== undefined
        ? {
            annotations: {
              ...(options.audience
                !== undefined
                ? {
                    audience:
                      Object.freeze([
                        ...options.audience,
                      ]),
                  }
                : {}),

              ...(options.priority
                !== undefined
                ? {
                    priority:
                      options.priority,
                  }
                : {}),
            },
          }
        : {}
    ),
  };

  assertMcpObservationResource(
    resource,
  );

  return deepFreeze(
    resource,
  );
}


/**
 * Map one observation to MCP resource contents.
 */
export function mapObservationToMcpResourceContents(
  observation:
    ObservationRecord,

  options:
    MapObservationOptions = {},
): McpTextResourceContents {
  assertObservationRecord(
    observation,
  );

  validateMapOptions(
    options,
  );

  const mapped =
    mapObservationToMcp(
      observation,
    );

  const contents:
    McpTextResourceContents = {
    uri:
      createObservationUri(
        observation.id,
        options.uriPrefix,
      ),

    mimeType:
      MCP_OBSERVATION_MIME_TYPE,

    text:
      serializePortableValue(
        mapped as unknown as ToolValue,
      ),
  };

  assertMcpTextResourceContents(
    contents,
  );

  return deepFreeze(
    contents,
  );
}


/**
 * Map one stored observation to resource contents including explicit
 * repository metadata.
 */
export function mapStoredObservationToMcpResourceContents(
  stored:
    StoredObservation,

  options:
    MapObservationOptions = {},
): McpTextResourceContents {
  validateStoredObservation(
    stored,
  );

  validateMapOptions(
    options,
  );

  const mapped =
    mapStoredObservationToMcp(
      stored,
    );

  const contents:
    McpTextResourceContents = {
    uri:
      createObservationUri(
        stored.observation.id,
        options.uriPrefix,
      ),

    mimeType:
      MCP_OBSERVATION_MIME_TYPE,

    text:
      serializePortableValue(
        mapped as unknown as ToolValue,
      ),
  };

  assertMcpTextResourceContents(
    contents,
  );

  return deepFreeze(
    contents,
  );
}


/**
 * Map one observation to an MCP embedded-resource content block.
 */
export function mapObservationToMcpEmbeddedResource(
  observation:
    ObservationRecord,

  options:
    MapObservationOptions = {},
): McpEmbeddedResource {
  const resource:
    McpEmbeddedResource = {
    type:
      "resource",

    resource:
      mapObservationToMcpResourceContents(
        observation,
        options,
      ),
  };

  assertMcpEmbeddedResource(
    resource,
  );

  return deepFreeze(
    resource,
  );
}


/**
 * Map zero or more observations while preserving input order.
 *
 * Ordering carries no implied semantic relevance.
 */
export function mapObservationsToMcpResources(
  observations:
    readonly ObservationRecord[],

  options:
    MapObservationOptions = {},
): readonly McpObservationResource[] {
  validateObservationCollection(
    observations,
  );

  validateMapOptions(
    options,
  );

  return Object.freeze(
    observations.map(
      observation =>
        mapObservationToMcpResource(
          observation,
          options,
        ),
    ),
  );
}


/**
 * Map zero or more observations into MCP embedded resources while
 * preserving input order.
 */
export function mapObservationsToMcpEmbeddedResources(
  observations:
    readonly ObservationRecord[],

  options:
    MapObservationOptions = {},
): readonly McpEmbeddedResource[] {
  validateObservationCollection(
    observations,
  );

  validateMapOptions(
    options,
  );

  return Object.freeze(
    observations.map(
      observation =>
        mapObservationToMcpEmbeddedResource(
          observation,
          options,
        ),
    ),
  );
}


/**
 * Create the canonical observation resource URI.
 */
export function createObservationUri(
  observationId:
    string,

  prefix:
    string = `${MCP_OBSERVATION_URI_SCHEME}://`,
): string {
  validateRequiredString(
    observationId,
    "observationId",
  );

  validateUriPrefix(
    prefix,
  );

  return `${prefix}${encodeURIComponent(
    observationId,
  )}`;
}


/**
 * Validate one mapped observation.
 */
export function assertMcpMappedObservation(
  value:
    unknown,
): asserts value is McpMappedObservation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_MAPPED_OBSERVATION",
      "Mapped MCP observation must be an ordinary object.",
    );
  }

  if (
    value.type
    !== MCP_OBSERVATION_TYPE
  ) {
    throw mapperError(
      "INVALID_MCP_MAPPED_OBSERVATION_TYPE",
      "Mapped MCP observation has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "mcpObservation.id",
  );

  validateRequiredString(
    value.kind,
    "mcpObservation.kind",
  );

  if (
    value.customKind !== undefined
  ) {
    validateRequiredString(
      value.customKind,
      "mcpObservation.customKind",
    );
  }

  validateMappedSubject(
    value.subject,
  );

  validateRequiredString(
    value.key,
    "mcpObservation.key",
  );

  if (
    !isObservationValue(
      value.value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_OBSERVATION_VALUE",
      "Mapped MCP observation value must remain portable.",
    );
  }

  validateRequiredString(
    value.description,
    "mcpObservation.description",
  );

  validateMappedSource(
    value.source,
  );

  validateTimestamp(
    value.observedAt,
    "mcpObservation.observedAt",
  );

  validateStringCollection(
    value.tags,
    "mcpObservation.tags",
  );

  validateStringCollection(
    value.evidenceIds,
    "mcpObservation.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "mcpObservation.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "mcpObservation.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "mcpObservation.conflicts",
  );

  if (
    !isOrdinaryRecord(
      value.attribution,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_OBSERVATION_ATTRIBUTION",
      "Mapped MCP observation attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.attribution.observerContextId,
    "mcpObservation.attribution.observerContextId",
  );

  validateTimestamp(
    value.createdAt,
    "mcpObservation.createdAt",
  );

  validateTimestamp(
    value.updatedAt,
    "mcpObservation.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.createdAt,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_OBSERVATION_TIME",
      "Mapped observation updatedAt cannot precede createdAt.",
    );
  }
}


/**
 * Non-throwing observation guard.
 */
export function isMcpMappedObservation(
  value:
    unknown,
): value is McpMappedObservation {
  try {
    assertMcpMappedObservation(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Stored-observation guard.
 */
export function assertMcpMappedStoredObservation(
  value:
    unknown,
): asserts value is McpMappedStoredObservation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_MAPPED_STORED_OBSERVATION",
      "Mapped stored observation must be an ordinary object.",
    );
  }

  assertMcpMappedObservation(
    value.observation,
  );

  validateRequiredString(
    value.repositoryVersion,
    "mcpStoredObservation.repositoryVersion",
  );

  validateTimestamp(
    value.storedAt,
    "mcpStoredObservation.storedAt",
  );
}


/**
 * Resource descriptor guard.
 */
export function assertMcpObservationResource(
  value:
    unknown,
): asserts value is McpObservationResource {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_OBSERVATION_RESOURCE",
      "MCP observation resource must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.uri,
    "mcpObservationResource.uri",
  );

  validateRequiredString(
    value.name,
    "mcpObservationResource.name",
  );

  if (
    value.title !== undefined
  ) {
    validateRequiredString(
      value.title,
      "mcpObservationResource.title",
    );
  }

  if (
    value.description !== undefined
  ) {
    validateRequiredString(
      value.description,
      "mcpObservationResource.description",
    );
  }

  if (
    value.mimeType !== undefined
  ) {
    validateRequiredString(
      value.mimeType,
      "mcpObservationResource.mimeType",
    );
  }

  if (
    value.annotations !== undefined
  ) {
    validateAnnotations(
      value.annotations,
    );
  }
}


/**
 * Resource-content guard.
 */
export function assertMcpTextResourceContents(
  value:
    unknown,
): asserts value is McpTextResourceContents {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_OBSERVATION_CONTENTS",
      "MCP text resource contents must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.uri,
    "mcpResourceContents.uri",
  );

  if (
    value.mimeType !== undefined
  ) {
    validateRequiredString(
      value.mimeType,
      "mcpResourceContents.mimeType",
    );
  }

  if (
    typeof value.text !== "string"
  ) {
    throw mapperError(
      "INVALID_MCP_OBSERVATION_CONTENTS",
      "MCP resource text must be a string.",
    );
  }
}


/**
 * Embedded-resource guard.
 */
export function assertMcpEmbeddedResource(
  value:
    unknown,
): asserts value is McpEmbeddedResource {
  if (
    !isOrdinaryRecord(
      value,
    )
    || value.type !== "resource"
  ) {
    throw mapperError(
      "INVALID_MCP_EMBEDDED_OBSERVATION",
      "MCP embedded observation must be a resource content block.",
    );
  }

  assertMcpTextResourceContents(
    value.resource,
  );
}


/**
 * Original stored-observation validation.
 *
 * ObservationRecord is validated by its canonical persistence boundary.
 */
function validateStoredObservation(
  value:
    unknown,
): asserts value is StoredObservation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_STORED_OBSERVATION",
      "Stored observation must be an ordinary object.",
    );
  }

  assertObservationRecord(
    value.observation,
  );

  validateRequiredString(
    value.version,
    "storedObservation.version",
  );

  validateTimestamp(
    value.storedAt,
    "storedObservation.storedAt",
  );
}


/**
 * Collection validation.
 */
function validateObservationCollection(
  value:
    unknown,
): asserts value is readonly ObservationRecord[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_OBSERVATION_COLLECTION",
      "Observation collection must be an array.",
    );
  }

  const ids:
    string[] =
    [];

  for (
    const observation
    of value
  ) {
    assertObservationRecord(
      observation,
    );

    ids.push(
      observation.id,
    );
  }

  assertUniqueStrings(
    ids,
    "observations.ids",
  );
}


/**
 * Mapping-option validation.
 */
function validateMapOptions(
  value:
    unknown,
): asserts value is MapObservationOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_OBSERVATION_MAPPER_OPTIONS",
      "Observation mapper options must be an ordinary object.",
    );
  }

  if (
    value.uriPrefix !== undefined
  ) {
    validateUriPrefix(
      value.uriPrefix,
    );
  }

  if (
    value.title !== undefined
  ) {
    validateRequiredString(
      value.title,
      "observationMapper.title",
    );
  }

  if (
    value.audience !== undefined
  ) {
    if (
      !Array.isArray(
        value.audience,
      )
      || value.audience.length === 0
    ) {
      throw mapperError(
        "INVALID_MCP_OBSERVATION_AUDIENCE",
        "Observation resource audience must be a non-empty array.",
      );
    }

    for (
      const audience
      of value.audience
    ) {
      if (
        audience !== "user"
        && audience !== "assistant"
      ) {
        throw mapperError(
          "INVALID_MCP_OBSERVATION_AUDIENCE",
          "Observation resource audience contains an unsupported value.",
        );
      }
    }

    assertUniqueStrings(
      value.audience,
      "observationMapper.audience",
    );
  }

  if (
    value.priority !== undefined
  ) {
    validatePriority(
      value.priority,
    );
  }
}


/**
 * Resource annotation validation.
 */
function validateAnnotations(
  value:
    unknown,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_OBSERVATION_ANNOTATIONS",
      "MCP observation annotations must be an ordinary object.",
    );
  }

  if (
    value.audience !== undefined
  ) {
    if (
      !Array.isArray(
        value.audience,
      )
    ) {
      throw mapperError(
        "INVALID_MCP_OBSERVATION_AUDIENCE",
        "MCP observation audience must be an array.",
      );
    }

    for (
      const audience
      of value.audience
    ) {
      if (
        audience !== "user"
        && audience !== "assistant"
      ) {
        throw mapperError(
          "INVALID_MCP_OBSERVATION_AUDIENCE",
          "MCP observation audience contains an unsupported value.",
        );
      }
    }

    assertUniqueStrings(
      value.audience,
      "mcpObservationResource.annotations.audience",
    );
  }

  if (
    value.priority !== undefined
  ) {
    validatePriority(
      value.priority,
    );
  }
}


/**
 * Mapped subject validation.
 */
function validateMappedSubject(
  value:
    unknown,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_OBSERVATION_SUBJECT",
      "Mapped observation subject must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "mcpObservation.subject.id",
  );

  validateRequiredString(
    value.kind,
    "mcpObservation.subject.kind",
  );

  if (
    value.customKind !== undefined
  ) {
    validateRequiredString(
      value.customKind,
      "mcpObservation.subject.customKind",
    );
  }

  if (
    value.label !== undefined
  ) {
    validateRequiredString(
      value.label,
      "mcpObservation.subject.label",
    );
  }
}


/**
 * Mapped source validation.
 */
function validateMappedSource(
  value:
    unknown,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_OBSERVATION_SOURCE",
      "Mapped observation source must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.kind,
    "mcpObservation.source.kind",
  );

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "mcpObservation.source.id",
        value.id,
      ],
      [
        "mcpObservation.source.providerReference",
        value.providerReference,
      ],
      [
        "mcpObservation.source.operationReference",
        value.operationReference,
      ],
    ] as const
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        path,
      );
    }
  }
}


/**
 * URI handling.
 */
function validateUriPrefix(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "observationMapper.uriPrefix",
  );

  if (
    !/^[A-Za-z][A-Za-z0-9+.-]*:\/\/.+$/.test(
      value,
    )
    && !/^[A-Za-z][A-Za-z0-9+.-]*:\/\/$/.test(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_OBSERVATION_URI_PREFIX",
      "Observation URI prefix must begin with a URI scheme followed by ://.",
    );
  }

  if (
    !value.endsWith(
      "/",
    )
    && !value.endsWith(
      "://",
    )
  ) {
    throw mapperError(
      "INVALID_MCP_OBSERVATION_URI_PREFIX",
      "Observation URI prefix must end with / or ://.",
    );
  }
}


/**
 * Error vocabulary.
 */
export type McpObservationMapperErrorCode =
  | "INVALID_MCP_OBSERVATION_MAPPER_OPTIONS"
  | "INVALID_MCP_MAPPED_OBSERVATION"
  | "INVALID_MCP_MAPPED_OBSERVATION_TYPE"
  | "INVALID_MCP_MAPPED_STORED_OBSERVATION"
  | "INVALID_MCP_STORED_OBSERVATION"
  | "INVALID_MCP_OBSERVATION_COLLECTION"
  | "INVALID_MCP_OBSERVATION_RESOURCE"
  | "INVALID_MCP_OBSERVATION_CONTENTS"
  | "INVALID_MCP_EMBEDDED_OBSERVATION"
  | "INVALID_MCP_OBSERVATION_SUBJECT"
  | "INVALID_MCP_OBSERVATION_SOURCE"
  | "INVALID_MCP_OBSERVATION_VALUE"
  | "INVALID_MCP_OBSERVATION_ATTRIBUTION"
  | "INVALID_MCP_OBSERVATION_ANNOTATIONS"
  | "INVALID_MCP_OBSERVATION_AUDIENCE"
  | "INVALID_MCP_OBSERVATION_URI_PREFIX"
  | "INVALID_MCP_OBSERVATION_PRIORITY"
  | "INVALID_MCP_OBSERVATION_TIME"
  | "INVALID_MCP_OBSERVATION_TIMESTAMP"
  | "INVALID_MCP_OBSERVATION_FIELD"
  | "DUPLICATE_MCP_OBSERVATION_VALUE"
  | "MCP_OBSERVATION_SERIALIZATION_FAILED";


export interface McpObservationMapperErrorOptions {
  readonly code:
    McpObservationMapperErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical observation-mapping failure.
 */
export class McpObservationMapperError
  extends Error {

  readonly code:
    McpObservationMapperErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      McpObservationMapperErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "McpObservationMapperError";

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


function mapperError(
  code:
    McpObservationMapperErrorCode,

  message:
    string,

  path?:
    string,
): McpObservationMapperError {
  return new McpObservationMapperError({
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
 * Serialization.
 */
function serializePortableValue(
  value:
    ToolValue,
): string {
  try {
    return JSON.stringify(
      value,
    );
  } catch (
    cause:
      unknown
  ) {
    throw new McpObservationMapperError({
      code:
        "MCP_OBSERVATION_SERIALIZATION_FAILED",

      message:
        "Mapped observation could not be serialized.",

      cause,
    });
  }
}


/**
 * Portable observation handling.
 */
function isObservationValue(
  value:
    unknown,
): value is ObservationValue {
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
      isObservationValue,
    );
  }

  return (
    isOrdinaryRecord(
      value,
    )
    && Object.values(
      value,
    ).every(
      isObservationValue,
    )
  );
}


function cloneObservationValue(
  value:
    ObservationValue,
): ObservationValue {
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
        cloneObservationValue,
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
          cloneObservationValue(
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
function validatePriority(
  value:
    unknown,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isFinite(
      value,
    )
    || value < 0
    || value > 1
  ) {
    throw mapperError(
      "INVALID_MCP_OBSERVATION_PRIORITY",
      "MCP resource priority must be between 0 and 1.",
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
    throw mapperError(
      "INVALID_MCP_OBSERVATION_FIELD",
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
    throw mapperError(
      "INVALID_MCP_OBSERVATION_FIELD",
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
    throw mapperError(
      "INVALID_MCP_OBSERVATION_TIMESTAMP",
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
      throw mapperError(
        "DUPLICATE_MCP_OBSERVATION_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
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
