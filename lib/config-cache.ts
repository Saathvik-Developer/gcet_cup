let cachedConfig: unknown = null;
let cachedAt = 0;
const CACHE_TTL_MS = 15000; // 15 seconds

export function getCachedConfig() {
  if (cachedConfig && Date.now() - cachedAt < CACHE_TTL_MS) {
    return cachedConfig;
  }
  return null;
}

export function setCachedConfig(data: unknown) {
  cachedConfig = data;
  cachedAt = Date.now();
}

export function invalidateConfigCache() {
  cachedConfig = null;
  cachedAt = 0;
}
