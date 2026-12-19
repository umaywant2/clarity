/**
 * NIMMS / SAI
 * OBSERVE operator.
 *
 * OBSERVE admits attributable material into the structural record
 * boundary without interpreting that material as a relation, decision,
 * resolution, or stabilized state.
 *
 * It performs:
 *
 *   source material
 *       +
 *   source attribution
 *       +
 *   observer attribution
 *       +
 *   explicit evidence boundary
 *       +
 *   lineage attribution
 *       ↓
 *   ObservationRecord
 *
 * OBSERVE does NOT:
 *
 *   - determine whether the material is true;
 *   - determine whether the source is trustworthy;
 *   - infer relationships;
 *   - select between competing interpretations;
 *   - resolve conflicts;
 *   - stabilize a state;
 *   - grant authority;
 *   - classify OpenRisk;
 *   - persist the resulting record;
 *   - turn model-generated material into direct observation.
 *
 * Core invariants:
 *
 *   recorded observation != truth
 *   source identity      != observer identity
 *   observer identity    != authority
 *   generated            != observed
 *   metadata             != evidence
 *   input reference      != consumed input
 *   operator output      != persisted record
 */

import type {
  ObservationMetadata,
  ObservationParent,
  ObservationRecord,
  ObservationSource,
} from "../records/observation";

import {
  createObservationRecord,
  isObservationEpistemicStatus,
  isObservationParentRelation,
  isObservationSourceKind,
} from "../records/observation";

import type {
  SaiOperator,
  SaiOperatorRequest,
  SaiOperatorResult,
  SaiOperatorRuntime,
} from "./operator";

import {
  canOperatorConsumeRecord,
  completeOperatorResult,
  createOperatorOutputRecord,
  createSaiOperator,
  rejectOperatorResult,
} from "./operator";


/**
 * Canonical operator identity.
 */
export const OBSERVE_OPERATOR =
  "OBSERVE" as const;


/**
 * Input accepted by OBSERVE.
 *
 * `content`
 *     Material to preserve without interpretation.
 *
 * `source`
 *     Origin of the material. This may differ from the observer that
 *     admitted it.
 *
 * `epistemicStatus`
 *     Posture retained by the resulting observation. `inferred` is not
 *     admitted by ObservationRecord.
 *
 * `parentRecords`
 *     Explicitly consumed records from which the observation was
 *     imported, generated, corrected, or referenced.
 *
 * `evidenceIds`
 *     Evidence identifiers attributable to the output record.
 *
 * `observationId`
 *     Optional caller-supplied record identifier. When omitted, the
 *     runtime creates one.
 *
 * `lineageRecordId`
 *     Optional caller-supplied lineage identifier. When omitted, the
 *     runtime creates one.
 */
export interface ObserveInput<
  TContent = unknown,
> {
  readonly content:
    TContent;

  readonly source:
    ObservationSource;

  readonly epistemicStatus:
    ObservationRecord[
      "epistemicStatus"
    ];

  readonly observedAt?:
    string;

  readonly metadata?:
    ObservationMetadata;

  readonly labels?:
    readonly string[];

  readonly parentRecords?:
    readonly ObservationParent[];

  readonly evidenceIds?:
    readonly string[];

  readonly observationId?:
    string;

  readonly lineageRecordId?:
    string;
}


/**
 * OBSERVE output.
 *
 * The record is complete and immutable, but not persisted.
 */
export interface ObserveOutput<
  TContent = unknown,
> {
  readonly observation:
    ObservationRecord<TContent>;

  readonly persisted:
    false;
}


/**
 * Specialized OBSERVE request.
 */
export type ObserveRequest<
  TContent = unknown,
> =
  SaiOperatorRequest<
    ObserveInput<TContent>
  >
  & {
    readonly operator:
      typeof OBSERVE_OPERATOR;
  };


/**
 * Specialized OBSERVE result.
 */
export type ObserveResult<
  TContent = unknown,
> =
  SaiOperatorResult<
    ObserveOutput<TContent>
  >;


/**
 * Canonical OBSERVE operator interface.
 */
export type ObserveOperator<
  TContent = unknown,
> =
  SaiOperator<
    typeof OBSERVE_OPERATOR,
    ObserveInput<TContent>,
    ObserveOutput<TContent>
  >;


/**
 * Optional OBSERVE extension hook.
 *
 * The hook may reject malformed domain-specific content before a record
 * is produced. It must not mutate the request, grant authority, access
 * persistence, or return transformed content.
 */
export interface ObserveContentValidator<
  TContent = unknown,
> {
  validate(
    content:
      TContent,

    request:
      ObserveRequest<TContent>,
  ):
    | void
    | Promise<void>;
}


/**
 * OBSERVE construction options.
 */
export interface CreateObserveOperatorOptions<
  TContent = unknown,
> {
  readonly validateContent?:
    ObserveContentValidator<TContent>;

  /**
   * Optional maximum metadata depth enforced before canonical record
   * construction.
   *
   * ObservationRecord already requires JSON-compatible, acyclic
   * metadata. This additional bound prevents unusually deep metadata
   * from becoming an operator-level resource hazard.
   *
   * Defaults to 32.
   */
  readonly maximumMetadataDepth?:
    number;
}


/**
 * Create the canonical OBSERVE operator.
 *
 * The operator is deterministic except for the injected runtime clock
 * and identifier generator.
 */
export function createObserveOperator<
  TContent = unknown,
>(
  options:
    CreateObserveOperatorOptions<TContent> = {},
): ObserveOperator<TContent> {
  const maximumMetadataDepth =
    options.maximumMetadataDepth
    ?? 32;

  validateMaximumMetadataDepth(
    maximumMetadataDepth,
  );

  return createSaiOperator({
    name:
      OBSERVE_OPERATOR,

    async execute(
      request:
        ObserveRequest<TContent>,

      runtime:
        SaiOperatorRuntime,
    ): Promise<
      ObserveResult<TContent>
    > {
      validateObserveRequest(
        request,
        maximumMetadataDepth,
      );

      if (
        options.validateContent
        !== undefined
      ) {
        await options.validateContent
          .validate(
            request.input.content,
            request,
          );
      }

      const observationId =
        request.input.observationId
        ?? runtime.createId(
          "observation",
        );

      const lineageRecordId =
        request.input.lineageRecordId
        ?? runtime.createId(
          "lineage",
        );

      validateGeneratedIdentifier(
        observationId,
        "input.observationId",
        request,
      );

      validateGeneratedIdentifier(
        lineageRecordId,
        "input.lineageRecordId",
        request,
      );

      if (
        observationId
        === lineageRecordId
      ) {
        throw observeError(
          "OBSERVATION_LINEAGE_ID_COLLISION",
          "Observation and lineage records must have distinct identifiers.",
          request,
          "input.lineageRecordId",
          [
            observationId,
          ],
        );
      }

      const recordedAt =
        runtime.now();

      validateRuntimeTimestamp(
        recordedAt,
        request,
      );

      const parentRecords =
        request.input.parentRecords
        ?? [];

      const consumedRecordIds =
        parentRecords.map(
          parent =>
            parent.id,
        );

      const evidenceIds =
        request.input.evidenceIds
        ?? [];

      /*
       * Parent records represent consumed structural material.
       *
       * Merely listing a record in request.inputRecords does not mean
       * OBSERVE consumed it.
       */
      for (
        const parent
        of parentRecords
      ) {
        if (
          !canOperatorConsumeRecord(
            request,
            parent.id,
          )
        ) {
          throw observeError(
            "OBSERVE_PARENT_NOT_AVAILABLE",
            `OBSERVE parent ${parent.id} is outside the admitted evidence boundary.`,
            request,
            "input.parentRecords",
            [
              parent.id,
            ],
          );
        }
      }

      /*
       * Output evidence may be attributable without being consumed as a
       * parent record, but it must still be admitted by the request
       * boundary.
       */
      for (
        const evidenceId
        of evidenceIds
      ) {
        if (
          !canOperatorConsumeRecord(
            request,
            evidenceId,
          )
        ) {
          throw observeError(
            "OBSERVE_EVIDENCE_NOT_AVAILABLE",
            `OBSERVE evidence ${evidenceId} is outside the admitted evidence boundary.`,
            request,
            "input.evidenceIds",
            [
              evidenceId,
            ],
          );
        }
      }

      const observation =
        createObservationRecord({
          id:
            observationId,

          epistemicStatus:
            request.input
              .epistemicStatus,

          source:
            request.input.source,

          observer: {
            id:
              request.context
                .observer.id,

            kind:
              request.context
                .observer.type,

            source:
              request.context
                .observer.source,

            ...(request.context
              .observer.label
              !== undefined
              ? {
                  label:
                    request.context
                      .observer.label,
                }
              : {}),
          },

          content:
            request.input.content,

          evidence: {
            included:
              request.context
                .evidence
                .included,

            excluded:
              request.context
                .evidence
                .excluded,

            permittedDomains:
              request.context
                .evidence
                .permittedDomains,

            closed:
              request.context
                .evidence
                .closed,
          },

          metadata:
            request.input.metadata
            ?? {},

          labels:
            mergeUniqueStrings(
              request.context.labels,
              request.input.labels
              ?? [],
            ),

          ...(request.input.observedAt
            !== undefined
            ? {
                observedAt:
                  request.input
                    .observedAt,
              }
            : {}),

          recordedAt,

          lineage: {
            recordId:
              lineageRecordId,

            operationId:
              request.id,

            contextId:
              request.context.id,

            parents:
              parentRecords,

            supersedes:
              correctedObservationIds(
                parentRecords,
              ),

            supersededBy:
              [],
          },
        });

      /*
       * The kernel output record contains the complete canonical
       * ObservationRecord as its content.
       *
       * This remains a proposed structural output until a downstream
       * repository accepts it.
       */
      const outputRecord =
        createOperatorOutputRecord({
          id:
            observation.id,

          type:
            observation.type,

          epistemicStatus:
            observation
              .epistemicStatus,

          content:
            observation,

          parentIds:
            parentRecords.map(
              parent =>
                parent.id,
            ),

          evidenceIds,
        });

      return completeOperatorResult(
        request,
        runtime,
        {
          outcome:
            "recorded",

          output:
            Object.freeze({
              observation,

              persisted:
                false as const,
            }),

          outputRecords: [
            outputRecord,
          ],

          consumedRecordIds,

          unknowns:
            request.input
              .epistemicStatus
            === "unknown"
              ? [
                  observation.id,
                ]
              : [],

          conflicts:
            [],
        },
      );
    },
  });
}


/**
 * Build an explicit rejected OBSERVE result.
 *
 * This helper is available to application/operator composition when
 * material is structurally reviewable but must not be admitted as an
 * active observation.
 *
 * Malformed input should still throw ObserveOperatorError instead.
 */
export function rejectObservation<
  TContent = unknown,
>(
  request:
    ObserveRequest<TContent>,

  runtime:
    SaiOperatorRuntime,

  input: {
    readonly reason:
      string;

    readonly consumedRecordIds?:
      readonly string[];

    readonly unknowns?:
      readonly string[];

    readonly conflicts?:
      readonly string[];
  },
): ObserveResult<TContent> {
  validateRequiredString(
    input.reason,
    "rejection.reason",
    request,
  );

  return rejectOperatorResult(
    request,
    runtime,
    {
      output:
        Object.freeze({
          observation:
            undefined as unknown as
              ObservationRecord<TContent>,

          persisted:
            false as const,

          reason:
            input.reason,
        }) as unknown as
          ObserveOutput<TContent>,

      consumedRecordIds:
        input.consumedRecordIds
        ?? [],

      unknowns:
        input.unknowns
        ?? [],

      conflicts:
        input.conflicts
        ?? [],
    },
  );
}


/**
 * Validate the OBSERVE-specific request body.
 */
function validateObserveRequest<
  TContent,
>(
  request:
    ObserveRequest<TContent>,

  maximumMetadataDepth:
    number,
): void {
  if (
    request.input === null
    || typeof request.input
    !== "object"
  ) {
    throw observeError(
      "INVALID_OBSERVE_INPUT",
      "OBSERVE input must be an object.",
      request,
      "input",
    );
  }

  if (
    !Object.prototype
      .hasOwnProperty
      .call(
        request.input,
        "content",
      )
  ) {
    throw observeError(
      "OBSERVE_CONTENT_REQUIRED",
      "OBSERVE requires content.",
      request,
      "input.content",
    );
  }

  if (
    !isObservationSourceKind(
      request.input.source
        ?.kind,
    )
  ) {
    throw observeError(
      "INVALID_OBSERVE_SOURCE",
      "OBSERVE source has an unsupported kind.",
      request,
      "input.source.kind",
    );
  }

  validateRequiredString(
    request.input.source.id,
    "input.source.id",
    request,
  );

  if (
    request.input.source
      .reference
    !== undefined
  ) {
    validateRequiredString(
      request.input.source
        .reference,
      "input.source.reference",
      request,
    );
  }

  if (
    !isObservationEpistemicStatus(
      request.input
        .epistemicStatus,
    )
  ) {
    throw observeError(
      "INVALID_OBSERVE_EPISTEMIC_STATUS",
      "OBSERVE cannot admit inferred or unsupported epistemic status.",
      request,
      "input.epistemicStatus",
    );
  }

  /*
   * Model source and model observer each retain generated posture.
   */
  if (
    (
      request.input.source.kind
      === "model"
      || request.context
        .observer.type
      === "model"
    )
    && request.input
      .epistemicStatus
      !== "generated"
  ) {
    throw observeError(
      "MODEL_OBSERVATION_NOT_GENERATED",
      "Model-produced material must retain generated epistemic status.",
      request,
      "input.epistemicStatus",
    );
  }

  /*
   * Kernel context and requested observation posture may differ only
   * when context is unknown.
   *
   * This prevents a generated or declared context from silently
   * promoting material to directly observed.
   */
  if (
    request.context
      .epistemicStatus
    !== "unknown"
    && request.context
      .epistemicStatus
    !== request.input
      .epistemicStatus
  ) {
    throw observeError(
      "OBSERVE_CONTEXT_STATUS_MISMATCH",
      "OBSERVE input epistemic status must match the kernel context posture.",
      request,
      "input.epistemicStatus",
    );
  }

  if (
    request.input.observedAt
    !== undefined
  ) {
    validateTimestamp(
      request.input.observedAt,
      "input.observedAt",
      request,
    );
  }

  if (
    request.input.observationId
    !== undefined
  ) {
    validateRequiredString(
      request.input.observationId,
      "input.observationId",
      request,
    );
  }

  if (
    request.input.lineageRecordId
    !== undefined
  ) {
    validateRequiredString(
      request.input
        .lineageRecordId,
      "input.lineageRecordId",
      request,
    );
  }

  validateStringCollection(
    request.input.labels
    ?? [],
    "input.labels",
    request,
  );

  validateStringCollection(
    request.input.evidenceIds
    ?? [],
    "input.evidenceIds",
    request,
  );

  validateParents(
    request.input.parentRecords
    ?? [],
    request,
  );

  validateMetadataDepth(
    request.input.metadata
    ?? {},
    maximumMetadataDepth,
    request,
  );

  assertNoOverlap(
    (
      request.input.parentRecords
      ?? []
    ).map(
      parent =>
        parent.id,
    ),
    request.context.evidence
      .excluded,
    "OBSERVE parent records cannot be excluded evidence.",
    request,
    "input.parentRecords",
  );

  assertNoOverlap(
    request.input.evidenceIds
    ?? [],
    request.context.evidence
      .excluded,
    "OBSERVE output evidence cannot be excluded.",
    request,
    "input.evidenceIds",
  );
}


/**
 * Validate explicit parent relationships.
 */
function validateParents(
  parents:
    readonly ObservationParent[],

  request:
    ObserveRequest,
): void {
  if (
    !Array.isArray(
      parents,
    )
  ) {
    throw observeError(
      "INVALID_OBSERVE_PARENTS",
      "OBSERVE parent records must be an array.",
      request,
      "input.parentRecords",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const parent
    of parents
  ) {
    if (
      parent === null
      || typeof parent
      !== "object"
    ) {
      throw observeError(
        "INVALID_OBSERVE_PARENT",
        "OBSERVE parent must be an object.",
        request,
        "input.parentRecords",
      );
    }

    validateRequiredString(
      parent.id,
      "input.parentRecords.id",
      request,
    );

    if (
      !isObservationParentRelation(
        parent.relation,
      )
    ) {
      throw observeError(
        "INVALID_OBSERVE_PARENT_RELATION",
        "OBSERVE parent has an unsupported relationship.",
        request,
        "input.parentRecords.relation",
        [
          parent.id,
        ],
      );
    }

    identifiers.push(
      parent.id,
    );
  }

  assertUniqueStrings(
    identifiers,
    "input.parentRecords",
    request,
  );
}


/**
 * Return observations explicitly corrected by this observation.
 */
function correctedObservationIds(
  parents:
    readonly ObservationParent[],
): readonly string[] {
  return Object.freeze(
    parents
      .filter(
        parent =>
          parent.relation
          === "corrects",
      )
      .map(
        parent =>
          parent.id,
      ),
  );
}


/**
 * Validate the configured maximum metadata depth.
 */
function validateMaximumMetadataDepth(
  value: number,
): void {
  if (
    !Number.isSafeInteger(value)
    || value < 1
  ) {
    throw new ObserveOperatorError({
      code: "INVALID_OBSERVE_VALUE",
      message:
        "maximumMetadataDepth must be a positive safe integer.",
      path:
        "options.maximumMetadataDepth",
    });
  }
}

/**
 * Validate bounded metadata depth.
 *
 * Full JSON compatibility and cycle detection remain owned by
 * createObservationRecord().
 */
function validateMetadataDepth(
  metadata:
    ObservationMetadata,

  maximumDepth:
    number,

  request:
    ObserveRequest,
): void {
  const visit = (
    value:
      unknown,

    depth:
      number,
  ): void => {
    if (
      depth > maximumDepth
    ) {
      throw observeError(
        "OBSERVE_METADATA_TOO_DEEP",
        `OBSERVE metadata exceeds the maximum depth of ${maximumDepth}.`,
        request,
        "input.metadata",
      );
    }

    if (
      value === null
      || typeof value
      !== "object"
    ) {
      return;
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
      visit(
        child,
        depth + 1,
      );
    }
  };

  visit(
    metadata,
    0,
  );
}


/**
 * OBSERVE error vocabulary.
 *
 * These failures represent malformed operator input or violated OBSERVE
 * boundaries.
 *
 * They do not mean:
 *
 *   - an observation is false;
 *   - a source is untrustworthy;
 *   - evidence is semantically insufficient;
 *   - an observation conflicts with another observation;
 *   - OpenRisk denied execution;
 *   - authority was denied.
 */
export type ObserveOperatorErrorCode =
  | "INVALID_OBSERVE_INPUT"
  | "OBSERVE_CONTENT_REQUIRED"
  | "INVALID_OBSERVE_SOURCE"
  | "INVALID_OBSERVE_EPISTEMIC_STATUS"
  | "MODEL_OBSERVATION_NOT_GENERATED"
  | "OBSERVE_CONTEXT_STATUS_MISMATCH"
  | "INVALID_OBSERVE_PARENTS"
  | "INVALID_OBSERVE_PARENT"
  | "INVALID_OBSERVE_PARENT_RELATION"
  | "OBSERVE_PARENT_NOT_AVAILABLE"
  | "OBSERVE_EVIDENCE_NOT_AVAILABLE"
  | "OBSERVATION_LINEAGE_ID_COLLISION"
  | "OBSERVE_METADATA_TOO_DEEP"
  | "INVALID_OBSERVE_TIMESTAMP"
  | "INVALID_OBSERVE_VALUE"
  | "DUPLICATE_OBSERVE_VALUE"
  | "OVERLAPPING_OBSERVE_VALUES";


export interface ObserveOperatorErrorOptions {
  readonly code:
    ObserveOperatorErrorCode;

  readonly message:
    string;

  readonly requestId?:
    string;

  readonly contextId?:
    string;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  readonly cause?:
    unknown;
}


/**
 * Canonical OBSERVE-specific failure.
 */
export class ObserveOperatorError
  extends Error {

  readonly code:
    ObserveOperatorErrorCode;

  readonly operator =
    OBSERVE_OPERATOR;

  readonly requestId?:
    string;

  readonly contextId?:
    string;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      ObserveOperatorErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ObserveOperatorError";

    this.code =
      options.code;

    if (
      options.requestId
      !== undefined
    ) {
      this.requestId =
        options.requestId;
    }

    if (
      options.contextId
      !== undefined
    ) {
      this.contextId =
        options.contextId;
    }

    if (
      options.path
      !== undefined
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
      options.cause
      !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


/**
 * Construct a request-attributed OBSERVE error.
 */
function observeError(
  code:
    ObserveOperatorErrorCode,

  message:
    string,

  request:
    ObserveRequest,

  path?:
    string,

  identifiers?:
    readonly string[],
): ObserveOperatorError {
  return new ObserveOperatorError({
    code,
    message,

    requestId:
      request.id,

    contextId:
      request.context.id,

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
 * Validate a runtime-generated identifier.
 */
function validateGeneratedIdentifier(
  value:
    string,

  path:
    string,

  request:
    ObserveRequest,
): void {
  validateRequiredString(
    value,
    path,
    request,
  );
}


/**
 * Validate the injected runtime clock.
 */
function validateRuntimeTimestamp(
  value:
    string,

  request:
    ObserveRequest,
): void {
  validateTimestamp(
    value,
    "runtime.now()",
    request,
  );

  if (
    Date.parse(
      value,
    )
    < Date.parse(
      request.requestedAt,
    )
  ) {
    throw observeError(
      "INVALID_OBSERVE_TIMESTAMP",
      "OBSERVE completion time cannot precede its request.",
      request,
      "runtime.now()",
    );
  }
}


/**
 * Validate one timestamp.
 */
function validateTimestamp(
  value:
    unknown,

  path:
    string,

  request:
    ObserveRequest,
): asserts value is string {
  if (
    typeof value
    !== "string"
    || Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw observeError(
      "INVALID_OBSERVE_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      request,
      path,
    );
  }
}


/**
 * Validate a required string.
 */
function validateRequiredString(
  value:
    unknown,

  path:
    string,

  request:
    ObserveRequest,
): asserts value is string {
  if (
    typeof value
    !== "string"
    || value.trim().length
    === 0
  ) {
    throw observeError(
      "INVALID_OBSERVE_VALUE",
      `${path} cannot be empty.`,
      request,
      path,
    );
  }
}


/**
 * Validate a string collection.
 */
function validateStringCollection(
  values:
    unknown,

  path:
    string,

  request:
    ObserveRequest,
): asserts values is readonly string[] {
  if (
    !Array.isArray(
      values,
    )
  ) {
    throw observeError(
      "INVALID_OBSERVE_VALUE",
      `${path} must be an array.`,
      request,
      path,
    );
  }

  for (
    const value
    of values
  ) {
    validateRequiredString(
      value,
      path,
      request,
    );
  }

  assertUniqueStrings(
    values as readonly string[],
    path,
    request,
  );
}


/**
 * Ensure values are unique.
 */
function assertUniqueStrings(
  values:
    readonly string[],

  path:
    string,

  request:
    ObserveRequest,
): void {
  const duplicates =
    duplicateValues(
      values,
    );

  if (
    duplicates.length > 0
  ) {
    throw observeError(
      "DUPLICATE_OBSERVE_VALUE",
      `${path} contains duplicate values.`,
      request,
      path,
      duplicates,
    );
  }
}


/**
 * Ensure two structural collections do not overlap.
 */
function assertNoOverlap(
  first:
    readonly string[],

  second:
    readonly string[],

  message:
    string,

  request:
    ObserveRequest,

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
          value =>
            secondSet.has(
              value,
            ),
        ),
      ),
    ];

  if (
    overlap.length > 0
  ) {
    throw observeError(
      "OVERLAPPING_OBSERVE_VALUES",
      message,
      request,
      path,
      overlap,
    );
  }
}


/**
 * Merge two validated string collections while preserving order.
 *
 * Context labels take precedence in ordering. Duplicate labels across
 * the two sources are collapsed because they carry the same structural
 * meaning.
 */
function mergeUniqueStrings(
  first:
    readonly string[],

  second:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...new Set([
      ...first,
      ...second,
    ]),
  ]);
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
