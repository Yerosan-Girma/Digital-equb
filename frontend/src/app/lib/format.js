const DATE_LOCALES = { en: "en-US", om: "om-ET", am: "am-ET" };

function getLocale() {
  const language = typeof document === "undefined" ? "en" : document.documentElement.lang;
  return DATE_LOCALES[language] || DATE_LOCALES.en;
}

export function formatBirr(amount) {
  const num = Number(amount || 0);
  return `ETB ${num.toLocaleString(getLocale(), {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(value, fallback = "\u2014") {
  if (!value) return fallback;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleDateString(getLocale(), { month: "short", day: "numeric", year: "numeric" });
}

export function formatDateTime(value, fallback = "\u2014") {
  if (!value) return fallback;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleString(getLocale(), {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatRelativeTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  const formatter = new Intl.RelativeTimeFormat(getLocale(), { numeric: "auto", style: "short" });
  if (diffSec < 60) return formatter.format(0, "second");
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return formatter.format(-diffMin, "minute");
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return formatter.format(-diffHr, "hour");
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return formatter.format(-diffDay, "day");
  return formatDate(value);
}

export function getInitials(name) {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

export function getOptimizedAvatarUrl(url, size = 64) {
  if (!url) return "";
  if (url.startsWith("data:") || url.startsWith("/")) return url;
  if (url.includes("googleusercontent.com") && !url.includes("=s")) {
    return `${url}=s${size}-c`;
  }
  return url;
}
