/**
 * NIMMS / SAI
 * Cloudflare Worker entry point.
 *
 * Architectural boundary:
 *
 *   Cloudflare Worker
 *          ↓
 *   Application layer
 *          ↓
 *   OpenLoop lifecycle
 *          ↓
 *      SAI kernel
 *
 * This file is intentionally thin.
 *
 * It MUST NOT contain:
 *   - SAI operator logic
 *   - OpenLoop policy
 *   - persistence logic
 *   - model prompts
 *   - model-provider logic
 *   - authorization decisions
 *   - consequence classification
 *   - lineage construction
 *
 * Cloudflare is the execution substrate, not the intelligence core.
 */

import { createApplication } from "./app/application";
import type { Environment } from "./app/environment";


/**
 * Create the application once per Worker isolate.
 *
 * The application receives bindings per request through the execution
 * context rather than capturing environment state globally.
 */
const application = createApplication();


export default {
  /**
   * HTTP entry point.
   *
   * All HTTP requests are delegated to the application layer.
   */
  async fetch(
    request: Request,
    env: Environment,
    ctx: ExecutionContext,
  ): Promise<Response> {
    return application.fetch(request, env, ctx);
  },


  /**
   * Queue consumer entry point.
   *
   * Queue support is optional at the application layer. Keeping the
   * Cloudflare handler here prevents queue-specific runtime concerns
   * from leaking into the SAI kernel.
   */
  async queue(
    batch: MessageBatch,
    env: Environment,
    ctx: ExecutionContext,
  ): Promise<void> {
    await application.queue(batch, env, ctx);
  },


  /**
   * Scheduled-event entry point.
   *
   * Scheduled work remains an application concern and must still pass
   * through the same authority, regime, consequence, and lineage
   * boundaries as request-driven work.
   */
  async scheduled(
    controller: ScheduledController,
    env: Environment,
    ctx: ExecutionContext,
  ): Promise<void> {
    await application.scheduled(controller, env, ctx);
  },
};


/**
 * Durable Object exports belong here when their implementations are
 * introduced.
 *
 * Cloudflare requires Durable Object classes used by bindings to be
 * exported from the Worker module. Their implementation should remain
 * under src/persistence/durable/.
 *
 * Example future exports:
 *
 *   export { SessionObject }
 *     from "./persistence/durable/session-object";
 *
 *   export { LedgerObject }
 *     from "./persistence/durable/ledger-object";
 *
 * Do not add these exports until the corresponding classes and
 * Wrangler bindings exist.
 */
