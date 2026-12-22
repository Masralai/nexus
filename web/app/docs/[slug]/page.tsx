import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsArticle } from "@/components/Docs";
import { DOC_PAGES, getDocPage } from "@/lib/docs";

export const dynamicParams = false;

export function generateStaticParams() {
  return DOC_PAGES.map((pg) => ({ slug: pg.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = getDocPage(slug);
  if (!page) return {};
  return {
    title: `${page.title} — Nexus Docs`,
    description: page.lede,
  };
}

export default async function DocPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getDocPage(slug);
  if (!page) notFound();
  return <DocsArticle page={page} />;
}
