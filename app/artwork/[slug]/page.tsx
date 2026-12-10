import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "../../SiteChrome";
import { artworkItems, artworkPath } from "../../artwork-data";
import { siteUrl } from "../../official-language";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return artworkItems.map(({ slug }) => ({ slug })); }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = artworkItems.find((entry) => entry.slug === slug);
  if (!item) return {};
  const title = item.alt + " | AIイラスト";
  return {
    title,
    description: item.alt + "。てい / WS studioのAIイラスト作品。",
    alternates: { canonical: artworkPath(item.src) },
    openGraph: { type: "website", title, description: item.alt, url: artworkPath(item.src), images: [{ url: item.src, alt: item.alt }] },
    twitter: { card: "summary_large_image", title, description: item.alt, images: [item.src] },
  };
}

export default async function ArtworkPage({ params }: Props) {
  const { slug } = await params;
  const index = artworkItems.findIndex((entry) => entry.slug === slug);
  if (index < 0) notFound();
  const item = artworkItems[index];
  const related = [artworkItems[(index + 1) % artworkItems.length], artworkItems[(index + 2) % artworkItems.length], artworkItems[(index + 3) % artworkItems.length]];
  const url = siteUrl + artworkPath(item.src);
  const jsonLd = { "@context": "https://schema.org", "@graph": [
    { "@type": "ImageObject", name: item.alt, description: item.alt, contentUrl: siteUrl + item.src, url, creator: { "@id": siteUrl + "/#tei" }, creditText: "WS studio" },
    { "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "WS studio", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Gallery", item: siteUrl + "/gallery" },
      { "@type": "ListItem", position: 3, name: item.alt, item: url },
    ] },
  ] };
  return (
    <main className="archive-page gallery-archive" lang="ja">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteHeader gallery />
      <section className="artwork-detail">
        <Link href="/gallery" className="section-link">← GALLERY</Link>
        <figure style={{ margin: 0 }}>
          <div className="artwork-detail-image"><Image src={item.src} alt={item.alt} fill unoptimized priority sizes="(max-width: 640px) 100vw, 780px" /></div>
          <figcaption><h1>{item.alt}</h1><p>AI Illustration / てい・WS studio</p></figcaption>
        </figure>
        <div className="artwork-related"><h2>Related works</h2><div className="gallery-grid">{related.map((work) => <Link className="gallery-card" key={work.slug} href={artworkPath(work.src)} prefetch={false}><Image src={work.src} alt={work.alt} fill unoptimized sizes="33vw" /></Link>)}</div></div>
        <Link href="/gallery" className="section-link">ALL WORKS →</Link>
      </section>
      <SiteFooter />
    </main>
  );
}
