import { Navbar } from "../components/Navbar";
import { PageHeaderBanner } from "../components/sections/PageHeaderBanner";
import PricingSection from "../components/sections/PricingSection";
import FooterSection from "../components/sections/FooterSection";
import { useI18n } from "../providers/I18nProvider";

export function PricingPage() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar variant="default" />
      <main className="flex-1 pt-16">
        <PageHeaderBanner
          eyebrow={t("pricing.pageEyebrow")}
          title={t("pricing.pageTitle")}
          description={t("pricing.pageSubtitle")}
        />
        <PricingSection detail />
      </main>
      <FooterSection />
    </div>
  );
}
