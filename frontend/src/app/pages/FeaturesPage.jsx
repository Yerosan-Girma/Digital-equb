import { Navbar } from "../components/Navbar";
import { PageHeaderBanner } from "../components/sections/PageHeaderBanner";
import FeaturesSection from "../components/sections/FeaturesSection";
import TrustSection from "../components/sections/TrustSection";
import FooterSection from "../components/sections/FooterSection";
import { useI18n } from "../providers/I18nProvider";

export function FeaturesPage() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar variant="default" />
      <main className="flex-1 pt-16">
        <PageHeaderBanner
          eyebrow={t("features.pageEyebrow")}
          title={t("features.pageTitle")}
          description={t("features.pageSubtitle")}
        />
        <FeaturesSection />
        <TrustSection />
      </main>
      <FooterSection />
    </div>
  );
}
