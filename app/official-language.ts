import type { Metadata } from "next";

export type Locale = "ja" | "en" | "zh";
export const siteUrl = "https://ws-studio-wheat.vercel.app";
export const languageTag = (locale: Locale) => locale === "zh" ? "zh-Hans" : locale;
export const localizedPath = (locale: Locale, path = "/") => locale === "ja" ? path : "/" + locale + (path === "/" ? "" : path);
export const languageAlternates = (path = "/") => ({
  ja: localizedPath("ja", path), en: localizedPath("en", path),
  "zh-Hans": localizedPath("zh", path), "x-default": localizedPath("ja", path),
});
export const pick = (locale: Locale, ja: string, en: string, zh: string) => locale === "en" ? en : locale === "zh" ? zh : ja;
export function officialMetadata(locale: Locale, gallery = false): Metadata {
  const path = gallery ? "/gallery" : "/";
  const title = gallery
    ? pick(locale, "AIアート・AIイラスト Gallery", "AI Art & Illustration Gallery", "AI艺术与插画作品集")
    : pick(locale, "てい / WS studio | AI Art, Film & Characters", "TEI / WS studio | AI Art, Film & Characters", "TEI / WS studio | AI艺术、影像与角色创作");
  const description = gallery
    ? pick(locale, "生成AIとの共作によるAIアート・AIイラスト作品を公開しています。", "Explore AI illustrations, fantasy artwork and character art by TEI at WS studio.", "欣赏TEI在WS studio创作的AI插画、幻想艺术与角色作品。")
    : pick(locale, "てい / WS studioの公式サイト。生成AIとの共作によるAIアート・AIイラスト、映像、キャラクター作品を制作・発表。作品ギャラリー、活動情報、制作・コラボレーションのお問い合わせを掲載しています。", "Official website of TEI / WS studio, a Japanese creative studio producing AI art, illustrations, films and characters. Explore artwork and contact us for collaborations.", "TEI / WS studio官方网站。来自日本的创意工作室，与生成式AI共同创作插画、影像和角色作品。浏览作品、动态及合作联系方式。");
  return {
    title: gallery ? title : { absolute: title }, description,
    alternates: { canonical: localizedPath(locale, path), languages: languageAlternates(path) },
    openGraph: { type: "website", title, description, url: localizedPath(locale, path), siteName: "WS studio", locale: locale === "ja" ? "ja_JP" : locale === "en" ? "en_US" : "zh_CN", images: [gallery ? "/gallery/gallery-13.webp" : "/works/angel-green.jpg"] },
    twitter: { card: "summary_large_image", title, description, images: [gallery ? "/gallery/gallery-13.webp" : "/works/angel-green.jpg"] },
  };
}
