export function buildAdminListParams({ page, limit, search, filter, filterParam = "status" }) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  const normalizedSearch = search.trim();

  if (normalizedSearch) params.set("search", normalizedSearch);
  if (filter !== "all") params.set(filterParam, filter);

  return params;
}

export function getAdminListPageCount(pagination) {
  return Math.max(1, pagination?.pages || 1);
}
