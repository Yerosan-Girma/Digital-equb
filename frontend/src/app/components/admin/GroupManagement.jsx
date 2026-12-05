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
  Users,
  Eye,
  Edit,
  XCircle,
  Trash2,
  UserPlus,
  UserMinus,
  UserCheck
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '../ui/dropdown-menu';
import { Badge } from '../ui/badge';
import { Skeleton } from '../ui/skeleton';
import { Switch } from '../ui/switch';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

const GroupManagement = () => {
  const { t, translateStatus, translateFrequency } = useI18n();
  const { token } = useAuth();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [selectedGroup, setSelectedGroup] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', description: '', status: 'open', is_public: 1 });
  const [showForceCloseDialog, setShowForceCloseDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showMembersDialog, setShowMembersDialog] = useState(false);
  const [showAddMemberDialog, setShowAddMemberDialog] = useState(false);
  const [showRemoveMemberDialog, setShowRemoveMemberDialog] = useState(false);
  const [password, setPassword] = useState('');
  const [reason, setReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [groupMembers, setGroupMembers] = useState([]);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [selectedMember, setSelectedMember] = useState(null);
  const [selectedUserToAddId, setSelectedUserToAddId] = useState('');

  const fetchGroups = useCallback(async ({ signal } = {}) => {
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
      });
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
      if (statusFilter !== 'all') params.set('status', statusFilter);

      const response = await apiRequest(`/api/admin/groups?${params.toString()}`, {
        token: token || undefined,
        skipCache: true,
        signal,
      });

      if (response.success) {
        setGroups(response.data.groups || []);
        setTotalPages(Math.max(1, response.data.pagination?.pages || 1));
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(t('admin.messages.groupsLoadFailed'));
      }
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, token]);

  useEffect(() => {
    const controller = new AbortController();
    fetchGroups({ signal: controller.signal });
    return () => controller.abort();
  }, [fetchGroups]);

  function openEdit(group) {
    setSelectedGroup(group);
    setEditForm({
      name: group.name || '',
      description: group.description || '',
      status: group.status || 'open',
      is_public: group.is_public ? 1 : 0,
    });
    setShowEditDialog(true);
  }

  const handleForceCloseGroup = async (groupId) => {
    try {
      setActionLoading(true);
      const response = await apiRequest(`/api/admin/groups/${groupId}/force-close`, {
        method: 'POST',
        body: { password, reason },
        token: token || undefined,
      });
      if (response.success) {
        setGroups((prev) => prev.map((g) => (g.id === groupId ? { ...g, status: 'cancelled' } : g)));
        setShowForceCloseDialog(false);
        setPassword('');
        setReason('');
        setSelectedGroup(null);
        toast.success(t('admin.messages.groupForceClosed'));
      }
    } catch (err) {
      toast.error(t('admin.messages.groupForceCloseFailed'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateGroup = async (e) => {
    e.preventDefault();
    if (!selectedGroup) return;
    try {
      setActionLoading(true);
      const response = await apiRequest(`/api/admin/groups/${selectedGroup.id}`, {
        method: 'PUT',
        body: editForm,
        token: token || undefined,
      });
      if (response.success) {
        setGroups((prev) =>
          prev.map((g) => (g.id === selectedGroup.id ? { ...g, ...editForm } : g))
        );
        setShowEditDialog(false);
        setSelectedGroup(null);
        toast.success(t('admin.messages.groupUpdated'));
      }
    } catch (err) {
      toast.error(t('admin.messages.groupUpdateFailed'));
    } finally {
      setActionLoading(false);
    }
  };

  const fetchGroupDetails = async (groupId) => {
    try {
      setActionLoading(true);
      const response = await apiRequest(`/api/admin/groups/${groupId}`, {
        token: token || undefined,
        skipCache: true,
      });
      if (response.success) {
        setSelectedGroup(response.data.group);
        setShowDetailsDialog(true);
      }
    } catch (err) {
      toast.error(t('admin.messages.groupDetailsFailed'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteGroup = async (groupId) => {
    try {
      setActionLoading(true);
      const response = await apiRequest(`/api/admin/groups/${groupId}`, {
        method: 'DELETE',
        body: { password },
        token: token || undefined,
      });
      if (response.success) {
        await fetchGroups();
        setShowDeleteDialog(false);
        setPassword('');
        setSelectedGroup(null);
        toast.success(t('admin.messages.groupDeleted'));
      }
    } catch (err) {
      toast.error(t('admin.messages.groupDeleteFailed'));
    } finally {
      setActionLoading(false);
    }
  };

  const fetchGroupMembers = async (groupId) => {
    try {
      setActionLoading(true);
      const response = await apiRequest(`/api/admin/groups/${groupId}`, {
        token: token || undefined,
        skipCache: true,
      });
      if (response.success) {
        setGroupMembers(response.data.members || []);
        setSelectedGroup(response.data.group);
        setShowMembersDialog(true);
      }
    } catch (err) {
      toast.error(t('admin.messages.groupMembersFailed'));
    } finally {
      setActionLoading(false);
    }
  };

  const fetchAvailableUsers = async () => {
    try {
      const response = await apiRequest('/api/admin/users?limit=100&status=active', {
        token: token || undefined,
        skipCache: true,
      });
      if (response.success) {
        const currentMemberIds = new Set(groupMembers.map((m) => m.id));
        setAvailableUsers(
          (response.data.users || []).filter((u) => !currentMemberIds.has(u.id) && u.is_active)
        );
      }
    } catch (err) {
      toast.error(t('admin.messages.usersLoadFailed'));
    }
  };

  const handleAddMember = async () => {
    if (!selectedUserToAddId || !selectedGroup) return;
    try {
      setActionLoading(true);
      const response = await apiRequest(`/api/admin/groups/${selectedGroup.id}/members`, {
        method: 'POST',
        body: { user_id: Number(selectedUserToAddId), password },
        token: token || undefined,
      });
      if (response.success) {
        await Promise.all([fetchGroupMembers(selectedGroup.id), fetchGroups()]);
        setShowAddMemberDialog(false);
        setPassword('');
        setSelectedUserToAddId('');
        toast.success(t('admin.messages.memberAdded'));
      }
    } catch (err) {
      toast.error(t('admin.messages.memberAddFailed'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveMember = async () => {
    if (!selectedMember || !selectedGroup) return;
    try {
      setActionLoading(true);
      const response = await apiRequest(
        `/api/admin/groups/${selectedGroup.id}/members/${selectedMember.id}`,
        {
          method: 'DELETE',
          body: { password },
          token: token || undefined,
        }
      );
      if (response.success) {
        await Promise.all([fetchGroupMembers(selectedGroup.id), fetchGroups()]);
        setShowRemoveMemberDialog(false);
        setPassword('');
        setSelectedMember(null);
        toast.success(t('admin.messages.memberRemoved'));
      }
    } catch (err) {
      toast.error(t('admin.messages.memberRemoveFailed'));
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const map = {
      open: 'bg-blue-50 text-blue-700 border-blue-200',
      active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      completed: 'bg-slate-100 text-slate-700 border-slate-200',
      cancelled: 'bg-red-50 text-red-700 border-red-200',
    };
    return (
      <Badge variant="outline" className={`capitalize ${map[status] || map.open}`}>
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

      {/* Search & Status Filter */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            type="search"
            placeholder={t('admin.searchGroups')}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            className="pl-9 h-10 sm:h-9 bg-slate-50 border-slate-200"
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-44 h-10 sm:h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('admin.allStatuses')}</SelectItem>
            <SelectItem value="open">{translateStatus('open')}</SelectItem>
            <SelectItem value="active">{translateStatus('active')}</SelectItem>
            <SelectItem value="completed">{translateStatus('completed')}</SelectItem>
            <SelectItem value="cancelled">{translateStatus('cancelled')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table / Mobile Card List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-slate-100">
              {groups.length === 0 ? (
                <p className="text-center py-10 px-4 text-sm text-slate-500">{t('admin.noGroups')}</p>
              ) : (
                groups.map((group) => (
                  <div key={group.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-slate-900 truncate">{group.name}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {group.creator_name} · {translateFrequency(group.frequency)}
                        </p>
                      </div>
                      {getStatusBadge(group.status)}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                      <span className="font-semibold text-[#1E3A8A] tabular-nums">
                        {formatBirr(group.contribution_amount)}
                      </span>
                      <span>
                        {t('admin.membersSlash', {
                          current: group.current_members || 0,
                          max: group.max_members || 0,
                        })}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 text-xs"
                        onClick={() => openMembersDialog(group)}
                      >
                        {t('admin.viewMembers')}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 text-xs"
                        onClick={() => openEditDialog(group)}
                      >
                        {t('admin.edit')}
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/70">
                    <TableHead className="pl-5">{t('admin.columns.equbGroup')}</TableHead>
                    <TableHead>{t('admin.columns.creator')}</TableHead>
                    <TableHead>{t('admin.columns.members')}</TableHead>
                    <TableHead>{t('admin.columns.contribution')}</TableHead>
                    <TableHead>{t('admin.columns.status')}</TableHead>
                    <TableHead>{t('admin.columns.visibility')}</TableHead>
                    <TableHead>{t('admin.columns.created')}</TableHead>
                    <TableHead className="text-right pr-5">{t('admin.columns.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {groups.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-10 text-slate-500">
                        {t('admin.noGroups')}
                      </TableCell>
                    </TableRow>
                  ) : (
                    groups.map((group) => (
                  <TableRow key={group.id}>
                    <TableCell className="pl-5">
                      <div>
                        <p className="font-medium text-sm text-slate-900">{group.name}</p>
                        <p className="text-xs text-slate-500 truncate max-w-[220px]">
                          {group.description || 'No description'}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="text-sm font-medium text-slate-900">{group.creator_name}</p>
                        <p className="text-xs text-slate-500">{group.creator_email}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm tabular-nums text-slate-700">
                      {group.current_members}/{group.max_members}
                    </TableCell>
                    <TableCell className="text-sm font-semibold text-slate-900 tabular-nums">
                      {formatBirr(group.contribution_amount)}
                    </TableCell>
                    <TableCell>{getStatusBadge(group.status)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {group.is_public ? t('common.publicLabel') : t('common.privateLabel')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">{formatDate(group.created_at)}</TableCell>
                    <TableCell className="text-right pr-5">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" aria-label={t("admin.ui.actionsForGroup", { name: group.name })}>
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => fetchGroupDetails(group.id)}>
                            <Eye className="h-4 w-4 mr-2" />
                            {t('admin.viewDetails')}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => fetchGroupMembers(group.id)}>
                            <Users className="h-4 w-4 mr-2" />
                            {t('admin.viewMembers')}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(group)}>
                            <Edit className="h-4 w-4 mr-2" />
                            {t('admin.edit')}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {group.status !== 'completed' && group.status !== 'cancelled' && (
                            <DropdownMenuItem
                              className="text-amber-700"
                              onClick={() => {
                                setSelectedGroup(group);
                                setPassword('');
                                setReason('');
                                setShowForceCloseDialog(true);
                              }}
                            >
                              <XCircle className="h-4 w-4 mr-2" />
                              {t('admin.forceClose')}
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => {
                              setSelectedGroup(group);
                              setPassword('');
                              setShowDeleteDialog(true);
                            }}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            {t('admin.deleteGroup')}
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

      {/* Edit Group Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.ui.editGroupTitle')}</DialogTitle>
            <DialogDescription>{t('admin.ui.updateGroupDesc', { name: selectedGroup?.name })}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateGroup} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-edit-group-name">{t('admin.ui.groupName')}</Label>
              <Input
                id="admin-edit-group-name"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-edit-group-desc">{t('admin.ui.description')}</Label>
              <Textarea
                id="admin-edit-group-desc"
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                rows={3}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t('admin.ui.status')}</Label>
              <Select value={editForm.status} onValueChange={(v) => setEditForm({ ...editForm, status: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">{translateStatus('open')}</SelectItem>
                  <SelectItem value="active">{translateStatus('active')}</SelectItem>
                  <SelectItem value="completed">{translateStatus('completed')}</SelectItem>
                  <SelectItem value="cancelled">{translateStatus('cancelled')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200">
              <Label htmlFor="admin-edit-group-public">{t('admin.ui.publiclyListed')}</Label>
              <Switch
                id="admin-edit-group-public"
                checked={editForm.is_public === 1}
                onCheckedChange={(checked) => setEditForm({ ...editForm, is_public: checked ? 1 : 0 })}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowEditDialog(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" className="bg-[#1E3A8A]" disabled={actionLoading}>
                {actionLoading ? t('admin.ui.saving') : t('admin.ui.saveChanges')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Group Details Dialog */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('admin.ui.groupDetailsTitle')}</DialogTitle>
            <DialogDescription>{t('admin.ui.groupSummary', { name: selectedGroup?.name })}</DialogDescription>
          </DialogHeader>
          {selectedGroup && (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <Label className="text-xs text-slate-500">{t('admin.ui.groupName')}</Label>
                <p className="font-semibold text-slate-900 mt-0.5">{selectedGroup.name}</p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.ui.status')}</Label>
                <div className="mt-1">{getStatusBadge(selectedGroup.status)}</div>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.ui.creator')}</Label>
                <p className="font-medium text-slate-900 mt-0.5">{selectedGroup.creator_name}</p>
                <p className="text-xs text-slate-500">{selectedGroup.creator_email}</p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.columns.members')}</Label>
                <p className="font-medium tabular-nums mt-0.5">
                  {selectedGroup.current_members}/{selectedGroup.max_members}
                </p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.columns.contribution')}</Label>
                <p className="font-semibold text-[#1E3A8A] tabular-nums mt-0.5">
                  {formatBirr(selectedGroup.contribution_amount)}
                </p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.ui.totalCollected')}</Label>
                <p className="font-semibold text-emerald-700 tabular-nums mt-0.5">
                  {formatBirr(selectedGroup.total_collected || 0)}
                </p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.ui.frequency')}</Label>
                <p className="capitalize mt-0.5">{selectedGroup.frequency}</p>
              </div>
              <div>
                <Label className="text-xs text-slate-500">{t('admin.ui.created')}</Label>
                <p className="mt-0.5">{formatDateTime(selectedGroup.created_at)}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setShowDetailsDialog(false)}>{t('common.close')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Force Close Dialog */}
      <Dialog open={showForceCloseDialog} onOpenChange={setShowForceCloseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.ui.forceCloseGroupTitle')}</DialogTitle>
            <DialogDescription>
              {t('admin.ui.forceCloseDesc', { name: selectedGroup?.name })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="fc-reason">{t('admin.ui.reasonMin')}</Label>
              <Textarea
                id="fc-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={t('admin.ui.forceClosePlaceholder')}
                rows={3}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fc-pass">{t('admin.ui.adminPasswordOptionalOAuth')}</Label>
              <Input
                id="fc-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('admin.ui.confirmPassword')}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForceCloseDialog(false)}>{t('common.cancel')}</Button>
            <Button
              variant="destructive"
              onClick={() => handleForceCloseGroup(selectedGroup?.id)}
              disabled={reason.trim().length < 10 || actionLoading}
            >
              {actionLoading ? t('admin.ui.processing') : t('admin.forceClose')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Group Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600">{t('admin.ui.deleteGroupTitle')}</DialogTitle>
            <DialogDescription>
              {t('admin.ui.deleteGroupDesc', { name: selectedGroup?.name })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="del-group-pass">{t('admin.ui.adminPasswordOptionalOAuth')}</Label>
            <Input
              id="del-group-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('admin.ui.confirmPassword')}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>{t('common.cancel')}</Button>
            <Button
              variant="destructive"
              onClick={() => handleDeleteGroup(selectedGroup?.id)}
              disabled={actionLoading}
            >
              {actionLoading ? t('admin.ui.deleting') : t('admin.deleteGroup')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Group Members Dialog */}
      <Dialog open={showMembersDialog} onOpenChange={setShowMembersDialog}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('admin.ui.membersTitle', { name: selectedGroup?.name })}</DialogTitle>
            <DialogDescription>
              {t('admin.ui.enrolledMembers', { current: groupMembers.length, max: selectedGroup?.max_members })}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end">
            <Button
              size="sm"
              className="bg-[#1E3A8A]"
              onClick={() => {
                fetchAvailableUsers();
                setSelectedUserToAddId('');
                setPassword('');
                setShowAddMemberDialog(true);
              }}
              disabled={groupMembers.length >= (selectedGroup?.max_members || 0)}
            >
              <UserPlus className="h-4 w-4 mr-1.5" />
              {t('admin.ui.addMember')}
            </Button>
          </div>
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="md:hidden divide-y divide-slate-100">
              {groupMembers.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-slate-500">{t('admin.ui.noMembers')}</p>
              ) : groupMembers.map((member) => (
                <div key={member.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{member.full_name}</p>
                    <p className="truncate text-xs text-slate-500">{member.email}</p>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>{formatDate(member.joined_at)}</span>
                      <Badge className={member.member_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}>
                        {member.member_active ? t('admin.ui.active') : t('admin.ui.inactive')}
                      </Badge>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 shrink-0 border-red-200 px-2.5 text-red-600 hover:bg-red-50"
                    onClick={() => {
                      setSelectedMember(member);
                      setPassword('');
                      setShowRemoveMemberDialog(true);
                    }}
                  >
                    <UserMinus className="mr-1 h-3.5 w-3.5" />
                    {t('common.remove')}
                  </Button>
                </div>
              ))}
            </div>
            <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/70">
                  <TableHead>{t('admin.columns.member')}</TableHead>
                  <TableHead>{t('admin.columns.email')}</TableHead>
                  <TableHead>{t('admin.columns.joined')}</TableHead>
                  <TableHead>{t('admin.columns.status')}</TableHead>
                  <TableHead className="text-right">{t('common.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {groupMembers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-6 text-slate-500">
                      {t('admin.ui.noMembers')}
                    </TableCell>
                  </TableRow>
                ) : (
                  groupMembers.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium text-slate-900">
                        <span className="inline-flex items-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                          {member.full_name}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">{member.email}</TableCell>
                      <TableCell className="text-xs text-slate-500">{formatDate(member.joined_at)}</TableCell>
                      <TableCell>
                        <Badge className={member.member_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}>
                          {member.member_active ? t('admin.ui.active') : t('admin.ui.inactive')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-red-600 border-red-200 hover:bg-red-50"
                          onClick={() => {
                            setSelectedMember(member);
                            setPassword('');
                            setShowRemoveMemberDialog(true);
                          }}
                        >
                          <UserMinus className="h-3.5 w-3.5 mr-1" />
                          {t('common.remove')}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowMembersDialog(false)}>{t('common.close')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Member Dialog */}
      <Dialog open={showAddMemberDialog} onOpenChange={setShowAddMemberDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.ui.addMemberTitle')}</DialogTitle>
            <DialogDescription>{t('admin.ui.addMemberDesc', { name: selectedGroup?.name })}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t('admin.ui.selectUser')}</Label>
              <Select value={selectedUserToAddId} onValueChange={setSelectedUserToAddId}>
                <SelectTrigger>
                  <SelectValue placeholder={t('admin.ui.chooseActiveUser')} />
                </SelectTrigger>
                <SelectContent>
                  {availableUsers.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      {u.full_name} ({u.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="add-member-pass">{t('admin.ui.adminPasswordOptionalOAuth')}</Label>
              <Input
                id="add-member-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('admin.ui.confirmPassword')}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddMemberDialog(false)}>{t('common.cancel')}</Button>
            <Button
              className="bg-[#1E3A8A]"
              onClick={handleAddMember}
              disabled={!selectedUserToAddId || actionLoading}
            >
              {actionLoading ? t('admin.ui.adding') : t('admin.ui.addMember')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove Member Dialog */}
      <Dialog open={showRemoveMemberDialog} onOpenChange={setShowRemoveMemberDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600">{t('admin.ui.removeMemberTitle')}</DialogTitle>
            <DialogDescription>
              {t('admin.ui.removeMemberDesc', { member: selectedMember?.full_name, group: selectedGroup?.name })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="rm-member-pass">{t('admin.ui.adminPasswordOptionalOAuth')}</Label>
            <Input
              id="rm-member-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('admin.ui.confirmPassword')}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRemoveMemberDialog(false)}>{t('common.cancel')}</Button>
            <Button variant="destructive" onClick={handleRemoveMember} disabled={actionLoading}>
              {actionLoading ? t('admin.ui.removing') : t('admin.ui.removeMemberTitle')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default GroupManagement;
