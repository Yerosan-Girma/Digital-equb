import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { formatBirr } from "../lib/format";
import { useI18n } from "../providers/I18nProvider";

export default function ContributionTrendChart({ data = [] }) {
  const { t, language } = useI18n();
  const locale = { en: "en-US", om: "om-ET", am: "am-ET" }[language] || "en-US";
  const chartData = data.map((entry) => ({
    ...entry,
    label: entry.month
      ? new Date(`${entry.month}-01T12:00:00`).toLocaleDateString(locale, { month: "short" })
      : entry.label,
  }));

  return (
    <div className="w-full h-56" role="img" aria-label={t("workspace.trajectory") + ". " + t("workspace.monthlySavings")}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart accessibilityLayer data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="equbContributionFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#1E3A8A" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#1E3A8A" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "#64748B" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#64748B" }}
            axisLine={false}
            tickLine={false}
            width={52}
            tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`)}
          />
          <Tooltip
            formatter={(value) => [formatBirr(value), t("workspace.totalContributed")]}
            contentStyle={{
              borderRadius: "0.75rem",
              borderColor: "#E2E8F0",
              fontSize: "12px",
            }}
          />
          <Area
            type="monotone"
            dataKey="amount"
            stroke="#1E3A8A"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#equbContributionFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
