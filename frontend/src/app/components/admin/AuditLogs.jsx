import { useState, useEffect, useCallback } from 'react';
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
  Eye,
  User,
  Activity,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { Skeleton } from '../ui/skeleton';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../providers/AuthProvider';
import { useI18n } from '../../providers/I18nProvider';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDateTime } from '../../lib/format';
import { buildAdminListParams, getAdminListPageCount } from '../../lib/adminList';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

const AuditLogs = () => {
  const { token } = useAuth();
  const { t } = useI18n();
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [actionFilter, setActionFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedLog, setSelectedLog] = useState(null);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);

  const fetchAuditLogs = useCallback(async ({ signal } = {}) => {
    try {
      setLoading(true);
      setError('');

      const params = buildAdminListParams({
        page,
        limit: 20,
        search: debouncedSearch,
        filter: actionFilter,
        filterParam: 'action_type',
      });

      const response = await apiRequest(`/api/admin/audit-logs?${params.toString()}`, {
        token: token || undefined,
        skipCache: true,
        signal,
      });

      if (response.success) {
        setAuditLogs(response.data.logs || []);
        setTotalPages(getAdminListPageCount(response.data.pagination));
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(t('admin.messages.auditLogsLoadFailed'));
      }
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, actionFilter, token]);

  useEffect(() => {
    const controller = new AbortController();
    fetchAuditLogs({ signal: controller.signal });
    return () => controller.abort();
  }, [fetchAuditLogs]);

  const getActionBadge = (actionType) => {
    const config = {
      user_ban: { color: 'bg-red-50 text-red-700 border-red-200' },
      user_unban: { color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
      user_update: { color: 'bg-blue-50 text-blue-700 border-blue-200' },
      user_delete: { color: 'bg-red-50 text-red-700 border-red-200' },
      user_hard_delete: { color: 'bg-red-50 text-red-700 border-red-200' },
      group_update: { color: 'bg-blue-50 text-blue-700 border-blue-200' },
      group_force_close: { color: 'bg-amber-50 text-amber-700 border-amber-200' },
      group_delete: { color: 'bg-red-50 text-red-700 border-red-200' },
      payment_refund: { color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
      payment_delete: { color: 'bg-red-50 text-red-700 border-red-200' },
      payout_delete: { color: 'bg-red-50 text-red-700 border-red-200' },
      role_assign: { color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
      role_revoke: { color: 'bg-amber-50 text-amber-700 border-amber-200' },
    }[actionType] || { color: 'bg-slate-100 text-slate-700 border-slate-200' };

    return (
      <Badge variant="outline" className={config.color}>
        {t(`admin.auditActions.${actionType}`) !== `admin.auditActions.${actionType}`
          ? t(`admin.auditActions.${actionType}`)
          : actionType || t('admin.columns.action')}
      </Badge>
    );
  };

  function formatDetails(raw) {
    if (!raw) return '—';
    try {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return JSON.stringify(parsed, null, 2);
    } catch {
      return String(raw);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            type="search"
            placeholder={t('admin.searchAudit')}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            className="pl-9 h-10 sm:h-9 bg-slate-50 border-slate-200"
          />
        </div>

        <Select
          value={actionFilter}
          onValueChange={(val) => {
            setActionFilter(val);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-48 h-10 sm:h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('common.all')}</SelectItem>
            <SelectItem value="user_ban">{t('admin.auditActions.user_ban')}</SelectItem>
            <SelectItem value="user_unban">{t('admin.auditActions.user_unban')}</SelectItem>
            <SelectItem value="user_update">{t('admin.auditActions.user_update')}</SelectItem>
            <SelectItem value="user_delete">{t('admin.auditActions.user_delete')}</SelectItem>
            <SelectItem value="user_hard_delete">{t('admin.auditActions.user_hard_delete')}</SelectItem>
            <SelectItem value="group_update">{t('admin.auditActions.group_update')}</SelectItem>
            <SelectItem value="group_force_close">{t('admin.auditActions.group_force_close')}</SelectItem>
            <SelectItem value="group_delete">{t('admin.auditActions.group_delete')}</SelectItem>
            <SelectItem value="payment_refund">{t('admin.auditActions.payment_refund')}</SelectItem>
            <SelectItem value="payment_delete">{t('admin.auditActions.payment_delete')}</SelectItem>
            <SelectItem value="payout_delete">{t('admin.auditActions.payout_delete')}</SelectItem>
            <SelectItem value="role_assign">{t('admin.auditActions.role_assign')}</SelectItem>
            <SelectItem value="role_revoke">{t('admin.auditActions.role_revoke')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Audit Table / Mobile Card List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-slate-100">
              {auditLogs.length === 0 ? (
                <p className="text-center py-10 px-4 text-sm text-slate-500">{t('admin.noLogs')}</p>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div>{getActionBadge(log.action_type)}</div>
                        <p className="text-xs text-slate-600 flex items-center gap-1 capitalize pt-0.5">
                          <Activity className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{log.target_type}</span>
                          {log.target_id && <span className="font-mono text-slate-500">#{log.target_id}</span>}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 shrink-0"
                        aria-label={t("admin.ui.inspectAuditLog", { id: log.id })}
                        onClick={() => {
                          setSelectedLog(log);
                          setShowDetailsDialog(true);
                        }}
                      >
                        <Eye className="h-3.5 w-3.5 mr-1" />
                        <span className="text-xs">{t('common.inspect')}</span>
                      </Button>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 pt-1 border-t border-slate-100">
                      <span className="truncate font-medium text-slate-700">
                        {log.admin_name || `Admin #${log.admin_user_id}`}
                      </span>
                      <span className="shrink-0">{formatDateTime(log.created_at)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/70">
                    <TableHead className="pl-5">{t('admin.columns.action')}</TableHead>
                    <TableHead>{t('admin.columns.target')}</TableHead>
                    <TableHead>{t('admin.columns.administrator')}</TableHead>
                    <TableHead>{t('admin.columns.ipAddress')}</TableHead>
                    <TableHead>{t('admin.columns.timestamp')}</TableHead>
                    <TableHead className="text-right pr-5">{t('admin.columns.details')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditLogs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-10 text-slate-500">
                        {t('admin.noLogs')}
                      </TableCell>
                    </TableRow>
                  ) : (
                    auditLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="pl-5">{getActionBadge(log.action_type)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-sm">
                            <Activity className="w-3.5 h-3.5 text-slate-400" />
                            <span className="capitalize font-medium text-slate-800">{log.target_type}</span>
                            {log.target_id && (
                              <span className="text-xs text-slate-500 font-mono">#{log.target_id}</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-slate-400 shrink-0" />
                            <div>
                              <p className="text-sm font-medium text-slate-900">
                                {log.admin_name || `Admin #${log.admin_user_id}`}
                              </p>
                              {log.admin_email && (
                                <p className="text-xs text-slate-500">{log.admin_email}</p>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-slate-600">
                          {log.ip_address || '—'}
                        </TableCell>
                        <TableCell className="text-xs text-slate-500">
                          {formatDateTime(log.created_at)}
                        </TableCell>
                        <TableCell className="text-right pr-5">
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={t("admin.ui.inspectAuditLog", { id: log.id })}
                            onClick={() => {
                              setSelectedLog(log);
                              setShowDetailsDialog(true);
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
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

      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            {t('common.previous')}
          </Button>
          <span className="text-xs font-medium text-slate-600 tabular-nums">
            {t('common.pageOf', { page, total: totalPages })}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            {t('common.next')}
          </Button>
        </div>
      )}

      {/* Details Dialog */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('admin.ui.auditDetails')}</DialogTitle>
            <DialogDescription>{t('admin.ui.recordedActionMetadata')}</DialogDescription>
          </DialogHeader>
          {selectedLog && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-slate-500">{t('admin.columns.action')}</Label>
                  <div className="mt-1">{getActionBadge(selectedLog.action_type)}</div>
                </div>
                <div>
                  <Label className="text-xs text-slate-500">{t('admin.columns.target')}</Label>
                  <p className="font-medium capitalize mt-1">
                    {selectedLog.target_type} #{selectedLog.target_id}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-slate-500">{t('admin.columns.administrator')}</Label>
                  <p className="font-medium mt-0.5">
                    {selectedLog.admin_name || `Admin #${selectedLog.admin_user_id}`}
                  </p>
                  {selectedLog.admin_email && (
                    <p className="text-xs text-slate-500">{selectedLog.admin_email}</p>
                  )}
                </div>
                <div>
                  <Label className="text-xs text-slate-500">{t('admin.columns.timestamp')}</Label>
                  <p className="mt-0.5">{formatDateTime(selectedLog.created_at)}</p>
                </div>
              </div>

              {selectedLog.details && (
                <div>
                  <Label className="text-xs text-slate-500">{t('admin.ui.payload')}</Label>
                  <pre className="mt-1.5 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 overflow-x-auto max-h-60">
                    {formatDetails(selectedLog.details)}
                  </pre>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setShowDetailsDialog(false)}>{t('common.close')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AuditLogs;
