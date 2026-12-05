import { Bell, CheckCircle2, AlertCircle, Info, Trophy } from "lucide-react";
import { formatRelativeTime } from "../lib/format";

const iconMap = {
  success: CheckCircle2,
  warning: AlertCircle,
  info: Info,
  payment_due: AlertCircle,
  payment_received: CheckCircle2,
  payout: Trophy,
  group_update: Info,
  default: Bell,
};

const colorMap = {
  success: "text-emerald-700 bg-emerald-50",
  warning: "text-amber-700 bg-amber-50",
  info: "text-[#1E3A8A] bg-blue-50",
  payment_due: "text-amber-700 bg-amber-50",
  payment_received: "text-emerald-700 bg-emerald-50",
  payout: "text-[#1E3A8A] bg-blue-50",
  group_update: "text-slate-700 bg-slate-100",
  default: "text-slate-600 bg-slate-100",
};

export function NotificationCard({ title, type, message, timestamp, isRead = true, onClick }) {
  const Icon = iconMap[type] || iconMap.default;
  const colorClass = colorMap[type] || colorMap.default;

  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? (e) => e.key === "Enter" && onClick() : undefined}
      className={`p-3.5 rounded-xl border transition-colors flex items-start gap-3 ${
        !isRead ? "bg-blue-50/40 border-blue-200/70" : "bg-white border-slate-200"
      } ${onClick ? "cursor-pointer hover:bg-slate-50" : ""}`}
    >
      <div className={`p-2 rounded-lg shrink-0 ${colorClass}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        {title && <p className="text-xs font-semibold text-slate-900 truncate">{title}</p>}
        <p className="text-sm text-slate-700 leading-snug">{message}</p>
        <p className="text-[11px] text-slate-400 mt-1">
          {typeof timestamp === "string" && timestamp.includes("T")
            ? formatRelativeTime(timestamp)
            : formatRelativeTime(timestamp)}
        </p>
      </div>
      {!isRead && <span className="w-2 h-2 rounded-full bg-[#1E3A8A] mt-1.5 shrink-0" />}
    </div>
  );
}
