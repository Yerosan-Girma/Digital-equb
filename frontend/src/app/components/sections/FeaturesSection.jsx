import { Link } from "react-router-dom";
import { ArrowRight, Lock, RefreshCw, ShieldCheck, Smartphone } from "lucide-react";
import { useI18n } from "../../providers/I18nProvider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";

const FEATURE_ICONS = [ShieldCheck, RefreshCw, Smartphone, Lock];

function FeaturesSection() {
  const { t } = useI18n();
  const translatedItems = t("features.items");
  const items = Array.isArray(translatedItems) ? translatedItems : [];

  return (
    <section id="features" className="border-b border-slate-200/70 bg-slate-50 py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#1E3A8A]">
              {t("features.eyebrow")}
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {t("features.title")}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              {t("features.subtitle")}
            </p>
            <Link
              to="/signup"
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg font-semibold text-[#1E3A8A] transition-colors hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
            >
              {t("features.cta")}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>

          <Tabs defaultValue="feature-0" className="min-w-0 gap-4 lg:col-span-8">
            <TabsList className="grid h-auto w-full grid-cols-2 gap-2 bg-transparent p-0">
              {items.map((feature, index) => {
                const Icon = FEATURE_ICONS[index] || ShieldCheck;
                return (
                  <TabsTrigger
                    key={feature.title}
                    value={`feature-${index}`}
                    className="group h-full min-h-[5.5rem] justify-start rounded-xl border border-slate-200 bg-white p-4 text-left whitespace-normal shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md data-[state=active]:border-[#1E3A8A] data-[state=active]:bg-blue-50 data-[state=active]:shadow-sm"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#1E3A8A] transition-colors group-data-[state=active]:bg-[#1E3A8A] group-data-[state=active]:text-white">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 text-sm font-semibold leading-snug text-slate-900 sm:text-base">
                        {feature.title}
                      </span>
                    </span>
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {items.map((feature, index) => {
              const Icon = FEATURE_ICONS[index] || ShieldCheck;
              return (
                <TabsContent key={feature.title} value={`feature-${index}`} className="mt-2">
                  <div className="relative overflow-hidden rounded-2xl bg-[#0F172A] p-6 text-white shadow-lg shadow-slate-900/10 sm:p-8">
                    <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full border border-white/10" aria-hidden="true" />
                    <div className="relative flex min-h-52 flex-col justify-between gap-8 sm:min-h-56">
                      <div>
                        <div className="mb-6 flex items-center justify-between gap-4">
                          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-emerald-300">
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <span className="text-xs font-semibold tracking-[0.14em] text-slate-400">
                            {String(index + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
                          </span>
                        </div>
                        <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">{feature.title}</h3>
                        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base sm:leading-7">
                          {feature.description}
                        </p>
                      </div>
                      <Link
                        to="/how-it-works"
                        className="inline-flex min-h-10 w-fit items-center gap-2 rounded-md font-semibold text-emerald-300 transition-colors hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
                      >
                        {t("features.learnMore")}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </TabsContent>
              );
            })}
          </Tabs>
        </div>
      </div>
    </section>
  );
}

export default FeaturesSection;
