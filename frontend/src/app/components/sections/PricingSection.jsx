import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CircleDollarSign,
  ClipboardCheck,
  Calculator,
  Users,
} from "lucide-react";
import { useI18n } from "../../providers/I18nProvider";
import { formatBirr } from "../../lib/format";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

function PricingSection({ detail = false }) {
  const { t } = useI18n();
  const [contribution, setContribution] = useState("");
  const [members, setMembers] = useState("");

  const contributionAmount = Number(contribution);
  const memberCount = Number(members);
  const canEstimate =
    contribution.trim() !== "" &&
    members.trim() !== "" &&
    Number.isFinite(contributionAmount) &&
    contributionAmount > 0 &&
    Number.isInteger(memberCount) &&
    memberCount >= 2 &&
    Number.isFinite(contributionAmount * memberCount);

  if (detail) {
    const checklist = [
      { icon: CircleDollarSign, title: t("pricing.guideAmountTitle"), body: t("pricing.guideAmountBody") },
      { icon: CalendarDays, title: t("pricing.guideScheduleTitle"), body: t("pricing.guideScheduleBody") },
      { icon: ClipboardCheck, title: t("pricing.guideWinnerTitle"), body: t("pricing.guideWinnerBody") },
    ];

    return (
      <section id="pricing" className="border-b border-slate-200/70 bg-slate-50 py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 lg:col-span-7">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1E3A8A]">
                  <Calculator className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1E3A8A]">
                    {t("pricing.estimatorEyebrow")}
                  </p>
                  <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                    {t("pricing.estimatorTitle")}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {t("pricing.estimatorBody")}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="pricing-contribution">{t("pricing.contributionLabel")}</Label>
                  <div className="relative">
                    <Input
                      id="pricing-contribution"
                      type="number"
                      min="0.01"
                      step="any"
                      inputMode="decimal"
                      value={contribution}
                      onChange={(event) => setContribution(event.target.value)}
                      placeholder={t("pricing.contributionPlaceholder")}
                      className="h-11 pr-14 tabular-nums"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-slate-500">
                      ETB
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="pricing-members">{t("pricing.membersLabel")}</Label>
                  <Input
                    id="pricing-members"
                    type="number"
                    min="2"
                    step="1"
                    inputMode="numeric"
                    value={members}
                    onChange={(event) => setMembers(event.target.value)}
                    placeholder={t("pricing.membersPlaceholder")}
                    className="h-11 tabular-nums"
                  />
                </div>
              </div>

              <div
                aria-live="polite"
                className="mt-5 rounded-xl border border-blue-100 bg-blue-50/70 p-4 sm:p-5"
              >
                {canEstimate ? (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{t("pricing.estimatedPoolLabel")}</p>
                      <p className="mt-1 text-xs leading-5 text-slate-600">
                        {t("pricing.estimateFormula", {
                          amount: formatBirr(contributionAmount),
                          members: memberCount,
                        })}
                      </p>
                    </div>
                    <output className="text-2xl font-bold tracking-tight text-[#1E3A8A] tabular-nums sm:text-3xl">
                      {formatBirr(contributionAmount * memberCount)}
                    </output>
                  </div>
                ) : (
                  <p className="text-sm leading-6 text-slate-600">{t("pricing.enterValuesHint")}</p>
                )}
              </div>
              <p className="mt-3 text-xs leading-5 text-slate-500">{t("pricing.estimateNote")}</p>
            </article>

            <aside className="space-y-4 lg:col-span-5">
              <article className="rounded-2xl bg-[#0F172A] p-5 text-white shadow-sm sm:p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-emerald-300">
                  <CircleDollarSign className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-lg font-semibold">{t("pricing.platformFeeTitle")}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-300">{t("pricing.platformFeeBody")}</p>
                <Link
                  to="/contact"
                  className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg font-semibold text-emerald-300 transition-colors hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F172A]"
                >
                  {t("pricing.contactCta")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                    <Users className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 className="text-base font-semibold text-slate-900">{t("pricing.groupContributionTitle")}</h2>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600">{t("pricing.groupContributionBody")}</p>
              </article>
            </aside>
          </div>

          <div className="mt-12 sm:mt-16">
            <div className="mb-6 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1E3A8A]">
                {t("pricing.guideEyebrow")}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {t("pricing.guideTitle")}
              </h2>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {checklist.map(({ icon: Icon, title, body }, index) => (
                <article key={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1E3A8A]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-slate-400">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <Users className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="font-semibold text-slate-900">{t("pricing.joinTitle")}</p>
                <p className="mt-1 text-sm leading-6 text-slate-600">{t("pricing.joinBody")}</p>
              </div>
            </div>
            <Link to="/signup" className="shrink-0">
              <Button className="h-11 w-full bg-[#1E3A8A] px-5 text-white hover:bg-[#1E3A8A]/90 sm:w-auto">
                {t("pricing.joinCta")}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="pricing" className="border-b border-slate-200/70 bg-white py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-9 max-w-2xl sm:mb-12">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#1E3A8A]">
            {t("pricing.eyebrow")}
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{t("pricing.title")}</h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600 sm:text-lg">{t("pricing.subtitle")}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <article className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
            <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1E3A8A]">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900">{t("pricing.groupContributionTitle")}</h3>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">{t("pricing.groupContributionBody")}</p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CircleDollarSign className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900">{t("pricing.platformFeeTitle")}</h3>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">{t("pricing.platformFeeBody")}</p>
            <Link
              to="/contact"
              className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-md font-semibold text-[#1E3A8A] transition-colors hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
            >
              {t("pricing.contactCta")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </article>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-6 text-slate-600">{t("pricing.summaryNote")}</p>
          <Link
            to="/pricing"
            className="inline-flex min-h-10 items-center gap-2 font-semibold text-[#1E3A8A] hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
          >
            {t("pricing.detailsCta")}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default PricingSection;
