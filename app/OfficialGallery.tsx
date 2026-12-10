import { type Locale, languageTag, pick, localizedPath, siteUrl } from "./official-language";
import GalleryGrid from "./GalleryGrid";
import { SiteFooter, SiteHeader } from "./SiteChrome";
import { galleryItems } from "./site-data";
import { artworkPath } from "./artwork-data";

const galleryJsonLd = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "てい / WS studio AIアート・AIイラスト Gallery",
  description: "生成AIとの共作で制作したAIアート・AIイラスト作品のギャラリー。",
  about: ["てい", "WS studio", "AIアート", "AIイラスト", "生成AI作品"],
  creator: {
    "@type": "Person",
    name: "てい",
  },
  hasPart: galleryItems.map((item) => ({
    "@type": "ImageObject",
    contentUrl: `https://ws-studio-wheat.vercel.app${item.src}`,
    caption: item.alt,
    url: siteUrl + artworkPath(item.src),
    creator: { "@id": siteUrl + "/#tei" },
    creditText: "WS studio",
  })),
};

export default function OfficialGallery({ locale = "ja" }: { locale?: Locale }) {
  const t = (ja: string, en: string, zh: string) => pick(locale, ja, en, zh);
  return (
    <main className="archive-page gallery-archive" lang={languageTag(locale)}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({ ...galleryJsonLd, url: siteUrl + localizedPath(locale, "/gallery"), inLanguage: languageTag(locale), name: t("てい / WS studio AIアート・AIイラスト Gallery", "TEI / WS studio AI Art & Illustration Gallery", "TEI / WS studio AI艺术与插画作品集"), description: t("生成AIとの共作で制作したAIアート・AIイラスト作品のギャラリー。", "A gallery of AI art and illustrations created with generative AI.", "与生成式AI共同创作的AI艺术与插画作品集。") }).replace(/</g, "\\u003c"),
        }}
      />
      <SiteHeader locale={locale} gallery />
      <header className="archive-heading">
        <h1>{t("Gallery", "Gallery", "作品集")}</h1>
        <p style={{ maxWidth: 720, color: "#74878d", fontSize: 12, lineHeight: 1.8, marginTop: 16 }}>
          {t("生成AIとの共作で制作したAI画像・AIイラスト・AIアート作品を掲載しています。キャラクターや幻想的なビジュアルを中心としたWS studioの作品ギャラリーです。", "Explore AI images, illustrations and art created with generative AI. WS studio focuses on characters and imaginative visual worlds.", "欣赏与生成式AI共同创作的图像、插画及艺术作品。WS studio专注角色创作与幻想视觉世界。")}
        </p>
      </header>
      <section className="archive-content" aria-label={t("AI画像・AIイラスト・AIアート作品一覧", "AI art and illustration collection", "AI艺术与插画作品列表")}>
        <GalleryGrid items={galleryItems} randomize locale={locale} />
      </section>
      <SiteFooter locale={locale} />
    </main>
  );
}
