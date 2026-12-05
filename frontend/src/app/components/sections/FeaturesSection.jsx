import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, RefreshCw, Smartphone, Lock, LineChart, SlidersHorizontal } from "lucide-react";
import { useI18n } from "../../providers/I18nProvider";

const FEATURE_ICONS = [ShieldCheck, RefreshCw, Smartphone, Lock, LineChart, SlidersHorizontal];

function FeaturesSection() {
  const { t } = useI18n();
  const items = t("features.items") || [];

  return (
    <section id="features" className="py-16 lg:py-24 bg-white border-b border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1E3A8A] mb-2">
              {t("features.eyebrow")}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              {t("features.title")}
            </h2>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              {t("features.subtitle")}
            </p>
            <div className="mt-6">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E3A8A] hover:underline"
              >
                {t("features.cta")}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-8 grid sm:grid-cols-2 gap-x-10 gap-y-8">
            {items.map((feature, index) => {
              const Icon = FEATURE_ICONS[index] || ShieldCheck;
              return (
                <div key={feature.title} className="pt-6 border-t border-slate-200">
                  <div className="flex items-center gap-3 mb-2.5">
                    <Icon className="w-5 h-5 text-[#1E3A8A] shrink-0" />
                    <h3 className="text-base font-semibold text-slate-900">{feature.title}</h3>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed pl-8">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export default FeaturesSection;
