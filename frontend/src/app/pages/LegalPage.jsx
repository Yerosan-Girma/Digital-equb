import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, FileText, LockKeyhole, ShieldCheck } from "lucide-react";
import { Navbar } from "../components/Navbar";
import FooterSection from "../components/sections/FooterSection";
import { useI18n } from "../providers/I18nProvider";

const LEGAL_DOCUMENTS = {
  privacy: { icon: LockKeyhole, translationKey: "privacy" },
  terms: { icon: FileText, translationKey: "terms" },
  security: { icon: ShieldCheck, translationKey: "security" },
};

export function LegalPage() {
  const { page } = useParams();
  const { t } = useI18n();
  const document = LEGAL_DOCUMENTS[page] || LEGAL_DOCUMENTS.privacy;
  const Icon = document.icon;
  const content = t(`legal.${document.translationKey}`);
  const items = Array.isArray(content?.items) ? content.items : [];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar variant="default" />
      <main className="flex-1 pt-16">
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
            <Link to="/" className="mb-6 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#1E3A8A]">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t("common.backHome")}
            </Link>
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1E3A8A]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1E3A8A]">{t("footer.trustLegal")}</p>
                <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{content?.title}</h1>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 sm:text-base">{content?.subtitle}</p>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_15rem] lg:px-8">
          <div className="space-y-4">
            {items.map((item, index) => (
              <section key={`${item.heading}-${index}`} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <h2 className="text-base font-semibold text-slate-900 sm:text-lg">{item.heading}</h2>
                <p className="mt-2 text-sm leading-7 text-slate-600">{item.body}</p>
              </section>
            ))}
          </div>

          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-24">
            <h2 className="text-sm font-semibold text-slate-900">{t("footer.trustLegal")}</h2>
            <nav aria-label={t("footer.trustLegal")} className="mt-3 grid gap-1">
              {Object.entries(LEGAL_DOCUMENTS).map(([path, config]) => (
                <Link
                  key={path}
                  to={`/legal/${path}`}
                  aria-current={page === path ? "page" : undefined}
                  className={`flex min-h-10 items-center justify-between gap-2 rounded-lg px-3 text-sm ${page === path ? "bg-blue-50 font-semibold text-[#1E3A8A]" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}
                >
                  <span>{t(`legal.${config.translationKey}Link`)}</span>
                  {page === path && <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />}
                </Link>
              ))}
            </nav>
            <Link to="/contact" className="mt-5 inline-flex min-h-10 items-center text-sm font-semibold text-[#1E3A8A] hover:underline">
              {t("legal.questionsCta")}
            </Link>
          </aside>
        </div>
      </main>
      <FooterSection />
    </div>
  );
}

export default LegalPage;
