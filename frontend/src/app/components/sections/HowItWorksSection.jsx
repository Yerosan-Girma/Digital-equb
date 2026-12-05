import { ArrowRight } from "lucide-react";
import { useI18n } from "../../providers/I18nProvider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";

function HowItWorksSection() {
  const { t } = useI18n();
  const translatedSteps = t("howItWorks.steps");
  const steps = Array.isArray(translatedSteps) ? translatedSteps : [];

  return (
    <section id="how-it-works" className="border-b border-slate-200/70 bg-slate-50 py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-9 max-w-2xl sm:mb-12">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#1E3A8A]">
            {t("howItWorks.eyebrow")}
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {t("howItWorks.title")}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600 sm:text-lg">{t("howItWorks.subtitle")}</p>
        </div>

        <Tabs defaultValue="step-0" className="grid items-start gap-5 lg:grid-cols-12 lg:gap-8">
          <TabsList className="grid h-auto w-full grid-cols-2 gap-2 bg-transparent p-0 sm:grid-cols-4 lg:col-span-5 lg:grid-cols-1">
            {steps.map((step, index) => (
              <TabsTrigger
                key={step.title}
                value={`step-${index}`}
                className="group h-full min-h-16 justify-start gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left whitespace-normal shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md data-[state=active]:border-[#1E3A8A] data-[state=active]:bg-blue-50 data-[state=active]:shadow-sm sm:p-4"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold tabular-nums text-slate-600 transition-colors group-data-[state=active]:bg-[#1E3A8A] group-data-[state=active]:text-white">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 text-left text-xs font-semibold leading-snug text-slate-900 sm:text-sm">
                  {step.title}
                </span>
                <ArrowRight className="ml-auto hidden h-4 w-4 shrink-0 text-[#1E3A8A] sm:block" aria-hidden="true" />
              </TabsTrigger>
            ))}
          </TabsList>

          {steps.map((step, index) => (
            <TabsContent
              key={step.title}
              value={`step-${index}`}
              className="lg:col-start-6 lg:col-span-7 lg:row-start-1"
            >
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="grid sm:grid-cols-2">
                  <div className="flex flex-col justify-center p-5 sm:p-7">
                    <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-sm font-bold tabular-nums text-[#1E3A8A]">
                      {String(index + 1).padStart(2, "0")}
                    </div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1E3A8A]">
                      {String(index + 1).padStart(2, "0")} / {String(steps.length).padStart(2, "0")}
                    </p>
                    <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                      {step.title}
                    </h3>
                    <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
                      {step.description}
                    </p>
                  </div>
                  <div className="min-h-52 bg-slate-200 sm:min-h-72">
                    <img
                      src="/images/equb-money.jpg"
                      alt={t("howItWorks.imageAlt")}
                      width={840}
                      height={630}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
                <p className="border-t border-slate-100 px-5 py-3 text-xs leading-relaxed text-slate-500 sm:px-7">
                  {t("howItWorks.caption")}
                </p>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  );
}

export default HowItWorksSection;
