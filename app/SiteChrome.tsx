"use client";

import Link from "next/link";
import { useEffect } from "react";
import { type Locale, languageTag, localizedPath, pick } from "./official-language";
import { navigation } from "./site-data";

export function Logo({ hero = false }: { hero?: boolean }) {
  return (
    <span className={hero ? "logo logo--hero" : "logo"} role="img" aria-label="WS studio">
      <span className="logo-mark" aria-hidden="true">
        <span>W</span>
        <span>S</span>
      </span>
      <span aria-hidden="true">studio</span>
    </span>
  );
}

export function SectionTitle({ title }: { title: string }) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
    </div>
  );
}

export function SiteHeader({ locale = "ja", gallery = false }: { locale?: Locale; gallery?: boolean }) {
  useEffect(() => { document.documentElement.lang = languageTag(locale); }, [locale]);
  const path = gallery ? "/gallery" : "/";
  const home = localizedPath(locale);
  const chineseNav: Record<string, string> = {"TOP":"首页","GALLERY":"作品集","IP":"角色IP","SHOP":"商店","PROFILE":"简介","NEWS":"动态","WORKS":"合作作品","JOURNAL":"日志","LINK":"链接","CONTACT":"联系"};
  const t = (ja: string, en: string, zh: string) => pick(locale, ja, en, zh);
  return (
    <header className="site-header">
      <nav className="nav-shell" aria-label="Main navigation">
        <Link className="brand-link" href={`${home}#top`} aria-label="WS studio home">
          <Logo />
        </Link>
        <div className="nav-links">
          {navigation.map(([label, href]) => (
            <Link href={`${home}${href.slice(1)}`} key={href}>{locale === "zh" ? chineseNav[label] ?? label : label}</Link>
          ))}
        </div>
        <details className="mobile-menu">
          <summary>{t("メニュー", "Menu", "菜单")}</summary>
          <div className="mobile-menu-links" onClick={(event) => { if ((event.target as HTMLElement).closest("a")) event.currentTarget.closest("details")?.removeAttribute("open"); }}>{navigation.map(([label, href]) => <Link href={`${home}${href.slice(1)}`} key={href}>{locale === "zh" ? chineseNav[label] ?? label : label}</Link>)}</div>
        </details>
        <div className="official-language-switch" role="group" aria-label="Language">
          {(["ja", "en", "zh"] as const).map((lang) => <Link key={lang} href={localizedPath(lang, path)} hrefLang={languageTag(lang)} lang={languageTag(lang)} aria-current={lang === locale ? "page" : undefined}>{lang === "ja" ? "JP" : lang === "en" ? "EN" : "中文"}</Link>)}
        </div>
      </nav>
    </header>
  );
}

export function SiteFooter({ locale = "ja" }: { locale?: Locale }) {
  const home = localizedPath(locale);
  return (
    <footer>
      <Link className="brand-link" href={`${home}#top`} aria-label="WS studio home"><Logo /></Link>
      <p>© 2026 WS studio</p>
      <Link href={`${home}#top`}>{pick(locale, "Back to top ↑", "Back to top ↑", "返回顶部 ↑")}</Link>
    </footer>
  );
}
