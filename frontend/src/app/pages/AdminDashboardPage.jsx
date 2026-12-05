import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Skeleton } from '../components/ui/skeleton';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { BrandMark } from '../components/BrandMark';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import {
  Users,
  UsersRound,
  CreditCard,
  BarChart3,
  FileText,
  Shield,
  LogOut,
  Trophy,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../providers/AuthProvider';
import { useI18n } from '../providers/I18nProvider';
import { apiRequest } from '../lib/api';
import { formatBirr } from '../lib/format';

const AdminOverview = lazy(() => import('../components/admin/AdminOverview'));
const AdminUsersTab = lazy(() => import('../components/admin/AdminUsersTab'));
const AdminGroupsTab = lazy(() => import('../components/admin/AdminGroupsTab'));
const AdminPaymentsTab = lazy(() => import('../components/admin/AdminPaymentsTab'));
const AdminAuditTab = lazy(() => import('../components/admin/AdminAuditTab'));

const AdminSectionLoader = () => (
  <div className="space-y-4 py-6">
    <Skeleton className="h-10 w-full rounded-xl" />
    <Skeleton className="h-64 w-full rounded-xl" />
  </div>
);

const AdminDashboardPage = () => {
  const navigate = useNavigate();
  const { user, logout, token } = useAuth();
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    adminUsers: 0,
    totalGroups: 0,
    activeGroups: 0,
    openGroups: 0,
    totalPayments: 0,
    completedPayments: 0,
    pendingPayments: 0,
    totalProcessedAmount: 0,
    totalPaidOut: 0,
    paidPayouts: 0,
    scheduledPayouts: 0,
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardStats = useCallback(async ({ skipCache = false, signal } = {}) => {
    try {
      setLoading(true);
      setError('');
      const response = await apiRequest('/api/admin/analytics', {
        token: token || undefined,
        skipCache,
        signal,
      });

      if (response.success) {
        const data = response.data;
        setAnalytics(data);
        setRecentActivity(data.recent_activity || []);
        setStats({
          totalUsers: Number(data.user_stats?.total_users || 0),
          activeUsers: Number(data.user_stats?.active_users || 0),
          adminUsers: Number(data.user_stats?.admin_users || 0),
          totalGroups: Number(data.group_stats?.total_groups || 0),
          activeGroups: Number(data.group_stats?.active_groups || 0),
          openGroups: Number(data.group_stats?.open_groups || 0),
          totalPayments: Number(data.payment_stats?.total_payments || 0),
          completedPayments: Number(data.payment_stats?.completed_payments || 0),
          pendingPayments: Number(data.payment_stats?.pending_payments || 0),
          totalProcessedAmount: Number(data.payment_stats?.total_processed_amount || 0),
          totalPaidOut: Number(data.payout_stats?.total_paid_out || 0),
          paidPayouts: Number(data.payout_stats?.paid_payouts || 0),
          scheduledPayouts: Number(data.payout_stats?.scheduled_payouts || 0),
        });
      } else {
        setError(response.message || 'Failed to load dashboard statistics');
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(`Failed to load dashboard statistics: ${err.message}`);
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    fetchDashboardStats({ signal: controller.signal });
    return () => controller.abort();
  }, [fetchDashboardStats]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <BrandMark className="w-8 h-8" />
              <span className="font-semibold text-slate-900 hidden sm:inline">{t('common.brand')}</span>
            </Link>
            <span className="text-slate-300 hidden sm:inline">/</span>
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-sm sm:text-lg font-bold text-slate-900 truncate">
                {t('admin.consoleTitle')}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <LanguageSwitcher />
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
              <Shield className="h-4 w-4 text-emerald-600" />
              <span className="text-xs font-semibold text-slate-800">{user?.full_name || 'Admin'}</span>
              {user?.email && <span className="text-xs text-slate-500">({user.email})</span>}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="border-slate-200 text-slate-700 h-9 px-2.5 sm:px-3"
              aria-label={t('common.logout')}
            >
              <LogOut className="h-4 w-4 sm:mr-1.5" />
              <span className="hidden sm:inline">{t('common.logout')}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchDashboardStats({ skipCache: true })}
              className="border-red-200 text-red-700 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              {t('common.retry')}
            </Button>
          </div>
        )}

        {/* Single Authoritative KPI Ledger Strip */}
        {loading ? (
          <Skeleton className="h-24 w-full rounded-xl" />
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 rounded-xl border border-slate-200 overflow-hidden">
            {[
              {
                label: t('admin.kpis.totalUsers'),
                value: stats.totalUsers,
                sub: t('admin.kpis.usersSub', { active: stats.activeUsers, admins: stats.adminUsers }),
                icon: Users,
                tint: 'text-[#1E3A8A]',
              },
              {
                label: t('admin.kpis.equbGroups'),
                value: stats.totalGroups,
                sub: t('admin.kpis.groupsSub', { active: stats.activeGroups, open: stats.openGroups }),
                icon: UsersRound,
                tint: 'text-indigo-700',
              },
              {
                label: t('admin.kpis.processedVolume'),
                value: formatBirr(stats.totalProcessedAmount),
                sub: t('admin.kpis.volumeSub', { completed: stats.completedPayments, pending: stats.pendingPayments }),
                icon: CreditCard,
                tint: 'text-emerald-700',
              },
              {
                label: t('admin.kpis.disbursedPayouts'),
                value: formatBirr(stats.totalPaidOut),
                sub: t('admin.kpis.payoutsSub', { paid: stats.paidPayouts, scheduled: stats.scheduledPayouts }),
                icon: Trophy,
                tint: 'text-amber-700',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="bg-white p-3.5 sm:p-5 flex items-start justify-between gap-2.5">
                  <div className="min-w-0 space-y-1">
                    <p className="text-[11px] sm:text-xs font-medium text-slate-500 uppercase tracking-wide truncate">
                      {item.label}
                    </p>
                    <p className="text-lg sm:text-2xl font-bold text-slate-900 tracking-tight tabular-nums truncate">
                      {item.value}
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-500 truncate">{item.sub}</p>
                  </div>
                  <Icon className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 mt-0.5 ${item.tint}`} />
                </div>
              );
            })}
          </div>
        )}

        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <div className="overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
            <TabsList className="inline-flex w-max min-w-full sm:w-auto sm:min-w-0 flex-nowrap h-auto gap-1 p-1">
              <TabsTrigger value="overview" className="gap-1.5 text-xs sm:text-sm py-2 px-3">
                <BarChart3 className="h-4 w-4 shrink-0" />
                <span>{t('admin.tabs.overview')}</span>
              </TabsTrigger>
              <TabsTrigger value="users" className="gap-1.5 text-xs sm:text-sm py-2 px-3">
                <Users className="h-4 w-4 shrink-0" />
                <span>{t('admin.tabs.users')}</span>
              </TabsTrigger>
              <TabsTrigger value="groups" className="gap-1.5 text-xs sm:text-sm py-2 px-3">
                <UsersRound className="h-4 w-4 shrink-0" />
                <span>{t('admin.tabs.groups')}</span>
              </TabsTrigger>
              <TabsTrigger value="payments" className="gap-1.5 text-xs sm:text-sm py-2 px-3">
                <CreditCard className="h-4 w-4 shrink-0" />
                <span>{t('admin.tabs.payments')}</span>
              </TabsTrigger>
              <TabsTrigger value="audit" className="gap-1.5 text-xs sm:text-sm py-2 px-3">
                <FileText className="h-4 w-4 shrink-0" />
                <span>{t('admin.tabs.audit')}</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="overview">
            <Suspense fallback={<AdminSectionLoader />}>
              <AdminOverview
                stats={stats}
                analytics={analytics}
                recentActivity={recentActivity}
                setActiveTab={setActiveTab}
              />
            </Suspense>
          </TabsContent>

          <TabsContent value="users">
            <Suspense fallback={<AdminSectionLoader />}>
              <AdminUsersTab />
            </Suspense>
          </TabsContent>

          <TabsContent value="groups">
            <Suspense fallback={<AdminSectionLoader />}>
              <AdminGroupsTab />
            </Suspense>
          </TabsContent>

          <TabsContent value="payments">
            <Suspense fallback={<AdminSectionLoader />}>
              <AdminPaymentsTab />
            </Suspense>
          </TabsContent>

          <TabsContent value="audit">
            <Suspense fallback={<AdminSectionLoader />}>
              <AdminAuditTab />
            </Suspense>
          </TabsContent>
        </Tabs>
      </main>

      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-slate-500">
          <span>{t('admin.footerTitle')}</span>
          <span className="inline-flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5 text-emerald-600" />
            {t('admin.rbacEnabled')}
          </span>
        </div>
      </footer>
    </div>
  );
};

export default AdminDashboardPage;
