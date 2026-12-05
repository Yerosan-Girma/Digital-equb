import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { Button } from "../ui/button";
import { useI18n } from "../../providers/I18nProvider";

function PricingSection() {
  const { t } = useI18n();
  const rawPlans = t("pricing.plans") || [];
  const planConfigs = [
    { ctaTo: "/signup", highlighted: false },
    { ctaTo: "/signup", highlighted: true },
    { ctaTo: "/contact", highlighted: false },
  ];

  return (
    <section id="pricing" className="py-16 lg:py-24 bg-[#F8FAFC] border-b border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1E3A8A] mb-2">
            {t("pricing.eyebrow")}
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            {t("pricing.title")}
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-600">{t("pricing.subtitle")}</p>
        </div>

        <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 border border-slate-200 rounded-2xl overflow-hidden bg-white">
          {rawPlans.map((plan, idx) => {
            const cfg = planConfigs[idx] || planConfigs[0];
            return (
              <div
                key={plan.name}
                className={`flex flex-col justify-between p-6 sm:p-8 ${
                  cfg.highlighted ? "bg-[#0F172A] text-white" : "bg-white text-slate-900"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <h3 className={`text-lg font-semibold ${cfg.highlighted ? "text-white" : "text-slate-900"}`}>
                      {plan.name}
                    </h3>
                    {plan.badge && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-300 shrink-0">
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-1.5 mb-3">
                    <span className={`text-3xl font-bold tracking-tight tabular-nums ${cfg.highlighted ? "text-white" : "text-slate-900"}`}>
                      {plan.price}
                    </span>
                    {plan.period && (
                      <span className={`text-sm ${cfg.highlighted ? "text-slate-300" : "text-slate-600"}`}>
                        {plan.period}
                      </span>
                    )}
                  </div>

                  <p className={`text-sm mb-6 leading-relaxed ${cfg.highlighted ? "text-slate-300" : "text-slate-600"}`}>
                    {plan.description}
                  </p>

                  <ul className="space-y-3 mb-8 pt-6 border-t border-current/10">
                    {(plan.features || []).map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5 text-sm">
                        <Check
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            cfg.highlighted ? "text-emerald-400" : "text-emerald-600"
                          }`}
                        />
                        <span className={cfg.highlighted ? "text-slate-200" : "text-slate-700"}>
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link to={cfg.ctaTo} className="block">
                  <Button
                    className={`w-full h-11 font-medium ${
                      cfg.highlighted
                        ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold"
                        : "bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white"
                    }`}
                  >
                    {plan.ctaLabel}
                  </Button>
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default PricingSection;
