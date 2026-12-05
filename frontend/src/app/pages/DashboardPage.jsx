import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import {
  Users,
  Wallet,
  Clock,
  Trophy,
  ArrowRight,
  AlertCircle,
  RefreshCw,
  CalendarClock,
  CheckCheck,
  Plus,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { NotificationCard } from "../components/NotificationCard";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Progress } from "../components/ui/progress";
import { Skeleton } from "../components/ui/skeleton";
import { apiRequest } from "../lib/api";
import { useAuth } from "../providers/AuthProvider";
import { useI18n } from "../providers/I18nProvider";
import { formatBirr, formatDate } from "../lib/format";

const ContributionTrendChart = lazy(() => import("../components/ContributionTrendChart"));

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-10 w-36" />
      </div>
      <Skeleton className="h-24 rounded-xl" />
      <Skeleton className="h-72 rounded-xl" />
    </div>
  );
}

const STATUS_BADGE = {
  open: "bg-blue-50 text-blue-700 border-blue-200",
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  full: "bg-amber-50 text-amber-700 border-amber-200",
  completed: "bg-slate-100 text-slate-700 border-slate-200",
};

export function DashboardPage() {
  const { user } = useAuth();
  const { t, translateStatus, translateFrequency } = useI18n();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState(null);
  const [groups, setGroups] = useState([]);
  const [upcomingPayments, setUpcomingPayments] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);
  const [recentPayouts, setRecentPayouts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [contributionTrend, setContributionTrend] = useState([]);

  const loadDashboard = useCallback(async ({ skipCache = false, signal } = {}) => {
    setError("");
    try {
      const result = await apiRequest("/api/dashboard-optimized/combined", {
        skipCache,
        signal,
      });

      if (result.success) {
        setStats(result.stats);
        setGroups(result.recent_groups || []);
        setUpcomingPayments(result.upcoming_payments || []);
        setRecentPayments(result.recent_payments || []);
        setRecentPayouts(result.recent_payouts || []);
        setNotifications(result.recent_notifications || []);
        setContributionTrend(result.contribution_trend || []);
      } else {
        setError(result.message || "Could not load dashboard overview.");
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        setError(err.message || "Unable to load your dashboard right now.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard({ signal: controller.signal });
    return () => controller.abort();
  }, [loadDashboard]);

  async function handleMarkAllRead() {
    try {
      await apiRequest("/api/notifications/read-all", { method: "PUT" });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
      toast.success(t("workspace.allCaughtUp"));
    } catch {
      toast.error("Could not update notifications");
    }
  }

  if (loading) {
    return <DashboardSkeleton />;
  }

  const activeGroups = groups.filter((g) => g.is_member !== false);
  const upcomingPayoutValue = Number(stats?.payouts?.upcoming_payout_amount || 0);
  const totalReceivedValue = Number(stats?.payouts?.total_payouts_received || 0);
  const firstName = user?.full_name?.split(" ")[0] || "member";

  const metrics = [
    {
      label: t("workspace.activeEqubs"),
      value: stats?.groups?.active_groups ?? 0,
      sub: t("workspace.totalEnrolled", { count: stats?.groups?.total_groups ?? 0 }),
      icon: Users,
      tint: "text-[#1E3A8A]",
    },
    {
      label: t("workspace.totalContributed"),
      value: formatBirr(stats?.payments?.total_contributed || 0),
      sub: t("workspace.completedContributions", { count: stats?.payments?.completed_payments ?? 0 }),
      icon: Wallet,
      tint: "text-emerald-700",
    },
    {
      label: t("workspace.pendingDue"),
      value: stats?.payments?.pending_payments ?? 0,
      sub:
        stats?.payments?.pending_amount > 0
          ? t("workspace.amountDue", { amount: formatBirr(stats.payments.pending_amount) })
          : t("workspace.allRoundsSettled"),
      icon: Clock,
      tint: "text-amber-700",
    },
    {
      label: t("workspace.payoutsReceived"),
      value: formatBirr(totalReceivedValue),
      sub:
        upcomingPayoutValue > 0
          ? t("workspace.upcomingPayout", { amount: formatBirr(upcomingPayoutValue) })
          : t("workspace.unreadNotifications", { count: stats?.unread_notifications ?? 0 }),
      icon: Trophy,
      tint: "text-indigo-700",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {t("workspace.overview")}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {t("workspace.welcomeBack", { name: firstName })}
          </p>
        </div>
        <Link to="/dashboard/groups" className="w-full sm:w-auto">
          <Button className="w-full sm:w-auto bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white h-11 sm:h-10">
            <Plus className="w-4 h-4 mr-1.5" />
            {t("workspace.browseCreateEqub")}
          </Button>
        </Link>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setLoading(true);
              loadDashboard({ skipCache: true });
            }}
            className="border-red-200 text-red-700 hover:bg-red-100 self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            {t("common.retry")}
          </Button>
        </div>
      )}

      {/* Unified Horizontal Financial Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="p-4 sm:p-5 flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                  {metric.label}
                </p>
                <p className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums truncate">
                  {metric.value}
                </p>
                <p className="text-xs text-slate-500 truncate">{metric.sub}</p>
              </div>
              <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${metric.tint}`} />
            </div>
          );
        })}
      </div>

      {/* Unified Dues + Contribution Trajectory Split Sheet */}
      <div className="grid lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="lg:col-span-5 flex flex-col">
          <div className="px-4 sm:px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">{t("workspace.upcomingContributions")}</h2>
              <p className="text-xs text-slate-500">{t("workspace.pendingObligations")}</p>
            </div>
            {upcomingPayments.length > 0 && (
              <Badge className="bg-amber-50 text-amber-700 border-amber-200 shrink-0">
                {t("workspace.pendingBadge", { count: upcomingPayments.length })}
              </Badge>
            )}
          </div>
          <div className="p-4 sm:p-5 flex-1 space-y-3">
            {upcomingPayments.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <CalendarClock className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-medium text-slate-700">{t("workspace.noPending")}</p>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">{t("workspace.settledAll")}</p>
              </div>
            ) : (
              upcomingPayments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 border-b border-slate-100 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{payment.group_name}</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {t("workspace.roundPrefix")} {payment.round_number || 1} &middot;{" "}
                      {t("workspace.duePrefix")} {formatDate(payment.due_date, "Soon")}
                    </p>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="text-sm font-bold text-[#1E3A8A] tabular-nums">
                      {formatBirr(payment.amount)}
                    </span>
                    <Link to={`/dashboard/payments?groupId=${payment.group_id}`}>
                      <Button size="sm" className="h-9 bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-xs">
                        {t("workspace.payNow")}
                      </Button>
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col">
          <div className="px-4 sm:px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">{t("workspace.trajectory")}</h2>
              <p className="text-xs text-slate-500">{t("workspace.monthlySavings")}</p>
            </div>
            <Link to="/dashboard/payments" className="text-xs font-medium text-[#1E3A8A] hover:underline shrink-0">
              {t("workspace.fullLedger")}
            </Link>
          </div>
          <div className="p-4 sm:p-5 flex-1">
            {contributionTrend.length > 0 ? (
              <Suspense fallback={<Skeleton className="h-56 w-full rounded-xl" />}>
                <ContributionTrendChart data={contributionTrend} />
              </Suspense>
            ) : (
              <div className="h-56 flex flex-col items-center justify-center text-center px-4">
                <Wallet className="w-8 h-8 text-slate-300 mb-2" />
                <p className="text-sm font-medium text-slate-700">{t("workspace.noContributionsChart")}</p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  {t("workspace.noContributionsChartHint")}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Your Equb Circles — Mobile-friendly Ledger List */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{t("workspace.yourCircles")}</h2>
            <p className="text-xs text-slate-500">{t("workspace.activeOpenCircles")}</p>
          </div>
          <Link to="/dashboard/groups">
            <Button variant="outline" size="sm" className="border-slate-200 text-slate-700 h-9">
              {t("workspace.directory")}
              <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Button>
          </Link>
        </div>

        {activeGroups.length === 0 ? (
          <div className="py-10 text-center space-y-3 px-4">
            <Users className="w-9 h-9 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-800">{t("workspace.noGroupsJoined")}</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">{t("groups.subtitle")}</p>
            <Link to="/dashboard/groups" className="inline-block pt-1">
              <Button size="sm" className="bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 h-10">
                {t("workspace.exploreGroups")}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {activeGroups.slice(0, 6).map((group) => {
              const statusKey = group.display_status || group.status || "open";
              const pct = Math.min(100, Math.max(0, Number(group.progress_percentage || 0)));
              return (
                <div
                  key={group.id}
                  className="px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/dashboard/groups/${group.id}`}
                        className="text-sm font-semibold text-slate-900 hover:text-[#1E3A8A] truncate"
                      >
                        {group.name}
                      </Link>
                      <Badge
                        variant="outline"
                        className={`text-[11px] capitalize ${STATUS_BADGE[statusKey] || STATUS_BADGE.open}`}
                      >
                        {translateStatus(statusKey)}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      {t("workspace.membersRatio", {
                        count: group.member_count ?? 0,
                        max: group.max_members,
                      })}{" "}
                      &middot; {translateFrequency(group.frequency || "monthly")} &middot;{" "}
                      {t("workspace.coordPrefix")} {group.admin_name || group.creator_name || "Coordinator"}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-1 sm:pt-0">
                    <div className="w-28 hidden md:block space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-500 tabular-nums">
                        <span>{t("workspace.progress")}</span>
                        <span className="font-medium text-slate-700">{pct}%</span>
                      </div>
                      <Progress value={pct} className="h-1.5" />
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-sm font-bold text-[#1E3A8A] tabular-nums">
                        {formatBirr(group.contribution_amount)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {translateFrequency(group.frequency || "monthly")}
                      </p>
                    </div>
                    <Link to={`/dashboard/groups/${group.id}`}>
                      <Button variant="outline" size="sm" className="h-9 border-slate-200 text-xs">
                        {t("common.manage")}
                        <ArrowRight className="w-3.5 h-3.5 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Unified Activity & Notifications Split Sheet */}
      <div className="grid lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div>
          <div className="px-4 sm:px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">{t("workspace.recentTransactions")}</h2>
            <Link to="/dashboard/payments" className="text-xs font-medium text-[#1E3A8A] hover:underline">
              {t("common.viewAll")}
            </Link>
          </div>
          <div className="divide-y divide-slate-100 px-4 sm:px-5">
            {recentPayouts.slice(0, 2).map((payout) => (
              <div key={`po-${payout.id}`} className="py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {t("workspace.payoutPrefix")} &middot; {payout.group_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {t("workspace.roundPrefix")} {payout.round_number} &middot;{" "}
                    {formatDate(payout.paid_at || payout.scheduled_date)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-emerald-700 tabular-nums">
                    +{formatBirr(payout.amount)}
                  </p>
                  <span className="text-[11px] font-medium text-emerald-700 capitalize">
                    {translateStatus(payout.status)}
                  </span>
                </div>
              </div>
            ))}

            {recentPayments.length === 0 && recentPayouts.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">{t("workspace.noTransactions")}</p>
            ) : (
              recentPayments.slice(0, 4).map((payment) => (
                <div key={`pay-${payment.id}`} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{payment.group_name}</p>
                    <p className="text-xs text-slate-500">
                      {t("workspace.roundPrefix")} {payment.round_number || "—"} &middot;{" "}
                      {formatDate(payment.paid_at || payment.due_date || payment.created_at)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-slate-900 tabular-nums">
                      {formatBirr(payment.amount)}
                    </p>
                    <span
                      className={`text-[11px] font-medium capitalize ${
                        payment.status === "completed" ? "text-emerald-700" : "text-amber-700"
                      }`}
                    >
                      {translateStatus(payment.status)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          <div className="px-4 sm:px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">{t("workspace.recentNotifications")}</h2>
            {notifications.some((n) => !n.is_read) && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                {t("workspace.markAllRead")}
              </button>
            )}
          </div>
          <div className="p-4 sm:p-5 space-y-2.5">
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">{t("workspace.noNotifications")}</p>
            ) : (
              notifications.slice(0, 4).map((notification) => (
                <NotificationCard
                  key={notification.id}
                  title={notification.title}
                  type={notification.type}
                  message={notification.message}
                  timestamp={notification.created_at}
                  isRead={Boolean(notification.is_read)}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
