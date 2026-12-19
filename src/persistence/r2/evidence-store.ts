/**
 * NIMMS / Persistence / R2
 * Canonical evidence-object storage boundary.
 *
 * An EvidenceStore persists opaque evidence artifacts through an injected
 * object-storage adapter.
 *
 * It preserves:
 *
 *   - stable evidence identity;
 *   - deterministic object keys;
 *   - media type and byte length;
 *   - explicit integrity metadata;
 *   - source and provenance references;
 *   - evidence lifecycle metadata;
 *   - immutable evidence descriptors;
 *   - bounded listing;
 *   - adapter independence.
 *
 * It does NOT:
 *
 *   - determine whether evidence is true;
 *   - determine whether evidence is sufficient;
 *   - determine whether evidence is relevant;
 *   - infer provenance;
 *   - infer authorship;
 *   - interpret evidence content;
 *   - mutate domain records;
 *   - resolve conflicting evidence;
 *   - authorize access;
 *   - guarantee encryption;
 *   - guarantee replication;
 *   - guarantee secure deletion;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   stored evidence        != verified evidence
 *   evidence reference     != evidence endorsement
 *   checksum match         != semantic truth
 *   object exists          != provenance verified
 *   source recorded        != source trusted
 *   content type           != content validated
 *   immutable descriptor   != immutable backend
 *   delete succeeded       != securely destroyed
 */


/**
 * Structural discriminator.
 */
export const EVIDENCE_RECORD_TYPE =
  "nimms-evidence-record" as const;


/**
 * Stable identities.
 */
export type EvidenceId =
  string;


export type EvidenceStoreId =
  string;


/**
 * Evidence lifecycle.
 */
export const EVIDENCE_STATUSES =
  Object.freeze([
    "active",
    "superseded",
    "retracted",
    "archived",
    "unknown",
  ] as const);


export type EvidenceStatus =
  typeof EVIDENCE_STATUSES[number];


/**
 * Evidence kinds.
 */
export const EVIDENCE_KINDS =
  Object.freeze([
    "document",
    "image",
    "audio",
    "video",
    "dataset",
    "log",
    "message",
    "code",
    "configuration",
    "snapshot",
    "export",
    "binary",
    "text",
    "json",
    "custom",
    "unknown",
  ] as const);


export type EvidenceKind =
  typeof EVIDENCE_KINDS[number];


/**
 * Evidence source kinds.
 */
export const EVIDENCE_SOURCE_KINDS =
  Object.freeze([
    "user",
    "person",
    "agent",
    "system",
    "service",
    "sensor",
    "document",
    "message",
    "repository",
    "external",
    "import",
    "generated",
    "custom",
    "unknown",
  ] as const);


export type EvidenceSourceKind =
  typeof EVIDENCE_SOURCE_KINDS[number];


/**
 * Integrity algorithm vocabulary.
 */
export const EVIDENCE_DIGEST_ALGORITHMS =
  Object.freeze([
    "sha256",
    "sha384",
    "sha512",
  ] as const);


export type EvidenceDigestAlgorithm =
  typeof EVIDENCE_DIGEST_ALGORITHMS[number];


/**
 * Binary payload accepted by the canonical store.
 *
 * ArrayBufferView permits Uint8Array and other typed-array views without
 * coupling the module to Node.js Buffer.
 */
export type EvidenceBody =
  | ArrayBuffer
  | ArrayBufferView
  | Blob
  | ReadableStream<Uint8Array>;


/**
 * Explicit attributed source.
 */
export interface EvidenceSource {
  readonly kind:
    EvidenceSourceKind;

  readonly customKind?:
    string;

  readonly id?:
    string;

  readonly label?:
    string;

  readonly providerReference?:
    string;

  readonly operationReference?:
    string;

  readonly unknowns:
    readonly string[];
}


/**
 * Evidence integrity descriptor.
 *
 * A digest establishes only that bytes can be compared against a recorded
 * digest. It does not establish truth, provenance, or authenticity.
 */
export interface EvidenceIntegrity {
  readonly algorithm:
    EvidenceDigestAlgorithm;

  readonly digest:
    string;
}


/**
 * Canonical evidence descriptor.
 *
 * Evidence bytes are stored by the object adapter and intentionally do
 * not appear inside this descriptor.
 */
export interface EvidenceRecord {
  readonly id:
    EvidenceId;

  readonly type:
    typeof EVIDENCE_RECORD_TYPE;

  readonly status:
    EvidenceStatus;

  readonly kind:
    EvidenceKind;

  readonly customKind?:
    string;

  readonly objectKey:
    string;

  readonly filename?:
    string;

  readonly mediaType:
    string;

  readonly byteLength:
    number;

  readonly integrity:
    EvidenceIntegrity;

  readonly source:
    EvidenceSource;

  readonly title:
    string;

  readonly description:
    string;

  readonly capturedAt?:
    string;

  readonly tags:
    readonly string[];

  readonly relatedEvidenceIds:
    readonly EvidenceId[];

  readonly supersedesEvidenceIds:
    readonly EvidenceId[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly createdAt:
    string;

  readonly updatedAt:
    string;
}


/**
 * Evidence creation input.
 *
 * The store computes byte length and digest from the supplied body.
 */
export interface PutEvidenceInput {
  readonly id?:
    EvidenceId;

  readonly status?:
    EvidenceStatus;

  readonly kind:
    EvidenceKind;

  readonly customKind?:
    string;

  readonly filename?:
    string;

  readonly mediaType:
    string;

  readonly body:
    EvidenceBody;

  readonly digestAlgorithm?:
    EvidenceDigestAlgorithm;

  readonly source:
    EvidenceSource;

  readonly title:
    string;

  readonly description:
    string;

  readonly capturedAt?:
    string;

  readonly tags?:
    readonly string[];

  readonly relatedEvidenceIds?:
    readonly EvidenceId[];

  readonly supersedesEvidenceIds?:
    readonly EvidenceId[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * Evidence metadata replacement.
 *
 * Evidence bytes remain immutable through this operation. A new byte
 * payload should be stored as a new evidence object.
 */
export interface ReplaceEvidenceMetadataInput {
  readonly expectedDigest:
    string;

  readonly status:
    EvidenceStatus;

  readonly title:
    string;

  readonly description:
    string;

  readonly source:
    EvidenceSource;

  readonly capturedAt?:
    string;

  readonly tags?:
    readonly string[];

  readonly relatedEvidenceIds?:
    readonly EvidenceId[];

  readonly supersedesEvidenceIds?:
    readonly EvidenceId[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * Bounded listing.
 */
export interface ListEvidenceInput {
  readonly prefix?:
    string;

  readonly limit:
    number;

  readonly continuationToken?:
    string;
}


/**
 * Listing result.
 */
export interface EvidencePage {
  readonly records:
    readonly EvidenceRecord[];

  readonly continuationToken?:
    string;
}


/**
 * Stored object returned by an adapter.
 */
export interface EvidenceObject {
  readonly key:
    string;

  readonly body:
    ReadableStream<Uint8Array>;

  readonly size:
    number;

  readonly etag?:
    string;

  readonly uploadedAt?:
    string;

  readonly metadata:
    Readonly<
      Record<
        string,
        string
      >
    >;
}


/**
 * Lightweight listed object.
 */
export interface EvidenceObjectDescriptor {
  readonly key:
    string;

  readonly size:
    number;

  readonly etag?:
    string;

  readonly uploadedAt?:
    string;

  readonly metadata:
    Readonly<
      Record<
        string,
        string
      >
    >;
}


/**
 * Adapter list result.
 */
export interface EvidenceObjectPage {
  readonly objects:
    readonly EvidenceObjectDescriptor[];

  readonly continuationToken?:
    string;
}


/**
 * Narrow object-storage adapter.
 *
 * Platform-specific R2 bindings belong behind this interface.
 */
export interface EvidenceObjectStoreAdapter {
  get(
    key:
      string,
  ):
    Promise<
      EvidenceObject
      | undefined
    >;

  put(
    input:
      {
        readonly key:
          string;

        readonly body:
          Uint8Array;

        readonly mediaType:
          string;

        readonly metadata:
          Readonly<
            Record<
              string,
              string
            >
          >;
      },
  ):
    Promise<
      EvidenceObjectDescriptor
    >;

  delete(
    key:
      string,
  ):
    Promise<
      boolean
    >;

  list(
    input:
      {
        readonly prefix?:
          string;

        readonly limit:
          number;

        readonly continuationToken?:
          string;
      },
  ):
    Promise<
      EvidenceObjectPage
    >;
}


/**
 * Runtime.
 */
export interface EvidenceStoreRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;

  readonly digest:
    (
      algorithm:
        EvidenceDigestAlgorithm,

      body:
        Uint8Array,
    ) => Promise<
      string
    >;
}


/**
 * Construction options.
 */
export interface CreateEvidenceStoreOptions {
  readonly id?:
    EvidenceStoreId;

  readonly adapter:
    EvidenceObjectStoreAdapter;

  readonly keyPrefix?:
    string;

  readonly runtime?:
    Partial<
      EvidenceStoreRuntime
    >;
}


/**
 * Public evidence store.
 */
export interface EvidenceStore {
  readonly id:
    EvidenceStoreId;

  put(
    input:
      PutEvidenceInput,
  ): Promise<
    EvidenceRecord
  >;

  get(
    evidenceId:
      EvidenceId,
  ): Promise<
    EvidenceRecord
    | undefined
  >;

  getBody(
    evidenceId:
      EvidenceId,
  ): Promise<
    ReadableStream<Uint8Array>
    | undefined
  >;

  verify(
    evidenceId:
      EvidenceId,
  ): Promise<
    boolean
  >;

  replaceMetadata(
    evidenceId:
      EvidenceId,

    input:
      ReplaceEvidenceMetadataInput,
  ): Promise<
    EvidenceRecord
  >;

  delete(
    evidenceId:
      EvidenceId,
  ): Promise<
    boolean
  >;

  list(
    input:
      ListEvidenceInput,
  ): Promise<
    EvidencePage
  >;
}


/**
 * Metadata keys stored with the object.
 */
const METADATA_RECORD =
  "nimms-record";


/**
 * Create the canonical evidence store.
 */
export function createEvidenceStore(
  options:
    CreateEvidenceStoreOptions,
): EvidenceStore {
  validateOptions(
    options,
  );

  const adapter =
    options.adapter;

  const runtime =
    createRuntime(
      options.runtime,
    );

  const id =
    options.id
    ?? createRuntimeId(
      runtime,
      "evidence_store",
    );

  const keyPrefix =
    normalizeKeyPrefix(
      options.keyPrefix
      ?? "evidence",
    );

  const store:
    EvidenceStore = {
      id,

      async put(
        input:
          PutEvidenceInput,
      ): Promise<
        EvidenceRecord
      > {
        validatePutInput(
          input,
        );

        const evidenceId =
          input.id
          ?? createRuntimeId(
            runtime,
            "evidence",
          );

        const objectKey =
          createObjectKey(
            keyPrefix,
            evidenceId,
          );

        const existing =
          await adapter.get(
            objectKey,
          );

        if (
          existing !== undefined
        ) {
          throw evidenceError(
            "EVIDENCE_ALREADY_EXISTS",
            `Evidence ${evidenceId} already exists.`,
          );
        }

        const body =
          await materializeBody(
            input.body,
          );

        const digestAlgorithm =
          input.digestAlgorithm
          ?? "sha256";

        const digest =
          await runtime.digest(
            digestAlgorithm,
            body,
          );

        validateDigest(
          digest,
          digestAlgorithm,
        );

        const now =
          runtime.now();

        validateTimestamp(
          now,
          "evidence.createdAt",
        );

        const record =
          materializeEvidenceRecord({
            id:
              evidenceId,

            status:
              input.status
              ?? "active",

            kind:
              input.kind,

            ...(input.customKind !== undefined
              ? { customKind: input.customKind }
              : {}),

            objectKey,

            ...(input.filename !== undefined
              ? { filename: input.filename }
              : {}),

            mediaType:
              input.mediaType,

            byteLength:
              body.byteLength,

            integrity: {
              algorithm:
                digestAlgorithm,

              digest,
            },

            source:
              input.source,

            title:
              input.title,

            description:
              input.description,

            ...(input.capturedAt !== undefined
              ? { capturedAt: input.capturedAt }
              : {}),

            tags:
              input.tags
              ?? [],

            relatedEvidenceIds:
              input.relatedEvidenceIds
              ?? [],

            supersedesEvidenceIds:
              input.supersedesEvidenceIds
              ?? [],

            unknowns:
              input.unknowns
              ?? [],

            conflicts:
              input.conflicts
              ?? [],

            createdAt:
              now,

            updatedAt:
              now,
          });

        await adapter.put({
          key:
            objectKey,

          body,

          mediaType:
            record.mediaType,

          metadata:
            encodeRecordMetadata(
              record,
            ),
        });

        return record;
      },

      async get(
        evidenceId:
          EvidenceId,
      ): Promise<
        EvidenceRecord
        | undefined
      > {
        validateRequiredString(
          evidenceId,
          "evidenceId",
        );

        const object =
          await adapter.get(
            createObjectKey(
              keyPrefix,
              evidenceId,
            ),
          );

        if (
          object === undefined
        ) {
          return undefined;
        }

        const record =
          decodeRecordMetadata(
            object.metadata,
          );

        if (
          record.id !== evidenceId
          || record.objectKey
            !== object.key
        ) {
          throw evidenceError(
            "EVIDENCE_OBJECT_IDENTITY_MISMATCH",
            "Evidence object metadata does not match the requested identity.",
          );
        }

        if (
          record.byteLength
          !== object.size
        ) {
          throw evidenceError(
            "EVIDENCE_OBJECT_SIZE_MISMATCH",
            "Stored evidence size does not match its descriptor.",
          );
        }

        return record;
      },

      async getBody(
        evidenceId:
          EvidenceId,
      ): Promise<
        ReadableStream<Uint8Array>
        | undefined
      > {
        validateRequiredString(
          evidenceId,
          "evidenceId",
        );

        const object =
          await adapter.get(
            createObjectKey(
              keyPrefix,
              evidenceId,
            ),
          );

        return object?.body;
      },

      async verify(
        evidenceId:
          EvidenceId,
      ): Promise<
        boolean
      > {
        validateRequiredString(
          evidenceId,
          "evidenceId",
        );

        const object =
          await adapter.get(
            createObjectKey(
              keyPrefix,
              evidenceId,
            ),
          );

        if (
          object === undefined
        ) {
          return false;
        }

        const record =
          decodeRecordMetadata(
            object.metadata,
          );

        const body =
          await readStream(
            object.body,
          );

        if (
          body.byteLength
          !== record.byteLength
        ) {
          return false;
        }

        const digest =
          await runtime.digest(
            record.integrity.algorithm,
            body,
          );

        return constantTimeEqual(
          digest,
          record.integrity.digest,
        );
      },

      async replaceMetadata(
        evidenceId:
          EvidenceId,

        input:
          ReplaceEvidenceMetadataInput,
      ): Promise<
        EvidenceRecord
      > {
        validateRequiredString(
          evidenceId,
          "evidenceId",
        );

        validateReplaceMetadataInput(
          input,
        );

        const object =
          await adapter.get(
            createObjectKey(
              keyPrefix,
              evidenceId,
            ),
          );

        if (
          object === undefined
        ) {
          throw evidenceError(
            "EVIDENCE_NOT_FOUND",
            `Evidence ${evidenceId} was not found.`,
          );
        }

        const current =
          decodeRecordMetadata(
            object.metadata,
          );

        if (
          !constantTimeEqual(
            current.integrity.digest,
            input.expectedDigest,
          )
        ) {
          throw evidenceError(
            "EVIDENCE_CONFLICT",
            "Evidence digest does not match expectedDigest.",
          );
        }

        const body =
          await readStream(
            object.body,
          );

        const now =
          runtime.now();

        validateTimestamp(
          now,
          "evidence.updatedAt",
        );

        const { capturedAt: _capturedAt, ...currentWithoutCapturedAt } =
          current;

        const record =
          materializeEvidenceRecord({
            ...currentWithoutCapturedAt,

            status:
              input.status,

            source:
              input.source,

            title:
              input.title,

            description:
              input.description,

            ...(input.capturedAt !== undefined
              ? { capturedAt: input.capturedAt }
              : {}),

            tags:
              input.tags
              ?? current.tags,

            relatedEvidenceIds:
              input.relatedEvidenceIds
              ?? current.relatedEvidenceIds,

            supersedesEvidenceIds:
              input.supersedesEvidenceIds
              ?? current.supersedesEvidenceIds,

            unknowns:
              input.unknowns
              ?? current.unknowns,

            conflicts:
              input.conflicts
              ?? current.conflicts,

            updatedAt:
              now,
          });

        await adapter.put({
          key:
            record.objectKey,

          body,

          mediaType:
            record.mediaType,

          metadata:
            encodeRecordMetadata(
              record,
            ),
        });

        return record;
      },

      async delete(
        evidenceId:
          EvidenceId,
      ): Promise<
        boolean
      > {
        validateRequiredString(
          evidenceId,
          "evidenceId",
        );

        return adapter.delete(
          createObjectKey(
            keyPrefix,
            evidenceId,
          ),
        );
      },

      async list(
        input:
          ListEvidenceInput,
      ): Promise<
        EvidencePage
      > {
        validateListInput(
          input,
        );

        const prefix =
          input.prefix !== undefined
            ? `${keyPrefix}/${normalizeRelativePrefix(input.prefix)}`
            : `${keyPrefix}/`;

        const page =
          await adapter.list({
            prefix,

            limit:
              input.limit,

            ...(input.continuationToken
              !== undefined
              ? {
                  continuationToken:
                    input.continuationToken,
                }
              : {}),
          });

        validateObjectPage(
          page,
        );

        const records:
          EvidenceRecord[] =
          [];

        for (
          const object
          of page.objects
        ) {
          const record =
            decodeRecordMetadata(
              object.metadata,
            );

          if (
            record.objectKey
            !== object.key
          ) {
            throw evidenceError(
              "EVIDENCE_OBJECT_IDENTITY_MISMATCH",
              "Listed evidence metadata does not match its object key.",
            );
          }

          if (
            record.byteLength
            !== object.size
          ) {
            throw evidenceError(
              "EVIDENCE_OBJECT_SIZE_MISMATCH",
              "Listed evidence size does not match its descriptor.",
            );
          }

          records.push(
            record,
          );
        }

        return deepFreeze({
          records,

          ...(page.continuationToken
            !== undefined
            ? {
                continuationToken:
                  page.continuationToken,
              }
            : {}),
        });
      },
    };

  return Object.freeze(
    store,
  );
}


/**
 * Validate a canonical evidence descriptor.
 */
export function assertEvidenceRecord(
  value:
    unknown,
): asserts value is EvidenceRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_RECORD",
      "Evidence record must be an ordinary object.",
    );
  }

  if (
    value.type
    !== EVIDENCE_RECORD_TYPE
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_RECORD_TYPE",
      "Evidence record has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "evidence.id",
  );

  if (
    !isEvidenceStatus(
      value.status,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_STATUS",
      "Evidence has an unsupported status.",
    );
  }

  if (
    !isEvidenceKind(
      value.kind,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_KIND",
      "Evidence has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "evidence.customKind",
  );

  validateObjectKey(
    value.objectKey,
  );

  if (
    value.filename !== undefined
  ) {
    validateRequiredString(
      value.filename,
      "evidence.filename",
    );
  }

  validateMediaType(
    value.mediaType,
  );

  validateNonNegativeInteger(
    value.byteLength,
    "evidence.byteLength",
  );

  validateIntegrity(
    value.integrity,
  );

  validateSource(
    value.source,
  );

  validateRequiredString(
    value.title,
    "evidence.title",
  );

  validateRequiredString(
    value.description,
    "evidence.description",
  );

  if (
    value.capturedAt !== undefined
  ) {
    validateTimestamp(
      value.capturedAt,
      "evidence.capturedAt",
    );
  }

  validateStringCollection(
    value.tags,
    "evidence.tags",
  );

  validateStringCollection(
    value.relatedEvidenceIds,
    "evidence.relatedEvidenceIds",
  );

  validateStringCollection(
    value.supersedesEvidenceIds,
    "evidence.supersedesEvidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "evidence.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "evidence.conflicts",
  );

  validateTimestamp(
    value.createdAt,
    "evidence.createdAt",
  );

  validateTimestamp(
    value.updatedAt,
    "evidence.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.createdAt,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_TIME",
      "Evidence updatedAt cannot precede createdAt.",
    );
  }

  if (
    value.status === "unknown"
    && value.unknowns.length === 0
  ) {
    throw evidenceError(
      "UNKNOWN_EVIDENCE_WITHOUT_UNKNOWN",
      "Unknown evidence status requires an explicit unknown.",
    );
  }
}


/**
 * Non-throwing evidence guard.
 */
export function isEvidenceRecord(
  value:
    unknown,
): value is EvidenceRecord {
  try {
    assertEvidenceRecord(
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
export function isEvidenceStatus(
  value:
    unknown,
): value is EvidenceStatus {
  return includesString(
    EVIDENCE_STATUSES,
    value,
  );
}


export function isEvidenceKind(
  value:
    unknown,
): value is EvidenceKind {
  return includesString(
    EVIDENCE_KINDS,
    value,
  );
}


export function isEvidenceSourceKind(
  value:
    unknown,
): value is EvidenceSourceKind {
  return includesString(
    EVIDENCE_SOURCE_KINDS,
    value,
  );
}


export function isEvidenceDigestAlgorithm(
  value:
    unknown,
): value is EvidenceDigestAlgorithm {
  return includesString(
    EVIDENCE_DIGEST_ALGORITHMS,
    value,
  );
}


/**
 * Materialize one immutable descriptor.
 */
function materializeEvidenceRecord(
  input:
    {
      readonly id:
        EvidenceId;

      readonly status:
        EvidenceStatus;

      readonly kind:
        EvidenceKind;

      readonly customKind?:
        string;

      readonly objectKey:
        string;

      readonly filename?:
        string;

      readonly mediaType:
        string;

      readonly byteLength:
        number;

      readonly integrity:
        EvidenceIntegrity;

      readonly source:
        EvidenceSource;

      readonly title:
        string;

      readonly description:
        string;

      readonly capturedAt?:
        string;

      readonly tags:
        readonly string[];

      readonly relatedEvidenceIds:
        readonly EvidenceId[];

      readonly supersedesEvidenceIds:
        readonly EvidenceId[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];

      readonly createdAt:
        string;

      readonly updatedAt:
        string;
    },
): EvidenceRecord {
  const record:
    EvidenceRecord = {
      id:
        input.id,

      type:
        EVIDENCE_RECORD_TYPE,

      status:
        input.status,

      kind:
        input.kind,

      ...(input.customKind
        !== undefined
        ? {
            customKind:
              input.customKind,
          }
        : {}),

      objectKey:
        input.objectKey,

      ...(input.filename
        !== undefined
        ? {
            filename:
              input.filename,
          }
        : {}),

      mediaType:
        input.mediaType,

      byteLength:
        input.byteLength,

      integrity:
        Object.freeze({
          ...input.integrity,
        }),

      source:
        deepFreeze({
          ...input.source,

          unknowns:
            frozenStrings(
              input.source.unknowns,
            ),
        }),

      title:
        input.title,

      description:
        input.description,

      ...(input.capturedAt
        !== undefined
        ? {
            capturedAt:
              input.capturedAt,
          }
        : {}),

      tags:
        frozenStrings(
          input.tags,
        ),

      relatedEvidenceIds:
        frozenStrings(
          input.relatedEvidenceIds,
        ),

      supersedesEvidenceIds:
        frozenStrings(
          input.supersedesEvidenceIds,
        ),

      unknowns:
        frozenStrings(
          input.unknowns,
        ),

      conflicts:
        frozenStrings(
          input.conflicts,
        ),

      createdAt:
        input.createdAt,

      updatedAt:
        input.updatedAt,
    };

  assertEvidenceRecord(
    record,
  );

  return deepFreeze(
    record,
  );
}


/**
 * Encode descriptor metadata beside the object.
 *
 * The complete descriptor is encoded as JSON so listing can reconstruct
 * descriptors without downloading object bodies.
 */
function encodeRecordMetadata(
  record:
    EvidenceRecord,
): Readonly<
  Record<
    string,
    string
  >
> {
  return Object.freeze({
    [METADATA_RECORD]:
      JSON.stringify(
        record,
      ),
  });
}


/**
 * Decode one descriptor from object metadata.
 */
function decodeRecordMetadata(
  metadata:
    Readonly<
      Record<
        string,
        string
      >
    >,
): EvidenceRecord {
  const encoded =
    metadata[
      METADATA_RECORD
    ];

  if (
    encoded === undefined
  ) {
    throw evidenceError(
      "EVIDENCE_METADATA_MISSING",
      "Evidence object is missing canonical descriptor metadata.",
    );
  }

  let parsed:
    unknown;

  try {
    parsed =
      JSON.parse(
        encoded,
      );
  } catch (
    cause:
      unknown
  ) {
    throw new EvidenceStoreError({
      code:
        "EVIDENCE_METADATA_INVALID",

      message:
        "Evidence descriptor metadata contains invalid JSON.",

      cause,
    });
  }

  assertEvidenceRecord(
    parsed,
  );

  return deepFreeze(
    parsed,
  );
}


/**
 * Materialize supported evidence bodies into bytes.
 *
 * Object-storage APIs may support streams directly, but digest
 * calculation requires stable bytes. A future streaming-hash adapter can
 * optimize this without changing the EvidenceStore contract.
 */
async function materializeBody(
  body:
    EvidenceBody,
): Promise<
  Uint8Array
> {
  if (
    body instanceof ArrayBuffer
  ) {
    return new Uint8Array(
      body.slice(
        0,
      ),
    );
  }

  if (
    ArrayBuffer.isView(
      body,
    )
  ) {
    return new Uint8Array(
      body.buffer.slice(
        body.byteOffset,
        body.byteOffset
          + body.byteLength,
      ),
    );
  }

  if (
    typeof Blob !== "undefined"
    && body instanceof Blob
  ) {
    return new Uint8Array(
      await body.arrayBuffer(),
    );
  }

  if (
    isReadableStream(
      body,
    )
  ) {
    return readStream(
      body,
    );
  }

  throw evidenceError(
    "INVALID_EVIDENCE_BODY",
    "Evidence body uses an unsupported representation.",
  );
}


/**
 * Read a byte stream.
 */
async function readStream(
  stream:
    ReadableStream<Uint8Array>,
): Promise<
  Uint8Array
> {
  const reader =
    stream.getReader();

  const chunks:
    Uint8Array[] =
    [];

  let total =
    0;

  try {
    while (
      true
    ) {
      const next =
        await reader.read();

      if (
        next.done
      ) {
        break;
      }

      if (
        !(next.value
          instanceof Uint8Array)
      ) {
        throw evidenceError(
          "INVALID_EVIDENCE_BODY",
          "Evidence stream must yield Uint8Array chunks.",
        );
      }

      chunks.push(
        next.value,
      );

      total +=
        next.value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }

  const result =
    new Uint8Array(
      total,
    );

  let offset =
    0;

  for (
    const chunk
    of chunks
  ) {
    result.set(
      chunk,
      offset,
    );

    offset +=
      chunk.byteLength;
  }

  return result;
}


/**
 * Runtime.
 */
function createRuntime(
  input:
    Partial<
      EvidenceStoreRuntime
    >
    | undefined,
): EvidenceStoreRuntime {
  return Object.freeze({
    now:
      input?.now
      ?? (() =>
        new Date()
          .toISOString()),

    createId:
      input?.createId
      ?? (
        (prefix: string) =>
          `${prefix}_${crypto.randomUUID()}`
      ),

    digest:
      input?.digest
      ?? digestWithWebCrypto,
  });
}


async function digestWithWebCrypto(
  algorithm:
    EvidenceDigestAlgorithm,

  body:
    Uint8Array,
): Promise<
  string
> {
  const webAlgorithm =
    algorithm === "sha256"
      ? "SHA-256"
      : algorithm === "sha384"
        ? "SHA-384"
        : "SHA-512";

  const digest =
    await crypto.subtle.digest(
      webAlgorithm,
      body,
    );

  return bytesToHex(
    new Uint8Array(
      digest,
    ),
  );
}


function createRuntimeId(
  runtime:
    EvidenceStoreRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "evidenceStore.runtime.createId",
  );

  return id;
}


/**
 * Input validation.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateEvidenceStoreOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_STORE_OPTIONS",
      "Evidence store options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "evidenceStore.id",
    );
  }

  validateAdapter(
    value.adapter,
  );

  if (
    value.keyPrefix !== undefined
  ) {
    validateRequiredString(
      value.keyPrefix,
      "evidenceStore.keyPrefix",
    );
  }

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


function validatePutInput(
  value:
    unknown,
): asserts value is PutEvidenceInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_INPUT",
      "Evidence input must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "evidenceInput.id",
    );
  }

  const status =
    value.status
    ?? "active";

  if (
    !isEvidenceStatus(
      status,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_STATUS",
      "Evidence input has an unsupported status.",
    );
  }

  if (
    !isEvidenceKind(
      value.kind,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_KIND",
      "Evidence input has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "evidenceInput.customKind",
  );

  if (
    value.filename !== undefined
  ) {
    validateRequiredString(
      value.filename,
      "evidenceInput.filename",
    );
  }

  validateMediaType(
    value.mediaType,
  );

  if (
    !isEvidenceBody(
      value.body,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_BODY",
      "Evidence input has an unsupported body.",
    );
  }

  if (
    value.digestAlgorithm !== undefined
    && !isEvidenceDigestAlgorithm(
      value.digestAlgorithm,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_DIGEST_ALGORITHM",
      "Evidence input has an unsupported digest algorithm.",
    );
  }

  validateSource(
    value.source,
  );

  validateRequiredString(
    value.title,
    "evidenceInput.title",
  );

  validateRequiredString(
    value.description,
    "evidenceInput.description",
  );

  if (
    value.capturedAt !== undefined
  ) {
    validateTimestamp(
      value.capturedAt,
      "evidenceInput.capturedAt",
    );
  }

  validateStringCollection(
    value.tags
    ?? [],
    "evidenceInput.tags",
  );

  validateStringCollection(
    value.relatedEvidenceIds
    ?? [],
    "evidenceInput.relatedEvidenceIds",
  );

  validateStringCollection(
    value.supersedesEvidenceIds
    ?? [],
    "evidenceInput.supersedesEvidenceIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "evidenceInput.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "evidenceInput.conflicts",
  );

  if (
    (
      value.kind === "unknown"
      || status === "unknown"
    )
    && (
      value.unknowns
      ?? []
    ).length === 0
  ) {
    throw evidenceError(
      "UNKNOWN_EVIDENCE_WITHOUT_UNKNOWN",
      "Unknown evidence kind or status requires an explicit unknown.",
    );
  }
}


function validateReplaceMetadataInput(
  value:
    unknown,
): asserts value is ReplaceEvidenceMetadataInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_INPUT",
      "Evidence metadata replacement must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.expectedDigest,
    "evidenceMetadata.expectedDigest",
  );

  if (
    !isEvidenceStatus(
      value.status,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_STATUS",
      "Evidence metadata has an unsupported status.",
    );
  }

  validateRequiredString(
    value.title,
    "evidenceMetadata.title",
  );

  validateRequiredString(
    value.description,
    "evidenceMetadata.description",
  );

  validateSource(
    value.source,
  );

  if (
    value.capturedAt !== undefined
  ) {
    validateTimestamp(
      value.capturedAt,
      "evidenceMetadata.capturedAt",
    );
  }

  validateStringCollection(
    value.tags
    ?? [],
    "evidenceMetadata.tags",
  );

  validateStringCollection(
    value.relatedEvidenceIds
    ?? [],
    "evidenceMetadata.relatedEvidenceIds",
  );

  validateStringCollection(
    value.supersedesEvidenceIds
    ?? [],
    "evidenceMetadata.supersedesEvidenceIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "evidenceMetadata.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "evidenceMetadata.conflicts",
  );
}


function validateListInput(
  value:
    unknown,
): asserts value is ListEvidenceInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_INPUT",
      "Evidence listing input must be an ordinary object.",
    );
  }

  if (
    value.prefix !== undefined
  ) {
    validateRequiredString(
      value.prefix,
      "evidenceList.prefix",
    );
  }

  validatePositiveInteger(
    value.limit,
    "evidenceList.limit",
  );

  if (
    value.continuationToken !== undefined
  ) {
    validateRequiredString(
      value.continuationToken,
      "evidenceList.continuationToken",
    );
  }
}


/**
 * Source validation.
 */
function validateSource(
  value:
    unknown,
): asserts value is EvidenceSource {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_SOURCE",
      "Evidence source must be an ordinary object.",
    );
  }

  if (
    !isEvidenceSourceKind(
      value.kind,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_SOURCE_KIND",
      "Evidence source has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "evidenceSource.customKind",
  );

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "evidenceSource.id",
        value.id,
      ],
      [
        "evidenceSource.label",
        value.label,
      ],
      [
        "evidenceSource.providerReference",
        value.providerReference,
      ],
      [
        "evidenceSource.operationReference",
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

  validateStringCollection(
    value.unknowns,
    "evidenceSource.unknowns",
  );

  if (
    value.kind === "unknown"
    && value.unknowns.length === 0
  ) {
    throw evidenceError(
      "UNKNOWN_EVIDENCE_SOURCE_WITHOUT_UNKNOWN",
      "Unknown evidence source requires an explicit unknown.",
    );
  }
}


/**
 * Integrity validation.
 */
function validateIntegrity(
  value:
    unknown,
): asserts value is EvidenceIntegrity {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isEvidenceDigestAlgorithm(
      value.algorithm,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_INTEGRITY",
      "Evidence integrity descriptor is invalid.",
    );
  }

  validateDigest(
    value.digest,
    value.algorithm,
  );
}


function validateDigest(
  value:
    unknown,

  algorithm:
    EvidenceDigestAlgorithm,
): asserts value is string {
  if (
    typeof value !== "string"
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_DIGEST",
      "Evidence digest must be text.",
    );
  }

  const lengths:
    Readonly<
      Record<
        EvidenceDigestAlgorithm,
        number
      >
    > = {
      sha256:
        64,

      sha384:
        96,

      sha512:
        128,
    };

  if (
    !/^[a-f0-9]+$/i.test(
      value,
    )
    || value.length
      !== lengths[
        algorithm
      ]
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_DIGEST",
      `Evidence ${algorithm} digest has an invalid hexadecimal representation.`,
    );
  }
}


/**
 * Adapter validation.
 */
function validateAdapter(
  value:
    unknown,
): asserts value is EvidenceObjectStoreAdapter {
  if (
    !isOrdinaryRecord(
      value,
    )
    || typeof value.get !== "function"
    || typeof value.put !== "function"
    || typeof value.delete !== "function"
    || typeof value.list !== "function"
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_ADAPTER",
      "Evidence object-store adapter is invalid.",
    );
  }
}


function validateObjectPage(
  value:
    unknown,
): asserts value is EvidenceObjectPage {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !Array.isArray(
      value.objects,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_ADAPTER_RESULT",
      "Evidence adapter returned an invalid listing.",
    );
  }

  for (
    const object
    of value.objects
  ) {
    validateObjectDescriptor(
      object,
    );
  }

  if (
    value.continuationToken !== undefined
  ) {
    validateRequiredString(
      value.continuationToken,
      "evidenceObjectPage.continuationToken",
    );
  }
}


function validateObjectDescriptor(
  value:
    unknown,
): asserts value is EvidenceObjectDescriptor {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_ADAPTER_RESULT",
      "Evidence object descriptor must be an ordinary object.",
    );
  }

  validateObjectKey(
    value.key,
  );

  validateNonNegativeInteger(
    value.size,
    "evidenceObject.size",
  );

  if (
    value.etag !== undefined
  ) {
    validateRequiredString(
      value.etag,
      "evidenceObject.etag",
    );
  }

  if (
    value.uploadedAt !== undefined
  ) {
    validateTimestamp(
      value.uploadedAt,
      "evidenceObject.uploadedAt",
    );
  }

  validateMetadata(
    value.metadata,
  );
}


function validateMetadata(
  value:
    unknown,
): asserts value is Readonly<Record<string, string>> {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_METADATA",
      "Evidence metadata must be an ordinary object.",
    );
  }

  for (
    const [
      key,
      item,
    ]
    of Object.entries(
      value,
    )
  ) {
    validateRequiredString(
      key,
      "evidenceMetadata.key",
    );

    if (
      typeof item !== "string"
    ) {
      throw evidenceError(
        "INVALID_EVIDENCE_METADATA",
        "Evidence metadata values must be strings.",
      );
    }
  }
}


/**
 * Runtime validation.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  EvidenceStoreRuntime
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
      && typeof value.createId !== "function"
    )
    || (
      value.digest !== undefined
      && typeof value.digest !== "function"
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_RUNTIME",
      "Evidence store runtime is invalid.",
    );
  }
}


/**
 * Object-key helpers.
 */
function createObjectKey(
  prefix:
    string,

  evidenceId:
    EvidenceId,
): string {
  return `${prefix}/${encodeURIComponent(
    evidenceId,
  )}`;
}


function normalizeKeyPrefix(
  value:
    string,
): string {
  validateRequiredString(
    value,
    "evidenceStore.keyPrefix",
  );

  const normalized =
    value
      .replace(
        /^\/+/,
        "",
      )
      .replace(
        /\/+$/,
        "",
      );

  if (
    normalized.length === 0
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_OBJECT_KEY",
      "Evidence key prefix cannot resolve to an empty path.",
    );
  }

  return normalized;
}


function normalizeRelativePrefix(
  value:
    string,
): string {
  const normalized =
    value
      .replace(
        /^\/+/,
        "",
      );

  if (
    normalized.length === 0
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_OBJECT_KEY",
      "Evidence listing prefix cannot resolve to an empty path.",
    );
  }

  return normalized;
}


function validateObjectKey(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "evidence.objectKey",
  );

  if (
    value.startsWith(
      "/",
    )
    || value.endsWith(
      "/",
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_OBJECT_KEY",
      "Evidence object key must be a relative object path.",
    );
  }
}


/**
 * Media type.
 */
function validateMediaType(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "evidence.mediaType",
  );

  if (
    !/^[^\s/]+\/[^\s/]+(?:\s*;.*)?$/.test(
      value,
    )
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_MEDIA_TYPE",
      "Evidence media type is invalid.",
    );
  }
}


/**
 * Body detection.
 */
function isEvidenceBody(
  value:
    unknown,
): value is EvidenceBody {
  return (
    value instanceof ArrayBuffer
    || ArrayBuffer.isView(
      value,
    )
    || (
      typeof Blob !== "undefined"
      && value instanceof Blob
    )
    || isReadableStream(
      value,
    )
  );
}


function isReadableStream(
  value:
    unknown,
): value is ReadableStream<
  Uint8Array
> {
  return (
    typeof ReadableStream
      !== "undefined"
    && value
      instanceof ReadableStream
  );
}


/**
 * Constant-time comparison for equal-length digest strings.
 *
 * This limits trivial early-exit timing differences in application code.
 * It is not an authentication primitive.
 */
function constantTimeEqual(
  left:
    string,

  right:
    string,
): boolean {
  if (
    left.length
    !== right.length
  ) {
    return false;
  }

  let difference =
    0;

  for (
    let index = 0;
    index < left.length;
    index += 1
  ) {
    difference |=
      left.charCodeAt(
        index,
      )
      ^ right.charCodeAt(
        index,
      );
  }

  return difference === 0;
}


/**
 * Encoding.
 */
function bytesToHex(
  value:
    Uint8Array,
): string {
  let result =
    "";

  for (
    const byte
    of value
  ) {
    result +=
      byte
        .toString(
          16,
        )
        .padStart(
          2,
          "0",
        );
  }

  return result;
}


/**
 * Error vocabulary.
 */
export type EvidenceStoreErrorCode =
  | "INVALID_EVIDENCE_STORE_OPTIONS"
  | "INVALID_EVIDENCE_INPUT"
  | "INVALID_EVIDENCE_RECORD"
  | "INVALID_EVIDENCE_RECORD_TYPE"
  | "INVALID_EVIDENCE_STATUS"
  | "INVALID_EVIDENCE_KIND"
  | "UNKNOWN_EVIDENCE_WITHOUT_UNKNOWN"
  | "INVALID_EVIDENCE_SOURCE"
  | "INVALID_EVIDENCE_SOURCE_KIND"
  | "UNKNOWN_EVIDENCE_SOURCE_WITHOUT_UNKNOWN"
  | "INVALID_EVIDENCE_INTEGRITY"
  | "INVALID_EVIDENCE_DIGEST_ALGORITHM"
  | "INVALID_EVIDENCE_DIGEST"
  | "INVALID_EVIDENCE_BODY"
  | "INVALID_EVIDENCE_MEDIA_TYPE"
  | "INVALID_EVIDENCE_OBJECT_KEY"
  | "INVALID_EVIDENCE_METADATA"
  | "EVIDENCE_METADATA_MISSING"
  | "EVIDENCE_METADATA_INVALID"
  | "EVIDENCE_ALREADY_EXISTS"
  | "EVIDENCE_NOT_FOUND"
  | "EVIDENCE_CONFLICT"
  | "EVIDENCE_OBJECT_IDENTITY_MISMATCH"
  | "EVIDENCE_OBJECT_SIZE_MISMATCH"
  | "INVALID_EVIDENCE_ADAPTER"
  | "INVALID_EVIDENCE_ADAPTER_RESULT"
  | "INVALID_EVIDENCE_RUNTIME"
  | "INVALID_EVIDENCE_TIMESTAMP"
  | "INVALID_EVIDENCE_TIME"
  | "INVALID_EVIDENCE_NUMBER"
  | "INVALID_EVIDENCE_FIELD"
  | "DUPLICATE_EVIDENCE_VALUE";


export interface EvidenceStoreErrorOptions {
  readonly code:
    EvidenceStoreErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical evidence structural/runtime failure.
 */
export class EvidenceStoreError
  extends Error {

  readonly code:
    EvidenceStoreErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      EvidenceStoreErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "EvidenceStoreError";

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


function evidenceError(
  code:
    EvidenceStoreErrorCode,

  message:
    string,

  path?:
    string,
): EvidenceStoreError {
  return new EvidenceStoreError({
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
 * Shared validation helpers.
 */
function validateCustomVocabulary(
  value:
    string,

  customValue:
    unknown,

  path:
    string,
): void {
  if (
    customValue !== undefined
  ) {
    validateStructuralName(
      customValue,
      path,
    );
  }

  if (
    value === "custom"
    && customValue === undefined
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_FIELD",
      `${path} is required for custom vocabulary.`,
      path,
    );
  }

  if (
    value !== "custom"
    && customValue !== undefined
  ) {
    throw evidenceError(
      "INVALID_EVIDENCE_FIELD",
      `${path} is permitted only for custom vocabulary.`,
      path,
    );
  }
}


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
    throw evidenceError(
      "INVALID_EVIDENCE_FIELD",
      `${path} contains unsupported characters.`,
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
    throw evidenceError(
      "INVALID_EVIDENCE_FIELD",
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
    throw evidenceError(
      "INVALID_EVIDENCE_FIELD",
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
    throw evidenceError(
      "INVALID_EVIDENCE_TIMESTAMP",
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
    throw evidenceError(
      "INVALID_EVIDENCE_NUMBER",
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
    throw evidenceError(
      "INVALID_EVIDENCE_NUMBER",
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
      throw evidenceError(
        "DUPLICATE_EVIDENCE_VALUE",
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
