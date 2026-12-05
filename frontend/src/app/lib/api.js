const configuredApiUrl = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL;
const API_BASE_URL = (
  configuredApiUrl ||
  (import.meta.env.DEV ? "http://localhost:5000" : "https://digital-equb-2.onrender.com")
).replace(/\/$/, "");
const FALLBACK_API_BASE_URL = "https://digital-equb-2.onrender.com";
const API_URLS = API_BASE_URL === FALLBACK_API_BASE_URL
  ? [API_BASE_URL]
  : [API_BASE_URL, FALLBACK_API_BASE_URL];

const TOKEN_KEY = "digital-equb-token";
const USER_KEY = "digital-equb-user";

class ApiCache {
  constructor(maxSize = 120, defaultTTL = 30000) {
    this.cache = new Map();
    this.maxSize = maxSize;
    this.defaultTTL = defaultTTL;
  }

  set(key, value, ttl = this.defaultTTL) {
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    this.cache.set(key, {
      data: value,
      timestamp: Date.now(),
      ttl,
    });
  }

  get(key) {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }
    return entry.data;
  }

  has(key) {
    return this.get(key) !== null;
  }

  clear() {
    this.cache.clear();
  }

  delete(key) {
    this.cache.delete(key);
  }

  invalidateMatching(pattern) {
    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key);
      }
    }
  }

  cleanup() {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key);
      }
    }
  }
}

export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

const apiCache = new ApiCache(120, 30000);
const pendingRequests = new Map();

if (typeof window !== "undefined") {
  setInterval(() => apiCache.cleanup(), 60000);
}

export function getStoredToken() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token || token === "null" || token === "undefined") {
    return null;
  }
  return token;
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    clearStoredAuth();
    return null;
  }
}

export function setStoredAuth(token, user) {
  apiCache.clear();
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  apiCache.clear();
}

function getCacheKey(path, method, body, token) {
  return `${method}:${path}:${token || "anonymous"}:${body ? JSON.stringify(body) : ""}`;
}

function invalidateCachesAfterMutation(path) {
  // Always refresh user dashboard, groups, payments, notifications, or admin summaries on mutation
  if (path.startsWith("/api/admin")) {
    apiCache.invalidateMatching("/api/admin");
  }
  if (path.startsWith("/api/groups") || path.startsWith("/api/payments")) {
    apiCache.invalidateMatching("/api/groups");
    apiCache.invalidateMatching("/api/payments");
    apiCache.invalidateMatching("/api/dashboard-optimized");
    apiCache.invalidateMatching("/api/notifications");
  }
  if (path.startsWith("/api/notifications")) {
    apiCache.invalidateMatching("/api/notifications");
    apiCache.invalidateMatching("/api/dashboard-optimized");
  }
  if (path.startsWith("/api/users")) {
    apiCache.invalidateMatching("/api/users");
    apiCache.invalidateMatching("/api/auth/me");
  }
}

async function fetchWithTimeout(url, options, timeoutMs, externalSignal) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(new DOMException("Request timeout", "TimeoutError")), timeoutMs);

  const onExternalAbort = () => {
    controller.abort(externalSignal.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      throw externalSignal.reason || new DOMException("Aborted", "AbortError");
    }
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export async function apiRequest(
  path,
  {
    method = "GET",
    body,
    token,
    headers = {},
    skipCache = false,
    cacheTTL = 30000,
    retries,
    timeoutMs = 25000,
    signal,
  } = {}
) {
  const upperMethod = method.toUpperCase();
  const isIdempotentGet = upperMethod === "GET";
  const maxRetries = retries ?? (isIdempotentGet ? 2 : 0);
  const authToken = token ?? getStoredToken();
  const cacheKey = getCacheKey(path, upperMethod, body, authToken);

  if (isIdempotentGet && !skipCache && apiCache.has(cacheKey)) {
    return apiCache.get(cacheKey);
  }

  if (isIdempotentGet && !signal && pendingRequests.has(cacheKey)) {
    return pendingRequests.get(cacheKey);
  }

  const executeAttempt = async () => {
    const requestOptions = {
      method: upperMethod,
      headers: {
        "Content-Type": "application/json",
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    };

    let response = null;
    let networkError = null;

    for (const baseUrl of API_URLS) {
      try {
        response = await fetchWithTimeout(`${baseUrl}${path}`, requestOptions, timeoutMs, signal);
        if (response.status !== 404 || baseUrl === API_URLS[API_URLS.length - 1]) {
          break;
        }
      } catch (err) {
        if (err?.name === "AbortError" && signal?.aborted) {
          throw err;
        }
        networkError = err;
        response = null;
      }
    }

    if (!response) {
      const timeoutMsg =
        networkError?.name === "TimeoutError"
          ? "The server took too long to respond (it may be waking up). Please try again."
          : `Cannot reach the API server. Check that ${API_BASE_URL}/api/health is online.`;
      throw new ApiError(timeoutMsg, 0, { originalError: networkError?.message });
    }

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      const message =
        payload?.message ||
        payload?.errors?.[0]?.msg ||
        "Something went wrong while contacting the server.";
      const error = new ApiError(message, response.status, payload);

      if (
        response.status === 401 &&
        !path.startsWith("/api/auth/login") &&
        !path.startsWith("/api/auth/register") &&
        !payload?.message?.toLowerCase().includes("password")
      ) {
        clearStoredAuth();
      }

      throw error;
    }

    return payload;
  };

  const runWithRetry = async () => {
    let lastError;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await executeAttempt();
      } catch (err) {
        lastError = err;
        if (err?.name === "AbortError" && signal?.aborted) {
          throw err;
        }
        const retryable = err.status === 0 || err.status === 502 || err.status === 503 || err.status === 504;
        if (!retryable || attempt === maxRetries) {
          throw err;
        }
        await new Promise((resolve) => setTimeout(resolve, 450 * Math.pow(2, attempt)));
      }
    }
    throw lastError;
  };

  const promise = runWithRetry();

  if (isIdempotentGet && !signal) {
    pendingRequests.set(cacheKey, promise);
    promise.finally(() => {
      pendingRequests.delete(cacheKey);
    });
  }

  const result = await promise;

  if (isIdempotentGet) {
    apiCache.set(cacheKey, result, cacheTTL);
  } else {
    invalidateCachesAfterMutation(path);
  }

  return result;
}

export function prefetchData(path, options = {}) {
  if (typeof navigator !== "undefined" && navigator.connection?.saveData) {
    return;
  }
  apiRequest(path, { cacheTTL: 60000, ...options }).catch(() => {});
}

export const cacheUtils = {
  clear: () => apiCache.clear(),
  delete: (path, method = "GET", body, token) => {
    apiCache.delete(getCacheKey(path, method.toUpperCase(), body, token ?? getStoredToken()));
  },
  invalidatePattern: (pattern) => apiCache.invalidateMatching(pattern),
  getStats: () => ({
    size: apiCache.cache.size,
    maxSize: apiCache.maxSize,
  }),
};

export { API_BASE_URL };
