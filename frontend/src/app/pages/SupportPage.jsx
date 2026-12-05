import { Link } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { PageHeaderBanner } from "../components/sections/PageHeaderBanner";
import ContactSection from "../components/sections/ContactSection";
import FooterSection from "../components/sections/FooterSection";
import { useI18n } from "../providers/I18nProvider";

export function SupportPage() {
  const { t } = useI18n();
  const faqs = t("support.faqs") || [];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar variant="default" />
      <main className="flex-1 pt-16">
        <PageHeaderBanner
          eyebrow={t("support.pageEyebrow")}
          title={t("support.pageTitle")}
          description={t("support.pageSubtitle")}
        />

        <section className="py-14 bg-[#F8FAFC] border-b border-slate-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid md:grid-cols-2 gap-x-12 divide-y md:divide-y-0 border-t border-b border-slate-200 py-2">
              {faqs.map((item) => (
                <div
                  key={item.q}
                  className="py-6 md:border-b md:border-slate-200 md:[&:nth-last-child(-n+2)]:border-b-0"
                >
                  <h2 className="text-base font-semibold text-slate-900 mb-2">{item.q}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 text-sm text-slate-600">
              {t("support.recoveryPrompt")}{" "}
              <Link to="/forgot-password" className="text-[#1E3A8A] font-semibold hover:underline">
                {t("support.recoveryLink")}
              </Link>
            </div>
          </div>
        </section>

        <ContactSection showCtaBanner={false} />
      </main>
      <FooterSection />
    </div>
  );
}
