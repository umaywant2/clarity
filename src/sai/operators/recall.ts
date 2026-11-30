/**
 * NIMMS / SAI
 * RECALL operator.
 *
 * RECALL retrieves attributable structural records through an explicit
 * read-only recall provider and returns validated recall results.
 *
 * It performs:
 *
 *   explicit recall query
 *       +
 *   admitted evidence boundary
 *       +
 *   injected read-only provider
 *       +
 *   result validation
 *       ↓
 *   recalled structural records
 *
 * RECALL may produce:
 *
 *   - one or more recalled records;
 *   - a bounded partial result;
 *   - an explicit no-result outcome.
 *
 * It does NOT:
 *
 *   - persist records;
 *   - mutate recalled records;
 *   - create replacement records;
 *   - manufacture missing records;
 *   - treat retrieval as truth;
 *   - treat ranking as relevance proof;
 *   - treat recency as correctness;
 *   - infer lineage from similarity;
 *   - widen a closed evidence boundary;
 *   - grant authority;
 *   - classify OpenRisk;
 *   - invoke models or tools implicitly.
 *
 * Core invariants:
 *
 *   recalled          != true
 *   recalled          != current
 *   recalled          != relevant
 *   absent            != nonexistent
 *   no result         != runtime failure
 *   partial result    != complete history
 *   ranked first      != preferred truth
 *   reference         != lineage
 *   read access       != mutation authority
 */

import type {
  SaiRecord,
} from "../records";

import {
  assertSaiRecord,
  isSaiRecord,
} from "../records";

import type {
  SaiEpistemicState,
  SaiRecordType,
} from "../vocabulary";

import {
  isSaiEpistemicState,
  isSaiRecordType,
} from "../vocabulary";

import type {
  SaiOperator,
  SaiOperatorRequest,
  SaiOperatorResult,
  SaiOperatorRuntime,
} from "./operator";

import {
  canOperatorConsumeRecord,
  completeOperatorResult,
  createSaiOperator,
} from "./operator";


/**
 * Canonical operator identity.
 */
export const RECALL_OPERATOR =
  "RECALL" as const;


/**
 * Recall matching strategy.
 *
 * `exact`
 *     Match explicit identifiers or exact structural fields.
 *
 * `filtered`
 *     Match declared type, status, label, branch, or time filters.
 *
 * `related`
 *     Return records through explicit lineage or relationship edges.
 *
 * `historical`
 *     Return attributable historical or superseded structure.
 *
 * `latest`
 *     Return the provider's latest attributable version under the
 *     declared filters.
 *
 * `search`
 *     Use provider-supported structural search.
 *
 * These strategies describe retrieval behavior only. They do not
 * establish relevance, truth, or authority.
 */
export const RECALL_MODES =
  Object.freeze([
    "exact",
    "filtered",
    "related",
    "historical",
    "latest",
    "search",
  ] as const);


export type RecallMode =
  typeof RECALL_MODES[number];


/**
 * Relationship direction used by related recall.
 */
export const RECALL_DIRECTIONS =
  Object.freeze([
    "incoming",
    "outgoing",
    "both",
  ] as const);


export type RecallDirection =
  typeof RECALL_DIRECTIONS[number];


/**
 * Provider completion state.
 *
 * `complete`
 *     Provider completed the declared bounded query.
 *
 * `partial`
 *     Provider returned an attributable subset and explicitly reports
 *     that the bounded query was not completed.
 */
export const RECALL_COMPLETENESS_STATES =
  Object.freeze([
    "complete",
    "partial",
  ] as const);


export type RecallCompleteness =
  typeof RECALL_COMPLETENESS_STATES[number];


/**
 * Time boundary applied to recall.
 */
export interface RecallTimeRange {
  readonly from?:
    string;

  readonly to?:
    string;
}


/**
 * Explicit recall filters.
 *
 * Filters are intentionally structural. Domain-specific content search
 * remains the responsibility of the injected provider.
 */
export interface RecallFilters {
  readonly recordTypes?:
    readonly SaiRecordType[];

  readonly epistemicStates?:
    readonly SaiEpistemicState[];

  readonly labels?:
    readonly string[];

  readonly branchIds?:
    readonly string[];

  readonly statuses?:
    readonly string[];

  readonly timeRange?:
    RecallTimeRange;
}


/**
 * Explicit structural recall query.
 */
export interface RecallQuery {
  readonly mode:
    RecallMode;

  /**
   * Explicit canonical record identifiers.
   *
   * Required for exact mode.
   */
  readonly recordIds?:
    readonly string[];

  /**
   * Structural search text interpreted only by the injected provider.
   *
   * Required for search mode.
   */
  readonly text?:
    string;

  /**
   * Anchor records used by related and historical recall.
   */
  readonly anchorIds?:
    readonly string[];

  readonly direction?:
    RecallDirection;

  readonly relations?:
    readonly string[];

  readonly filters?:
    RecallFilters;

  /**
   * Maximum number of records requested.
   *
   * The provider may return fewer records. It may not return more.
   */
  readonly limit?:
    number;

  /**
   * Provider-issued continuation token.
   */
  readonly cursor?:
    string;
}


/**
 * Provider request.
 *
 * Context information remains narrow. The provider receives only the
 * query and explicit request/context identities needed for attribution.
 *
 * Authority verification remains outside this provider contract.
 */
export interface RecallProviderRequest {
  readonly requestId:
    string;

  readonly contextId:
    string;

  readonly objectiveId:
    string;

  readonly regimeId:
    string;

  readonly query:
    RecallQuery;

  readonly evidence:
    Readonly<{
      included:
        readonly string[];

      excluded:
        readonly string[];

      permittedDomains:
        readonly string[];

      closed:
        boolean;
    }>;
}


/**
 * One attributable provider result.
 *
 * `record`
 *     Complete canonical record.
 *
 * `matchedBy`
 *     Structural fields or edges responsible for the match.
 *
 * `score`
 *     Optional provider-supplied ordering value. It is not confidence,
 *     truth, or authority.
 */
export interface RecallProviderMatch {
  readonly record:
    SaiRecord;

  readonly matchedBy:
    readonly string[];

  readonly score?:
    number;
}


/**
 * Result returned by the injected recall provider.
 */
export interface RecallProviderResult {
  readonly matches:
    readonly RecallProviderMatch[];

  readonly completeness:
    RecallCompleteness;

  readonly nextCursor?:
    string;

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Read-only recall provider.
 *
 * The provider may be backed by a repository, index, lineage store, test
 * fixture, or application adapter.
 *
 * The provider must not:
 *
 *   - mutate records;
 *   - return malformed canonical records;
 *   - return explicitly excluded records;
 *   - return more than the requested limit;
 *   - infer authority from the query;
 *   - silently claim completeness after a partial retrieval.
 */
export interface RecallProvider {
  recall(
    request:
      RecallProviderRequest,
  ):
    | RecallProviderResult
    | Promise<RecallProviderResult>;
}


/**
 * RECALL request input.
 */
export interface RecallInput {
  readonly query:
    RecallQuery;
}


/**
 * One immutable recalled match returned by RECALL.
 */
export interface RecalledRecord {
  readonly record:
    SaiRecord;

  readonly matchedBy:
    readonly string[];

  readonly score?:
    number;
}


/**
 * Successful RECALL output.
 *
 * Recalled records are existing immutable records. They are returned as
 * output data, not as newly created outputRecords.
 */
export interface RecallOutput {
  readonly records:
    readonly RecalledRecord[];

  readonly completeness:
    RecallCompleteness;

  readonly nextCursor?:
    string;

  readonly recalledAt:
    string;

  readonly persisted:
    false;
}


/**
 * Specialized request and result.
 */
export type RecallRequest =
  SaiOperatorRequest<RecallInput>
  & {
    readonly operator:
      typeof RECALL_OPERATOR;
  };


export type RecallResult =
  SaiOperatorResult<RecallOutput>;


/**
 * Canonical RECALL operator.
 */
export type RecallOperator =
  SaiOperator<
    typeof RECALL_OPERATOR,
    RecallInput,
    RecallOutput
  >;


/**
 * RECALL construction options.
 *
 * A provider is required because the SAI kernel does not own storage or
 * indexing implementations.
 */
export interface CreateRecallOperatorOptions {
  readonly provider:
    RecallProvider;

  /**
   * Maximum recall limit admitted by this operator instance.
   *
   * Defaults to 100.
   */
  readonly maximumLimit?:
    number;
}


/**
 * Create the canonical RECALL operator.
 */
export function createRecallOperator(
  options:
    CreateRecallOperatorOptions,
): RecallOperator {
  validateOptions(
    options,
  );

  const maximumLimit =
    options.maximumLimit
    ?? 100;

  return createSaiOperator({
    name:
      RECALL_OPERATOR,

    async execute(
      request:
        RecallRequest,

      runtime:
        SaiOperatorRuntime,
    ): Promise<RecallResult> {
      validateRecallRequest(
        request,
        maximumLimit,
      );

      const providerResult =
        await options.provider
          .recall(
            Object.freeze({
              requestId:
                request.id,

              contextId:
                request.context.id,

              objectiveId:
                request.context
                  .objective.id,

              regimeId:
                request.context
                  .regime.id,

              query:
                freezeQuery(
                  request.input.query,
                ),

              evidence:
                Object.freeze({
                  included:
                    frozenStrings(
                      request.context
                        .evidence
                        .included,
                    ),

                  excluded:
                    frozenStrings(
                      request.context
                        .evidence
                        .excluded,
                    ),

                  permittedDomains:
                    frozenStrings(
                      request.context
                        .evidence
                        .permittedDomains,
                    ),

                  closed:
                    request.context
                      .evidence
                      .closed,
                }),
            }),
          );

      const result =
        validateAndFreezeProviderResult(
          providerResult,
          request,
        );

      const recalledAt =
        runtime.now();

      validateTimestamp(
        recalledAt,
        "runtime.now()",
        request,
      );

      if (
        Date.parse(
          recalledAt,
        )
        < Date.parse(
          request.requestedAt,
        )
      ) {
        throw recallError(
          "RECALL_COMPLETED_BEFORE_REQUEST",
          "RECALL completion cannot precede its request.",
          request,
          "runtime.now()",
        );
      }

      const recalledIds =
        result.matches.map(
          match =>
            match.record.id,
        );

      return completeOperatorResult(
        request,
        runtime,
        {
          outcome:
            result.matches.length > 0
              ? "recalled"
              : "no-result",

          output:
            Object.freeze({
              records:
                result.matches,

              completeness:
                result.completeness,

              ...(result.nextCursor
                !== undefined
                ? {
                    nextCursor:
                      result.nextCursor,
                  }
                : {}),

              recalledAt,

              persisted:
                false as const,
            }),

          /*
           * Recalled records are read and returned by the provider.
           * They therefore count as consumed records only when they were
           * explicitly available under the operator evidence boundary.
           *
           * Open evidence scopes may return undeclared records, but the
           * reusable operator contract does not allow undeclared
           * consumed IDs. Those records remain output data and are not
           * reported as consumed unless explicitly admitted.
           */
          consumedRecordIds:
            recalledIds.filter(
              identifier =>
                canOperatorConsumeRecord(
                  request,
                  identifier,
                ),
            ),

          unknowns:
            result.unknowns,

          conflicts:
            result.conflicts,

          /*
           * RECALL creates no canonical records.
           *
           * Existing recalled records must never be represented as new
           * outputRecords because that would imply creation or proposed
           * persistence.
           */
          outputRecords:
            [],
        },
      );
    },
  });
}


/**
 * Runtime guards.
 */
export function isRecallMode(
  value:
    unknown,
): value is RecallMode {
  return includesString(
    RECALL_MODES,
    value,
  );
}


export function isRecallDirection(
  value:
    unknown,
): value is RecallDirection {
  return includesString(
    RECALL_DIRECTIONS,
    value,
  );
}


export function isRecallCompleteness(
  value:
    unknown,
): value is RecallCompleteness {
  return includesString(
    RECALL_COMPLETENESS_STATES,
    value,
  );
}


/**
 * Validate operator construction.
 */
function validateOptions(
  options:
    CreateRecallOperatorOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
    || !isOrdinaryRecord(
      options.provider,
    )
    || typeof options.provider
      .recall
    !== "function"
  ) {
    throw new RecallOperatorError({
      code:
        "INVALID_RECALL_PROVIDER",

      message:
        "RECALL requires a provider with recall().",
    });
  }

  validateLimitWithoutRequest(
    options.maximumLimit
    ?? 100,
    "maximumLimit",
  );
}


/**
 * Validate the RECALL request.
 */
function validateRecallRequest(
  request:
    RecallRequest,

  maximumLimit:
    number,
): void {
  if (
    !isOrdinaryRecord(
      request.input,
    )
  ) {
    throw recallError(
      "INVALID_RECALL_INPUT",
      "RECALL input must be an ordinary object.",
      request,
      "input",
    );
  }

  validateQuery(
    request.input.query,
    request,
    maximumLimit,
  );
}


/**
 * Validate one recall query.
 */
function validateQuery(
  value:
    unknown,

  request:
    RecallRequest,

  maximumLimit:
    number,
): asserts value is RecallQuery {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw recallError(
      "INVALID_RECALL_QUERY",
      "Recall query must be an ordinary object.",
      request,
      "input.query",
    );
  }

  if (
    !isRecallMode(
      value.mode,
    )
  ) {
    throw recallError(
      "INVALID_RECALL_MODE",
      "Recall query has an unsupported mode.",
      request,
      "input.query.mode",
    );
  }

  validateStringCollection(
    value.recordIds
    ?? [],
    "input.query.recordIds",
    request,
  );

  validateStringCollection(
    value.anchorIds
    ?? [],
    "input.query.anchorIds",
    request,
  );

  validateStringCollection(
    value.relations
    ?? [],
    "input.query.relations",
    request,
  );

  if (
    value.text !== undefined
  ) {
    validateRequiredString(
      value.text,
      "input.query.text",
      request,
    );
  }

  if (
    value.direction
    !== undefined
    && !isRecallDirection(
      value.direction,
    )
  ) {
    throw recallError(
      "INVALID_RECALL_DIRECTION",
      "Recall query has an unsupported direction.",
      request,
      "input.query.direction",
    );
  }

  if (
    value.filters !== undefined
  ) {
    validateFilters(
      value.filters,
      request,
    );
  }

  if (
    value.limit !== undefined
  ) {
    validateLimit(
      value.limit,
      maximumLimit,
      request,
    );
  }

  if (
    value.cursor !== undefined
  ) {
    validateRequiredString(
      value.cursor,
      "input.query.cursor",
      request,
    );
  }

  switch (
    value.mode
  ) {
    case "exact":
      if (
        (
          value.recordIds
          ?? []
        ).length === 0
      ) {
        throw recallError(
          "EXACT_RECALL_WITHOUT_IDS",
          "Exact recall requires at least one record identifier.",
          request,
          "input.query.recordIds",
        );
      }

      break;

    case "related":
      if (
        (
          value.anchorIds
          ?? []
        ).length === 0
      ) {
        throw recallError(
          "RELATED_RECALL_WITHOUT_ANCHOR",
          "Related recall requires at least one anchor identifier.",
          request,
          "input.query.anchorIds",
        );
      }

      break;

    case "historical":
      if (
        (
          value.anchorIds
          ?? []
        ).length === 0
        && (
          value.recordIds
          ?? []
        ).length === 0
      ) {
        throw recallError(
          "HISTORICAL_RECALL_WITHOUT_ANCHOR",
          "Historical recall requires an anchor or record identifier.",
          request,
          "input.query",
        );
      }

      break;

    case "search":
      if (
        value.text === undefined
      ) {
        throw recallError(
          "SEARCH_RECALL_WITHOUT_TEXT",
          "Search recall requires explicit search text.",
          request,
          "input.query.text",
        );
      }

      break;

    case "filtered":
    case "latest":
      if (
        value.filters === undefined
        && (
          value.recordIds
          ?? []
        ).length === 0
        && (
          value.anchorIds
          ?? []
        ).length === 0
      ) {
        throw recallError(
          "UNBOUNDED_RECALL_QUERY",
          "Filtered and latest recall require explicit filters, record IDs, or anchors.",
          request,
          "input.query",
        );
      }

      break;
  }

  assertNoOverlap(
    value.recordIds
    ?? [],
    request.context
      .evidence
      .excluded,
    "Recall cannot explicitly request excluded record identifiers.",
    request,
    "input.query.recordIds",
  );

  assertNoOverlap(
    value.anchorIds
    ?? [],
    request.context
      .evidence
      .excluded,
    "Recall cannot use excluded records as anchors.",
    request,
    "input.query.anchorIds",
  );

  /*
   * Closed evidence scopes may recall only explicitly included records
   * and anchors.
   */
  if (
    request.context.evidence.closed
  ) {
    for (
      const identifier
      of [
        ...(value.recordIds
          ?? []),

        ...(value.anchorIds
          ?? []),
      ]
    ) {
      if (
        !canOperatorConsumeRecord(
          request,
          identifier,
        )
      ) {
        throw recallError(
          "RECALL_QUERY_OUTSIDE_CLOSED_SCOPE",
          `Recall identifier "${identifier}" is outside the closed evidence boundary.`,
          request,
          "input.query",
          [
            identifier,
          ],
        );
      }
    }
  }
}


/**
 * Validate recall filters.
 */
function validateFilters(
  value:
    unknown,

  request:
    RecallRequest,
): asserts value is RecallFilters {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw recallError(
      "INVALID_RECALL_FILTERS",
      "Recall filters must be an ordinary object.",
      request,
      "input.query.filters",
    );
  }

  if (
    value.recordTypes !== undefined
  ) {
    if (
      !Array.isArray(
        value.recordTypes,
      )
    ) {
      throw recallError(
        "INVALID_RECALL_FILTERS",
        "Recall record types must be an array.",
        request,
        "input.query.filters.recordTypes",
      );
    }

    for (
      const recordType
      of value.recordTypes
    ) {
      if (
        !isSaiRecordType(
          recordType,
        )
      ) {
        throw recallError(
          "INVALID_RECALL_RECORD_TYPE",
          "Recall filter contains an unsupported record type.",
          request,
          "input.query.filters.recordTypes",
        );
      }
    }

    assertUniqueStrings(
      value.recordTypes
      as readonly string[],
      "input.query.filters.recordTypes",
      request,
    );
  }

  if (
    value.epistemicStates
    !== undefined
  ) {
    if (
      !Array.isArray(
        value.epistemicStates,
      )
    ) {
      throw recallError(
        "INVALID_RECALL_FILTERS",
        "Recall epistemic states must be an array.",
        request,
        "input.query.filters.epistemicStates",
      );
    }

    for (
      const epistemicState
      of value.epistemicStates
    ) {
      if (
        !isSaiEpistemicState(
          epistemicState,
        )
      ) {
        throw recallError(
          "INVALID_RECALL_EPISTEMIC_STATE",
          "Recall filter contains an unsupported epistemic state.",
          request,
          "input.query.filters.epistemicStates",
        );
      }
    }

    assertUniqueStrings(
      value.epistemicStates
      as readonly string[],
      "input.query.filters.epistemicStates",
      request,
    );
  }

  validateStringCollection(
    value.labels
    ?? [],
    "input.query.filters.labels",
    request,
  );

  validateStringCollection(
    value.branchIds
    ?? [],
    "input.query.filters.branchIds",
    request,
  );

  validateStringCollection(
    value.statuses
    ?? [],
    "input.query.filters.statuses",
    request,
  );

  if (
    value.timeRange !== undefined
  ) {
    validateTimeRange(
      value.timeRange,
      request,
    );
  }
}


/**
 * Validate recall time range.
 */
function validateTimeRange(
  value:
    unknown,

  request:
    RecallRequest,
): asserts value is RecallTimeRange {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw recallError(
      "INVALID_RECALL_TIME_RANGE",
      "Recall time range must be an ordinary object.",
      request,
      "input.query.filters.timeRange",
    );
  }

  if (
    value.from !== undefined
  ) {
    validateTimestamp(
      value.from,
      "input.query.filters.timeRange.from",
      request,
    );
  }

  if (
    value.to !== undefined
  ) {
    validateTimestamp(
      value.to,
      "input.query.filters.timeRange.to",
      request,
    );
  }

  if (
    value.from === undefined
    && value.to === undefined
  ) {
    throw recallError(
      "EMPTY_RECALL_TIME_RANGE",
      "Recall time range requires a lower or upper boundary.",
      request,
      "input.query.filters.timeRange",
    );
  }

  if (
    value.from !== undefined
    && value.to !== undefined
    && Date.parse(
      value.to,
    )
    < Date.parse(
      value.from,
    )
  ) {
    throw recallError(
      "INVALID_RECALL_TIME_RANGE",
      "Recall time-range end cannot precede its start.",
      request,
      "input.query.filters.timeRange",
    );
  }
}


/**
 * Validate and freeze provider output.
 */
function validateAndFreezeProviderResult(
  value:
    RecallProviderResult,

  request:
    RecallRequest,
): RecallProviderResult {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw recallError(
      "INVALID_RECALL_PROVIDER_RESULT",
      "Recall provider must return an ordinary object.",
      request,
      "providerResult",
    );
  }

  if (
    !Array.isArray(
      value.matches,
    )
  ) {
    throw recallError(
      "INVALID_RECALL_MATCHES",
      "Recall provider matches must be an array.",
      request,
      "providerResult.matches",
    );
  }

  if (
    !isRecallCompleteness(
      value.completeness,
    )
  ) {
    throw recallError(
      "INVALID_RECALL_COMPLETENESS",
      "Recall provider returned an unsupported completeness state.",
      request,
      "providerResult.completeness",
    );
  }

  if (
    value.nextCursor !== undefined
  ) {
    validateRequiredString(
      value.nextCursor,
      "providerResult.nextCursor",
      request,
    );
  }

  if (
    value.completeness === "complete"
    && value.nextCursor !== undefined
  ) {
    throw recallError(
      "COMPLETE_RECALL_WITH_CURSOR",
      "A complete recall result cannot carry a continuation cursor.",
      request,
      "providerResult.nextCursor",
    );
  }

  validateStringCollection(
    value.unknowns,
    "providerResult.unknowns",
    request,
  );

  validateStringCollection(
    value.conflicts,
    "providerResult.conflicts",
    request,
  );

  const recordIds:
    string[] = [];

  const matches =
    value.matches.map(
      match => {
        if (
          !isOrdinaryRecord(
            match,
          )
        ) {
          throw recallError(
            "INVALID_RECALL_MATCH",
            "Recall match must be an ordinary object.",
            request,
            "providerResult.matches",
          );
        }

        if (
          !isSaiRecord(
            match.record,
          )
        ) {
          /*
           * Run the canonical assertion so callers receive the detailed
           * record-specific error when possible.
           */
          assertSaiRecord(
            match.record,
          );

          throw recallError(
            "INVALID_RECALLED_RECORD",
            "Recall provider returned an invalid canonical record.",
            request,
            "providerResult.matches.record",
          );
        }

        validateStringCollection(
          match.matchedBy,
          "providerResult.matches.matchedBy",
          request,
        );

        if (
          match.matchedBy.length === 0
        ) {
          throw recallError(
            "RECALL_MATCH_WITHOUT_BASIS",
            "Every recalled record must identify its match basis.",
            request,
            "providerResult.matches.matchedBy",
            [
              match.record.id,
            ],
          );
        }

        if (
          match.score !== undefined
        ) {
          validateScore(
            match.score,
            request,
          );
        }

        validateReturnedRecord(
          match.record,
          request,
        );

        recordIds.push(
          match.record.id,
        );

        return Object.freeze({
          record:
            match.record,

          matchedBy:
            frozenStrings(
              match.matchedBy,
            ),

          ...(match.score !== undefined
            ? {
                score:
                  match.score,
              }
            : {}),
        });
      },
    );

  assertUniqueStrings(
    recordIds,
    "providerResult.matches",
    request,
  );

  const limit =
    request.input.query.limit;

  if (
    limit !== undefined
    && matches.length > limit
  ) {
    throw recallError(
      "RECALL_PROVIDER_EXCEEDED_LIMIT",
      "Recall provider returned more records than requested.",
      request,
      "providerResult.matches",
    );
  }

  validateExactRecallResult(
    matches,
    request,
  );

  return Object.freeze({
    matches:
      Object.freeze(
        matches,
      ),

    completeness:
      value.completeness,

    ...(value.nextCursor
      !== undefined
      ? {
          nextCursor:
            value.nextCursor,
        }
      : {}),

    unknowns:
      frozenStrings(
        value.unknowns,
      ),

    conflicts:
      frozenStrings(
        value.conflicts,
      ),
  });
}


/**
 * Validate one provider-returned record against the evidence boundary
 * and declared filters.
 */
function validateReturnedRecord(
  record:
    SaiRecord,

  request:
    RecallRequest,
): void {
  if (
    request.context.evidence
      .excluded
      .includes(
        record.id,
      )
  ) {
    throw recallError(
      "RECALL_PROVIDER_RETURNED_EXCLUDED_RECORD",
      `Recall provider returned excluded record "${record.id}".`,
      request,
      "providerResult.matches.record",
      [
        record.id,
      ],
    );
  }

  if (
    request.context.evidence.closed
    && !canOperatorConsumeRecord(
      request,
      record.id,
    )
  ) {
    throw recallError(
      "RECALL_PROVIDER_WIDENED_CLOSED_SCOPE",
      `Recall provider returned record "${record.id}" outside the closed evidence boundary.`,
      request,
      "providerResult.matches.record",
      [
        record.id,
      ],
    );
  }

  const filters =
    request.input.query.filters;

  if (
    filters?.recordTypes
    !== undefined
    && !filters.recordTypes
      .includes(
        record.type,
      )
  ) {
    throw recallError(
      "RECALL_PROVIDER_IGNORED_TYPE_FILTER",
      `Recall provider returned record "${record.id}" outside the declared type filter.`,
      request,
      "providerResult.matches.record",
      [
        record.id,
      ],
    );
  }

  if (
    filters?.epistemicStates
    !== undefined
    && "epistemicStatus"
      in record
    && !filters.epistemicStates
      .includes(
        record.epistemicStatus,
      )
  ) {
    throw recallError(
      "RECALL_PROVIDER_IGNORED_EPISTEMIC_FILTER",
      `Recall provider returned record "${record.id}" outside the declared epistemic filter.`,
      request,
      "providerResult.matches.record",
      [
        record.id,
      ],
    );
  }

  if (
    filters?.labels
    !== undefined
    && "labels" in record
  ) {
    const recordLabels =
      record.labels;

    const missingLabels =
      filters.labels.filter(
        label =>
          !recordLabels.includes(
            label,
          ),
      );

    if (
      missingLabels.length > 0
    ) {
      throw recallError(
        "RECALL_PROVIDER_IGNORED_LABEL_FILTER",
        `Recall provider returned record "${record.id}" without all declared labels.`,
        request,
        "providerResult.matches.record",
        [
          record.id,
        ],
      );
    }
  }
}


/**
 * Exact recall may return only explicitly requested identifiers.
 *
 * Missing requested records remain a valid no-result or partial result.
 */
function validateExactRecallResult(
  matches:
    readonly RecalledRecord[],

  request:
    RecallRequest,
): void {
  if (
    request.input.query.mode
    !== "exact"
  ) {
    return;
  }

  const requested =
    new Set(
      request.input.query.recordIds
      ?? [],
    );

  const unexpected =
    matches
      .map(
        match =>
          match.record.id,
      )
      .filter(
        identifier =>
          !requested.has(
            identifier,
          ),
      );

  if (
    unexpected.length > 0
  ) {
    throw recallError(
      "EXACT_RECALL_RETURNED_UNREQUESTED_RECORD",
      "Exact recall returned records that were not explicitly requested.",
      request,
      "providerResult.matches",
      unexpected,
    );
  }
}


/**
 * Freeze a validated recall query.
 */
function freezeQuery(
  query:
    RecallQuery,
): RecallQuery {
  return deepFreeze({
    mode:
      query.mode,

    ...(query.recordIds !== undefined
      ? {
          recordIds:
            frozenStrings(
              query.recordIds,
            ),
        }
      : {}),

    ...(query.text !== undefined
      ? {
          text:
            query.text,
        }
      : {}),

    ...(query.anchorIds !== undefined
      ? {
          anchorIds:
            frozenStrings(
              query.anchorIds,
            ),
        }
      : {}),

    ...(query.direction !== undefined
      ? {
          direction:
            query.direction,
        }
      : {}),

    ...(query.relations !== undefined
      ? {
          relations:
            frozenStrings(
              query.relations,
            ),
        }
      : {}),

    ...(query.filters !== undefined
      ? {
          filters:
            freezeFilters(
              query.filters,
            ),
        }
      : {}),

    ...(query.limit !== undefined
      ? {
          limit:
            query.limit,
        }
      : {}),

    ...(query.cursor !== undefined
      ? {
          cursor:
            query.cursor,
        }
      : {}),
  });
}


/**
 * Freeze validated filters.
 */
function freezeFilters(
  filters:
    RecallFilters,
): RecallFilters {
  return deepFreeze({
    ...(filters.recordTypes !== undefined
      ? {
          recordTypes:
            Object.freeze([
              ...filters.recordTypes,
            ]),
        }
      : {}),

    ...(filters.epistemicStates
      !== undefined
      ? {
          epistemicStates:
            Object.freeze([
              ...filters.epistemicStates,
            ]),
        }
      : {}),

    ...(filters.labels !== undefined
      ? {
          labels:
            frozenStrings(
              filters.labels,
            ),
        }
      : {}),

    ...(filters.branchIds !== undefined
      ? {
          branchIds:
            frozenStrings(
              filters.branchIds,
            ),
        }
      : {}),

    ...(filters.statuses !== undefined
      ? {
          statuses:
            frozenStrings(
              filters.statuses,
            ),
        }
      : {}),

    ...(filters.timeRange !== undefined
      ? {
          timeRange:
            Object.freeze({
              ...(filters.timeRange.from
                !== undefined
                ? {
                    from:
                      filters.timeRange
                        .from,
                  }
                : {}),

              ...(filters.timeRange.to
                !== undefined
                ? {
                    to:
                      filters.timeRange
                        .to,
                  }
                : {}),
            }),
        }
      : {}),
  });
}


/**
 * RECALL error vocabulary.
 *
 * These errors represent malformed queries, invalid provider output, or
 * violated evidence boundaries.
 *
 * They do not mean:
 *
 *   - a requested record does not exist;
 *   - no matching record exists anywhere;
 *   - a recalled record is false;
 *   - a recalled record is irrelevant;
 *   - a historical record is invalid;
 *   - authority was denied;
 *   - OpenRisk gated execution.
 */
export type RecallOperatorErrorCode =
  | "INVALID_RECALL_PROVIDER"
  | "INVALID_RECALL_INPUT"
  | "INVALID_RECALL_QUERY"
  | "INVALID_RECALL_MODE"
  | "INVALID_RECALL_DIRECTION"
  | "INVALID_RECALL_FILTERS"
  | "INVALID_RECALL_RECORD_TYPE"
  | "INVALID_RECALL_EPISTEMIC_STATE"
  | "INVALID_RECALL_TIME_RANGE"
  | "EMPTY_RECALL_TIME_RANGE"
  | "INVALID_RECALL_LIMIT"
  | "EXACT_RECALL_WITHOUT_IDS"
  | "RELATED_RECALL_WITHOUT_ANCHOR"
  | "HISTORICAL_RECALL_WITHOUT_ANCHOR"
  | "SEARCH_RECALL_WITHOUT_TEXT"
  | "UNBOUNDED_RECALL_QUERY"
  | "RECALL_QUERY_OUTSIDE_CLOSED_SCOPE"
  | "INVALID_RECALL_PROVIDER_RESULT"
  | "INVALID_RECALL_MATCHES"
  | "INVALID_RECALL_MATCH"
  | "INVALID_RECALLED_RECORD"
  | "INVALID_RECALL_COMPLETENESS"
  | "COMPLETE_RECALL_WITH_CURSOR"
  | "RECALL_MATCH_WITHOUT_BASIS"
  | "INVALID_RECALL_SCORE"
  | "RECALL_PROVIDER_EXCEEDED_LIMIT"
  | "RECALL_PROVIDER_RETURNED_EXCLUDED_RECORD"
  | "RECALL_PROVIDER_WIDENED_CLOSED_SCOPE"
  | "RECALL_PROVIDER_IGNORED_TYPE_FILTER"
  | "RECALL_PROVIDER_IGNORED_EPISTEMIC_FILTER"
  | "RECALL_PROVIDER_IGNORED_LABEL_FILTER"
  | "EXACT_RECALL_RETURNED_UNREQUESTED_RECORD"
  | "RECALL_COMPLETED_BEFORE_REQUEST"
  | "INVALID_RECALL_TIMESTAMP"
  | "INVALID_RECALL_VALUE"
  | "DUPLICATE_RECALL_VALUE"
  | "OVERLAPPING_RECALL_VALUES";


export interface RecallOperatorErrorOptions {
  readonly code:
    RecallOperatorErrorCode;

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
 * Canonical RECALL-specific failure.
 */
export class RecallOperatorError
  extends Error {

  readonly code:
    RecallOperatorErrorCode;

  readonly operator =
    RECALL_OPERATOR;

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
      RecallOperatorErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "RecallOperatorError";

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
 * Construct a request-attributed RECALL error.
 */
function recallError(
  code:
    RecallOperatorErrorCode,

  message:
    string,

  request:
    RecallRequest,

  path?:
    string,

  identifiers?:
    readonly string[],
): RecallOperatorError {
  return new RecallOperatorError({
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
 * Validate a request-level limit.
 */
function validateLimit(
  value:
    unknown,

  maximumLimit:
    number,

  request:
    RecallRequest,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isInteger(
      value,
    )
    || value < 1
    || value > maximumLimit
  ) {
    throw recallError(
      "INVALID_RECALL_LIMIT",
      `Recall limit must be an integer between 1 and ${maximumLimit}.`,
      request,
      "input.query.limit",
    );
  }
}


/**
 * Validate configured maximum limit.
 */
function validateLimitWithoutRequest(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isInteger(
      value,
    )
    || value < 1
  ) {
    throw new RecallOperatorError({
      code:
        "INVALID_RECALL_LIMIT",

      message:
        `${path} must be a positive integer.`,

      path,
    });
  }
}


/**
 * Validate a provider score.
 *
 * Scores are intentionally not constrained to [0, 1] because providers
 * may use distances, ranks, or other finite ordering values.
 */
function validateScore(
  value:
    unknown,

  request:
    RecallRequest,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isFinite(
      value,
    )
  ) {
    throw recallError(
      "INVALID_RECALL_SCORE",
      "Recall provider score must be finite.",
      request,
      "providerResult.matches.score",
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

  request:
    RecallRequest,
): asserts value is readonly string[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw recallError(
      "INVALID_RECALL_VALUE",
      `${path} must be an array.`,
      request,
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
      request,
    );
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
    request,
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

  request:
    RecallRequest,
): asserts value is string {
  if (
    typeof value !== "string"
    || value.trim().length === 0
  ) {
    throw recallError(
      "INVALID_RECALL_VALUE",
      `${path} cannot be empty.`,
      request,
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

  request:
    RecallRequest,
): asserts value is string {
  if (
    typeof value !== "string"
    || Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw recallError(
      "INVALID_RECALL_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      request,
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

  request:
    RecallRequest,
): void {
  const duplicates =
    duplicateValues(
      values,
    );

  if (
    duplicates.length > 0
  ) {
    throw recallError(
      "DUPLICATE_RECALL_VALUE",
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
    RecallRequest,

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
    throw recallError(
      "OVERLAPPING_RECALL_VALUES",
      message,
      request,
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
 * Copy and freeze a validated string collection.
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
 * Test for an ordinary structural object.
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
 * Freeze ordinary RECALL-owned values.
 *
 * Canonical recalled records are already immutable. This helper freezes
 * only the query/result envelope owned by RECALL.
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
