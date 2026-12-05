import { useState, useEffect, useRef, useCallback, memo } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "./ui/button";
import { BrandMark } from "./BrandMark";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Menu, X, ArrowRight } from "lucide-react";
import { useAuth } from "../providers/AuthProvider";
import { useI18n } from "../providers/I18nProvider";

const Navbar = memo(function Navbar({ variant = "default" }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const navContainerRef = useRef(null);
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const { t } = useI18n();

  const navLinks = [
    { label: t("nav.features"), to: "/features" },
    { label: t("nav.howItWorks"), to: "/how-it-works" },
    { label: t("nav.pricing"), to: "/pricing" },
    { label: t("nav.about"), to: "/about" },
    { label: t("nav.contact"), to: "/contact" },
  ];

  const handleScroll = useCallback(() => {
    setIsScrolled(window.scrollY > 16);
  }, []);

  const handleClickOutside = useCallback((event) => {
    if (navContainerRef.current && !navContainerRef.current.contains(event.target)) {
      setMobileMenuOpen(false);
    }
  }, []);

  const toggleMobileMenu = useCallback(() => {
    setMobileMenuOpen((prev) => !prev);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [mobileMenuOpen, handleClickOutside]);

  const isTransparent = variant === "transparent" && !isScrolled && !mobileMenuOpen;
  const dashboardPath = user?.isAdmin ? "/admin" : "/dashboard";

  return (
    <header
      ref={navContainerRef}
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-200 ${
        isTransparent
          ? "bg-[#0F172A]/85 backdrop-blur-md border-b border-white/15 text-white"
          : "bg-white/95 backdrop-blur-md border-b border-slate-200/80 text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 gap-2">
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <BrandMark className="w-9 h-9" inverted={isTransparent} />
            <span className="text-lg font-semibold tracking-tight">{t("common.brand")}</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label={t("common.primaryNavigation")}>
            {navLinks.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isTransparent
                      ? active
                        ? "bg-white/15 text-white"
                        : "text-slate-200 hover:text-white hover:bg-white/10"
                      : active
                      ? "bg-slate-100 text-[#1E3A8A]"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <LanguageSwitcher inverted={isTransparent} />
            {isAuthenticated ? (
              <Link to={dashboardPath}>
                <Button
                  size="sm"
                  className={
                    isTransparent
                      ? "bg-white text-[#0F172A] hover:bg-slate-100"
                      : "bg-[#1E3A8A] text-white hover:bg-[#1E3A8A]/90"
                  }
                >
                  {user?.isAdmin ? t("nav.adminConsole") : t("nav.dashboard")}
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button
                    variant="ghost"
                    size="sm"
                    className={
                      isTransparent
                        ? "text-slate-100 hover:text-white hover:bg-white/10"
                        : "text-slate-700 hover:text-slate-900 hover:bg-slate-100"
                    }
                  >
                    {t("common.signIn")}
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button
                    size="sm"
                    className={
                      isTransparent
                        ? "bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 shadow-sm"
                        : "bg-[#1E3A8A] text-white hover:bg-[#1E3A8A]/90 shadow-sm"
                    }
                  >
                    {t("common.createAccount")}
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex lg:hidden items-center gap-1.5">
            <LanguageSwitcher inverted={isTransparent} />
            <button
              type="button"
              aria-label={mobileMenuOpen ? t("common.closeMenu") : t("common.openMenu")}
              aria-expanded={mobileMenuOpen}
              className={`p-2 rounded-lg transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center ${
                isTransparent ? "text-white hover:bg-white/10" : "text-slate-700 hover:bg-slate-100"
              }`}
              onClick={toggleMobileMenu}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-slate-200 bg-white text-slate-900">
            <nav className="flex flex-col gap-1" aria-label={t("common.mobileNavigation")}>
              {navLinks.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                      active ? "bg-slate-100 text-[#1E3A8A]" : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="pt-3 mt-3 border-t border-slate-100 space-y-2.5">
              {isAuthenticated ? (
                <Link to={dashboardPath} onClick={() => setMobileMenuOpen(false)} className="block">
                  <Button className="w-full h-11 bg-[#1E3A8A] text-white hover:bg-[#1E3A8A]/90">
                    {user?.isAdmin ? t("nav.adminConsole") : t("nav.dashboard")}
                  </Button>
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" className="w-full h-11 border-slate-200 text-slate-800">
                      {t("common.signIn")}
                    </Button>
                  </Link>
                  <Link to="/signup" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full h-11 bg-[#1E3A8A] text-white hover:bg-[#1E3A8A]/90">
                      {t("common.createAccount")}
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
});

Navbar.displayName = "Navbar";

export { Navbar };
