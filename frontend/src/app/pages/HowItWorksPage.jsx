import { Navbar } from "../components/Navbar";
import { PageHeaderBanner } from "../components/sections/PageHeaderBanner";
import HowItWorksSection from "../components/sections/HowItWorksSection";
import TrustSection from "../components/sections/TrustSection";
import FooterSection from "../components/sections/FooterSection";
import { useI18n } from "../providers/I18nProvider";

export function HowItWorksPage() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar variant="default" />
      <main className="flex-1 pt-16">
        <PageHeaderBanner
          eyebrow={t("howItWorks.pageEyebrow")}
          title={t("howItWorks.pageTitle")}
          description={t("howItWorks.pageSubtitle")}
        />
        <HowItWorksSection />
        <TrustSection />
      </main>
      <FooterSection />
    </div>
  );
}
