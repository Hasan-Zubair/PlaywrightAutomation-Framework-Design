import type { FullConfig } from "@playwright/test";

/**
 * Runs once before the whole test suite.
 * Placeholder for now — planned uses:
 *  - validate required environment variables (e.g. BASE_URL)
 *  - log in once and save storageState for reuse across tests
 */
async function globalSetup(_config: FullConfig): Promise<void> {
  // Intentionally empty until setup logic is needed.
}

export default globalSetup;
