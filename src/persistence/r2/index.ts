/**
 * NIMMS / Persistence / R2
 * Public object-storage persistence boundary.
 *
 * The R2 persistence subsystem exposes opaque evidence-artifact storage
 * with explicit integrity and provenance metadata.
 *
 * Platform-specific R2 bindings belong behind the object-store adapter
 * defined by the evidence-store module.
 *
 * Core invariants:
 *
 *   stored evidence       != verified evidence
 *   evidence reference    != evidence endorsement
 *   checksum match        != semantic truth
 *   object exists         != provenance verified
 *   source recorded       != source trusted
 *   media type            != content validated
 *   immutable descriptor  != immutable backend
 *   deleted               != securely destroyed
 *
 * This barrel introduces no persistence or evidence semantics of its
 * own.
 */


/**
 * EVIDENCE STORE
 *
 * Object-storage boundary for opaque evidence artifacts, integrity
 * digests, provenance metadata, lifecycle information, and bounded
 * listing.
 */
export * from "./evidence-store";
