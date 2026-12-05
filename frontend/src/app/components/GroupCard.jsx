import { memo } from "react";
import { Users, Crown, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";
import { formatBirr } from "../lib/format";
import { useI18n } from "../providers/I18nProvider";

const STATUS_STYLES = {
  open: "bg-blue-50 text-blue-700 border-blue-200",
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  full: "bg-amber-50 text-amber-700 border-amber-200",
  completed: "bg-slate-100 text-slate-700 border-slate-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

const ActionArea = memo(function ActionArea({
  id,
  isMember,
  isPublic,
  display_status,
  onJoin,
  joining,
}) {
  const { t, translateStatus } = useI18n();

  if (isMember || isPublic) {
    return (
      <div className="flex gap-2 w-full">
        <Link to={`/dashboard/groups/${id}`} className="flex-1">
          <Button
            variant={isMember ? "default" : "outline"}
            className={`w-full h-10 sm:h-9 text-sm font-medium ${
              isMember
                ? "bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white"
                : "border-slate-200 text-slate-800 hover:bg-slate-50"
            }`}
          >
            {t("groups.viewDetails")}
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
        </Link>
        {!isMember && display_status === "open" && onJoin && (
          <Button
            className="h-10 sm:h-9 bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white text-sm font-medium px-4"
            onClick={onJoin}
            disabled={joining}
          >
            {joining ? t("common.joining") : t("common.join")}
          </Button>
        )}
      </div>
    );
  }

  if (display_status === "open") {
    return (
      <Button
        className="w-full h-10 sm:h-9 bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white text-sm font-medium"
        onClick={onJoin}
        disabled={joining}
      >
        {joining ? t("common.joining") : t("groups.joinEqubGroup")}
      </Button>
    );
  }

  return (
    <Badge
      variant="secondary"
      className="w-full justify-center py-2 text-xs font-medium text-slate-600 bg-slate-100 border-slate-200 capitalize"
    >
      {translateStatus(display_status || "unavailable")}
    </Badge>
  );
});

export const GroupCard = memo(function GroupCard({
  id,
  name,
  members,
  maxMembers,
  contributionAmount,
  progress,
  admin,
  display_status,
  status = "active",
  frequency = "monthly",
  isMember = false,
  isPublic = false,
  joining = false,
  flat = false,
  onJoin,
}) {
  const { t, translateStatus, translateFrequency } = useI18n();
  const resolvedStatus = display_status ?? status;
  const badgeClass = STATUS_STYLES[resolvedStatus] || STATUS_STYLES.open;
  const clampedProgress = Math.min(100, Math.max(0, Number(progress || 0)));

  return (
    <div
      className={`p-4 sm:p-6 flex flex-col justify-between gap-4 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:bg-slate-50/50 hover:shadow-md ${
        flat ? "h-full" : "rounded-xl border border-slate-200"
      }`}
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900 leading-snug truncate">{name}</h3>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="truncate">{admin || t("groups.coordinator")}</span>
              <span className="text-slate-300">&middot;</span>
              <span>{translateFrequency(frequency)}</span>
            </p>
          </div>
          <Badge variant="outline" className={`capitalize shrink-0 text-[11px] ${badgeClass}`}>
            {translateStatus(resolvedStatus)}
          </Badge>
        </div>

        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">
              {t("groups.contributionLabel")}
            </p>
            <p className="text-lg font-bold text-[#1E3A8A] tabular-nums">
              {formatBirr(contributionAmount)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">
              {t("groups.membersLabel")}
            </p>
            <p className="text-sm font-semibold text-slate-800 tabular-nums inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              {members ?? 0} / {maxMembers}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-slate-500">
            <span>{t("groups.cycleProgress")}</span>
            <span className="font-medium text-slate-700 tabular-nums">{clampedProgress}%</span>
          </div>
          <Progress value={clampedProgress} className="h-1.5" />
        </div>
      </div>

      <ActionArea
        id={id}
        isMember={isMember}
        isPublic={isPublic}
        display_status={resolvedStatus}
        onJoin={onJoin}
        joining={joining}
      />
    </div>
  );
});
