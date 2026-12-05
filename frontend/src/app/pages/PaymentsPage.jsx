import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Loader2, CreditCard, Search, Trophy, AlertCircle, RefreshCw } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Skeleton } from "../components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { apiRequest } from "../lib/api";
import { formatBirr, formatDate } from "../lib/format";
import { useI18n } from "../providers/I18nProvider";

export function PaymentsPage() {
  const { t, translateStatus } = useI18n();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payments, setPayments] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [completedTxRef, setCompletedTxRef] = useState("");
  const [autoOpenedGroupId, setAutoOpenedGroupId] = useState("");

  const requestedGroupId = searchParams.get("groupId");

  const loadData = useCallback(async ({ skipCache = false, signal } = {}) => {
    setError("");
    try {
      const [payRes, payoutRes] = await Promise.all([
        apiRequest("/api/payments?limit=100", { skipCache, signal }),
        apiRequest("/api/payments/payouts/me", { skipCache, signal }).catch(() => ({ payouts: [] })),
      ]);
      setPayments(payRes.payments || []);
      setPayouts(payoutRes.payouts || []);
    } catch (err) {
      if (err?.name !== "AbortError") {
        setError(t("paymentsPage.loadFailed"));
        setPayments([]);
      }
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    const controller = new AbortController();
    loadData({ signal: controller.signal });
    return () => controller.abort();
  }, [loadData]);

  const visiblePayments = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return payments.filter((payment) => {
      if (requestedGroupId && String(payment.group_id) !== String(requestedGroupId)) {
        return false;
      }
      if (statusFilter !== "all" && payment.status !== statusFilter) {
        return false;
      }
      if (term) {
        return (
          payment.group_name?.toLowerCase().includes(term) ||
          payment.transaction_ref?.toLowerCase().includes(term)
        );
      }
      return true;
    });
  }, [payments, requestedGroupId, statusFilter, searchQuery]);

  const pendingPayments = useMemo(
    () =>
      payments.filter(
        (p) =>
          p.status === "pending" &&
          (!requestedGroupId || String(p.group_id) === String(requestedGroupId))
      ),
    [payments, requestedGroupId]
  );

  const summary = useMemo(() => {
    const completedTotal = payments
      .filter((p) => p.status === "completed")
      .reduce((acc, p) => acc + Number(p.amount || 0), 0);
    const pendingTotal = payments
      .filter((p) => p.status === "pending")
      .reduce((acc, p) => acc + Number(p.amount || 0), 0);
    const receivedPayoutTotal = payouts
      .filter((p) => p.status === "paid")
      .reduce((acc, p) => acc + Number(p.amount || 0), 0);
    return { completedTotal, pendingTotal, receivedPayoutTotal };
  }, [payments, payouts]);

  useEffect(() => {
    if (!requestedGroupId || loading || autoOpenedGroupId === requestedGroupId) {
      return;
    }
    if (pendingPayments.length === 1) {
      handlePayNow(pendingPayments[0]);
      setAutoOpenedGroupId(requestedGroupId);
    }
  }, [requestedGroupId, loading, pendingPayments, autoOpenedGroupId]);

  function handlePayNow(payment) {
    setSelectedPayment(payment);
    setPhoneNumber(payment.telebirr_phone || "");
    setPaymentSuccess(false);
    setCompletedTxRef("");
    setIsPaymentModalOpen(true);
  }

  async function handleTelebirrPayment(e) {
    e.preventDefault();
    if (!phoneNumber.trim()) {
      toast.error(t("paymentsPage.phoneRequired"));
      return;
    }
    if (!selectedPayment) return;

    setIsProcessing(true);
    try {
      const response = await apiRequest(`/api/payments/${selectedPayment.id}/telebirr/simulate`, {
        method: "POST",
        body: { phone: phoneNumber.trim() },
      });

      setPayments((current) =>
        current.map((payment) => (payment.id === response.payment.id ? response.payment : payment))
      );
      setCompletedTxRef(response.payment?.transaction_ref || "");
      setPaymentSuccess(true);
      toast.success(t("paymentsPage.paymentRecorded"));
    } catch {
      toast.error(t("paymentsPage.paymentFailed"));
    } finally {
      setIsProcessing(false);
    }
  }

  function closePaymentModal(open) {
    setIsPaymentModalOpen(open);
    if (!open) {
      setPaymentSuccess(false);
      setSelectedPayment(null);
      setPhoneNumber("");
      setCompletedTxRef("");
      setIsProcessing(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          {t("paymentsPage.title")}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {requestedGroupId ? t("paymentsPage.subtitleGroup") : t("paymentsPage.subtitleAll")}
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setLoading(true);
              loadData({ skipCache: true });
            }}
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            {t("common.retry")}
          </Button>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
            {t("paymentsPage.totalContributed")}
          </p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {formatBirr(summary.completedTotal)}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
            {t("paymentsPage.pendingDue")}
          </p>
          <p className="text-2xl font-bold text-amber-700 tabular-nums mt-1">
            {formatBirr(summary.pendingTotal)}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
            {t("paymentsPage.payoutsReceived")}
          </p>
          <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {formatBirr(summary.receivedPayoutTotal)}
          </p>
        </div>
      </div>

      {/* Pending Payments */}
      <Card className="border-slate-200 bg-white shadow-none">
        <CardHeader className="pb-3 border-b border-slate-100">
          <CardTitle className="flex items-center justify-between text-base font-semibold gap-2">
            <span>{t("paymentsPage.pendingContributions")}</span>
            {pendingPayments.length > 0 && (
              <Badge className="bg-amber-50 text-amber-700 border-amber-200 shrink-0">
                {t("workspace.pendingBadge", { count: pendingPayments.length })}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {pendingPayments.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-500" />
              <p className="font-medium text-slate-800">{t("paymentsPage.allCaughtUp")}</p>
              <p className="text-xs mt-1.5 text-slate-500 max-w-sm mx-auto">{t("paymentsPage.newDuesHint")}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingPayments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-amber-50/60 border border-amber-200/80 rounded-xl"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{payment.group_name}</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {t("workspace.roundPrefix")} {payment.round_number} &middot;{" "}
                      {t("workspace.duePrefix")} {formatDate(payment.due_date, t("workspace.soon"))}
                    </p>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <p className="text-lg font-bold text-[#1E3A8A] tabular-nums">
                      {formatBirr(payment.amount)}
                    </p>
                    <Button
                      className="h-10 bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white"
                      onClick={() => handlePayNow(payment)}
                    >
                      <CreditCard className="w-4 h-4 mr-2" />
                      {t("paymentsPage.payWithTelebirr")}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Contribution & Payout History Tabs */}
      <Tabs defaultValue="contributions" className="space-y-4">
        <TabsList className="grid w-full sm:w-auto grid-cols-2 sm:inline-flex h-auto p-1">
          <TabsTrigger value="contributions" className="py-2 text-xs sm:text-sm">
            {t("paymentsPage.contribHistory")}
          </TabsTrigger>
          <TabsTrigger value="payouts" className="py-2 text-xs sm:text-sm">
            {t("paymentsPage.payoutHistory", { count: payouts.length })}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="contributions">
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">{t("paymentsPage.contribLedger")}</h2>
                <p className="text-xs text-slate-500">{t("paymentsPage.contribLedgerSub")}</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t("paymentsPage.searchHint")}
                    className="pl-9 h-10 sm:h-9 w-full sm:w-52 bg-slate-50 border-slate-200"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-10 sm:h-9 w-full sm:w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("common.allStatuses")}</SelectItem>
                    <SelectItem value="completed">{t("status.completed")}</SelectItem>
                    <SelectItem value="pending">{t("status.pending")}</SelectItem>
                    <SelectItem value="refunded">{t("status.refunded")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {visiblePayments.length === 0 ? (
              <p className="text-center py-10 text-sm text-slate-500 px-4">
                {t("paymentsPage.noMatchingPayments")}
              </p>
            ) : (
              <>
                {/* Mobile Card List View */}
                <div className="md:hidden divide-y divide-slate-100">
                  {visiblePayments.map((payment) => (
                    <div key={payment.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-slate-900 truncate">{payment.group_name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {t("workspace.roundPrefix")} {payment.round_number} &middot;{" "}
                            {formatDate(payment.paid_at || payment.due_date || payment.created_at)}
                          </p>
                        </div>
                        <span className="font-bold text-sm text-slate-900 tabular-nums shrink-0">
                          {formatBirr(payment.amount)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="font-mono text-[11px] text-slate-500 truncate">
                          {payment.transaction_ref || "—"}
                        </span>
                        <Badge
                          variant="outline"
                          className={`capitalize text-[11px] ${
                            payment.status === "completed"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : payment.status === "refunded"
                              ? "bg-slate-100 text-slate-700 border-slate-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          {translateStatus(payment.status)}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table View */}
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50/70">
                        <TableHead className="pl-5">{t("paymentsPage.dateCol")}</TableHead>
                        <TableHead>{t("paymentsPage.groupCol")}</TableHead>
                        <TableHead>{t("paymentsPage.roundCol")}</TableHead>
                        <TableHead>{t("paymentsPage.refCol")}</TableHead>
                        <TableHead className="text-right">{t("paymentsPage.amountCol")}</TableHead>
                        <TableHead className="text-right pr-5">{t("paymentsPage.statusCol")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visiblePayments.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell className="pl-5 text-sm text-slate-600">
                            {formatDate(payment.paid_at || payment.due_date || payment.created_at)}
                          </TableCell>
                          <TableCell className="font-medium text-slate-900">{payment.group_name}</TableCell>
                          <TableCell className="text-sm text-slate-600">
                            {t("workspace.roundPrefix")} {payment.round_number}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-slate-500">
                            {payment.transaction_ref || "—"}
                          </TableCell>
                          <TableCell className="text-right font-semibold text-slate-900 tabular-nums">
                            {formatBirr(payment.amount)}
                          </TableCell>
                          <TableCell className="text-right pr-5">
                            <Badge
                              variant="outline"
                              className={`capitalize ${
                                payment.status === "completed"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : payment.status === "refunded"
                                  ? "bg-slate-100 text-slate-700 border-slate-200"
                                  : "bg-amber-50 text-amber-700 border-amber-200"
                              }`}
                            >
                              {translateStatus(payment.status)}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </div>
        </TabsContent>

        <TabsContent value="payouts">
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">{t("paymentsPage.yourPayoutHistory")}</h2>
              <p className="text-xs text-slate-500">{t("paymentsPage.payoutSub")}</p>
            </div>
            {payouts.length === 0 ? (
              <div className="text-center py-10 text-slate-500">
                <Trophy className="w-9 h-9 mx-auto mb-2 text-slate-300" />
                <p className="text-sm font-medium text-slate-700">{t("paymentsPage.noPayouts")}</p>
              </div>
            ) : (
              <>
                <div className="md:hidden divide-y divide-slate-100">
                  {payouts.map((po) => (
                    <div key={po.id} className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-slate-900 truncate">{po.group_name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {t("workspace.roundPrefix")} {po.round_number} &middot;{" "}
                          {formatDate(po.paid_at || po.scheduled_date || po.created_at)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-bold text-sm text-emerald-700 tabular-nums">
                          {formatBirr(po.amount)}
                        </p>
                        <Badge variant="outline" className="capitalize bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px] mt-1">
                          {translateStatus(po.status)}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50/70">
                        <TableHead className="pl-5">{t("paymentsPage.dateCol")}</TableHead>
                        <TableHead>{t("paymentsPage.groupCol")}</TableHead>
                        <TableHead>{t("paymentsPage.roundCol")}</TableHead>
                        <TableHead className="text-right">{t("paymentsPage.amountCol")}</TableHead>
                        <TableHead className="text-right pr-5">{t("paymentsPage.statusCol")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payouts.map((po) => (
                        <TableRow key={po.id}>
                          <TableCell className="pl-5 text-sm text-slate-600">
                            {formatDate(po.paid_at || po.scheduled_date || po.created_at)}
                          </TableCell>
                          <TableCell className="font-medium text-slate-900">{po.group_name}</TableCell>
                          <TableCell className="text-sm text-slate-600">
                            {t("workspace.roundPrefix")} {po.round_number}
                          </TableCell>
                          <TableCell className="text-right font-semibold text-emerald-700 tabular-nums">
                            {formatBirr(po.amount)}
                          </TableCell>
                          <TableCell className="text-right pr-5">
                            <Badge variant="outline" className="capitalize bg-emerald-50 text-emerald-700 border-emerald-200">
                              {translateStatus(po.status)}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Telebirr Payment Modal */}
      <Dialog open={isPaymentModalOpen} onOpenChange={closePaymentModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("paymentsPage.modalTitle")}</DialogTitle>
            <DialogDescription>{t("paymentsPage.modalDesc")}</DialogDescription>
          </DialogHeader>

          {!paymentSuccess ? (
            <form onSubmit={handleTelebirrPayment} className="space-y-4 py-2">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{t("paymentsPage.groupCol")}</span>
                  <span className="font-semibold text-slate-900 text-right">{selectedPayment?.group_name}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{t("paymentsPage.roundCol")}</span>
                  <span className="font-semibold text-slate-900">
                    {t("workspace.roundPrefix")} {selectedPayment?.round_number}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 text-base">
                  <span className="font-medium text-slate-700">{t("paymentsPage.amountDue")}</span>
                  <span className="font-bold text-[#1E3A8A] tabular-nums">
                    {formatBirr(selectedPayment?.amount || 0)}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="telebirr-phone">{t("paymentsPage.telebirrPhone")}</Label>
                <Input
                  id="telebirr-phone"
                  type="tel"
                  placeholder={t("paymentsPage.phonePlaceholder")}
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  disabled={isProcessing}
                  required
                  className="h-11"
                />
              </div>

              <Button
                type="submit"
                className="w-full h-11 bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white"
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t("paymentsPage.processing")}
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4 mr-2" />
                    {t("paymentsPage.completePayment")}
                  </>
                )}
              </Button>
            </form>
          ) : (
            <div className="py-6 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h3 className="text-lg font-bold text-slate-900">{t("paymentsPage.completedTitle")}</h3>
              <p className="text-sm text-slate-600">
                <strong className="text-slate-900">{formatBirr(selectedPayment?.amount || 0)}</strong>
              </p>
              {completedTxRef && (
                <p className="text-xs font-mono bg-slate-100 text-slate-700 py-1.5 px-3 rounded-lg inline-block">
                  {t('paymentsPage.refPrefix')} {completedTxRef}
                </p>
              )}
              <div className="pt-2">
                <Button className="w-full h-11" onClick={() => closePaymentModal(false)}>
                  {t("paymentsPage.done")}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
