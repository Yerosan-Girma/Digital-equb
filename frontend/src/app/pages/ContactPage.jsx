import { Navbar } from "../components/Navbar";
import { PageHeaderBanner } from "../components/sections/PageHeaderBanner";
import ContactSection from "../components/sections/ContactSection";
import FooterSection from "../components/sections/FooterSection";
import { useI18n } from "../providers/I18nProvider";

export function ContactPage() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar variant="default" />
      <main className="flex-1 pt-16">
        <PageHeaderBanner
          eyebrow={t("contact.pageEyebrow")}
          title={t("contact.pageTitle")}
          description={t("contact.pageSubtitle")}
        />
        <ContactSection showCtaBanner={false} />
      </main>
      <FooterSection />
    </div>
  );
}
