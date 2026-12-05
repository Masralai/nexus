"use client";

import { Preloader } from "@/components/Preloader";
import { MotionProvider } from "@/components/MotionProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { Hero } from "@/components/Hero";
import { TerminalDemo } from "@/components/TerminalDemo";
import { PlatformCards } from "@/components/PlatformCards";
import { FeatureGrid } from "@/components/FeatureGrid";
import { OpenSourceFrieze } from "@/components/OpenSourceFrieze";
import { Faq } from "@/components/Faq";
import { SiteFooter } from "@/components/SiteFooter";
import { MeanderStrip } from "@/components/ornaments";

export default function Page() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Preloader />
      <MotionProvider />
      <SiteHeader />

      <main id="main">
        <Hero />
        <TerminalDemo />

        {/* scroll-scrubbed transition from deep-sea back into marble */}
        <div
          data-bg-scrub
          data-bg-from="#06143a"
          data-bg-to="#f4f1ea"
          aria-hidden="true"
          className="h-24 w-full bg-[#06143a] sm:h-32"
        />
        <div className="zone-light bg-[#f4f1ea]" style={{ color: "#0b2a6f" }}>
          <div className="container-x py-10">
            <MeanderStrip fade />
          </div>
        </div>

        <PlatformCards />
        <FeatureGrid />
        <OpenSourceFrieze />
        <Faq />
      </main>

      <SiteFooter />
    </>
  );
}
