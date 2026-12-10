"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { trackEvent } from "./analytics-client";
import { type Locale, pick } from "./official-language";


type GalleryItem = { src: string; alt: string };

function shuffleItems<T>(items: readonly T[]) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }
  return shuffled;
}

export default function GalleryGrid({ items, randomize = false, limit, locale = "ja" }: { items: readonly GalleryItem[]; randomize?: boolean; limit?: number; locale?: Locale }) {
  const t = (ja: string, en: string, zh: string) => pick(locale, ja, en, zh);
  const [visibleItems, setVisibleItems] = useState(() => items.slice(0, limit));
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const activeItem = useMemo(() => (activeIndex === null ? null : visibleItems[activeIndex] ?? null), [activeIndex, visibleItems]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const nextItems = randomize ? shuffleItems(items) : [...items];
      setVisibleItems(nextItems.slice(0, limit));
      setActiveIndex(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [items, limit, randomize]);

  useEffect(() => {
    if (activeIndex === null) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setActiveIndex(null);
      if (event.key === "ArrowRight") setActiveIndex((current) => current === null ? null : (current + 1) % visibleItems.length);
      if (event.key === "ArrowLeft") setActiveIndex((current) => current === null ? null : (current - 1 + visibleItems.length) % visibleItems.length);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeIndex, visibleItems.length]);

  function openArtwork(index: number) {
    setActiveIndex(index);
    trackEvent("gallery_open", visibleItems[index]?.src);
  }
  function showPrevious() { setActiveIndex((current) => current === null ? null : (current - 1 + visibleItems.length) % visibleItems.length); }
  function showNext() { setActiveIndex((current) => current === null ? null : (current + 1) % visibleItems.length); }
  function showRandom() {
    if (visibleItems.length === 0) return;
    if (visibleItems.length === 1) return openArtwork(0);
    setActiveIndex((current) => {
      let next = Math.floor(Math.random() * visibleItems.length);
      while (next === current) next = Math.floor(Math.random() * visibleItems.length);
      trackEvent("gallery_open", visibleItems[next]?.src);
      return next;
    });
  }

  return (
    <>
      <div className="gallery-grid">
        {visibleItems.map((item, index) => (
          <figure className="gallery-card" key={item.src}>
            <a className="gallery-card-button" href={`/artwork/${item.src.split("/").pop()!.replace(/\.[^.]+$/, "")}`} onClick={(event) => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); openArtwork(index); } }} aria-label={`${t("Open artwork", "Open artwork", "查看作品")}: ${item.alt}`}>
              <Image src={item.src} alt={item.alt} fill sizes="(max-width: 640px) 33vw, (max-width: 1420px) 31vw, 416px" />
            </a>
          </figure>
        ))}
      </div>
      {visibleItems.length > 0 && <div className="gallery-discovery"><button type="button" onClick={showRandom}>{t("RANDOM WORK ↗", "RANDOM WORK ↗", "随机作品 ↗")}</button></div>}
      {activeItem && activeIndex !== null && (
        <div className="gallery-lightbox" role="dialog" aria-modal="true" aria-label="Artwork viewer">
          <button className="gallery-lightbox-backdrop" type="button" onClick={() => setActiveIndex(null)} aria-label="Close artwork viewer" />
          <div className="gallery-lightbox-panel">
            <button className="gallery-lightbox-close" type="button" onClick={() => setActiveIndex(null)} aria-label="Close">×</button>
            <div className="gallery-lightbox-image"><Image src={activeItem.src} alt={activeItem.alt} fill priority sizes="(max-width: 1040px) 90vw, 1010px" /></div>
            <div className="gallery-lightbox-controls">
              <button type="button" onClick={showPrevious}>{t("← PREV", "← PREV", "← 上一张")}</button>
              <button type="button" onClick={showRandom}>{t("RANDOM", "RANDOM", "随机")}</button>
              <button type="button" onClick={showNext}>{t("NEXT →", "NEXT →", "下一张 →")}</button>
            </div>
            <a className="gallery-artwork-permalink" href={`/artwork/${activeItem.src.split("/").pop()!.replace(/\.[^.]+$/, "")}`}>{t("作品ページ ↗", "Artwork page ↗", "作品页面 ↗")}</a>
          </div>
        </div>
      )}
    </>
  );
}
