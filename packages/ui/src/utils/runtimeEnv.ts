/**
 * Runtime environment bridge so prebuilt `@voltzity/ui` reads the host app's live
 * `import.meta.env` (both `DEV` flag and `VITE_*` keys) instead of build-time empty defaults.
 */

type EnvRecord = Record<string, unknown>;

let injectedEnv: EnvRecord | null = null;

/**
 * Registers the host application's Vite `import.meta.env` object at startup.
 */
export function setRuntimeEnv(env: EnvRecord): void {
  injectedEnv = env;
}

/**
 * Reads a trimmed string env value from the host runtime env, falling back to `import.meta.env`.
 */
export function getRuntimeEnv(key: string): string {
  const fromHost = injectedEnv?.[key];
  if (typeof fromHost === 'string') {
    return fromHost.trim();
  }
  if (typeof import.meta !== 'undefined') {
    const metaEnv = (import.meta as { env?: EnvRecord }).env;
    const fromMeta = metaEnv?.[key];
    if (typeof fromMeta === 'string') {
      return fromMeta.trim();
    }
  }
  return '';
}

/**
 * Returns `true` when running inside a Vite dev server or test runner.
 */
export function isDevOrTestRuntime(): boolean {
  if (injectedEnv?.DEV === true) {
    return true;
  }
  if (
    typeof import.meta !== 'undefined' &&
    (import.meta as { env?: EnvRecord }).env?.DEV === true
  ) {
    return true;
  }
  return typeof process !== 'undefined' && process.env?.NODE_ENV === 'test';
}
