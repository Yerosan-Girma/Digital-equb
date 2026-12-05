import { memo } from "react";
import { Card, CardContent } from "./ui/card";

export const StatsCard = memo(function StatsCard({
  icon: Icon,
  label,
  value,
  subtext,
  iconColor = "bg-blue-50 text-[#1E3A8A]",
}) {
  return (
    <Card className="border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
            <p className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums truncate">
              {value}
            </p>
            {subtext && <p className="text-xs text-slate-500 truncate">{subtext}</p>}
          </div>
          <div className={`p-2.5 rounded-xl shrink-0 ${iconColor}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
});
