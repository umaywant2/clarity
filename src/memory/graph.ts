/**
 * NIMMS / Memory
 * Canonical memory-graph projection.
 *
 * A MemoryGraph projects explicit MemoryLedger structure into an
 * inspectable directed graph.
 *
 * It preserves:
 *
 *   - ledger and entry identity;
 *   - subject identity;
 *   - append sequence;
 *   - effective entry lifecycle;
 *   - explicit lineage relations;
 *   - provenance references;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - bounded traversal;
 *   - attribution and projection time.
 *
 * It does NOT:
 *
 *   - mutate the MemoryLedger;
 *   - append memory entries;
 *   - infer relationships not declared by the ledger;
 *   - infer subject equivalence;
 *   - infer causation;
 *   - infer truth from connectivity;
 *   - rank entries by importance;
 *   - resolve conflicts;
 *   - erase retracted or superseded history;
 *   - provide durable graph storage;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   graph edge          != causal relation
 *   connected           != equivalent
 *   central             != important
 *   highly connected    != true
 *   subject match       != identity proof
 *   lineage             != causation
 *   superseded          != erased
 *   retracted           != absent
 *   projection          != source ledger
 *   traversal complete  != world model complete
 */

import type {
  MemoryEntry,
  MemoryEntryId,
  MemoryEntryKind,
  MemoryEntryStatus,
  MemoryLedger,
  MemoryLedgerId,
  MemoryLineageRelation,
  MemorySourceKind,
  MemorySubject,
} from "./ledger";

import {
  assertMemoryLedger,
  getEffectiveMemoryEntryStatus,
} from "./ledger";

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";


/**
 * Structural discriminator.
 */
export const MEMORY_GRAPH_TYPE =
  "nimms-memory-graph" as const;


/**
 * Stable graph identities.
 */
export type MemoryGraphId =
  string;


export type MemoryGraphNodeId =
  string;


export type MemoryGraphEdgeId =
  string;


/**
 * Graph node kinds.
 */
export const MEMORY_GRAPH_NODE_KINDS =
  Object.freeze([
    "entry",
    "subject",
    "source",
  ] as const);


export type MemoryGraphNodeKind =
  typeof MEMORY_GRAPH_NODE_KINDS[number];


/**
 * Graph edge kinds.
 *
 * Lineage relations retain their original semantics through the
 * `lineageRelation` field.
 */
export const MEMORY_GRAPH_EDGE_KINDS =
  Object.freeze([
    "about-subject",
    "from-source",
    "lineage",
  ] as const);


export type MemoryGraphEdgeKind =
  typeof MEMORY_GRAPH_EDGE_KINDS[number];


/**
 * Traversal direction.
 */
export const MEMORY_GRAPH_DIRECTIONS =
  Object.freeze([
    "outgoing",
    "incoming",
    "both",
  ] as const);


export type MemoryGraphDirection =
  typeof MEMORY_GRAPH_DIRECTIONS[number];


/**
 * Canonical graph node.
 */
export interface MemoryGraphNode {
  readonly id:
    MemoryGraphNodeId;

  readonly kind:
    MemoryGraphNodeKind;

  /**
   * Stable identifier from the underlying memory structure.
   */
  readonly referenceId:
    string;

  readonly label:
    string;

  readonly entryKind?:
    MemoryEntryKind;

  readonly entryStatus?:
    MemoryEntryStatus;

  readonly subjectKind?:
    MemorySubject["kind"];

  readonly sourceKind?:
    MemorySourceKind;

  readonly sequence?:
    number;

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
}


/**
 * Canonical directed graph edge.
 */
export interface MemoryGraphEdge {
  readonly id:
    MemoryGraphEdgeId;

  readonly kind:
    MemoryGraphEdgeKind;

  readonly sourceNodeId:
    MemoryGraphNodeId;

  readonly targetNodeId:
    MemoryGraphNodeId;

  readonly lineageRelation?:
    MemoryLineageRelation;

  readonly rationale:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Immutable graph projection.
 */
export interface MemoryGraph {
  readonly id:
    MemoryGraphId;

  readonly type:
    typeof MEMORY_GRAPH_TYPE;

  readonly ledgerId:
    MemoryLedgerId;

  readonly nodes:
    readonly MemoryGraphNode[];

  readonly edges:
    readonly MemoryGraphEdge[];

  readonly entryNodeIds:
    readonly MemoryGraphNodeId[];

  readonly subjectNodeIds:
    readonly MemoryGraphNodeId[];

  readonly sourceNodeIds:
    readonly MemoryGraphNodeId[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly projectedAt:
    string;
}


/**
 * Projection policy.
 */
export interface MemoryGraphProjectionPolicy {
  /**
   * Include entries whose effective lifecycle is not active.
   */
  readonly includeHistoricalEntries:
    boolean;

  /**
   * Create subject nodes and about-subject edges.
   */
  readonly includeSubjects:
    boolean;

  /**
   * Create source nodes and from-source edges when sourceId exists.
   */
  readonly includeSources:
    boolean;

  /**
   * Preserve lineage edges whose target is omitted by lifecycle policy.
   *
   * When false, those edges are omitted. When true, the referenced
   * historical entry is admitted as a node so the declared lineage
   * remains inspectable.
   */
  readonly preserveLineageTargets:
    boolean;
}


/**
 * Projection runtime.
 */
export interface MemoryGraphRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Graph construction options.
 */
export interface CreateMemoryGraphOptions {
  readonly policy:
    MemoryGraphProjectionPolicy;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      MemoryGraphRuntime
    >;
}


/**
 * Bounded graph traversal.
 */
export interface MemoryGraphTraversalRequest {
  readonly startNodeIds:
    readonly MemoryGraphNodeId[];

  readonly direction:
    MemoryGraphDirection;

  readonly edgeKinds?:
    readonly MemoryGraphEdgeKind[];

  readonly lineageRelations?:
    readonly MemoryLineageRelation[];

  /**
   * Zero returns only the starting nodes.
   */
  readonly maximumDepth:
    number;

  readonly maximumNodes:
    number;

  readonly maximumEdges:
    number;
}


/**
 * Immutable traversal result.
 */
export interface MemoryGraphTraversalResult {
  readonly graphId:
    MemoryGraphId;

  readonly startNodeIds:
    readonly MemoryGraphNodeId[];

  readonly nodes:
    readonly MemoryGraphNode[];

  readonly edges:
    readonly MemoryGraphEdge[];

  readonly reachedNodeIds:
    readonly MemoryGraphNodeId[];

  readonly maximumDepthReached:
    number;

  readonly bounded:
    boolean;

  readonly boundingReasons:
    readonly string[];

  readonly unknowns:
    readonly string[];
}


/**
 * Project one ledger into a canonical memory graph.
 */
export function createMemoryGraph(
  ledger:
    MemoryLedger,

  options:
    CreateMemoryGraphOptions,
): MemoryGraph {
  assertMemoryLedger(
    ledger,
  );

  validateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const projectedAt =
    runtime.now();

  validateTimestamp(
    projectedAt,
    "memoryGraph.projectedAt",
  );

  const includedEntries =
    selectIncludedEntries(
      ledger,
      options.policy,
    );

  const includedEntryIds =
    new Set(
      includedEntries.map(
        entry =>
          entry.id,
      ),
    );

  const nodes:
    MemoryGraphNode[] = [];

  const edges:
    MemoryGraphEdge[] = [];

  const entryNodeIds =
    new Map<
      MemoryEntryId,
      MemoryGraphNodeId
    >();

  const subjectNodeIds =
    new Map<
      string,
      MemoryGraphNodeId
    >();

  const sourceNodeIds =
    new Map<
      string,
      MemoryGraphNodeId
    >();

  for (
    const entry
    of includedEntries
  ) {
    const nodeId =
      entryNodeId(
        entry.id,
      );

    entryNodeIds.set(
      entry.id,
      nodeId,
    );

    nodes.push(
      createEntryNode(
        ledger,
        entry,
        nodeId,
      ),
    );
  }

  if (
    options.policy.includeSubjects
  ) {
    for (
      const entry
      of includedEntries
    ) {
      const subjectKey =
        canonicalSubjectKey(
          entry.subject,
        );

      let subjectNodeId =
        subjectNodeIds.get(
          subjectKey,
        );

      if (
        subjectNodeId === undefined
      ) {
        subjectNodeId =
          memoryNodeId(
            "subject",
            subjectKey,
          );

        subjectNodeIds.set(
          subjectKey,
          subjectNodeId,
        );

        nodes.push(
          createSubjectNode(
            entry.subject,
            subjectNodeId,
          ),
        );
      }

      edges.push(
        deepFreeze({
          id:
            createRuntimeId(
              runtime,
              "memory_graph_edge",
            ),

          kind:
            "about-subject",

          sourceNodeId:
            requireValue(
              entryNodeIds.get(
                entry.id,
              ),
              "Entry graph node is unavailable.",
            ),

          targetNodeId:
            subjectNodeId,

          rationale:
            "Memory entry explicitly declares this subject.",

          evidenceIds:
            entry.evidenceIds,

          unknowns:
            entry.unknowns,

          conflicts:
            entry.conflicts,
        }),
      );
    }
  }

  if (
    options.policy.includeSources
  ) {
    for (
      const entry
      of includedEntries
    ) {
      const sourceId =
        entry.provenance.sourceId;

      if (
        sourceId === undefined
      ) {
        continue;
      }

      const sourceKey =
        canonicalSourceKey(
          entry.provenance.sourceKind,
          sourceId,
        );

      let sourceNodeId =
        sourceNodeIds.get(
          sourceKey,
        );

      if (
        sourceNodeId === undefined
      ) {
        sourceNodeId =
          memoryNodeId(
            "source",
            sourceKey,
          );

        sourceNodeIds.set(
          sourceKey,
          sourceNodeId,
        );

        nodes.push(
          deepFreeze({
            id:
              sourceNodeId,

            kind:
              "source",

            referenceId:
              sourceId,

            label:
              sourceId,

            sourceKind:
              entry.provenance
                .sourceKind,

            tags:
              Object.freeze([]),

            evidenceIds:
              Object.freeze([]),

            assumptionIds:
              Object.freeze([]),

            unknowns:
              entry.provenance
                .sourceKind
              === "unknown"
                ? Object.freeze([
                    "Memory source classification is unknown.",
                  ])
                : Object.freeze([]),

            conflicts:
              Object.freeze([]),
          }),
        );
      }

      edges.push(
        deepFreeze({
          id:
            createRuntimeId(
              runtime,
              "memory_graph_edge",
            ),

          kind:
            "from-source",

          sourceNodeId:
            requireValue(
              entryNodeIds.get(
                entry.id,
              ),
              "Entry graph node is unavailable.",
            ),

          targetNodeId:
            sourceNodeId,

          rationale:
            "Memory entry explicitly declares this provenance source.",

          evidenceIds:
            entry.evidenceIds,

          unknowns:
            entry.unknowns,

          conflicts:
            entry.conflicts,
        }),
      );
    }
  }

  for (
    const entry
    of includedEntries
  ) {
    for (
      const reference
      of entry.lineage
    ) {
      if (
        !includedEntryIds.has(
          reference.entryId,
        )
      ) {
        continue;
      }

      edges.push(
        deepFreeze({
          id:
            createRuntimeId(
              runtime,
              "memory_graph_edge",
            ),

          kind:
            "lineage",

          sourceNodeId:
            requireValue(
              entryNodeIds.get(
                entry.id,
              ),
              "Lineage source node is unavailable.",
            ),

          targetNodeId:
            requireValue(
              entryNodeIds.get(
                reference.entryId,
              ),
              "Lineage target node is unavailable.",
            ),

          lineageRelation:
            reference.relation,

          rationale:
            reference.rationale,

          evidenceIds:
            entry.evidenceIds,

          unknowns:
            entry.unknowns,

          conflicts:
            reference.relation
            === "conflicts-with"
              ? uniqueStrings([
                  ...entry.conflicts,
                  `Memory entry ${entry.id} explicitly conflicts with ${reference.entryId}.`,
                ])
              : entry.conflicts,
        }),
      );
    }
  }

  const graph:
    MemoryGraph = {
      id:
        createRuntimeId(
          runtime,
          "memory_graph",
        ),

      type:
        MEMORY_GRAPH_TYPE,

      ledgerId:
        ledger.id,

      nodes:
        deepFreeze(
          nodes,
        ),

      edges:
        deepFreeze(
          edges,
        ),

      entryNodeIds:
        frozenStrings(
          nodes
            .filter(
              node =>
                node.kind === "entry",
            )
            .map(
              node =>
                node.id,
            ),
        ),

      subjectNodeIds:
        frozenStrings(
          nodes
            .filter(
              node =>
                node.kind === "subject",
            )
            .map(
              node =>
                node.id,
            ),
        ),

      sourceNodeIds:
        frozenStrings(
          nodes
            .filter(
              node =>
                node.kind === "source",
            )
            .map(
              node =>
                node.id,
            ),
        ),

      evidenceIds:
        uniqueStrings(
          nodes.flatMap(
            node =>
              node.evidenceIds,
          ),
        ),

      assumptionIds:
        uniqueStrings(
          nodes.flatMap(
            node =>
              node.assumptionIds,
          ),
        ),

      unknowns:
        uniqueStrings([
          ...nodes.flatMap(
            node =>
              node.unknowns,
          ),

          ...edges.flatMap(
            edge =>
              edge.unknowns,
          ),
        ]),

      conflicts:
        uniqueStrings([
          ...nodes.flatMap(
            node =>
              node.conflicts,
          ),

          ...edges.flatMap(
            edge =>
              edge.conflicts,
          ),
        ]),

      attribution:
        freezeAttribution(
          options.attribution,
        ),

      projectedAt,
    };

  assertMemoryGraph(
    graph,
  );

  return deepFreeze(
    graph,
  );
}


/**
 * Return one graph node.
 */
export function getMemoryGraphNode(
  graph:
    MemoryGraph,

  nodeId:
    MemoryGraphNodeId,
): MemoryGraphNode
  | undefined {
  assertMemoryGraph(
    graph,
  );

  validateRequiredString(
    nodeId,
    "nodeId",
  );

  return graph.nodes.find(
    node =>
      node.id === nodeId,
  );
}


/**
 * Return the node corresponding to one ledger entry.
 */
export function getMemoryEntryGraphNode(
  graph:
    MemoryGraph,

  entryId:
    MemoryEntryId,
): MemoryGraphNode
  | undefined {
  assertMemoryGraph(
    graph,
  );

  validateRequiredString(
    entryId,
    "entryId",
  );

  return graph.nodes.find(
    node =>
      node.kind === "entry"
      && node.referenceId === entryId,
  );
}


/**
 * Return graph edges incident to one node.
 */
export function getMemoryGraphNodeEdges(
  graph:
    MemoryGraph,

  nodeId:
    MemoryGraphNodeId,

  direction:
    MemoryGraphDirection = "both",
): readonly MemoryGraphEdge[] {
  assertMemoryGraph(
    graph,
  );

  validateRequiredString(
    nodeId,
    "nodeId",
  );

  if (
    !isMemoryGraphDirection(
      direction,
    )
  ) {
    throw graphError(
      "INVALID_MEMORY_GRAPH_DIRECTION",
      "Memory graph direction is unsupported.",
    );
  }

  return Object.freeze(
    graph.edges.filter(
      edge =>
        direction === "outgoing"
          ? edge.sourceNodeId
            === nodeId
          : direction === "incoming"
            ? edge.targetNodeId
              === nodeId
            : edge.sourceNodeId
                === nodeId
              || edge.targetNodeId
                === nodeId,
    ),
  );
}


/**
 * Traverse the graph with explicit depth, node, and edge bounds.
 */
export function traverseMemoryGraph(
  graph:
    MemoryGraph,

  request:
    MemoryGraphTraversalRequest,
): MemoryGraphTraversalResult {
  assertMemoryGraph(
    graph,
  );

  validateTraversalRequest(
    request,
  );

  const nodeById =
    new Map(
      graph.nodes.map(
        node => [
          node.id,
          node,
        ],
      ),
    );

  for (
    const startNodeId
    of request.startNodeIds
  ) {
    if (
      !nodeById.has(
        startNodeId,
      )
    ) {
      throw graphError(
        "MEMORY_GRAPH_START_NODE_NOT_FOUND",
        `Memory graph start node ${startNodeId} is unavailable.`,
      );
    }
  }

  const visitedNodes =
    new Set<
      MemoryGraphNodeId
    >();

  const visitedEdges =
    new Set<
      MemoryGraphEdgeId
    >();

  const queue:
    {
      readonly nodeId:
        MemoryGraphNodeId;

      readonly depth:
        number;
    }[] = request.startNodeIds.map(
      nodeId => ({
        nodeId,
        depth:
          0,
      }),
    );

  const boundingReasons:
    string[] = [];

  let maximumDepthReached =
    0;

  while (
    queue.length > 0
  ) {
    const current =
      queue.shift();

    if (
      current === undefined
    ) {
      break;
    }

    if (
      visitedNodes.has(
        current.nodeId,
      )
    ) {
      continue;
    }

    if (
      visitedNodes.size
      >= request.maximumNodes
    ) {
      boundingReasons.push(
        "maximum-traversal-nodes-reached",
      );

      break;
    }

    visitedNodes.add(
      current.nodeId,
    );

    maximumDepthReached =
      Math.max(
        maximumDepthReached,
        current.depth,
      );

    if (
      current.depth
      >= request.maximumDepth
    ) {
      continue;
    }

    const candidateEdges =
      graph.edges.filter(
        edge =>
          traversalIncludesEdge(
            edge,
            current.nodeId,
            request,
          ),
      );

    for (
      const edge
      of candidateEdges
    ) {
      if (
        visitedEdges.size
        >= request.maximumEdges
      ) {
        boundingReasons.push(
          "maximum-traversal-edges-reached",
        );

        break;
      }

      visitedEdges.add(
        edge.id,
      );

      const adjacentNodeId =
        adjacentNode(
          edge,
          current.nodeId,
          request.direction,
        );

      if (
        adjacentNodeId !== undefined
        && !visitedNodes.has(
          adjacentNodeId,
        )
      ) {
        queue.push({
          nodeId:
            adjacentNodeId,

          depth:
            current.depth + 1,
        });
      }
    }

    if (
      boundingReasons.length > 0
    ) {
      break;
    }
  }

  const nodes =
    graph.nodes.filter(
      node =>
        visitedNodes.has(
          node.id,
        ),
    );

  const edges =
    graph.edges.filter(
      edge =>
        visitedEdges.has(
          edge.id,
        ),
    );

  return deepFreeze({
    graphId:
      graph.id,

    startNodeIds:
      frozenStrings(
        request.startNodeIds,
      ),

    nodes,

    edges,

    reachedNodeIds:
      frozenStrings([
        ...visitedNodes,
      ]),

    maximumDepthReached,

    bounded:
      boundingReasons.length > 0,

    boundingReasons:
      uniqueStrings(
        boundingReasons,
      ),

    unknowns:
      Object.freeze([]),
  });
}


/**
 * Validate a graph crossing module, transport, repository, or test
 * boundaries.
 */
export function assertMemoryGraph(
  value:
    unknown,
): asserts value is MemoryGraph {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw graphError(
      "INVALID_MEMORY_GRAPH",
      "Memory graph must be an ordinary object.",
    );
  }

  if (
    value.type !== MEMORY_GRAPH_TYPE
  ) {
    throw graphError(
      "INVALID_MEMORY_GRAPH_TYPE",
      "Memory graph has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "memoryGraph.id",
  );

  validateRequiredString(
    value.ledgerId,
    "memoryGraph.ledgerId",
  );

  validateNodes(
    value.nodes,
  );

  validateEdges(
    value.edges,
  );

  validateStringCollection(
    value.entryNodeIds,
    "memoryGraph.entryNodeIds",
  );

  validateStringCollection(
    value.subjectNodeIds,
    "memoryGraph.subjectNodeIds",
  );

  validateStringCollection(
    value.sourceNodeIds,
    "memoryGraph.sourceNodeIds",
  );

  validateStringCollection(
    value.evidenceIds,
    "memoryGraph.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "memoryGraph.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "memoryGraph.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "memoryGraph.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.projectedAt,
    "memoryGraph.projectedAt",
  );

  validateGraphSemantics(
    value as unknown as
      MemoryGraph,
  );
}


/**
 * Non-throwing graph guard.
 */
export function isMemoryGraph(
  value:
    unknown,
): value is MemoryGraph {
  try {
    assertMemoryGraph(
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
export function isMemoryGraphNodeKind(
  value:
    unknown,
): value is MemoryGraphNodeKind {
  return includesString(
    MEMORY_GRAPH_NODE_KINDS,
    value,
  );
}


export function isMemoryGraphEdgeKind(
  value:
    unknown,
): value is MemoryGraphEdgeKind {
  return includesString(
    MEMORY_GRAPH_EDGE_KINDS,
    value,
  );
}


export function isMemoryGraphDirection(
  value:
    unknown,
): value is MemoryGraphDirection {
  return includesString(
    MEMORY_GRAPH_DIRECTIONS,
    value,
  );
}


/**
 * Select entries admitted to the graph.
 */
function selectIncludedEntries(
  ledger:
    MemoryLedger,

  policy:
    MemoryGraphProjectionPolicy,
): readonly MemoryEntry[] {
  const selected =
    new Map<
      MemoryEntryId,
      MemoryEntry
    >();

  for (
    const entry
    of ledger.entries
  ) {
    const status =
      getEffectiveMemoryEntryStatus(
        ledger,
        entry.id,
      );

    if (
      policy.includeHistoricalEntries
      || status === "active"
    ) {
      selected.set(
        entry.id,
        entry,
      );
    }
  }

  if (
    policy.preserveLineageTargets
  ) {
    let changed =
      true;

    while (
      changed
    ) {
      changed =
        false;

      for (
        const entry
        of selected.values()
      ) {
        for (
          const reference
          of entry.lineage
        ) {
          if (
            selected.has(
              reference.entryId,
            )
          ) {
            continue;
          }

          const target =
            ledger.entries.find(
              candidate =>
                candidate.id
                === reference.entryId,
            );

          if (
            target !== undefined
          ) {
            selected.set(
              target.id,
              target,
            );

            changed =
              true;
          }
        }
      }
    }
  }

  return Object.freeze(
    ledger.entries.filter(
      entry =>
        selected.has(
          entry.id,
        ),
    ),
  );
}


/**
 * Create an entry node.
 */
function createEntryNode(
  ledger:
    MemoryLedger,

  entry:
    MemoryEntry,

  nodeId:
    MemoryGraphNodeId,
): MemoryGraphNode {
  return deepFreeze({
    id:
      nodeId,

    kind:
      "entry",

    referenceId:
      entry.id,

    label:
      entry.description,

    entryKind:
      entry.kind,

    entryStatus:
      getEffectiveMemoryEntryStatus(
        ledger,
        entry.id,
      )
      ?? entry.status,

    sequence:
      entry.sequence,

    tags:
      entry.tags,

    evidenceIds:
      entry.evidenceIds,

    assumptionIds:
      entry.assumptionIds,

    unknowns:
      entry.unknowns,

    conflicts:
      entry.conflicts,
  });
}


/**
 * Create a subject node.
 */
function createSubjectNode(
  subject:
    MemorySubject,

  nodeId:
    MemoryGraphNodeId,
): MemoryGraphNode {
  return deepFreeze({
    id:
      nodeId,

    kind:
      "subject",

    referenceId:
      subject.id,

    label:
      subject.label
      ?? subject.id,

    subjectKind:
      subject.kind,

    tags:
      Object.freeze([]),

    evidenceIds:
      Object.freeze([]),

    assumptionIds:
      Object.freeze([]),

    unknowns:
      Object.freeze([]),

    conflicts:
      Object.freeze([]),
  });
}


/**
 * Return whether an edge is admitted from one traversal location.
 */
function traversalIncludesEdge(
  edge:
    MemoryGraphEdge,

  nodeId:
    MemoryGraphNodeId,

  request:
    MemoryGraphTraversalRequest,
): boolean {
  const directionMatches =
    request.direction === "outgoing"
      ? edge.sourceNodeId === nodeId
      : request.direction === "incoming"
        ? edge.targetNodeId === nodeId
        : edge.sourceNodeId === nodeId
          || edge.targetNodeId === nodeId;

  if (
    !directionMatches
  ) {
    return false;
  }

  if (
    request.edgeKinds !== undefined
    && request.edgeKinds.length > 0
    && !request.edgeKinds.includes(
      edge.kind,
    )
  ) {
    return false;
  }

  if (
    request.lineageRelations
      !== undefined
    && request.lineageRelations
      .length > 0
  ) {
    return (
      edge.kind === "lineage"
      && edge.lineageRelation
        !== undefined
      && request.lineageRelations
        .includes(
          edge.lineageRelation,
        )
    );
  }

  return true;
}


/**
 * Return the adjacent node in the requested direction.
 */
function adjacentNode(
  edge:
    MemoryGraphEdge,

  currentNodeId:
    MemoryGraphNodeId,

  direction:
    MemoryGraphDirection,
): MemoryGraphNodeId
  | undefined {
  if (
    direction === "outgoing"
  ) {
    return edge.sourceNodeId
      === currentNodeId
        ? edge.targetNodeId
        : undefined;
  }

  if (
    direction === "incoming"
  ) {
    return edge.targetNodeId
      === currentNodeId
        ? edge.sourceNodeId
        : undefined;
  }

  if (
    edge.sourceNodeId
    === currentNodeId
  ) {
    return edge.targetNodeId;
  }

  if (
    edge.targetNodeId
    === currentNodeId
  ) {
    return edge.sourceNodeId;
  }

  return undefined;
}


/**
 * Stable local node identifiers.
 *
 * encodeURIComponent prevents separator ambiguity without claiming a
 * globally canonical identity scheme.
 */
function memoryNodeId(
  kind:
    MemoryGraphNodeKind,

  reference:
    string,
): MemoryGraphNodeId {
  return `memory_graph_node:${kind}:${encodeURIComponent(
    reference,
  )}`;
}


function entryNodeId(
  entryId:
    MemoryEntryId,
): MemoryGraphNodeId {
  return memoryNodeId(
    "entry",
    entryId,
  );
}


function canonicalSubjectKey(
  subject:
    MemorySubject,
): string {
  return `${subject.kind}\u0000${subject.customKind ?? ""}\u0000${subject.id}`;
}


function canonicalSourceKey(
  sourceKind:
    MemorySourceKind,

  sourceId:
    string,
): string {
  return `${sourceKind}\u0000${sourceId}`;
}


/**
 * Validate graph construction.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateMemoryGraphOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw graphError(
      "INVALID_MEMORY_GRAPH_OPTIONS",
      "Memory graph options must be an ordinary object.",
    );
  }

  validatePolicy(
    value.policy,
  );

  validateAttribution(
    value.attribution,
  );

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


function validatePolicy(
  value:
    unknown,
): asserts value is MemoryGraphProjectionPolicy {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw graphError(
      "INVALID_MEMORY_GRAPH_POLICY",
      "Memory graph policy must be an ordinary object.",
    );
  }

  for (
    const flag
    of [
      value.includeHistoricalEntries,
      value.includeSubjects,
      value.includeSources,
      value.preserveLineageTargets,
    ]
  ) {
    if (
      typeof flag !== "boolean"
    ) {
      throw graphError(
        "INVALID_MEMORY_GRAPH_POLICY",
        "Memory graph policy flags must be boolean.",
      );
    }
  }
}


/**
 * Validate graph nodes.
 */
function validateNodes(
  value:
    unknown,
): asserts value is readonly MemoryGraphNode[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw graphError(
      "INVALID_MEMORY_GRAPH_NODES",
      "Memory graph nodes must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const node
    of value
  ) {
    if (
      !isOrdinaryRecord(
        node,
      )
    ) {
      throw graphError(
        "INVALID_MEMORY_GRAPH_NODE",
        "Memory graph node must be an ordinary object.",
      );
    }

    validateRequiredString(
      node.id,
      "memoryGraphNode.id",
    );

    if (
      !isMemoryGraphNodeKind(
        node.kind,
      )
    ) {
      throw graphError(
        "INVALID_MEMORY_GRAPH_NODE_KIND",
        "Memory graph node has an unsupported kind.",
      );
    }

    validateRequiredString(
      node.referenceId,
      "memoryGraphNode.referenceId",
    );

    validateRequiredString(
      node.label,
      "memoryGraphNode.label",
    );

    if (
      node.sequence !== undefined
    ) {
      validatePositiveInteger(
        node.sequence,
        "memoryGraphNode.sequence",
      );
    }

    validateStringCollection(
      node.tags,
      "memoryGraphNode.tags",
    );

    validateStringCollection(
      node.evidenceIds,
      "memoryGraphNode.evidenceIds",
    );

    validateStringCollection(
      node.assumptionIds,
      "memoryGraphNode.assumptionIds",
    );

    validateStringCollection(
      node.unknowns,
      "memoryGraphNode.unknowns",
    );

    validateStringCollection(
      node.conflicts,
      "memoryGraphNode.conflicts",
    );

    ids.push(
      node.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "memoryGraph.nodes",
  );
}


/**
 * Validate graph edges.
 */
function validateEdges(
  value:
    unknown,
): asserts value is readonly MemoryGraphEdge[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw graphError(
      "INVALID_MEMORY_GRAPH_EDGES",
      "Memory graph edges must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const edge
    of value
  ) {
    if (
      !isOrdinaryRecord(
        edge,
      )
    ) {
      throw graphError(
        "INVALID_MEMORY_GRAPH_EDGE",
        "Memory graph edge must be an ordinary object.",
      );
    }

    validateRequiredString(
      edge.id,
      "memoryGraphEdge.id",
    );

    if (
      !isMemoryGraphEdgeKind(
        edge.kind,
      )
    ) {
      throw graphError(
        "INVALID_MEMORY_GRAPH_EDGE_KIND",
        "Memory graph edge has an unsupported kind.",
      );
    }

    validateRequiredString(
      edge.sourceNodeId,
      "memoryGraphEdge.sourceNodeId",
    );

    validateRequiredString(
      edge.targetNodeId,
      "memoryGraphEdge.targetNodeId",
    );

    if (
      edge.sourceNodeId
      === edge.targetNodeId
    ) {
      throw graphError(
        "SELF_MEMORY_GRAPH_EDGE",
        "Memory graph edge cannot directly reference the same node.",
      );
    }

    if (
      edge.kind === "lineage"
      && edge.lineageRelation
        === undefined
    ) {
      throw graphError(
        "LINEAGE_EDGE_WITHOUT_RELATION",
        "Lineage graph edge requires a lineage relation.",
      );
    }

    if (
      edge.kind !== "lineage"
      && edge.lineageRelation
        !== undefined
    ) {
      throw graphError(
        "NONLINEAGE_EDGE_WITH_RELATION",
        "Only lineage graph edges may declare a lineage relation.",
      );
    }

    validateRequiredString(
      edge.rationale,
      "memoryGraphEdge.rationale",
    );

    validateStringCollection(
      edge.evidenceIds,
      "memoryGraphEdge.evidenceIds",
    );

    validateStringCollection(
      edge.unknowns,
      "memoryGraphEdge.unknowns",
    );

    validateStringCollection(
      edge.conflicts,
      "memoryGraphEdge.conflicts",
    );

    ids.push(
      edge.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "memoryGraph.edges",
  );
}


/**
 * Validate graph cross-references.
 */
function validateGraphSemantics(
  graph:
    MemoryGraph,
): void {
  const nodeIds =
    new Set(
      graph.nodes.map(
        node =>
          node.id,
      ),
    );

  for (
    const edge
    of graph.edges
  ) {
    if (
      !nodeIds.has(
        edge.sourceNodeId,
      )
      || !nodeIds.has(
        edge.targetNodeId,
      )
    ) {
      throw graphError(
        "MEMORY_GRAPH_EDGE_REFERENCES_UNKNOWN_NODE",
        `Memory graph edge ${edge.id} references an unknown node.`,
      );
    }
  }

  const expectedEntryIds =
    graph.nodes
      .filter(
        node =>
          node.kind === "entry",
      )
      .map(
        node =>
          node.id,
      );

  const expectedSubjectIds =
    graph.nodes
      .filter(
        node =>
          node.kind === "subject",
      )
      .map(
        node =>
          node.id,
      );

  const expectedSourceIds =
    graph.nodes
      .filter(
        node =>
          node.kind === "source",
      )
      .map(
        node =>
          node.id,
      );

  if (
    !sameStringSet(
      graph.entryNodeIds,
      expectedEntryIds,
    )
    || !sameStringSet(
      graph.subjectNodeIds,
      expectedSubjectIds,
    )
    || !sameStringSet(
      graph.sourceNodeIds,
      expectedSourceIds,
    )
  ) {
    throw graphError(
      "INVALID_MEMORY_GRAPH_NODE_PARTITION",
      "Memory graph node-kind collections do not match graph nodes.",
    );
  }
}


/**
 * Validate traversal input.
 */
function validateTraversalRequest(
  value:
    unknown,
): asserts value is MemoryGraphTraversalRequest {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw graphError(
      "INVALID_MEMORY_GRAPH_TRAVERSAL",
      "Memory graph traversal request must be an ordinary object.",
    );
  }

  validateStringCollection(
    value.startNodeIds,
    "memoryGraphTraversal.startNodeIds",
  );

  if (
    value.startNodeIds.length === 0
  ) {
    throw graphError(
      "EMPTY_MEMORY_GRAPH_TRAVERSAL",
      "Memory graph traversal requires at least one start node.",
    );
  }

  if (
    !isMemoryGraphDirection(
      value.direction,
    )
  ) {
    throw graphError(
      "INVALID_MEMORY_GRAPH_DIRECTION",
      "Memory graph traversal has an unsupported direction.",
    );
  }

  if (
    value.edgeKinds !== undefined
    && (
      !Array.isArray(
        value.edgeKinds,
      )
      || value.edgeKinds.some(
        item =>
          !isMemoryGraphEdgeKind(
            item,
          ),
      )
    )
  ) {
    throw graphError(
      "INVALID_MEMORY_GRAPH_TRAVERSAL",
      "Traversal contains an unsupported edge kind.",
    );
  }

  if (
    value.lineageRelations
      !== undefined
    && (
      !Array.isArray(
        value.lineageRelations,
      )
      || value.lineageRelations
        .some(
          item =>
            item !== "supersedes"
            && item !== "retracts"
            && item !== "clarifies"
            && item !== "extends"
            && item !== "conflicts-with"
            && item !== "supports"
            && item !== "derived-from"
            && item !== "references",
        )
    )
  ) {
    throw graphError(
      "INVALID_MEMORY_GRAPH_TRAVERSAL",
      "Traversal contains an unsupported lineage relation.",
    );
  }

  validateNonNegativeInteger(
    value.maximumDepth,
    "memoryGraphTraversal.maximumDepth",
  );

  validatePositiveInteger(
    value.maximumNodes,
    "memoryGraphTraversal.maximumNodes",
  );

  validateNonNegativeInteger(
    value.maximumEdges,
    "memoryGraphTraversal.maximumEdges",
  );
}


/**
 * Error vocabulary.
 */
export type MemoryGraphErrorCode =
  | "INVALID_MEMORY_GRAPH_OPTIONS"
  | "INVALID_MEMORY_GRAPH_POLICY"
  | "INVALID_MEMORY_GRAPH"
  | "INVALID_MEMORY_GRAPH_TYPE"
  | "INVALID_MEMORY_GRAPH_NODES"
  | "INVALID_MEMORY_GRAPH_NODE"
  | "INVALID_MEMORY_GRAPH_NODE_KIND"
  | "INVALID_MEMORY_GRAPH_EDGES"
  | "INVALID_MEMORY_GRAPH_EDGE"
  | "INVALID_MEMORY_GRAPH_EDGE_KIND"
  | "SELF_MEMORY_GRAPH_EDGE"
  | "LINEAGE_EDGE_WITHOUT_RELATION"
  | "NONLINEAGE_EDGE_WITH_RELATION"
  | "MEMORY_GRAPH_EDGE_REFERENCES_UNKNOWN_NODE"
  | "INVALID_MEMORY_GRAPH_NODE_PARTITION"
  | "INVALID_MEMORY_GRAPH_TRAVERSAL"
  | "EMPTY_MEMORY_GRAPH_TRAVERSAL"
  | "INVALID_MEMORY_GRAPH_DIRECTION"
  | "MEMORY_GRAPH_START_NODE_NOT_FOUND"
  | "INVALID_MEMORY_GRAPH_ATTRIBUTION"
  | "INVALID_MEMORY_GRAPH_RUNTIME"
  | "INVALID_MEMORY_GRAPH_TIMESTAMP"
  | "INVALID_MEMORY_GRAPH_NUMBER"
  | "INVALID_MEMORY_GRAPH_FIELD"
  | "DUPLICATE_MEMORY_GRAPH_VALUE";


export interface MemoryGraphErrorOptions {
  readonly code:
    MemoryGraphErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical graph structural/runtime failure.
 */
export class MemoryGraphError
  extends Error {

  readonly code:
    MemoryGraphErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      MemoryGraphErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "MemoryGraphError";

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


function graphError(
  code:
    MemoryGraphErrorCode,

  message:
    string,

  path?:
    string,
): MemoryGraphError {
  return new MemoryGraphError({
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
 * Runtime handling.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  MemoryGraphRuntime
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.now !== undefined
      && typeof value.now !== "function"
    )
    || (
      value.createId !== undefined
      && typeof value.createId
        !== "function"
    )
  ) {
    throw graphError(
      "INVALID_MEMORY_GRAPH_RUNTIME",
      "Memory graph runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      MemoryGraphRuntime
    >
    | undefined,
): MemoryGraphRuntime {
  return Object.freeze({
    now:
      input?.now
      ?? (() =>
        new Date()
          .toISOString()),

    createId:
      input?.createId
      ?? (
        prefix =>
          `${prefix}_${crypto.randomUUID()}`
      ),
  });
}


function createRuntimeId(
  runtime:
    MemoryGraphRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "memoryGraph.runtime.createId",
  );

  return id;
}


/**
 * Shared structural helpers.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is ReasoningAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw graphError(
      "INVALID_MEMORY_GRAPH_ATTRIBUTION",
      "Memory graph attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "memoryGraphAttribution.observerContextId",
  );

  for (
    const item
    of [
      value.operationId,
      value.contextId,
      value.reasonerId,
      value.reasonerVersion,
    ]
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        "memoryGraphAttribution",
      );
    }
  }
}


function freezeAttribution(
  value:
    ReasoningAttribution,
): ReasoningAttribution {
  return Object.freeze({
    ...value,
  });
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
    throw graphError(
      "INVALID_MEMORY_GRAPH_FIELD",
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
    throw graphError(
      "INVALID_MEMORY_GRAPH_FIELD",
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
    throw graphError(
      "INVALID_MEMORY_GRAPH_TIMESTAMP",
      `${path} is not a valid timestamp.`,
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
    throw graphError(
      "INVALID_MEMORY_GRAPH_NUMBER",
      `${path} must be a positive safe integer.`,
      path,
    );
  }
}


function validateNonNegativeInteger(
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
    || value < 0
  ) {
    throw graphError(
      "INVALID_MEMORY_GRAPH_NUMBER",
      `${path} must be a non-negative safe integer.`,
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
      throw graphError(
        "DUPLICATE_MEMORY_GRAPH_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


function sameStringSet(
  first:
    readonly string[],

  second:
    readonly string[],
): boolean {
  return (
    first.length === second.length
    && first.every(
      value =>
        second.includes(
          value,
        ),
    )
  );
}


function uniqueStrings<
  T extends string,
>(
  values:
    readonly T[],
): readonly T[] {
  return Object.freeze([
    ...new Set(
      values,
    ),
  ]);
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


function requireValue<T>(
  value:
    T
    | undefined,

  message:
    string,
): T {
  if (
    value === undefined
  ) {
    throw graphError(
      "INVALID_MEMORY_GRAPH_FIELD",
      message,
    );
  }

  return value;
}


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
      vocabulary as readonly string[]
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
