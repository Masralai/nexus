import type { Metadata } from "next";
import { DocsOverview } from "@/components/Docs";

export const metadata: Metadata = {
  title: "Docs — Nexus",
  description:
    "The Nexus manual: install, quickstart, shell, sessions, providers, models, tools, safety, configuration, server, SDK, CLI reference, and troubleshooting.",
};

export default function DocsPage() {
  return <DocsOverview />;
}
