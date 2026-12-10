import Image from "next/image";
import Link from "next/link";
import ContactForm from "./ContactForm";
import AnalyticsPreference from "./AnalyticsPreference";
import GalleryGrid from "./GalleryGrid";
import QuickSocialLinks from "./QuickSocialLinks";
import ShopGrid, { type ShopProduct } from "./ShopGrid";
import { Logo, SectionTitle, SiteFooter, SiteHeader } from "./SiteChrome";
import { galleryItems } from "./site-data";
import { type Locale, languageTag, localizedPath, pick } from "./official-language";

type NoteArticle = { title: string; description: string; url: string };
const baseShopUrl = "https://wsstudiotei.base.shop/";

function decodeXml(value: string) {
  const named: Record<string, string> = { amp: "&", apos: "'", gt: ">", lt: "<", quot: '"', nbsp: " " };
  return value.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
    if (entity.startsWith("#x")) return String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
    if (entity.startsWith("#")) return String.fromCodePoint(Number.parseInt(entity.slice(1), 10));
    return named[entity.toLowerCase()] ?? match;
  });
}
function rssTag(xml: string, tag: string) {
  const match = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return match?.[1]?.replace(/^<!\[CDATA\[|\]\]>$/g, "").trim() ?? "";
}
function stripHtml(value: string) { return decodeXml(value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")).trim(); }

async function getBaseProducts(): Promise<ShopProduct[]> {
  try {
    const response = await fetch(baseShopUrl, { headers: { Accept: "text/html,application/xhtml+xml", "User-Agent": "WS-studio-site/1.0" }, next: { revalidate: 600 }, signal: AbortSignal.timeout(10000) });
    if (!response.ok) return [];
    const html = await response.text();
    const cards = html.match(/<article\s+class=["']product-card["'][^>]*>[\s\S]*?<\/article>/gi) ?? [];
    return cards.flatMap((card) => {
      const url = decodeXml(card.match(/<a[^>]+href=["']([^"']*\/items\/\d+)["']/i)?.[1] ?? "");
      const image = decodeXml(card.match(/<img[\s\S]*?src=["']([^"']+)["']/i)?.[1] ?? "");
      const title = stripHtml(card.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i)?.[1] ?? "");
      const price = stripHtml(card.match(/<p\s+class=["']price["'][^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "");
      try { const productUrl = new URL(url); const imageUrl = new URL(image); if (productUrl.hostname !== "wsstudiotei.base.shop" || imageUrl.hostname !== "baseec-img-mng.akamaized.net" || !title) return []; } catch { return []; }
      return [{ title, price, image, url }];
    });
  } catch { return []; }
}

async function getLatestNoteArticles(): Promise<NoteArticle[]> {
  try {
    const response = await fetch("https://note.com/teiteiteite1/rss/", { next: { revalidate: 600 }, signal: AbortSignal.timeout(10000) });
    if (!response.ok) return [];
    const xml = await response.text();
    const items = xml.match(/<item>[\s\S]*?<\/item>/gi) ?? [];
    return items.flatMap((item) => {
      const title = decodeXml(rssTag(item, "title")); const url = decodeXml(rssTag(item, "link"));
      const description = decodeXml(rssTag(item, "description").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")).replace(/続きをみる\s*$/u, "").trim();
      return title && url ? [{ title, description, url }] : [];
    });
  } catch { return []; }
}


type ShafuShort = { id: string; title: string; url: string; published: string };
async function getLatestShafuShorts(): Promise<ShafuShort[]> {
  try {
    const response = await fetch("https://www.youtube.com/feeds/videos.xml?channel_id=UCJwtI6Mbdci-tc6FXH1PvEA", { next: { revalidate: 86400 }, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`YouTube feed: ${response.status}`);
    const xml = await response.text();
    return (xml.match(/<entry>[\s\S]*?<\/entry>/gi) ?? []).flatMap((entry) => {
      const id = rssTag(entry, "yt:videoId");
      const title = decodeXml(rssTag(entry, "title"));
      const published = rssTag(entry, "published");
      const href = decodeXml(entry.match(/<link\b(?=[^>]*\brel=["']alternate["'])[^>]*\bhref=["']([^"']+)["']/i)?.[1] ?? "");
      try {
        const url = new URL(href);
        if (!/^[a-zA-Z0-9_-]{11}$/.test(id) || !title || !Number.isFinite(Date.parse(published))) return [];
        if (url.hostname !== "www.youtube.com" || url.pathname !== `/shorts/${id}`) return [];
        return [{ id, title, published, url: url.href }];
      } catch { return []; }
    }).sort((a, b) => Date.parse(b.published) - Date.parse(a.published)).slice(0, 3);
  } catch (error) {
    console.error("Could not load Shafu YouTube Shorts", error);
    return [];
  }
}

export default async function OfficialHome({ locale = "ja" }: { locale?: Locale }) {
  const t = (ja: string, en: string, zh: string) => pick(locale, ja, en, zh);
  const [latestArticles, baseProducts, shafuShorts] = await Promise.all([getLatestNoteArticles(), getBaseProducts(), getLatestShafuShorts()]);
  const audioTerms = /音楽|楽曲|music/i;
  const noteArticles = latestArticles.filter(({ title }) => !audioTerms.test(title)).slice(0, 3);
  const shopProducts = baseProducts.filter(({ title }) => !audioTerms.test(title));
  return (
    <main lang={languageTag(locale)}>
      <SiteHeader locale={locale} />
      <section className="hero" id="top" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">AI IMAGE / AI ART / GENERATIVE AI / JAPAN</p>
          <div className="hero-title-row">
            <h1 id="hero-title"><Logo hero /></h1>
            <div className="hero-statement"><p>{t("生成AIと共に制作しています。", "Creating with generative AI.", "与生成式AI共同创作。")}<br /><span style={{ display: "inline-block", whiteSpace: locale === "ja" ? "nowrap" : "normal" }}>{t("イラスト・映像・キャラクター", "Illustration, film and characters", "插画、影像与角色")}</span></p><p>{t("制作・コラボのご相談は、", "For commissions and collaborations, use ", "如需委托创作或合作，请通过")}<wbr /><a href="#contact">{t("お問い合わせフォーム", "the contact form", "联系表单")}</a>{t("かXのDMへ。", " or send a DM on X.", "或X私信联系。")}</p></div>
          </div>
          <div className="hero-intro-row"><p className="hero-intro">AI Illustration&nbsp;&nbsp; Film&nbsp;&nbsp; Character</p><QuickSocialLinks /></div>
          <div className="hero-actions"><Link href={localizedPath(locale, "/gallery")}>{t("作品を見る", "Explore artwork", "浏览作品")} <span aria-hidden="true">→</span></Link><a href="#contact">{t("制作のご相談", "Work with us", "合作咨询")} <span aria-hidden="true">↓</span></a></div>
        </div>
        <div className="hero-visual"><Image src="/works/angel-green.jpg" alt="青い光と翼をモチーフにしたWS studioのAIイラスト・AIアート作品" fill unoptimized priority sizes="(max-width: 760px) 100vw, 94vw" /><div className="hero-wash" /></div>
      </section>

      <section className="content-section gallery-section" id="gallery"><div className="section-title-row"><SectionTitle title={t("Gallery", "Gallery", "作品集")} /><Link className="section-link" href={localizedPath(locale, "/gallery")}>{t("More →", "More →", "更多 →")}</Link></div><GalleryGrid items={galleryItems} randomize limit={6} locale={locale} /></section>
      <section className="content-section ip-section" id="ip">
        <SectionTitle title={t("IP", "IP", "角色IP")} />
        <article className="ip-feature">
          <div className="ip-copy">
            <p className="ip-kicker">CHARACTER / 01</p>
            <h3>{t("社不ちゃん", "Shafu-chan", "社不酱" )}</h3>
            <p className="ip-description">{t("社会不適合だがどこか憎めない女の子　君の社不エピソード募集中！", "A girl who struggles to fit in, yet is hard not to love. Share your own socially awkward stories!", "一个不太适应社会、却让人讨厌不起来的女孩。欢迎分享你的社恐或社交糗事！")}</p>
            <a className="ip-request" href="https://odaibako.net/u/syafu___chan" target="_blank" rel="noreferrer">{t("社不エピソードを送る", "Share your story", "分享你的故事")} <span aria-hidden="true">↗</span></a>
            <div className="ip-links" aria-label={t("社不ちゃんの公式アカウント", "Shafu-chan official accounts", "社不酱官方账号")}>
              <a href="https://x.com/syafu___chan" target="_blank" rel="noreferrer">X <span aria-hidden="true">↗</span></a>
              <a href="https://www.instagram.com/syafu___chan/" target="_blank" rel="noreferrer">Instagram <span aria-hidden="true">↗</span></a>
              <a href="https://www.tiktok.com/@syafu___chan" target="_blank" rel="noreferrer">TikTok <span aria-hidden="true">↗</span></a>
              <a href="https://youtube.com/@syafu___ch?si=hMiu8uX7o1RrVEFw" target="_blank" rel="noreferrer">YouTube <span aria-hidden="true">↗</span></a>
            </div>
          </div>
          {shafuShorts.length > 0 ? <div className="ip-shorts-grid" aria-label={t("社不ちゃんの最新YouTubeショート", "Latest Shafu-chan YouTube Shorts", "社不酱最新YouTube短片")}>
            {shafuShorts.map((short) => <article className="ip-short-card" key={short.id}>
              <div className="ip-short-player"><iframe src={`https://www.youtube-nocookie.com/embed/${short.id}?rel=0&playsinline=1`} title={short.title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /></div>
              <h4><a href={short.url} target="_blank" rel="noreferrer">{short.title}<span aria-hidden="true">↗</span></a></h4>
            </article>)}
          </div> : <p className="ip-shorts-fallback"><a href="https://www.youtube.com/@syafu___ch/shorts" target="_blank" rel="noreferrer">{t("YouTubeでショートを見る", "Watch Shorts on YouTube", "在YouTube观看短片")} ↗</a></p>}
        </article>
      </section>
      <section className="content-section shop-section" id="shop"><div className="section-title-row"><SectionTitle title={t("Shop", "Shop", "商店")} /><a className="section-link" href={baseShopUrl} target="_blank" rel="noreferrer">{t("More ↗", "More ↗", "更多 ↗")}</a></div>{shopProducts.length > 0 ? <ShopGrid products={shopProducts} /> : <a className="shop-panel" href={baseShopUrl} target="_blank" rel="noreferrer"><p>{t("Visit online shop ↗", "Visit online shop ↗", "访问网店 ↗")}</p></a>}</section>
      <section className="content-section profile-section" id="profile"><SectionTitle title={t("Profile", "Profile", "简介")} /><div className="profile-grid"><article className="profile-card"><div className="profile-image"><Image src="/profile/tei.webp" alt="てい" fill sizes="(max-width: 640px) 100vw, 33vw" /></div><h3>{t("てい", "TEI", "TEI" )}</h3><p>{t("2025.6にWS studioを設立。自称AI playerとしてイラストや映像、キャラクターの制作を手掛ける。", "Founded WS studio in June 2025. A self-described AI player creating illustrations, films and characters.", "2025年6月创立WS studio。自称AI player，从事插画、影像与角色创作。")}</p></article><article className="profile-card"><div className="profile-image"><Image src="/profile/shafuchan.webp" alt="社不ちゃん" fill sizes="(max-width: 640px) 100vw, 33vw" /></div><h3>{t("社不ちゃん", "Shafu-chan", "社不酱" )}</h3><p>{t("社会不適合で不器用だがどこか憎めない女の子。タバコと酒が好き。", "An awkward girl who struggles to fit in but is hard not to love. She likes cigarettes and alcohol.", "不善社交、有些笨拙，却让人讨厌不起来的女孩。喜欢香烟和酒。")}</p></article><article className="profile-card"><div className="profile-image"><Image src="/profile/shiro-kuro.webp" alt="向かい合う天使のシロと悪魔のクロ" fill sizes="(max-width: 640px) 100vw, 33vw" /></div><h3>{t("シロとクロ", "Shiro & Kuro", "小白与小黑" )}</h3><p>{t("実は仲良しな天使と悪魔", "An angel and a devil who are actually good friends.", "其实关系很好的天使与恶魔。")}</p></article></div></section>
      <section className="content-section news-section" id="news"><SectionTitle title={t("News", "News", "动态")} /><div className="news-list"><article><time dateTime="2026-10-01">2026.10.1</time><p>{t("「社不ちゃん」新シリーズ開始", "Shafu-chan: new series launched", "《社不酱》新系列上线")}</p></article><article><time dateTime="2026-09-12">2026.9.12–13</time><p>{t("Send AI Art Exhibitionにて展示 @仙台", "Exhibited at Send AI Art Exhibition, Sendai", "参展Send AI Art Exhibition（仙台）")}</p></article><article><time dateTime="2026-08-06">2026.8.6</time><p>{t("コンピレーション作品「", "Compilation work: “", "合集作品《")}<a href="https://wsstudiotei.base.shop/items/152969255" target="_blank" rel="noreferrer">Now Generating</a>{t("」発売", "” released", "》发售")}</p></article><article><time dateTime="2026-07-25">2026.7.25</time><p><a href="https://tosu-designer.com/ai-fusion/" target="_blank" rel="noreferrer">AI FUSION FES</a>{t("にて展示 @渋谷", " exhibition in Shibuya", "展览（涩谷）")}</p></article><article><time dateTime="2026-07-15">2026.7.15</time><p>{t("OFFICIAL SITE 開設", "Official website launched", "官方网站上线")}</p></article><article><time dateTime="2025-06-04">2025.6.4</time><p>{t("WS studio設立", "WS studio founded", "WS studio成立")}</p></article></div></section>
      <section className="content-section news-section" id="works">
        <SectionTitle title={t("Works", "Works", "合作作品")} />
        <div className="works-grid">
          <article className="work-card"><div className="work-meta"><time dateTime="2026-12-04">2026.12.04</time><span>{t("キャラクターイラスト採用", "Character illustration featured", "角色插画采用")}</span></div><h3><a href="https://amzn.asia/d/0dxu66rc" target="_blank" rel="noreferrer">AWAKE HEROS EX1&amp;2</a></h3><p>{t("情景堂様", "情景堂", "情景堂")}</p></article>
          <article className="work-card"><div className="work-meta"><time dateTime="2026-11-20">2026.11.20</time><span>{t("ジャケットイラスト採用", "Cover illustration featured", "封面插画采用")}</span></div><h3><a href="https://open.spotify.com/intl-ja/album/2cVPqJ2FUlysBWgJrfyBGv?si=WdICw3hlQc6x7rccS555UA" target="_blank" rel="noreferrer">Love</a></h3><p>{t("Ruru様", "Ruru", "Ruru")}</p></article>
          <article className="work-card"><div className="work-meta"><time dateTime="2026-09-29">2026.9.29</time><span>{t("BGM採用", "Background music contribution", "背景音乐合作")}</span></div><h3><a href="https://store.steampowered.com/app/4292170/%E7%AC%AC%E4%B9%9D%E6%83%91%E6%98%9F/" target="_blank" rel="noreferrer">第九惑星</a></h3><p>{t("廃材様", "廃材", "廃材")}</p></article>
        </div>
      </section>
      <section className="content-section journal-section" id="journal"><div className="section-title-row"><SectionTitle title={t("Journal", "Journal", "日志")} /><a className="section-link" href="https://note.com/teiteiteite1" target="_blank" rel="noreferrer">{t("More ↗", "More ↗", "更多 ↗")}</a></div>{noteArticles.length > 0 ? <div className="journal-list">{noteArticles.map((article) => <article className="journal-card" key={article.url}><h3><a href={article.url} target="_blank" rel="noreferrer">{article.title}<span aria-hidden="true">↗</span></a></h3>{article.description && !audioTerms.test(article.description) && <p>{article.description}</p>}</article>)}</div> : <div className="journal-panel"><p>{t("Coming soon.", "Coming soon.", "敬请期待。")}</p></div>}</section>
      <section className="content-section link-section" id="link">
        <span id="sns" aria-hidden="true" />
        <SectionTitle title={t("Link", "Link", "链接")} />
        <div className="social-links">
          <a href="https://x.com/WABISABI_pomo" target="_blank" rel="noreferrer"><span>X</span><span>@WABISABI_pomo</span><i>↗</i></a>
          <a href="https://www.instagram.com/teiteite1tei" target="_blank" rel="noreferrer"><span>Instagram</span><span>@teiteite1tei</span><i>↗</i></a>
          <a href="https://www.threads.com/@teiteite1tei" target="_blank" rel="noreferrer"><span>Threads</span><span>@teiteite1tei</span><i>↗</i></a>
          <a href="https://profile.google.com/@wabisabi_pomo" target="_blank" rel="noreferrer"><span>Google Search Profile</span><span>@wabisabi_pomo</span><i>↗</i></a>
        </div>
      </section>
      <section className="content-section contact-section" id="contact"><div className="contact-heading"><SectionTitle title={t("Contact", "Contact", "联系")} /></div><ContactForm locale={locale} /></section>
      <section className="privacy-section" aria-labelledby="privacy-title"><div><h2 id="privacy-title">{t("Privacy Policy", "Privacy Policy", "隐私政策")}</h2><p>{t("WS studio（以下「当studio」）は、お問い合わせフォームを通じて取得した氏名、メールアドレスその他の情報を、お問い合わせへの回答および必要な連絡のためにのみ利用します。", "WS studio uses names, email addresses and other information submitted through its contact form only to respond to inquiries and communicate as necessary.", "WS studio仅将通过联系表单收集的姓名、电子邮箱及其他信息用于回复咨询和必要的沟通。")}</p><p>{t("取得した個人情報は、法令に基づく場合または本人の同意がある場合を除き、第三者へ提供しません。また、個人情報の漏えい、紛失、改ざん等を防ぐため、適切な安全管理に努めます。", "We do not disclose personal information to third parties except when required by law or with consent. We take appropriate measures to prevent leaks, loss or alteration.", "除法律要求或经本人同意外，我们不会向第三方提供个人信息，并采取适当措施防止泄露、丢失或篡改。")}</p><p>{t("当サイトからリンクする外部サイトにおける個人情報の取扱いについて、当studioは責任を負いません。本ポリシーは、必要に応じて予告なく変更する場合があります。", "WS studio is not responsible for how external sites handle personal information. This policy may be revised without notice as necessary.", "WS studio不对外部链接网站处理个人信息的方式负责。本政策可能根据需要更新，恕不另行通知。")}</p><p>{t("個人情報に関するお問い合わせは、上記CONTACTフォームよりご連絡ください。", "For privacy inquiries, please use the contact form above.", "如有个人信息相关问题，请通过上方联系表单咨询。")}</p><p>{t("サイト改善のため、閲覧ページ、参照元、端末の種類、ランダムに生成したブラウザ識別子を用いたアクセス状況を記録します。ブラウザのローカルストレージを利用し、個人の特定を目的としません。", "To improve this site, we record page views, referral sources, device types and pseudonymous browser identifiers using local storage. This is not intended to identify individuals.", "为改善网站，我们使用本地存储记录页面浏览、访问来源、设备类型及假名化浏览器标识符，不以识别个人身份为目的。")}</p><AnalyticsPreference locale={locale} /></div></section>
      <SiteFooter locale={locale} />
    </main>
  );
}
