import { Button } from "../ui/button";
import { Users, UsersRound, CreditCard, FileText, ArrowRight, Activity } from "lucide-react";
import { formatBirr, formatRelativeTime } from "../../lib/format";
import { useI18n } from "../../providers/I18nProvider";

const ACTIVITY_LABELS = {
  user_signup: { labelKey: "user_signup", tab: "users", icon: Users, color: "text-[#1E3A8A]" },
  group_created: { labelKey: "group_created", tab: "groups", icon: UsersRound, color: "text-emerald-700" },
  payment_completed: { labelKey: "payment_completed", tab: "payments", icon: CreditCard, color: "text-indigo-700" },
};

function AdminOverview({ stats, analytics, recentActivity = [], setActiveTab }) {
  const { t } = useI18n();
  const groupStats = analytics?.group_stats || {};
  const paymentStats = analytics?.payment_stats || {};
  const payoutStats = analytics?.payout_stats || {};

  const modules = [
    {
      tab: "users",
      icon: Users,
      title: t("admin.modules.usersTitle"),
      desc: t("admin.modules.usersDesc", { count: stats.totalUsers }),
    },
    {
      tab: "groups",
      icon: UsersRound,
      title: t("admin.modules.groupsTitle"),
      desc: t("admin.modules.groupsDesc", { count: stats.totalGroups }),
    },
    {
      tab: "payments",
      icon: CreditCard,
      title: t("admin.modules.paymentsTitle"),
      desc: t("admin.modules.paymentsDesc", { count: stats.totalPayments }),
    },
    {
      tab: "audit",
      icon: FileText,
      title: t("admin.modules.auditTitle"),
      desc: t("admin.modules.auditDesc"),
    },
  ];

  const healthRows = [
    { label: t("admin.healthRows.openGroups"), value: Number(groupStats.open_groups || 0) },
    { label: t("admin.healthRows.activeGroups"), value: Number(groupStats.active_groups || 0) },
    { label: t("admin.healthRows.completedGroups"), value: Number(groupStats.completed_groups || 0) },
    { label: t("admin.healthRows.completedContributions"), value: Number(paymentStats.completed_payments || 0) },
    { label: t("admin.healthRows.pendingContributions"), value: Number(paymentStats.pending_payments || 0) },
    { label: t("admin.healthRows.refundedPayments"), value: Number(paymentStats.refunded_payments || 0) },
    { label: t("admin.healthRows.paidOut"), value: formatBirr(payoutStats.total_paid_out || 0) },
  ];

  return (
    <div className="space-y-6">
      {/* Unified Quick Navigation Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 rounded-xl border border-slate-200 overflow-hidden">
        {modules.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.tab}
              type="button"
              onClick={() => setActiveTab(item.tab)}
              className="bg-white p-4 text-left hover:bg-slate-50 transition-colors flex items-start justify-between gap-3 group"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-[#1E3A8A] shrink-0" />
                  <span className="text-sm font-semibold text-slate-900">{item.title}</span>
                </div>
                <p className="text-xs text-slate-500 truncate">{item.desc}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#1E3A8A] shrink-0 mt-0.5 transition-colors" />
            </button>
          );
        })}
      </div>

      {/* Unified Breakdown & Live Activity Ledger */}
      <div className="grid lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="lg:col-span-5">
          <div className="px-4 sm:px-5 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">{t("admin.breakdownTitle")}</h2>
            <p className="text-xs text-slate-500">{t("admin.breakdownSub")}</p>
          </div>
          <div className="divide-y divide-slate-100 px-4 sm:px-5 text-sm">
            {healthRows.map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-2 py-3">
                <span className="text-slate-600">{row.label}</span>
                <span className="font-semibold text-slate-900 tabular-nums shrink-0">{row.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="px-4 sm:px-5 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">{t("admin.activityTitle")}</h2>
            <p className="text-xs text-slate-500">{t("admin.activitySub")}</p>
          </div>
          <div className="divide-y divide-slate-100 px-4 sm:px-5 max-h-96 overflow-y-auto">
            {recentActivity.length === 0 ? (
              <div className="py-10 text-center text-slate-500">
                <Activity className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                <p className="text-sm font-medium text-slate-700">{t("admin.noActivity")}</p>
              </div>
            ) : (
              recentActivity.slice(0, 10).map((item, idx) => {
                const meta = ACTIVITY_LABELS[item.type] || {
                  labelKey: null,
                  tab: "overview",
                  icon: Activity,
                  color: "text-slate-700",
                };
                const Icon = meta.icon;
                return (
                  <div
                    key={`${item.type}-${item.timestamp}-${idx}`}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${meta.color}`} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {meta.labelKey ? t(`admin.activityLabels.${meta.labelKey}`) : item.type}
                          {item.user_name ? ` · ${item.user_name}` : ""}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {item.user_email || ""} &middot; {formatRelativeTime(item.timestamp)}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="shrink-0 text-xs text-[#1E3A8A]"
                      onClick={() => setActiveTab(meta.tab)}
                    >
                      {t("common.inspect")}
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminOverview;
