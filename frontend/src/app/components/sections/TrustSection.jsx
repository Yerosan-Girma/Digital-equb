import { Eye, ShieldCheck, UserCheck, Users } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../ui/accordion";
import { useI18n } from "../../providers/I18nProvider";

const TRUST_ICONS = [Eye, Users, ShieldCheck, UserCheck];

export function TrustSection() {
  const { t } = useI18n();
  const translatedItems = t("trust.items");
  const items = Array.isArray(translatedItems) ? translatedItems : [];

  return (
    <section className="border-b border-slate-200/70 bg-white py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-9 max-w-2xl sm:mb-12">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#1E3A8A]">
            {t("trust.eyebrow")}
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {t("trust.title")}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600 sm:text-lg">
            {t("trust.subtitle")}
          </p>
        </div>

        <Accordion
          type="single"
          collapsible
          defaultValue="trust-0"
          className="grid gap-3 sm:grid-cols-2 sm:gap-4"
        >
          {items.map((item, index) => {
            const Icon = TRUST_ICONS[index % TRUST_ICONS.length];
            return (
              <AccordionItem
                key={index}
                value={`trust-${index}`}
                className="rounded-2xl border border-slate-200 bg-white px-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md data-[state=open]:border-blue-200 data-[state=open]:bg-blue-50/50 sm:px-5"
              >
                <AccordionTrigger className="min-h-[5.25rem] py-4 hover:no-underline focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2">
                  <span className="flex min-w-0 items-center gap-3 text-left">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1E3A8A]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-base font-semibold leading-snug text-slate-900">{item.title}</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-5 pl-[3.25rem] pr-2 text-sm leading-6 text-slate-600">
                  {item.description}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </div>
    </section>
  );
}

export default TrustSection;
