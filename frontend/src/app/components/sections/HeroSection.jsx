import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "../ui/button";
import { VisibleMoneyBackdrop } from "./PageHeaderBanner";
import { useI18n } from "../../providers/I18nProvider";

function HeroSection() {
  const { t } = useI18n();
  const highlights = [t("hero.g1"), t("hero.g2"), t("hero.g3")];

  return (
    <section className="relative overflow-hidden bg-[#0F172A] text-white pt-24 pb-16 lg:pt-32 lg:pb-24 border-b border-slate-800">
      <VisibleMoneyBackdrop
        opacityClass="opacity-45"
        scrimClass="bg-gradient-to-r from-[#0F172A]/88 via-[#0F172A]/72 to-[#0F172A]/50"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-400">
              {t("hero.eyebrow")}
            </p>

            <h1 className="text-3xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight leading-[1.1] text-white">
              {t("hero.titleBefore")}{" "}
              <span className="text-emerald-400">{t("hero.titleHighlight")}</span>.
            </h1>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              {t("hero.subtitle")}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link to="/signup">
                <Button
                  size="lg"
                  className="w-full sm:w-auto h-12 px-7 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold"
                >
                  {t("hero.primaryCta")}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link to="/how-it-works">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto h-12 px-7 border-white/30 bg-white/10 hover:bg-white/15 text-white"
                >
                  {t("hero.secondaryCta")}
                </Button>
              </Link>
            </div>

            <ul className="pt-5 border-t border-white/20 space-y-2.5 text-sm text-slate-200">
              {highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl ring-1 ring-white/25 shadow-2xl bg-slate-900">
              <img
                src="/images/equb-team.jpg"
                alt={t("hero.imageAlt")}
                width={960}
                height={720}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="w-full h-auto object-cover aspect-[4/3] block"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
