import type { MetadataRoute } from "next";
import { galleryItems } from "./site-data";
import { artworkItems, artworkPath } from "./artwork-data";
import { type Locale, siteUrl, localizedPath, languageAlternates } from "./official-language";

export default function sitemap(): MetadataRoute.Sitemap {
  const locales: Locale[] = ["ja", "en", "zh"];
  const pages = locales.flatMap((locale) => ["/", "/gallery"].map((path) => ({
    url: siteUrl + localizedPath(locale, path),
    alternates: { languages: Object.fromEntries(Object.entries(languageAlternates(path)).map(([lang, url]) => [lang, siteUrl + url])) },
    images: path === "/gallery" ? galleryItems.map((item) => siteUrl + item.src) : [siteUrl + "/works/angel-green.jpg"],
  })));
  return [...pages, ...artworkItems.map((item) => ({ url: siteUrl + artworkPath(item.src), images: [siteUrl + item.src] }))];
}
