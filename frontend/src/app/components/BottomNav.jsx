import { Link, useLocation } from "react-router-dom";
import { Home, LayoutGrid, CreditCard, UserCircle } from "lucide-react";
import { useI18n } from "../providers/I18nProvider";

export function BottomNav() {
  const location = useLocation();
  const { t } = useI18n();

  const navItems = [
    { icon: Home, label: t("workspace.overview"), path: "/dashboard" },
    { icon: LayoutGrid, label: t("workspace.groupsShort"), path: "/dashboard/groups" },
    { icon: CreditCard, label: t("workspace.payments"), path: "/dashboard/payments" },
    { icon: UserCircle, label: t("workspace.profileShort"), path: "/dashboard/profile" },
  ];

  return (
    <nav
      aria-label={t("workspace.memberWorkspace")}
      className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200 z-40 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4">
        {navItems.map((item) => {
          const isActive =
            item.path === "/dashboard"
              ? location.pathname === "/dashboard"
              : location.pathname.startsWith(item.path);
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 min-h-[56px] px-1 transition-colors ${
                isActive ? "text-[#1E3A8A] font-semibold" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="text-[11px] truncate max-w-full">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
