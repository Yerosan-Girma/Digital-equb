import { useI18n } from "../../providers/I18nProvider";

function HowItWorksSection() {
  const { t } = useI18n();
  const steps = t("howItWorks.steps") || [];

  return (
    <section id="how-it-works" className="py-16 lg:py-24 bg-[#F8FAFC] border-b border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1E3A8A] mb-2">
            {t("howItWorks.eyebrow")}
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            {t("howItWorks.title")}
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-600">{t("howItWorks.subtitle")}</p>
        </div>

        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 divide-y divide-slate-200 border-t border-b border-slate-200">
            {steps.map((step, index) => (
              <div key={step.title} className="py-6 flex gap-5 items-start">
                <span className="text-sm font-bold text-[#1E3A8A] tabular-nums tracking-wider pt-0.5 shrink-0">
                  0{index + 1}
                </span>
                <div>
                  <h3 className="text-base font-semibold text-slate-900 mb-1.5">{step.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-6 space-y-3">
            <div className="overflow-hidden rounded-2xl ring-1 ring-slate-200 bg-white">
              <img
                src="/images/equb-money.jpg"
                alt={t("howItWorks.imageAlt")}
                width={840}
                height={630}
                loading="lazy"
                decoding="async"
                className="w-full h-auto object-cover aspect-[4/3] block"
              />
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{t("howItWorks.caption")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HowItWorksSection;
