import { Link, useLocation } from "react-router-dom";
import { Home, CreditCard, UserCircle, LayoutGrid } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { useI18n } from "../providers/I18nProvider";

export function Sidebar() {
  const location = useLocation();
  const { t } = useI18n();

  const menuItems = [
    { icon: Home, label: t("workspace.overview"), path: "/dashboard" },
    { icon: LayoutGrid, label: t("workspace.equbGroups"), path: "/dashboard/groups" },
    { icon: CreditCard, label: t("workspace.payments"), path: "/dashboard/payments" },
    { icon: UserCircle, label: t("workspace.profileSettings"), path: "/dashboard/profile" },
  ];

  return (
    <aside className="hidden md:flex w-60 bg-white border-r border-slate-200 flex-col shrink-0">
      <div className="h-16 px-5 border-b border-slate-200 flex items-center">
        <Link to="/" className="flex items-center gap-2.5 text-slate-900">
          <BrandMark className="w-8 h-8" />
          <span className="text-base font-semibold tracking-tight">{t("common.brand")}</span>
        </Link>
      </div>

      <div className="px-3 py-4 flex-1">
        <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {t("workspace.memberWorkspace")}
        </p>
        <nav className="space-y-1" aria-label={t("workspace.memberWorkspace")}>
          {menuItems.map((item) => {
            const isActive =
              item.path === "/dashboard"
                ? location.pathname === "/dashboard"
                : location.pathname.startsWith(item.path);
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[#1E3A8A] text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-100 text-xs text-slate-500">
        <p className="font-medium text-slate-700">{t("workspace.communitySavings")}</p>
        <p className="mt-0.5">{t("workspace.currencyNote")}</p>
      </div>
    </aside>
  );
}
