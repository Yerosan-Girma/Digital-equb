import { useState, useEffect, useCallback } from 'react';
import { useI18n } from '../../providers/I18nProvider';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '../ui/table';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import {
  Search,
  MoreVertical,
  CreditCard,
  RefreshCw,
  Eye,
  AlertTriangle,
  Trash2
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { Badge } from '../ui/badge';
import { Skeleton } from '../ui/skeleton';
import { toast } from 'sonner';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../providers/AuthProvider';
import { useDebounce } from '../../hooks/useDebounce';
import { formatBirr, formatDate, formatDateTime } from '../../lib/format';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

const PaymentManagement = () => {
  const { t, translateStatus } = useI18n();
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState('payments');
  const [payments, setPayments] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [selectedPayment, setSelectedPayment] = useState(null);
  const [selectedPayout, setSelectedPayout] = useState(null);
  const [showRefundDialog, setShowRefundDialog] = useState(false);
  const [showDeletePaymentDialog, setShowDeletePaymentDialog] = useState(false);
  const [showDeletePayoutDialog, setShowDeletePayoutDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [showPayoutDetailsDialog, setShowPayoutDetailsDialog] = useState(false);
  const [password, setPassword] = useState('');
  const [reason, setReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchTabData = useCallback(async ({ signal } = {}) => {
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
      });
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
      if (statusFilter !== 'all') params.set('status', statusFilter);

      const endpoint =
        activeTab === 'payments'
          ? `/api/admin/payments?${params.toString()}`
          : `/api/admin/payouts?${params.toString()}`;

      const response = await apiRequest(endpoint, {
        token: token || undefined,
        skipCache: true,
        signal,
      });

      if (response.success) {
        if (activeTab === 'payments') {
          setPayments(response.data.payments || []);
        } else {
          setPayouts(response.data.payouts || []);
        }
        setTotalPages(Math.max(1, response.data.pagination?.pages || 1));
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(t(activeTab === 'payments' ? 'admin.messages.paymentsLoadFailed' : 'admin.messages.payoutsLoadFailed'));
      }
    } finally {
      setLoading(false);
    }
  }, [activeTab, page, debouncedSearch, statusFilter, token]);

  useEffect(() => {
    const controller = new AbortController();
    fetchTabData({ signal: controller.signal });
    return () => controller.abort();
  }, [fetchTabData]);

  function handleTabChange(nextTab) {
    setActiveTab(nextTab);
    setPage(1);
    setStatusFilter('all');
  }

  const handleRefundPayment = async (paymentId) => {
    try {
      setActionLoading(true);
      const response = await apiRequest(`/api/admin/payments/${paymentId}/refund`, {
        method: 'POST',
        body: { password, reason },
        token: token || undefined,
      });
      if (response.success) {
        setPayments((prev) =>
          prev.map((p) => (p.id === paymentId ? { ...p, status: 'refunded' } : p))
        );
        setShowRefundDialog(false);
        setPassword('');
        setReason('');
        setSelectedPayment(null);
        toast.success(t('admin.messages.paymentRefunded'));
      }
    } catch (err) {
      toast.error(t('admin.messages.paymentRefundFailed'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeletePayment = async (paymentId) => {
    try {
      setActionLoading(true);
      const response = await apiRequest(`/api/admin/payments/${paymentId}`, {
        method: 'DELETE',
        body: { password },
        token: token || undefined,
      });
      if (response.success) {
        await fetchTabData();
        setShowDeletePaymentDialog(false);
        setPassword('');
        setSelectedPayment(null);
        toast.success(t('admin.messages.paymentDeleted'));
      }
    } catch (err) {
      toast.error(t('admin.messages.paymentDeleteFailed'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeletePayout = async (payoutId) => {
    try {
      setActionLoading(true);
      const response = await apiRequest(`/api/admin/payouts/${payoutId}`, {
        method: 'DELETE',
        body: { password },
        token: token || undefined,
      });
      if (response.success) {
        await fetchTabData();
        setShowDeletePayoutDialog(false);
        setPassword('');
        setSelectedPayout(null);
        toast.success(t('admin.messages.payoutDeleted'));
      }
    } catch (err) {
      toast.error(t('admin.messages.payoutDeleteFailed'));
    } finally {
      setActionLoading(false);
    }
  };

  const fetchPaymentDetails = async (paymentId) => {
    try {
      const response = await apiRequest(`/api/admin/payments/${paymentId}`, {
        token: token || undefined,
        skipCache: true,
      });
      if (response.success) {
        setSelectedPayment(response.data.payment);
        setShowDetailsDialog(true);
      }
    } catch (err) {
      toast.error(t('admin.messages.paymentDetailsFailed'));
    }
  };

  const fetchPayoutDetails = async (payout) => {
    try {
      const response = await apiRequest(`/api/admin/payouts/${payout.id}`, {
        token: token || undefined,
        skipCache: true,
      });
      setSelectedPayout(response.success ? response.data.payout : payout);
      setShowPayoutDetailsDialog(true);
    } catch {
      setSelectedPayout(payout);
      setShowPayoutDetailsDialog(true);
    }
  };

  const getStatusBadge = (status) => {
    const map = {
      completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      pending: 'bg-amber-50 text-amber-700 border-amber-200',
      scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
      failed: 'bg-red-50 text-red-700 border-red-200',
      cancelled: 'bg-red-50 text-red-700 border-red-200',
      refunded: 'bg-slate-100 text-slate-700 border-slate-200',
    };
    return (
      <Badge variant="outline" className={`capitalize ${map[status] || map.pending}`}>
        {status}
      </Badge>
    );
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          {error}
        </div>
      )}

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <TabsList className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex">
            <TabsTrigger value="payments">{t('admin.memberPaymentsTab')}</TabsTrigger>
            <TabsTrigger value="payouts">{t('admin.winnerPayoutsTab')}</TabsTrigger>
          </TabsList>

          <div className="flex flex-col sm:flex-row gap-2 flex-1 lg:max-w-xl">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                type="search"
                placeholder={t('admin.searchPayments')}
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                className="pl-9 h-10 sm:h-9 bg-white border-slate-200"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-40 h-10 sm:h-9 bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('admin.allStatuses')}</SelectItem>
                {activeTab === 'payments' ? (
                  <>
                    <SelectItem value="completed">{translateStatus('completed')}</SelectItem>
                    <SelectItem value="pending">{translateStatus('pending')}</SelectItem>
                    <SelectItem value="refunded">{translateStatus('refunded')}</SelectItem>
                    <SelectItem value="failed">{translateStatus('failed')}</SelectItem>
                  </>
                ) : (
                  <>
                    <SelectItem value="paid">{translateStatus('paid')}</SelectItem>
                    <SelectItem value="scheduled">{translateStatus('scheduled')}</SelectItem>
                    <SelectItem value="cancelled">{translateStatus('cancelled')}</SelectItem>
                  </>
                )}
              </SelectContent>
            </Select>
          </div>
        </div>

        <TabsContent value="payments">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : (
              <>
                {/* Mobile Payments Cards */}
                <div className="md:hidden divide-y divide-slate-100">
                  {payments.length === 0 ? (
                    <p className="text-center py-10 px-4 text-sm text-slate-500">{t('admin.noPayments')}</p>
                  ) : (
                    payments.map((payment) => (
                      <div key={payment.id} className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-sm text-slate-900 truncate">{payment.user_name}</p>
                            <p className="text-xs text-slate-500 truncate">{payment.group_name}</p>
                          </div>
                          {getStatusBadge(payment.status)}
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-600">
                          <span className="font-semibold text-[#1E3A8A] tabular-nums">
                            {formatBirr(payment.amount)}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500">
                            {payment.transaction_id || `PAY-${payment.id}`}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop Payments Table */}
                <div className="hidden md:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50/70">
                        <TableHead className="pl-5">{t('admin.columns.reference')}</TableHead>
                        <TableHead>{t('admin.columns.member')}</TableHead>
                        <TableHead>{t('admin.columns.group')}</TableHead>
                        <TableHead>{t('admin.columns.amount')}</TableHead>
                        <TableHead>{t('admin.columns.method')}</TableHead>
                        <TableHead>{t('admin.columns.status')}</TableHead>
                        <TableHead>{t('admin.columns.date')}</TableHead>
                        <TableHead className="text-right pr-5">{t('admin.columns.actions')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center py-10 text-slate-500">
                            {t('admin.noPayments')}
                          </TableCell>
                        </TableRow>
                  ) : (
                    payments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="pl-5 font-mono text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                            {payment.transaction_id || `PAY-${payment.id}`}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-sm text-slate-900">{payment.user_name}</p>
                            <p className="text-xs text-slate-500">{payment.user_email}</p>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm font-medium text-slate-800">{payment.group_name}</TableCell>
                        <TableCell className="font-semibold text-slate-900 tabular-nums">
                          {formatBirr(payment.amount)}
                        </TableCell>
                        <TableCell className="capitalize text-xs text-slate-600">
                          {payment.payment_method || '—'}
                        </TableCell>
                        <TableCell>{getStatusBadge(payment.status)}</TableCell>
                        <TableCell className="text-xs text-slate-500">
                          {formatDate(payment.paid_at || payment.created_at)}
                        </TableCell>
                        <TableCell className="text-right pr-5">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" aria-label={t("admin.ui.actionsForPayment", { id: payment.id })}>
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => fetchPaymentDetails(payment.id)}>
                                <Eye className="h-4 w-4 mr-2" />
                                {t('admin.viewDetails')}
                              </DropdownMenuItem>
                              {payment.status === 'completed' && (
                                <DropdownMenuItem
                                  className="text-amber-700"
                                  onClick={() => {
                                    setSelectedPayment(payment);
                                    setReason('');
                                    setPassword('');
                                    setShowRefundDialog(true);
                                  }}
                                >
                                  <RefreshCw className="h-4 w-4 mr-2" />
                                  {t('admin.refund')}
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                className="text-red-600"
                                onClick={() => {
                                  setSelectedPayment(payment);
                                  setPassword('');
                                  setShowDeletePaymentDialog(true);
                                }}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                {t('admin.permanentDelete')}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </div>
        </TabsContent>

        <TabsContent value="payouts">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : (
              <>
                {/* Mobile Payouts Cards */}
                <div className="md:hidden divide-y divide-slate-100">
                  {payouts.length === 0 ? (
                    <p className="text-center py-10 px-4 text-sm text-slate-500">{t('admin.noPayouts')}</p>
                  ) : (
                    payouts.map((payout) => (
                      <div key={payout.id} className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-sm text-slate-900 truncate">{payout.user_name}</p>
                            <p className="text-xs text-slate-500 truncate">{payout.group_name}</p>
                          </div>
                          {getStatusBadge(payout.status)}
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-600">
                          <span className="font-semibold text-emerald-700 tabular-nums">
                            {formatBirr(payout.amount)}
                          </span>
                          <span className="text-slate-500">
                            {payout.round_number ? t('groupDetail.roundLabel', { round: payout.round_number }) : '—'}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop Payouts Table */}
                <div className="hidden md:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50/70">
                        <TableHead className="pl-5">{t('admin.columns.reference')}</TableHead>
                        <TableHead>{t('admin.columns.recipient')}</TableHead>
                        <TableHead>{t('admin.columns.group')}</TableHead>
                        <TableHead>{t('admin.columns.amount')}</TableHead>
                        <TableHead>{t('admin.columns.round')}</TableHead>
                        <TableHead>{t('admin.columns.status')}</TableHead>
                        <TableHead>{t('admin.columns.date')}</TableHead>
                        <TableHead className="text-right pr-5">{t('admin.columns.actions')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                  {payouts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-10 text-slate-500">
                        {t('admin.noPayouts')}
                      </TableCell>
                    </TableRow>
                  ) : (
                    payouts.map((payout) => (
                      <TableRow key={payout.id}>
                        <TableCell className="pl-5 font-mono text-xs text-slate-600">
                          OUT-{payout.id}
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-sm text-slate-900">{payout.user_name}</p>
                            <p className="text-xs text-slate-500">{payout.user_email}</p>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm font-medium text-slate-800">{payout.group_name}</TableCell>
                        <TableCell className="font-semibold text-emerald-700 tabular-nums">
                          {formatBirr(payout.amount)}
                        </TableCell>
                        <TableCell className="text-sm text-slate-600">
                          {t('groupDetail.roundLabel', { round: payout.round_number || '—' })}
                        </TableCell>
                        <TableCell>{getStatusBadge(payout.status)}</TableCell>
                        <TableCell className="text-xs text-slate-500">
                          {formatDate(payout.paid_at || payout.scheduled_date || payout.created_at)}
                        </TableCell>
                        <TableCell className="text-right pr-5">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" aria-label={t("admin.ui.actionsForPayout", { id: payout.id })}>
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => fetchPayoutDetails(payout)}>
                                <Eye className="h-4 w-4 mr-2" />
                                {t('admin.viewDetails')}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-red-600"
                                onClick={() => {
                                  setSelectedPayout(payout);
                                  setPassword('');
                                  setShowDeletePayoutDialog(true);
                                }}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                {t('admin.permanentDelete')}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            {t('admin.previous')}
          </Button>
          <span className="text-xs font-medium text-slate-600 tabular-nums">
            {t('admin.pageOf', { page, total: totalPages })}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            {t('admin.next')}
          </Button>
        </div>
      )}

      {/* Refund Dialog */}
      <Dialog open={showRefundDialog} onOpenChange={setShowRefundDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.ui.processRefund')}</DialogTitle>
            <DialogDescription>
              {t('admin.ui.refundDesc', { amount: formatBirr(selectedPayment?.amount || 0), name: selectedPayment?.user_name })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="refund-reason">{t('admin.ui.reasonMin')}</Label>
              <Textarea
                id="refund-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={t('admin.ui.reasonPlaceholder')}
                rows={3}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="refund-password">{t('admin.ui.adminPasswordOptionalOAuth')}</Label>
              <Input
                id="refund-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('admin.ui.confirmPassword')}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRefundDialog(false)}>{t('common.cancel')}</Button>
            <Button
              variant="destructive"
              onClick={() => handleRefundPayment(selectedPayment?.id)}
              disabled={reason.trim().length < 10 || actionLoading}
            >
              {actionLoading ? t('admin.ui.processing') : t('admin.ui.confirmRefund')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Payment Dialog */}
      <Dialog open={showDeletePaymentDialog} onOpenChange={setShowDeletePaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              {t('admin.ui.deletePaymentRecord')}
            </DialogTitle>
            <DialogDescription>
              {t('admin.ui.deletePaymentDesc', { amount: formatBirr(selectedPayment?.amount || 0) })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="del-pay-pass">{t('admin.ui.adminPasswordOptionalOAuth')}</Label>
            <Input
              id="del-pay-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('admin.ui.confirmPassword')}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeletePaymentDialog(false)}>{t('common.cancel')}</Button>
            <Button
              variant="destructive"
              onClick={() => handleDeletePayment(selectedPayment?.id)}
              disabled={actionLoading}
            >
              {actionLoading ? t('admin.ui.deleting') : t('admin.ui.deletePayment')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Payout Dialog */}
      <Dialog open={showDeletePayoutDialog} onOpenChange={setShowDeletePayoutDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              {t('admin.ui.deletePayoutRecord')}
            </DialogTitle>
            <DialogDescription>
              {t('admin.ui.deletePayoutDesc', { amount: formatBirr(selectedPayout?.amount || 0) })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="del-po-pass">{t('admin.ui.adminPasswordOptionalOAuth')}</Label>
            <Input
              id="del-po-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('admin.ui.confirmPassword')}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeletePayoutDialog(false)}>{t('common.cancel')}</Button>
            <Button
              variant="destructive"
              onClick={() => handleDeletePayout(selectedPayout?.id)}
              disabled={actionLoading}
            >
              {actionLoading ? t('admin.ui.deleting') : t('admin.ui.deletePayout')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Details */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{t('admin.ui.paymentDetails')}</DialogTitle>
            <DialogDescription>{t('admin.ui.contributionTransaction')}</DialogDescription>
          </DialogHeader>
          {selectedPayment && (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <Label className="text-xs text-slate-500">{t('admin.ui.transactionRef')}</Label>
                <p className="font-mono text-xs mt-1">{selectedPayment.transaction_id || `PAY-${selectedPayment.id}`}</p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.columns.status')}</Label>
                <div className="mt-1">{getStatusBadge(selectedPayment.status)}</div>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.columns.member')}</Label>
                <p className="font-medium mt-0.5">{selectedPayment.user_name}</p>
                <p className="text-xs text-slate-500">{selectedPayment.user_email}</p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.columns.group')}</Label>
                <p className="font-medium mt-0.5">{selectedPayment.group_name}</p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.columns.amount')}</Label>
                <p className="font-semibold text-[#1E3A8A] tabular-nums mt-0.5">
                  {formatBirr(selectedPayment.amount)}
                </p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.ui.method')}</Label>
                <p className="capitalize mt-0.5">{selectedPayment.payment_method || '—'}</p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.ui.created')}</Label>
                <p className="mt-0.5">{formatDateTime(selectedPayment.created_at)}</p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.ui.updated')}</Label>
                <p className="mt-0.5">{formatDateTime(selectedPayment.updated_at)}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setShowDetailsDialog(false)}>{t('common.close')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payout Details */}
      <Dialog open={showPayoutDetailsDialog} onOpenChange={setShowPayoutDetailsDialog}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{t('admin.ui.payoutDetails')}</DialogTitle>
            <DialogDescription>{t('admin.ui.winnerDisbursement')}</DialogDescription>
          </DialogHeader>
          {selectedPayout && (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <Label className="text-xs text-slate-500">{t('admin.ui.payoutId')}</Label>
                <p className="font-mono text-xs mt-1">OUT-{selectedPayout.id}</p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.columns.status')}</Label>
                <div className="mt-1">{getStatusBadge(selectedPayout.status)}</div>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.ui.recipient')}</Label>
                <p className="font-medium mt-0.5">{selectedPayout.user_name}</p>
                <p className="text-xs text-slate-500">{selectedPayout.user_email}</p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.columns.group')}</Label>
                <p className="font-medium mt-0.5">{selectedPayout.group_name}</p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.columns.amount')}</Label>
                <p className="font-semibold text-emerald-700 tabular-nums mt-0.5">
                  {formatBirr(selectedPayout.amount)}
                </p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.columns.round')}</Label>
                <p className="mt-0.5">{selectedPayout.round_number ? t('groupDetail.roundLabel', { round: selectedPayout.round_number }) : '—'}</p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.ui.scheduledDate')}</Label>
                <p className="mt-0.5">{formatDate(selectedPayout.scheduled_date)}</p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.ui.paidAt')}</Label>
                <p className="mt-0.5">{formatDateTime(selectedPayout.paid_at)}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setShowPayoutDetailsDialog(false)}>{t('common.close')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PaymentManagement;
