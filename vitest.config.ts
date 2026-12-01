/**
 * NIMMS / Tests
 * Vitest configuration.
 *
 * The test runner is intentionally configured as a narrow verification
 * boundary for canonical TypeScript modules.
 *
 * It does NOT:
 *
 *   - emulate a deployed Cloudflare Worker;
 *   - provide live Cloudflare bindings;
 *   - connect to D1;
 *   - execute migrations automatically;
 *   - contact model providers;
 *   - execute external tools;
 *   - provide ambient test globals;
 *   - infer test success from compilation.
 *
 * Core invariants:
 *
 *   test discovered        != test passed
 *   test passed            != invariant proven universally
 *   mocked boundary        != deployed boundary
 *   test environment       != Worker runtime
 *   coverage               != correctness
 */

import {
  defineConfig,
} from "vitest/config";


export default defineConfig({
  test: {
    /**
     * Tests explicitly import describe, expect, it, and other Vitest
     * functions rather than relying on ambient globals.
     */
    globals:
      false,

    /**
     * The canonical modules and invariant tests are portable TypeScript.
     *
     * Cloudflare-specific integration behavior belongs in a separate
     * integration/runtime boundary rather than being silently emulated by
     * the default unit-test environment.
     */
    environment:
      "node",

    /**
     * Keep discovery inside the repository's explicit test surface.
     */
    include: [
      "tests/**/*.test.ts",
    ],

    /**
     * Never discover generated, build, dependency, or Wrangler artifacts
     * as tests.
     */
    exclude: [
      "node_modules/**",
      "dist/**",
      ".wrangler/**",
      "src/generated/**",
    ],

    /**
     * Isolation protects invariant tests from module/global state leaking
     * between test files.
     */
    isolate:
      true,

    /**
     * Restore test doubles after each test so one verification cannot
     * silently alter another.
     */
    restoreMocks:
      true,

    clearMocks:
      true,

    unstubEnvs:
      true,

    unstubGlobals:
      true,

    /**
     * Test output should remain useful in local development and CI without
     * hiding individual failures.
     */
    reporters: [
      "default",
    ],

    /**
     * A test with no assertions usually indicates an incomplete invariant
     * or accidental early return.
     */
    expect: {
      requireAssertions:
        true,
    },
  },
});
