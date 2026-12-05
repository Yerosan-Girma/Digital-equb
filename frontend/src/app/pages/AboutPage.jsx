import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Navbar } from "../components/Navbar";
import { PageHeaderBanner } from "../components/sections/PageHeaderBanner";
import { Button } from "../components/ui/button";
import FooterSection from "../components/sections/FooterSection";
import { useI18n } from "../providers/I18nProvider";

export function AboutPage() {
  const { t } = useI18n();
  const rawPillars = t("about.pillars");
  const pillars = Array.isArray(rawPillars) ? rawPillars : [];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar variant="default" />
      <main className="flex-1 pt-16">
        <PageHeaderBanner
          eyebrow={t("about.pageEyebrow")}
          title={t("about.pageTitle")}
          description={t("about.pageSubtitle")}
        />

        <section className="py-14 lg:py-20 bg-[#F8FAFC] border-b border-slate-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-7">
                <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight">
                  {t("about.heading")}
                </h2>
                <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                  {t("about.body")}
                </p>
                <div className="mt-7 flex flex-col sm:flex-row gap-3">
                  <Link to="/signup">
                    <Button className="w-full sm:w-auto bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white h-11 px-6">
                      {t("common.createFreeAccount")}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                  <Link to="/how-it-works">
                    <Button variant="outline" className="w-full sm:w-auto h-11 px-6 border-slate-300 bg-white">
                      {t("about.exploreCta")}
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-2xl ring-1 ring-slate-200 bg-slate-900">
                  <img
                    src="/images/equb-auth.jpg"
                    alt={t("about.imageAlt")}
                    width={780}
                    height={1040}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-72 sm:h-80 lg:h-96 object-cover object-top block"
                  />
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-8 mt-12 pt-10 border-t border-slate-200">
              {pillars.map((pillar, index) => (
                <article key={pillar.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#1E3A8A]">0{index + 1}</p>
                  <h3 className="mb-2 text-base font-semibold text-slate-900">{pillar.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-600">{pillar.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
      <FooterSection />
    </div>
  );
}
