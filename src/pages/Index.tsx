import { lazy, Suspense, useState } from "react";
import Navigation from "@/components/Navigation";
import Hero from "@/components/Hero";
import SizingPokerTeaser from "@/components/SizingPokerTeaser";
import TestimonialsSection from "@/components/TestimonialsSection";
import LighthouseSection from "@/components/LighthouseSection";
import AIIntegrationSection from "@/components/AIIntegrationSection";
import WhoBuildsThis from "@/components/WhoBuildsThis";
import FriendsSection from "@/components/FriendsSection";
import ClosingOffer from "@/components/ClosingOffer";
import BlogSection from "@/components/BlogSection";
import SimpleFooter from "@/components/SimpleFooter";
import SEO from "@/components/SEO";
import { chooseHomeVariant } from "@/lib/homeVariant";
import { HOME_SEO } from "@/lib/homeSeo";

// Home page B is another design of this page, for an A/B test. It loads only
// for a visitor who gets it, so page A stays as light as it was. Who gets
// which page: src/lib/homeVariant.ts.
const HomeB = lazy(() => import("@/features/home-b/HomeB"));

// Page A: the home page as it was before the test.
const HomeA = () => {
  return (
    <div className="min-h-screen bg-background">
      <SEO {...HOME_SEO} />
      <Navigation />
      <Hero />
      <LighthouseSection />
      <TestimonialsSection />
      <SizingPokerTeaser />
      <AIIntegrationSection />
      <WhoBuildsThis />
      <FriendsSection />
      <ClosingOffer />
      <BlogSection />
      <SimpleFooter />
    </div>
  );
};

const Index = () => {
  // Decided once for this visit to the page, before the first paint.
  const [variant] = useState(() => chooseHomeVariant().variant);

  if (variant === "b") {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#f4f2ea]" aria-hidden="true" />}>
        <HomeB />
      </Suspense>
    );
  }
  return <HomeA />;
};

export default Index;
