import { Navbar } from "../components/Navbar";
import HeroSection from "../components/sections/HeroSection";
import FeaturesSection from "../components/sections/FeaturesSection";
import HowItWorksSection from "../components/sections/HowItWorksSection";
import TrustSection from "../components/sections/TrustSection";
import PricingSection from "../components/sections/PricingSection";
import ContactSection from "../components/sections/ContactSection";
import FooterSection from "../components/sections/FooterSection";

export function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar variant="transparent" />
      <main className="flex-1">
        <HeroSection />
        <FeaturesSection />
        <HowItWorksSection />
        <TrustSection />
        <PricingSection />
        <ContactSection />
      </main>
      <FooterSection />
    </div>
  );
}
