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
  Ban,
  Edit,
  Shield,
  ShieldOff,
  AlertTriangle,
  UserX,
  UserCheck,
  Mail,
  Trash2,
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
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { getInitials, getOptimizedAvatarUrl } from '../../lib/format';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../providers/AuthProvider';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDate } from '../../lib/format';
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

const UserManagement = () => {
  const { t, translateStatus } = useI18n();
  const { user: currentUser, token } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedUser, setSelectedUser] = useState(null);
  const [editForm, setEditForm] = useState({ full_name: '', email: '', phone: '', bio: '', is_active: 1 });
  const [showBanDialog, setShowBanDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showAssignAdminDialog, setShowAssignAdminDialog] = useState(false);
  const [showRevokeAdminDialog, setShowRevokeAdminDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showHardDeleteDialog, setShowHardDeleteDialog] = useState(false);
  const [password, setPassword] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = useCallback(async ({ signal } = {}) => {
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
      });
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
      if (statusFilter !== 'all') params.set('status', statusFilter);

      const response = await apiRequest(`/api/admin/users?${params.toString()}`, {
        token: token || undefined,
        skipCache: true,
        signal,
      });

      if (response.success) {
        setUsers(response.data.users || []);
        setTotalPages(Math.max(1, response.data.pagination?.pages || 1));
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(t('admin.messages.usersLoadFailed'));
      }
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, token]);

  useEffect(() => {
    const controller = new AbortController();
    fetchUsers({ signal: controller.signal });
    return () => controller.abort();
  }, [fetchUsers]);

  function openEdit(user) {
    setSelectedUser(user);
    setEditForm({
      full_name: user.full_name || '',
      email: user.email || '',
      phone: user.phone || '',
      bio: user.bio || '',
      is_active: user.is_active === 1 ? 1 : 0,
    });
    setShowEditDialog(true);
  }

  const handleBanUser = async (userId) => {
    try {
      setActionLoading(true);
      const response = await apiRequest(`/api/admin/users/${userId}/ban`, {
        method: 'POST',
        body: { password },
        token: token || undefined
      });
      if (response.success) {
        setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, is_active: 0 } : u)));
        setShowBanDialog(false);
        setPassword('');
        setSelectedUser(null);
        toast.success(t('admin.messages.userSuspended'));
      }
    } catch (err) {
      toast.error(t('admin.messages.userSuspendFailed'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnbanUser = async (userId) => {
    try {
      setActionLoading(true);
      const response = await apiRequest(`/api/admin/users/${userId}/unban`, {
        method: 'POST',
        token: token || undefined
      });
      if (response.success) {
        setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, is_active: 1 } : u)));
        toast.success(t('admin.messages.userRestored'));
      }
    } catch (err) {
      toast.error(t('admin.messages.userRestoreFailed'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignAdminRole = async (userId) => {
    try {
      setActionLoading(true);
      const response = await apiRequest(`/api/admin/users/${userId}/roles`, {
        method: 'POST',
        body: { password },
        token: token || undefined
      });
      if (response.success) {
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, roles: [...(u.roles || []), 'admin'] } : u))
        );
        setShowAssignAdminDialog(false);
        setPassword('');
        setSelectedUser(null);
        toast.success(t('admin.messages.adminAssigned'));
      }
    } catch (err) {
      toast.error(t('admin.messages.adminAssignFailed'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    try {
      setActionLoading(true);
      const response = await apiRequest(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        body: { password },
        token: token || undefined
      });
      if (response.success) {
        await fetchUsers();
        setShowDeleteDialog(false);
        setPassword('');
        setSelectedUser(null);
        toast.success(t('admin.messages.userDeactivated'));
      }
    } catch (err) {
      toast.error(t('admin.messages.userDeactivateFailed'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleHardDeleteUser = async (userId) => {
    try {
      setActionLoading(true);
      const response = await apiRequest(`/api/admin/users/${userId}/hard`, {
        method: 'DELETE',
        body: { password },
        token: token || undefined
      });
      if (response.success) {
        await fetchUsers();
        setShowHardDeleteDialog(false);
        setPassword('');
        setSelectedUser(null);
        toast.success(t('admin.messages.userDeleted'));
      }
    } catch (err) {
      toast.error(t('admin.messages.userDeleteFailed'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRevokeAdminRole = async (userId) => {
    try {
      setActionLoading(true);
      const response = await apiRequest(`/api/admin/users/${userId}/revoke-admin`, {
        method: 'POST',
        body: { password },
        token: token || undefined
      });
      if (response.success) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === userId ? { ...u, roles: (u.roles || []).filter((r) => r !== 'admin') } : u
          )
        );
        setShowRevokeAdminDialog(false);
        setPassword('');
        setSelectedUser(null);
        toast.success(t('admin.messages.adminRevoked'));
      }
    } catch (err) {
      toast.error(t('admin.messages.adminRevokeFailed'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    try {
      setActionLoading(true);
      const response = await apiRequest(`/api/admin/users/${selectedUser.id}`, {
        method: 'PUT',
        body: editForm,
        token: token || undefined
      });
      if (response.success) {
        setUsers((prev) =>
          prev.map((u) => (u.id === selectedUser.id ? { ...u, ...editForm } : u))
        );
        setShowEditDialog(false);
        setSelectedUser(null);
        toast.success(t('admin.messages.userUpdated'));
      }
    } catch (err) {
      toast.error(t('admin.messages.userUpdateFailed'));
    } finally {
      setActionLoading(false);
    }
  };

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
            placeholder={t('admin.searchUsers')}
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
            <SelectItem value="active">{t('admin.activeOnly')}</SelectItem>
            <SelectItem value="inactive">{t('admin.suspendedOnly')}</SelectItem>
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
              {users.length === 0 ? (
                <p className="text-center py-10 px-4 text-sm text-slate-500">{t('admin.noUsers')}</p>
              ) : (
                users.map((user) => (
                  <div key={user.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar className="w-9 h-9 border border-slate-200 shrink-0">
                          <AvatarImage
                            src={getOptimizedAvatarUrl(user.avatar_url, 64)}
                            alt={user.full_name}
                            width={36}
                            height={36}
                            loading="lazy"
                            decoding="async"
                          />
                          <AvatarFallback className="bg-[#1E3A8A] text-white text-xs font-semibold">
                            {getInitials(user.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-slate-900 truncate">{user.full_name}</p>
                          <p className="text-xs text-slate-500 truncate">{user.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge
                          className={
                            user.is_active
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }
                        >
                          {user.is_active ? translateStatus('active') : translateStatus('suspended')}
                        </Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-2.5 text-xs"
                          onClick={() => openEditDialog(user)}
                        >
                          {t('admin.edit')}
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{user.phone || '—'}</span>
                      <span>
                        {user.roles?.includes('admin') ? t('admin.columns.administrator') : t('admin.columns.member')} ·{' '}
                        {t('admin.columns.groups')}: {user.total_groups || 0}
                      </span>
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
                    <TableHead className="pl-5">{t('admin.columns.user')}</TableHead>
                    <TableHead>{t('admin.columns.email')}</TableHead>
                    <TableHead>{t('admin.columns.phone')}</TableHead>
                    <TableHead>{t('admin.columns.status')}</TableHead>
                    <TableHead>{t('admin.columns.role')}</TableHead>
                    <TableHead>{t('admin.columns.groups')}</TableHead>
                    <TableHead>{t('admin.columns.joined')}</TableHead>
                    <TableHead className="text-right pr-5">{t('admin.columns.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-10 text-slate-500">
                        {t('admin.noUsers')}
                      </TableCell>
                    </TableRow>
                  ) : (
                    users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="pl-5">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-8 h-8 border border-slate-200 shrink-0">
                          <AvatarImage
                            src={getOptimizedAvatarUrl(user.avatar_url, 64)}
                            alt={user.full_name || 'User'}
                            width={32}
                            height={32}
                            loading="lazy"
                            decoding="async"
                          />
                          <AvatarFallback className="bg-blue-50 text-[#1E3A8A] text-xs font-bold">
                            {getInitials(user.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                        <p className="font-medium text-sm text-slate-900">{user.full_name || t('admin.ui.unknownUser')}</p>
                          <p className="text-xs text-slate-500">{t('admin.ui.id', { id: user.id })}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        {user.email}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">{user.phone || '—'}</TableCell>
                    <TableCell>
                      {user.is_active === 1 ? (
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">
                          <UserCheck className="h-3 w-3 mr-1" />
                          {translateStatus('active')}
                        </Badge>
                      ) : (
                        <Badge className="bg-red-50 text-red-700 border-red-200">
                          <Ban className="h-3 w-3 mr-1" />
                          {translateStatus('suspended')}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {user.roles?.includes('admin') ? (
                        <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200">
                          <Shield className="h-3 w-3 mr-1" />
                          {t('common.admin')}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-slate-600">{t('admin.ui.member')}</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {user.groups?.length > 0 ? (
                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                          {user.groups.slice(0, 2).map((group) => (
                            <Badge key={group.id} variant="outline" className="text-[11px] bg-slate-50">
                              {group.name}
                            </Badge>
                          ))}
                          {user.groups.length > 2 && (
                            <span className="text-[11px] text-slate-500">+{user.groups.length - 2}</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 text-xs">{t('admin.ui.none')}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">{formatDate(user.created_at)}</TableCell>
                    <TableCell className="text-right pr-5">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" aria-label={t("admin.ui.actionsForUser", { name: user.full_name })}>
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEdit(user)}>
                            <Edit className="h-4 w-4 mr-2" />
                            {t('admin.edit')}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {user.is_active === 1 ? (
                            <DropdownMenuItem
                              className="text-amber-700"
                              onClick={() => {
                                setSelectedUser(user);
                                setPassword('');
                                setShowBanDialog(true);
                              }}
                            >
                              <Ban className="h-4 w-4 mr-2" />
                              {t('admin.suspend')}
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              className="text-emerald-700"
                              onClick={() => handleUnbanUser(user.id)}
                            >
                              <UserCheck className="h-4 w-4 mr-2" />
                              {t('admin.ui.restoreUser')}
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          {!user.roles?.includes('admin') && (
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedUser(user);
                                setPassword('');
                                setShowAssignAdminDialog(true);
                              }}
                            >
                              <Shield className="h-4 w-4 mr-2" />
                              {t('admin.grantAdmin')}
                            </DropdownMenuItem>
                          )}
                          {user.roles?.includes('admin') && Number(user.id) !== Number(currentUser?.id) && (
                            <DropdownMenuItem
                              className="text-amber-700"
                              onClick={() => {
                                setSelectedUser(user);
                                setPassword('');
                                setShowRevokeAdminDialog(true);
                              }}
                            >
                              <ShieldOff className="h-4 w-4 mr-2" />
                              {t('admin.revokeAdmin')}
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => {
                              setSelectedUser(user);
                              setPassword('');
                              setShowDeleteDialog(true);
                            }}
                          >
                            <UserX className="h-4 w-4 mr-2" />
                            {t('admin.softDelete')}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => {
                              setSelectedUser(user);
                              setPassword('');
                              setShowHardDeleteDialog(true);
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

      {/* Controlled Edit User Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.ui.editUserTitle')}</DialogTitle>
            <DialogDescription>{t('admin.ui.editUserDesc', { name: selectedUser?.full_name })}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateUser} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-user-name">{t('admin.ui.fullName')}</Label>
              <Input
                id="edit-user-name"
                value={editForm.full_name}
                onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-user-email">{t('admin.ui.email')}</Label>
              <Input
                id="edit-user-email"
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-user-phone">{t('admin.ui.phone')}</Label>
              <Input
                id="edit-user-phone"
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-user-bio">{t('admin.ui.bio')}</Label>
              <Input
                id="edit-user-bio"
                value={editForm.bio}
                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
              />
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200">
              <Label htmlFor="edit-user-active">{t('admin.ui.activeAccount')}</Label>
              <Switch
                id="edit-user-active"
                checked={editForm.is_active === 1}
                onCheckedChange={(checked) => setEditForm({ ...editForm, is_active: checked ? 1 : 0 })}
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

      {/* Shared Confirmation Dialogs */}
      {[
        {
          open: showBanDialog,
          setOpen: setShowBanDialog,
          title: t('admin.ui.suspendUser'),
          desc: t('admin.ui.suspendUserDesc', { name: selectedUser?.full_name }),
          label: t('admin.ui.suspendUser'),
          destructive: true,
          requirePass: false,
          onRun: () => handleBanUser(selectedUser?.id),
        },
        {
          open: showDeleteDialog,
          setOpen: setShowDeleteDialog,
          title: t('admin.ui.softDeleteUser'),
          desc: t('admin.ui.softDeleteUserDesc', { name: selectedUser?.full_name }),
          label: t('admin.ui.deactivateUser'),
          destructive: true,
          requirePass: false,
          onRun: () => handleDeleteUser(selectedUser?.id),
        },
        {
          open: showHardDeleteDialog,
          setOpen: setShowHardDeleteDialog,
          title: t('admin.ui.permanentlyDeleteUser'),
          desc: t('admin.ui.permanentlyDeleteUserDesc', { name: selectedUser?.full_name }),
          label: t('admin.ui.permanentlyDeleteUser'),
          destructive: true,
          requirePass: false,
          icon: AlertTriangle,
          onRun: () => handleHardDeleteUser(selectedUser?.id),
        },
        {
          open: showAssignAdminDialog,
          setOpen: setShowAssignAdminDialog,
          title: t('admin.ui.assignAdminRole'),
          desc: t('admin.ui.assignAdminRoleDesc', { name: selectedUser?.full_name }),
          label: t('admin.ui.assignAdminRole'),
          destructive: false,
          requirePass: false,
          onRun: () => handleAssignAdminRole(selectedUser?.id),
        },
        {
          open: showRevokeAdminDialog,
          setOpen: setShowRevokeAdminDialog,
          title: t('admin.ui.revokeAdminRole'),
          desc: t('admin.ui.revokeAdminRoleDesc', { name: selectedUser?.full_name }),
          label: t('admin.ui.revokeAdminRole'),
          destructive: true,
          requirePass: false,
          onRun: () => handleRevokeAdminRole(selectedUser?.id),
        },
      ].map((cfg) => (
        <Dialog key={cfg.title} open={cfg.open} onOpenChange={cfg.setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className={cfg.destructive ? 'text-red-600 flex items-center gap-2' : ''}>
                {cfg.icon && <cfg.icon className="w-5 h-5" />}
                {cfg.title}
              </DialogTitle>
              <DialogDescription>{cfg.desc}</DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor={`confirm-pass-${cfg.title}`}>{t('admin.ui.adminPasswordOptionalOAuth')}</Label>
              <Input
                id={`confirm-pass-${cfg.title}`}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('admin.ui.confirmYourPassword')}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => cfg.setOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button
                variant={cfg.destructive ? 'destructive' : 'default'}
                className={!cfg.destructive ? 'bg-[#1E3A8A]' : ''}
                onClick={cfg.onRun}
                disabled={actionLoading}
              >
                {actionLoading ? t('admin.ui.processing') : cfg.label}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ))}
    </div>
  );
};

export default UserManagement;
