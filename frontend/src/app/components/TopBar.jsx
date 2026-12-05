import { useEffect, useState } from "react";
import { Bell, LogOut, Search, Shield, CheckCheck } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { BrandMark } from "./BrandMark";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { apiRequest } from "../lib/api";
import { useAuth } from "../providers/AuthProvider";
import { useI18n } from "../providers/I18nProvider";
import { formatRelativeTime, getInitials, getOptimizedAvatarUrl } from "../lib/format";

export function TopBar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadNotifications() {
      try {
        const response = await apiRequest("/api/notifications?limit=8", {
          signal: controller.signal,
        });
        setUnreadCount(response.unread_count || 0);
        setNotifications(response.notifications || []);
      } catch (err) {
        if (err?.name !== "AbortError") {
          setUnreadCount(0);
        }
      }
    }

    loadNotifications();
    return () => controller.abort();
  }, []);

  async function handleMarkAllRead() {
    try {
      await apiRequest("/api/notifications/read-all", { method: "PUT" });
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    } catch {
      // silent fallback
    }
  }

  async function handleNotificationClick(notification) {
    if (!notification.is_read) {
      apiRequest(`/api/notifications/${notification.id}/read`, { method: "PUT" }).catch(() => {});
      setNotifications((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, is_read: 1 } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    setNotifOpen(false);
    if (notification.related_group_id) {
      navigate(`/dashboard/groups/${notification.related_group_id}`);
    } else if (notification.related_payment_id) {
      navigate("/dashboard/payments");
    }
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      navigate("/dashboard/groups");
      return;
    }
    navigate(`/dashboard/groups?search=${encodeURIComponent(q)}`);
  }

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <header className="bg-white border-b border-slate-200 shrink-0 sticky top-0 z-30">
      <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
        {/* Mobile Logo */}
        <Link to="/" className="md:hidden flex items-center gap-2 shrink-0 min-w-0">
          <BrandMark className="w-8 h-8" />
          <span className="font-semibold text-slate-900 text-sm truncate">{t("common.brand")}</span>
        </Link>

        {/* Desktop & Tablet Group Search */}
        <form onSubmit={handleSearchSubmit} className="hidden sm:block flex-1 max-w-md min-w-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("workspace.searchPlaceholder")}
              aria-label={t("workspace.searchPlaceholder")}
              className="pl-9 h-9 bg-slate-50 border-slate-200 text-sm focus-visible:bg-white"
            />
          </div>
        </form>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <LanguageSwitcher />

          {user?.isAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/admin")}
              className="flex items-center gap-1.5 border-slate-200 text-slate-700 h-9 px-2.5"
            >
              <Shield className="w-4 h-4 text-[#1E3A8A]" />
              <span className="hidden lg:inline">{t("common.admin")}</span>
            </Button>
          )}

          <Popover open={notifOpen} onOpenChange={setNotifOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={t("workspace.notifications")}
                className="relative p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-600 min-w-[38px] min-h-[38px] flex items-center justify-center"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-red-600 text-white text-[10px] font-semibold px-1.5 rounded-full min-w-[18px] h-[18px] flex items-center justify-center tabular-nums">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-[calc(100vw-1.5rem)] sm:w-96 p-0 border-slate-200 shadow-lg">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{t("workspace.notifications")}</p>
                  <p className="text-xs text-slate-500">
                    {unreadCount > 0
                      ? t("workspace.unreadCount", { count: unreadCount })
                      : t("workspace.allCaughtUp")}
                  </p>
                </div>
                {unreadCount > 0 && (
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
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-8">{t("workspace.noNotifications")}</p>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => handleNotificationClick(n)}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-2.5 ${
                        !n.is_read ? "bg-blue-50/40" : ""
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                          !n.is_read ? "bg-[#1E3A8A]" : "bg-transparent"
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        {n.title && (
                          <p className="text-xs font-semibold text-slate-900 truncate">{n.title}</p>
                        )}
                        <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">{n.message}</p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          {formatRelativeTime(n.created_at)}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </PopoverContent>
          </Popover>

          <Link
            to="/dashboard/profile"
            className="flex items-center gap-2.5 rounded-lg p-1 hover:bg-slate-50 transition-colors"
          >
            <Avatar className="w-8 h-8 border border-slate-200">
              <AvatarImage
                src={getOptimizedAvatarUrl(user?.avatar_url || user?.avatar || "", 64)}
                alt={user?.full_name || t("admin.ui.member")}
                width={32}
                height={32}
                loading="lazy"
                decoding="async"
              />
              <AvatarFallback className="bg-[#1E3A8A] text-white text-xs font-semibold">
                {getInitials(user?.full_name)}
              </AvatarFallback>
            </Avatar>
            <div className="hidden lg:block text-left leading-tight">
              <p className="text-xs font-semibold text-slate-900 truncate max-w-[140px]">
                {user?.full_name || t("admin.ui.member")}
              </p>
              <p className="text-[11px] text-slate-500 truncate max-w-[140px]">
                {user?.email}
              </p>
            </div>
          </Link>

          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            aria-label={t("common.logout")}
            className="border-slate-200 text-slate-700 hover:bg-slate-50 h-9 px-2.5 sm:px-3"
          >
            <LogOut className="w-4 h-4 sm:mr-1.5" />
            <span className="hidden sm:inline">{t("common.logout")}</span>
          </Button>
        </div>
      </div>

      {/* Clean Mobile Search Bar Row */}
      <form onSubmit={handleSearchSubmit} className="sm:hidden px-4 pb-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("workspace.searchPlaceholder")}
            aria-label={t("workspace.searchPlaceholder")}
            className="pl-9 h-10 bg-slate-50 border-slate-200 text-sm focus-visible:bg-white"
          />
        </div>
      </form>
    </header>
  );
}
