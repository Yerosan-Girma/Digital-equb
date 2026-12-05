import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Crown,
  Users,
  Wallet,
  Calendar,
  Award,
  Bell,
  Settings,
  FileText,
  CheckCircle2,
  ArrowLeft,
  RotateCcw,
  CheckCheck,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Progress } from "../components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Badge } from "../components/ui/badge";
import { Skeleton } from "../components/ui/skeleton";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../components/ui/alert-dialog";
import { apiRequest } from "../lib/api";
import { formatBirr, formatDate, getInitials, getOptimizedAvatarUrl } from "../lib/format";
import { useI18n } from "../providers/I18nProvider";

export function GroupDetailPage() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { t, translateStatus, translateFrequency } = useI18n();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [details, setDetails] = useState(null);
  const [busyAction, setBusyAction] = useState("");

  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationDismissed, setCelebrationDismissed] = useState(false);
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [manualWinnerId, setManualWinnerId] = useState("");
  const [confirmState, setConfirmState] = useState(null);

  const [editForm, setEditForm] = useState({
    name: "",
    description: "",
    status: "open",
    winner_selection_mode: "random",
  });

  const loadGroup = useCallback(async ({ skipCache = false, signal } = {}) => {
    setError("");
    try {
      const response = await apiRequest(`/api/groups/${groupId}`, { skipCache, signal });
      setDetails(response);
      if (response.group) {
        setEditForm({
          name: response.group.name || "",
          description: response.group.description || "",
          status: response.group.status || "open",
          winner_selection_mode: response.group.winner_selection_mode || "random",
        });
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        setError(t("groupDetail.loadError"));
        setDetails(null);
      }
    } finally {
      setLoading(false);
    }
  }, [groupId, t]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setCelebrationDismissed(false);
    loadGroup({ signal: controller.signal });
    return () => controller.abort();
  }, [loadGroup]);

  useEffect(() => {
    const isCompleted = details?.group?.status === "completed";
    const isAdmin = details?.group?.my_role === "admin";
    if (isCompleted && isAdmin && !celebrationDismissed) {
      setShowCelebration(true);
      (async () => {
        try {
          const { default: confetti } = await import("canvas-confetti");
          confetti({
            particleCount: 90,
            spread: 65,
            origin: { y: 0.6 },
            colors: ["#1E3A8A", "#2563EB", "#10B981", "#F59E0B"],
          });
        } catch {
          // cosmetic
        }
      })();
    }
  }, [details?.group?.status, details?.group?.my_role, celebrationDismissed]);

  async function runAction(actionKey, callback, successMessage) {
    setBusyAction(actionKey);
    try {
      const result = await callback();
      await loadGroup({ skipCache: true });
      if (successMessage) {
        toast.success(typeof successMessage === "function" ? successMessage(result) : successMessage);
      }
      return result;
    } catch (err) {
      toast.error(t("groupDetail.actionFailed"));
      return null;
    } finally {
      setBusyAction("");
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-44 rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <div className="grid lg:grid-cols-3 gap-6">
          <Skeleton className="h-80 rounded-xl lg:col-span-2" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!details?.group) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 py-14 text-center px-4">
        <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
        <p className="text-base font-semibold text-slate-900">{error || t("groupDetail.groupNotFound")}</p>
        <p className="text-xs text-slate-500 mt-1">{t("groupDetail.groupNotFoundHint")}</p>
        <Link to="/dashboard/groups" className="inline-block mt-4">
          <Button variant="outline">
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            {t("groupDetail.backToGroups")}
          </Button>
        </Link>
      </div>
    );
  }

  const { group, members = [], payouts = [], report = {} } = details;
  const isAdmin = group.my_role === "admin";
  const isMember = Boolean(group.my_role);
  const paidMembers = members.filter((member) => member.has_paid_current_round).length;
  const allMembersPaid = members.length > 0 && paidMembers === members.length;
  const eligibleMembers = members.filter((m) => m.has_paid_current_round && !m.has_received_payout);
  const latestWinnerName = group.latest_winner_name || group.current_winner_name;
  const latestWinnerRound = group.latest_winner_round_number;

  async function handleJoinGroup() {
    await runAction(
      "join",
      () => apiRequest(`/api/groups/${groupId}/join`, { method: "POST" }),
      t("groupDetail.joinedSuccess")
    );
  }

  async function handleSelectWinner(recipientId = null) {
    const body = recipientId ? { recipient_id: Number(recipientId) } : {};
    await runAction(
      "selectWinner",
      () => apiRequest(`/api/groups/${groupId}/winner/select`, { method: "POST", body }),
      t("groupDetail.winnerSelected")
    );
    setManualWinnerId("");
  }

  async function handleSendReminder() {
    await runAction(
      "sendReminder",
      () => apiRequest(`/api/groups/${groupId}/reminders`, { method: "POST" }),
      t("groupDetail.remindersSent")
    );
  }

  async function handleSimulateAllPayments() {
    await runAction(
      "simulateAll",
      () => apiRequest(`/api/groups/${groupId}/payments/simulate-all`, { method: "POST" }),
      t("groupDetail.paymentsMarkedPaid")
    );
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    const res = await runAction(
      "settings",
      () =>
        apiRequest(`/api/groups/${groupId}`, {
          method: "PUT",
          body: {
            name: editForm.name.trim(),
            description: editForm.description.trim(),
            status: editForm.status,
            winner_selection_mode: editForm.winner_selection_mode,
            auto_select_winner: editForm.winner_selection_mode === "random",
          },
        }),
      t("groupDetail.settingsUpdated")
    );
    if (res) {
      setShowSettingsDialog(false);
    }
  }

  async function handleViewReport() {
    setBusyAction("report");
    try {
      const response = await apiRequest(`/api/groups/${groupId}/report`, { skipCache: true });
      setReportData(response.report);
      setShowReportDialog(true);
    } catch (err) {
      toast.error(t("groupDetail.reportLoadError"));
    } finally {
      setBusyAction("");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/dashboard/groups"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          {t("groupDetail.backToGroups")}
        </Link>
        <Badge variant="outline" className="capitalize bg-white border-slate-200 text-slate-700">
          {group.is_public ? t("common.publicLabel") : t("common.privateLabel")} · {translateFrequency(group.frequency)}
        </Badge>
      </div>

      {/* Group Hero Summary */}
      <div className="bg-[#0F172A] text-white rounded-2xl p-5 sm:p-8 border border-slate-800 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{group.name}</h1>
              <Badge className="capitalize bg-white/15 text-white border-white/20">
                {translateStatus(group.display_status || group.status)}
              </Badge>
              {isAdmin && (
                <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
                  {t("groupDetail.coordinator")}
                </Badge>
              )}
            </div>
            {group.description && (
              <p className="text-sm text-slate-300 max-w-2xl">{group.description}</p>
            )}
            <p className="text-xs text-slate-400 flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              {t("groupDetail.coordinator")}: {group.admin_name || group.creator_name}
            </p>
          </div>

          <div className="sm:text-right shrink-0">
            <p className="text-xs uppercase tracking-wider text-slate-400">{t("groupDetail.activeRound")}</p>
            <p className="text-2xl sm:text-3xl font-bold tabular-nums mt-0.5">
              {group.current_round_number || 0} / {group.total_rounds || group.max_members}
            </p>
          </div>
        </div>

        <div className="mt-6">
          <Progress value={group.progress_percentage || 0} className="h-2.5 bg-white/15" />
          <div className="flex justify-between text-xs mt-2 text-slate-300 tabular-nums">
            <span>{group.progress_percentage || 0}%</span>
            <span>
              {t("groupDetail.roundOf", {
                current: group.current_round_number || 0,
                total: group.total_rounds || group.max_members,
              })}
            </span>
          </div>
        </div>
      </div>

      {/* Key Metrics — Unified Horizontal Ledger Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 rounded-xl border border-slate-200 overflow-hidden">
        <div className="bg-white p-3.5 sm:p-5 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wide truncate">
              {t("groupDetail.membersMetric")}
            </p>
            <p className="text-base sm:text-lg font-bold text-slate-900 tabular-nums mt-0.5">
              {group.member_count}/{group.max_members}
            </p>
          </div>
          <Users className="w-5 h-5 text-[#1E3A8A] shrink-0" />
        </div>

        <div className="bg-white p-3.5 sm:p-5 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wide truncate">
              {t("groupDetail.roundPool")}
            </p>
            <p className="text-base sm:text-lg font-bold text-slate-900 tabular-nums truncate mt-0.5">
              {formatBirr(Number(group.contribution_amount) * Number(group.member_count))}
            </p>
          </div>
          <Wallet className="w-5 h-5 text-emerald-700 shrink-0" />
        </div>

        <div className="bg-white p-3.5 sm:p-5 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wide truncate">
              {t("groupDetail.dueDate")}
            </p>
            <p className="text-sm sm:text-base font-bold text-slate-900 truncate mt-0.5">
              {formatDate(group.next_payment_date, t("groupDetail.notScheduled"))}
            </p>
          </div>
          <Calendar className="w-5 h-5 text-indigo-700 shrink-0" />
        </div>

        <div className="bg-white p-3.5 sm:p-5 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wide truncate">
              {t("groupDetail.paidThisRound")}
            </p>
            <p className="text-base sm:text-lg font-bold text-slate-900 tabular-nums mt-0.5">
              {paidMembers}/{members.length}
            </p>
          </div>
          <CheckCircle2 className="w-5 h-5 text-amber-700 shrink-0" />
        </div>
      </div>

      {/* Latest Winner Banner */}
      {latestWinnerName && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5">
          <div className="w-11 h-11 bg-emerald-600 rounded-xl flex items-center justify-center text-white shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              {latestWinnerRound
                ? t("groupDetail.roundWinner", { round: latestWinnerRound })
                : t("groupDetail.latestWinner")}
            </p>
            <p className="text-xl font-bold text-slate-900 truncate">{latestWinnerName}</p>
            <p className="text-sm text-slate-600">
              {t("groupDetail.payoutPot", {
                amount: formatBirr(Number(group.contribution_amount) * Number(group.member_count)),
              })}
            </p>
          </div>
        </div>
      )}

      {/* Completed Cycle Banner */}
      {group.status === "completed" && isAdmin && (
        <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">{t("groupDetail.cycleCompletedTitle")}</p>
            <p className="text-xs text-slate-600">
              {t("groupDetail.cycleCompleteBody")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              className="bg-[#1E3A8A] hover:bg-[#1E3A8A]/90"
              onClick={() =>
                setConfirmState({
                  title: t("groupDetail.startCycleConfirmTitle"),
                  description: t("groupDetail.startCycleConfirmDesc"),
                  confirmLabel: t("groupDetail.startNewCycle"),
                  onConfirm: () =>
                    runAction(
                      "restartCycle",
                      () => apiRequest(`/api/groups/${groupId}/restart-cycle`, { method: "POST" }),
                      t("groupDetail.startNewCycle")
                    ),
                })
              }
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              {t("groupDetail.startNewCycle")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="border-red-200 text-red-600 hover:bg-red-50"
              onClick={() =>
                setConfirmState({
                  title: t("groupDetail.closeGroupConfirmTitle"),
                  description: t("groupDetail.closeGroupConfirmDesc"),
                  confirmLabel: t("groupDetail.closeGroup"),
                  destructive: true,
                  onConfirm: () =>
                    runAction(
                      "closeGroup",
                      () => apiRequest(`/api/groups/${groupId}/close`, { method: "POST" }),
                      t("groupDetail.closeGroup")
                    ),
                })
              }
            >
            {t("groupDetail.closeGroup")}
            </Button>
          </div>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Members Table / Mobile Card List */}
          <Card className="border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="flex items-center justify-between gap-2 text-base font-semibold">
                <span className="flex items-center gap-2 min-w-0">
                  <Users className="w-4 h-4 text-[#1E3A8A] shrink-0" />
                  <span className="truncate">{t("groupDetail.membersRoundStatus")}</span>
                </span>
                <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200 tabular-nums shrink-0">
                  {t("groupDetail.membersPaidRatio", { paid: paidMembers, total: members.length })}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {/* Mobile Card List */}
              <div className="md:hidden divide-y divide-slate-100">
                {members.map((member) => (
                  <div key={member.user_id} className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar className="w-9 h-9 border border-slate-200 shrink-0">
                          <AvatarImage
                            src={getOptimizedAvatarUrl(member.avatar_url, 64)}
                            alt={member.full_name}
                            width={36}
                            height={36}
                            loading="lazy"
                            decoding="async"
                          />
                          <AvatarFallback className="bg-[#1E3A8A] text-white text-xs font-semibold">
                            {getInitials(member.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-slate-900 truncate">{member.full_name}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {member.role === "admin"
                              ? t("groupDetail.coordinator")
                              : member.phone || formatDate(member.joined_at)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {member.has_received_payout && (
                          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-[11px]">
                            {t("groupDetail.wonBadge")}
                          </Badge>
                        )}
                        {member.has_paid_current_round ? (
                          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px]">
                            {translateStatus("paid")}
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[11px]">
                            {translateStatus("pending")}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {isAdmin && member.role !== "admin" && (
                      <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                        <span className="text-slate-500">{member.phone || "—"}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 h-8 text-xs px-2.5"
                          disabled={busyAction === `remove-${member.user_id}`}
                          onClick={() =>
                            setConfirmState({
                              title: t("groupDetail.removeTitle", { name: member.full_name }),
                              description: t("groupDetail.removeDesc"),
                              confirmLabel: t("groupDetail.removeMemberConfirm"),
                              destructive: true,
                              onConfirm: () =>
                                runAction(
                                  `remove-${member.user_id}`,
                                  () =>
                                    apiRequest(`/api/groups/${groupId}/members/${member.user_id}`, {
                                      method: "DELETE",
                                    }),
                                  t("groupDetail.memberRemoved", { name: member.full_name })
                                ),
                            })
                          }
                        >
                          {t("common.remove")}
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/70">
                      <TableHead className="pl-5">{t("admin.columns.member")}</TableHead>
                      <TableHead>{t("admin.columns.phone")}</TableHead>
                      <TableHead>{t("groupDetail.payoutTurnCol")}</TableHead>
                      <TableHead>{t("admin.columns.status")}</TableHead>
                      {isAdmin && <TableHead className="text-right pr-5">{t("common.actions")}</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {members.map((member) => (
                      <TableRow key={member.user_id}>
                        <TableCell className="pl-5">
                          <div className="flex items-center gap-2.5">
                            <Avatar className="w-8 h-8 border border-slate-200">
                              <AvatarImage
                                src={getOptimizedAvatarUrl(member.avatar_url, 64)}
                                alt={member.full_name}
                                width={32}
                                height={32}
                                loading="lazy"
                                decoding="async"
                              />
                              <AvatarFallback className="bg-[#1E3A8A] text-white text-xs font-semibold">
                                {getInitials(member.full_name)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-sm text-slate-900">{member.full_name}</p>
                              <p className="text-[11px] text-slate-500 capitalize">
                                {member.role === "admin"
                                  ? t("groupDetail.coordinator")
                                  : formatDate(member.joined_at)}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-slate-600">{member.phone || "—"}</TableCell>
                        <TableCell>
                          {member.has_received_payout ? (
                            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
                              {t("groupDetail.wonBadge")}
                            </Badge>
                          ) : (
                            <span className="text-xs text-slate-500">{t("groupDetail.eligible")}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {member.has_paid_current_round ? (
                            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">
                              {translateStatus("paid")}
                            </Badge>
                          ) : (
                            <Badge className="bg-amber-50 text-amber-700 border-amber-200">
                              {translateStatus("pending")}
                            </Badge>
                          )}
                        </TableCell>
                        {isAdmin && (
                          <TableCell className="text-right pr-5">
                            {member.role !== "admin" ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-red-600 hover:text-red-700 hover:bg-red-50 h-8 text-xs"
                                disabled={busyAction === `remove-${member.user_id}`}
                                onClick={() =>
                                  setConfirmState({
                                    title: t("groupDetail.removeTitle", { name: member.full_name }),
                                    description: t("groupDetail.removeDesc"),
                                    confirmLabel: t("groupDetail.removeMemberConfirm"),
                                    destructive: true,
                                    onConfirm: () =>
                                      runAction(
                                        `remove-${member.user_id}`,
                                        () =>
                                          apiRequest(`/api/groups/${groupId}/members/${member.user_id}`, {
                                            method: "DELETE",
                                          }),
                                        t("groupDetail.memberRemoved", { name: member.full_name })
                                      ),
                                  })
                                }
                              >
                                {t("common.remove")}
                              </Button>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Financial Snapshot + Payout History */}
          <div className="grid sm:grid-cols-2 gap-4">
            <Card className="border-slate-200 bg-white">
              <CardHeader className="pb-3 border-b border-slate-100">
                <CardTitle className="text-sm font-semibold text-slate-900">
                  {t("groupDetail.cycleFinancialLedger")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3 text-sm">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">{t("groupDetail.totalCollected")}</span>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    {formatBirr(report.total_collected || 0)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">{t("groupDetail.totalPaidOut")}</span>
                  <span className="font-semibold text-[#1E3A8A] tabular-nums">
                    {formatBirr(report.total_paid_out || 0)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500">{t("groupDetail.pendingPayments")}</span>
                  <span className="font-semibold text-amber-700 tabular-nums">
                    {report.pending_payments || 0}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 bg-white">
              <CardHeader className="pb-3 border-b border-slate-100">
                <CardTitle className="text-sm font-semibold text-slate-900">
                  {t("groupDetail.winnerPayoutHistory")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                {payouts.length === 0 ? (
                  <div className="py-6 text-center text-slate-400">
                    <Award className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="text-xs">{t("groupDetail.noPayoutsYet")}</p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-56 overflow-y-auto">
                    {payouts
                      .slice()
                      .reverse()
                      .map((payout) => (
                        <div
                          key={payout.id}
                          className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {t("workspace.roundPrefix")} {payout.round_number} · {payout.recipient_name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {formatDate(payout.paid_at || payout.scheduled_date)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-slate-900 tabular-nums">
                              {formatBirr(payout.amount)}
                            </p>
                            <Badge variant="outline" className="text-[10px] capitalize bg-emerald-50 text-emerald-700 border-emerald-200">
                              {translateStatus(payout.status)}
                            </Badge>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Right Action Panel */}
        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-6">
          {isAdmin ? (
            <Card className="border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <CardHeader className="pb-3 border-b border-slate-100">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Crown className="w-4 h-4 text-amber-500" />
                  {t("groupDetail.coordinatorControls")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                {members.some((m) => m.role === "admin" && !m.has_paid_current_round) && (
                  <Button
                    className="w-full justify-start bg-emerald-600 hover:bg-emerald-700 text-white h-10 text-sm"
                    onClick={() => navigate(`/dashboard/payments?groupId=${groupId}`)}
                  >
                    <Wallet className="w-4 h-4 mr-2" />
                    {t("groupDetail.goToPayments")} ({t("workspace.roundPrefix")} {group.current_round_number || 1})
                  </Button>
                )}

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{t("groupDetail.roundWinnerLabel")}</span>
                    <span className={allMembersPaid ? "text-emerald-700 font-semibold" : "text-amber-700 font-medium"}>
                      {t("groupDetail.membersPaidRatio", { paid: paidMembers, total: members.length })}
                    </span>
                  </div>

                  {group.winner_selection_mode === "manual" && eligibleMembers.length > 0 && (
                    <Select value={manualWinnerId} onValueChange={setManualWinnerId}>
                      <SelectTrigger className="h-9 bg-white text-xs">
                        <SelectValue placeholder={t("groupDetail.selectWinnerHint")} />
                      </SelectTrigger>
                      <SelectContent>
                        {eligibleMembers.map((m) => (
                          <SelectItem key={m.user_id} value={String(m.user_id)}>
                            {m.full_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  <Button
                    className="w-full bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white h-10 text-sm"
                    onClick={() =>
                      handleSelectWinner(
                        group.winner_selection_mode === "manual" ? manualWinnerId || null : null
                      )
                    }
                    disabled={
                      busyAction === "selectWinner" ||
                      !allMembersPaid ||
                      group.status === "completed" ||
                      (group.winner_selection_mode === "manual" && !manualWinnerId)
                    }
                  >
                    <Award className="w-4 h-4 mr-2" />
                    {busyAction === "selectWinner"
                      ? t("groupDetail.selectingWinner")
                      : group.winner_selection_mode === "manual"
                      ? t("groupDetail.confirmWinner")
                      : t("groupDetail.drawRandomWinner")}
                  </Button>

                  {!allMembersPaid && group.status !== "completed" && (
                    <p className="text-[11px] text-slate-500">
                      {t("groupDetail.allMembersMustPay")}
                    </p>
                  )}
                </div>

                <div className="space-y-2 pt-1">
                  <Button
                    variant="outline"
                    className="w-full justify-start h-9 text-sm border-slate-200"
                    onClick={handleSendReminder}
                    disabled={busyAction === "sendReminder" || allMembersPaid || group.status === "completed"}
                  >
                    <Bell className="w-4 h-4 mr-2 text-slate-500" />
                    {t("groupDetail.sendReminders")}
                  </Button>

                  {!allMembersPaid && group.status !== "completed" && (
                    <Button
                      variant="outline"
                      className="w-full justify-start h-9 text-sm border-slate-200"
                      disabled={busyAction === "simulateAll"}
                      onClick={() =>
                        setConfirmState({
                          title: t("groupDetail.simulateAllTitle"),
                          description: t("groupDetail.simulateAllDesc"),
                          confirmLabel: t("groupDetail.markAllPaid"),
                          onConfirm: handleSimulateAllPayments,
                        })
                      }
                    >
                      <CheckCheck className="w-4 h-4 mr-2 text-slate-500" />
                      {t("groupDetail.simulateAll")}
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    className="w-full justify-start h-9 text-sm border-slate-200"
                    onClick={() => setShowSettingsDialog(true)}
                  >
                    <Settings className="w-4 h-4 mr-2 text-slate-500" />
                    {t("groupDetail.editSettings")}
                  </Button>

                  <Button
                    variant="outline"
                    className="w-full justify-start h-9 text-sm border-slate-200"
                    onClick={handleViewReport}
                    disabled={busyAction === "report"}
                  >
                    <FileText className="w-4 h-4 mr-2 text-slate-500" />
                    {t("groupDetail.viewReport")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-slate-200 bg-white">
              <CardHeader className="pb-3 border-b border-slate-100">
                <CardTitle className="text-sm font-semibold text-slate-900">
                  {t("groupDetail.equbSummary")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3 text-sm">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">{t("groupDetail.contribution")}</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatBirr(group.contribution_amount)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">{t("groupDetail.frequency")}</span>
                  <span className="font-semibold capitalize text-slate-900">
                    {translateFrequency(group.frequency)}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">{t("groupDetail.status")}</span>
                  <span className="font-semibold capitalize text-slate-900">
                    {translateStatus(group.display_status || group.status)}
                  </span>
                </div>

                {!isMember && group.status === "open" ? (
                  <Button
                    className="w-full bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 mt-2"
                    onClick={handleJoinGroup}
                    disabled={busyAction === "join"}
                  >
                    {busyAction === "join" ? t("common.joining") : t("groupDetail.joinEqubGroup")}
                  </Button>
                ) : isMember ? (
                  <Button
                    className="w-full bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 mt-2"
                    onClick={() => navigate(`/dashboard/payments?groupId=${groupId}`)}
                  >
                    <Wallet className="w-4 h-4 mr-2" />
                    {t("groupDetail.goToPayments")}
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Dismissible Cycle Completed Dialog */}
      <Dialog
        open={showCelebration}
        onOpenChange={(open) => {
          setShowCelebration(open);
          if (!open) setCelebrationDismissed(true);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2">
              <Award className="w-6 h-6" />
            </div>
            <DialogTitle className="text-center text-xl">{t("groupDetail.cycleCompletedTitle")}</DialogTitle>
            <DialogDescription className="text-center">
              {t("groupDetail.celebrationDesc", { count: group.member_count, name: group.name })}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2.5 pt-2">
            <Button
              className="w-full bg-[#1E3A8A] hover:bg-[#1E3A8A]/90"
              onClick={() => {
                setShowCelebration(false);
                setCelebrationDismissed(true);
                runAction(
                  "restartCycle",
                  () => apiRequest(`/api/groups/${groupId}/restart-cycle`, { method: "POST" }),
                  t("groupDetail.startNewCycle")
                );
              }}
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              {t("groupDetail.startNewCycle")}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setShowCelebration(false);
                setCelebrationDismissed(true);
                handleViewReport();
              }}
            >
              <FileText className="w-4 h-4 mr-2" />
              {t("groupDetail.viewReport")}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setShowCelebration(false);
                setCelebrationDismissed(true);
              }}
            >
              {t("groupDetail.continueReviewing")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Group Settings Dialog */}
      <Dialog open={showSettingsDialog} onOpenChange={setShowSettingsDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("groupDetail.editSettingsTitle")}</DialogTitle>
            <DialogDescription>
              {t("groupDetail.editSettingsDesc")}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-group-name">{t("groupDetail.groupNameLabel")}</Label>
              <Input
                id="edit-group-name"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-group-desc">{t("groupDetail.descLabel")}</Label>
              <Textarea
                id="edit-group-desc"
                rows={3}
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t("groupDetail.groupStatusLabel")}</Label>
                <Select
                  value={editForm.status}
                  onValueChange={(value) => setEditForm({ ...editForm, status: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">{translateStatus("open")}</SelectItem>
                    <SelectItem value="active">{translateStatus("active")}</SelectItem>
                    <SelectItem value="completed">{translateStatus("completed")}</SelectItem>
                    <SelectItem value="cancelled">{translateStatus("cancelled")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t("groupDetail.winnerModeLabel")}</Label>
                <Select
                  value={editForm.winner_selection_mode}
                  onValueChange={(value) => setEditForm({ ...editForm, winner_selection_mode: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="random">{t("groupDetail.randomDraw")}</SelectItem>
                    <SelectItem value="manual">{t("groupDetail.manualSelect")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowSettingsDialog(false)}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" className="bg-[#1E3A8A]" disabled={busyAction === "settings"}>
                {busyAction === "settings" ? t("common.saving") : t("groupDetail.settingsSaved")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Report Modal */}
      <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("groupDetail.reportTitle", { name: group.name })}</DialogTitle>
            <DialogDescription>{t("groupDetail.reportDesc")}</DialogDescription>
          </DialogHeader>
          {reportData && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">{t("groupDetail.totalCollected")}</p>
                  <p className="text-lg font-bold text-emerald-700 tabular-nums mt-0.5">
                    {formatBirr(reportData.total_collected || 0)}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">{t("groupDetail.totalPaidOut")}</p>
                  <p className="text-lg font-bold text-[#1E3A8A] tabular-nums mt-0.5">
                    {formatBirr(reportData.total_paid_out || 0)}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">{t("groupDetail.completedPayments")}</p>
                  <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                    {reportData.completed_payments || 0}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">{t("groupDetail.pendingPayments")}</p>
                  <p className="text-lg font-bold text-amber-700 tabular-nums mt-0.5">
                    {reportData.pending_payments || 0}
                  </p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setShowReportDialog(false)}>{t("common.close")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reusable Confirmation AlertDialog */}
      <AlertDialog open={Boolean(confirmState)} onOpenChange={(open) => !open && setConfirmState(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmState?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirmState?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className={
                confirmState?.destructive
                  ? "bg-red-600 hover:bg-red-700 text-white"
                  : "bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white"
              }
              onClick={async () => {
                const action = confirmState?.onConfirm;
                setConfirmState(null);
                if (action) await action();
              }}
            >
              {confirmState?.confirmLabel || t("common.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
