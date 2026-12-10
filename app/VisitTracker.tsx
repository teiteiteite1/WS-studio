"use client";
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { isPublicPath } from './lib/telemetry';
import { trackEvent } from './analytics-client';
export default function VisitTracker() {
  const pathname = usePathname(); const last = useRef<string|null>(null);
  useEffect(()=>{ if (pathname && last.current !== pathname) { last.current=pathname; trackEvent('pageview'); } },[pathname]);
  useEffect(()=>{
    const click=(event:MouseEvent)=>{ const a=(event.target instanceof Element ? event.target.closest('a[href]') : null) as HTMLAnchorElement|null; if (!a || a.hasAttribute('download') || !isPublicPath(location.pathname)) return; if (a.classList.contains('gallery-card-button') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) return; try { const u=new URL(a.href); if (!['https:','http:'].includes(u.protocol) || (u.origin===location.origin && !isPublicPath(u.pathname))) return; trackEvent(u.origin===location.origin?'internal_click':'outbound_click',a.getAttribute('aria-label') || a.textContent?.trim().slice(0,500),u.href); } catch {} };
    document.addEventListener('click',click,true); return ()=>document.removeEventListener('click',click,true);
  },[]); return null;
}
