import { galleryItems } from "./site-data";
export const artworkSlug = (src: string) => src.split("/").pop()!.replace(/\.[^.]+$/, "");
export const artworkPath = (src: string) => "/artwork/" + artworkSlug(src);
export const artworkItems = galleryItems.map((item) => ({ ...item, slug: artworkSlug(item.src) }));
