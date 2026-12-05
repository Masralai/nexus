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

        {/* scroll-scrubbed transition from deep tyrian back into ivory */}
        <div
          data-bg-scrub
          data-bg-from="#2b1230"
          data-bg-to="#f4ede0"
          aria-hidden="true"
          className="h-24 w-full bg-[#2b1230] sm:h-32"
        />
        <div className="zone-light bg-[#f4ede0]" style={{ color: "#2b1230" }}>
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
