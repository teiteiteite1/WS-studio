"use client";
import { useEffect, useState } from "react";
import { setAnalyticsExcluded } from "./analytics-client";
import { type Locale, pick } from "./official-language";
export default function AnalyticsPreference({ locale }: { locale: Locale }) {
  const [off, setOff] = useState(false);
  useEffect(() => { try { setOff(localStorage.getItem("ws_analytics_exclude") === "1"); } catch {} }, []);
  const t = (ja: string, en: string, zh: string) => pick(locale, ja, en, zh);
  return <p><button type="button" className="privacy-analytics-link" aria-pressed={off} onClick={() => {
    try { setAnalyticsExcluded(!off); setOff(!off); } catch {}
  }}>{off ? t("アクセス計測を再開", "Enable analytics", "启用访问统计") : t("アクセス計測を停止", "Disable analytics", "停用访问统计")}</button></p>;
}
