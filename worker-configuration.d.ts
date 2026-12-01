/**
 * NIMMS / Cloudflare Worker
 * Worker environment and binding declarations.
 *
 * This file defines the application-facing Cloudflare Worker environment.
 *
 * It establishes names and TypeScript boundaries for runtime bindings
 * supplied by the deployment environment.
 *
 * It does NOT:
 *
 *   - create bindings;
 *   - verify bindings exist at runtime;
 *   - authenticate users;
 *   - authorize operations;
 *   - open database connections;
 *   - send queue messages;
 *   - consume queue messages;
 *   - invoke models;
 *   - execute tools;
 *   - load secrets into application state;
 *   - establish deployment configuration.
 *
 * Core invariants:
 *
 *   binding declared        != binding configured
 *   binding configured      != binding available
 *   secret declared         != secret present
 *   database bound          != query authorized
 *   queue bound             != message authorized
 *   model binding present   != model trusted
 *   environment typed       != environment validated
 */


/**
 * Application environment.
 *
 * Keep this interface narrowly focused on runtime bindings required by
 * the application. Provider-specific configuration should remain in the
 * corresponding adapter or infrastructure boundary.
 */
interface Env {
  /**
   * Runtime environment name.
   *
   * Examples may include development, preview, or production values.
   * The application must not infer authorization from this string.
   */
  ENVIRONMENT?:
    string;


  /**
   * Public application identity/version metadata.
   */
  APP_NAME?:
    string;

  APP_VERSION?:
    string;


  /**
   * Canonical application origin when supplied by deployment
   * configuration.
   */
  APP_ORIGIN?:
    string;


  /**
   * D1 persistence.
   *
   * The binding provides database capability only. Repository and
   * authorization boundaries remain responsible for deciding what may be
   * read or written.
   */
  DB?:
    D1Database;


  /**
   * Queue producer binding.
   *
   * Queue capability does not itself authorize message submission.
   */
  QUEUE?:
    Queue<unknown>;


  /**
   * Optional dead-letter queue.
   *
   * Presence of this binding does not mean a message should be
   * dead-lettered. That decision belongs to the queue policy/adapter
   * boundary.
   */
  DEAD_LETTER_QUEUE?:
    Queue<unknown>;


  /**
   * Optional KV-backed configuration/cache boundary.
   *
   * Application code should not interpret KV presence as canonical
   * persistence or authoritative state.
   */
  KV?:
    KVNamespace;


  /**
   * Optional R2 artifact storage.
   *
   * Storage capability does not authorize object publication, deletion,
   * or disclosure.
   */
  ARTIFACTS?:
    R2Bucket;


  /**
   * Optional AI/model provider binding.
   *
   * Model availability remains separate from routing, authorization,
   * trust, and persistence.
   */
  AI?:
    Ai;


  /**
   * Authentication / OAuth configuration.
   *
   * These values are deployment inputs only. Their presence does not
   * establish that any request has been authenticated.
   */
  OAUTH_ISSUER?:
    string;

  OAUTH_AUDIENCE?:
    string;

  OAUTH_CLIENT_ID?:
    string;


  /**
   * Secrets.
   *
   * Secret bindings are deliberately represented only by their runtime
   * value type. Code consuming them remains responsible for keeping them
   * inside the narrowest possible infrastructure boundary.
   */
  OAUTH_CLIENT_SECRET?:
    string;

  TOKEN_SIGNING_SECRET?:
    string;


  /**
   * Optional telemetry configuration.
   *
   * Enabling telemetry infrastructure does not itself grant permission
   * to collect personal or sensitive information.
   */
  TELEMETRY_ENABLED?:
    string;

  TELEMETRY_SAMPLE_RATE?:
    string;
}


/**
 * Cloudflare Worker execution context extension point.
 *
 * Avoid placing mutable application state here. The execution context is
 * a runtime lifecycle capability, not canonical application state.
 */
type WorkerExecutionContext =
  ExecutionContext;


/**
 * Canonical queue-message body at the Worker entry boundary.
 *
 * The platform initially supplies an unknown value. Canonical queue
 * validation must occur before application processing.
 */
type WorkerQueueMessage =
  Message<unknown>;


/**
 * Canonical queue batch at the Worker entry boundary.
 *
 * Individual message bodies remain unknown until validated by the queue
 * adapter/application boundary.
 */
type WorkerQueueBatch =
  MessageBatch<unknown>;
