import { Navbar } from "../components/Navbar";
import { PageHeaderBanner } from "../components/sections/PageHeaderBanner";
import ContactSection from "../components/sections/ContactSection";
import FooterSection from "../components/sections/FooterSection";
import { useI18n } from "../providers/I18nProvider";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../components/ui/accordion";

export function SupportPage() {
  const { t } = useI18n();
  const faqs = t("support.faqs") || [];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar variant="default" />
      <main className="flex-1 pt-16">
        <PageHeaderBanner
          eyebrow={t("support.pageEyebrow")}
          title={t("support.pageTitle")}
          description={t("support.pageSubtitle")}
        />

        <section className="py-14 bg-[#F8FAFC] border-b border-slate-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Accordion type="single" collapsible defaultValue="faq-0" className="grid gap-3 md:grid-cols-2">
              {faqs.map((item, index) => (
                <AccordionItem
                  key={item.q}
                  value={`faq-${index}`}
                  className="rounded-2xl border border-slate-200 bg-white px-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md data-[state=open]:border-blue-200 sm:px-5"
                >
                  <AccordionTrigger className="min-h-16 py-4 text-left text-base font-semibold text-slate-900 hover:no-underline focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="pb-5 text-sm leading-6 text-slate-600">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        <ContactSection showCtaBanner={false} />
      </main>
      <FooterSection />
    </div>
  );
}
