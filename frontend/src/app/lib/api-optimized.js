export {
  API_BASE_URL,
  ApiError,
  apiRequest,
  cacheUtils,
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  prefetchData,
  setStoredAuth,
} from "./api";

export async function fetchDashboardData(options = {}) {
  const { apiRequest } = await import("./api");
  return apiRequest("/api/dashboard-optimized/combined", {
    skipCache: options.skipCache || false,
    cacheTTL: options.cacheTTL || 45000,
    ...options,
  });
}
