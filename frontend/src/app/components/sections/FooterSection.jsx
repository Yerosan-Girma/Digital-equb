import { Link } from "react-router-dom";
import { BrandMark } from "../BrandMark";
import { VisibleMoneyBackdrop } from "./PageHeaderBanner";
import { useI18n } from "../../providers/I18nProvider";

function FooterSection() {
  const { t } = useI18n();

  return (
    <footer className="relative overflow-hidden bg-[#0F172A] text-slate-200 border-t border-slate-800">
      <VisibleMoneyBackdrop opacityClass="opacity-35" scrimClass="bg-[#0F172A]/75" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2.5 mb-3 text-white hover:opacity-90 transition-opacity">
              <BrandMark className="w-8 h-8" inverted />
              <span className="font-semibold text-base tracking-tight">{t("common.brand")}</span>
            </Link>
            <p className="text-sm text-slate-200 leading-relaxed max-w-xs">
              {t("footer.tagline")}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
              {t("footer.platform")}
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/features" className="hover:text-white transition-colors">{t("nav.features")}</Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-white transition-colors">{t("nav.howItWorks")}</Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-white transition-colors">{t("nav.pricing")}</Link>
              </li>
              <li>
                <Link to="/signup" className="hover:text-white transition-colors">{t("common.createAccount")}</Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
              {t("footer.company")}
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">{t("nav.about")}</Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">{t("nav.contact")}</Link>
              </li>
              <li>
                <Link to="/support" className="hover:text-white transition-colors">{t("nav.support")}</Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">{t("common.signIn")}</Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
              {t("footer.trustLegal")}
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/legal/privacy" className="hover:text-white transition-colors">{t("footer.privacyPolicy")}</Link>
              </li>
              <li>
                <Link to="/legal/terms" className="hover:text-white transition-colors">{t("footer.termsOfService")}</Link>
              </li>
              <li>
                <Link to="/legal/security" className="hover:text-white transition-colors">{t("footer.securityAudit")}</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/15 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-200 text-center sm:text-left">
          <p>{t("footer.rights", { year: new Date().getFullYear() })}</p>
          <p>{t("footer.builtFor")}</p>
        </div>
      </div>
    </footer>
  );
}

export default FooterSection;
