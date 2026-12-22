import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DocsShell } from "@/components/DocsShell";

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />
      <DocsShell>{children}</DocsShell>
      <SiteFooter />
    </>
  );
}
