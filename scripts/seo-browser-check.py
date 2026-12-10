"""Public browser smoke tests; no account, API keys or paid services."""
import json
import os
import shutil
import subprocess
import time
import urllib.request
from urllib.error import HTTPError

SITE = "https://ws-studio-wheat.vercel.app"
DRIVER = "http://127.0.0.1:9515"

def request(path, value=None, method=None):
    data = json.dumps(value).encode() if value is not None else None
    req = urllib.request.Request(DRIVER + path, data=data, headers={"Content-Type": "application/json"}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=45) as response:
            return json.load(response)["value"]
    except HTTPError as error:
        raise RuntimeError(error.read().decode()) from error

def main():
    driver = shutil.which("chromedriver")
    chrome = shutil.which("google-chrome") or shutil.which("chromium")
    if not driver or not chrome:
        raise RuntimeError("Chrome or ChromeDriver not installed")
    server = subprocess.Popen([driver, "--port=9515"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    session = None
    try:
        for attempt in range(20):
            try:
                request("/status")
                break
            except OSError:
                time.sleep(0.25)
        session = request("/session", {"capabilities": {"alwaysMatch": {"browserName": "chrome", "pageLoadStrategy": "eager", "goog:chromeOptions": {"binary": chrome, "args": ["--headless=new", "--no-sandbox", "--disable-dev-shm-usage", "--disable-background-networking"]}}}})["sessionId"]
        prefix = "/session/" + session
        request(prefix + "/timeouts", {"pageLoad": 35000, "script": 10000})
        def js(code):
            return request(prefix + "/execute/sync", {"script": code, "args": []})
        request(prefix + "/goog/cdp/execute", {"cmd":"Page.addScriptToEvaluateOnNewDocument","params":{"source":"""
window.__wsLab = {lcp: null, cls: 0};
try { new PerformanceObserver(list => { for (const e of list.getEntries()) window.__wsLab.lcp = Math.round(e.startTime); }).observe({type:"largest-contentful-paint",buffered:true}); } catch {}
try { let start=0,last=0,sum=0; new PerformanceObserver(list => { for (const e of list.getEntries()) { if(e.hadRecentInput) continue; if(!start || e.startTime-last>1000 || e.startTime-start>5000) {start=e.startTime;sum=0;} sum+=e.value;last=e.startTime;window.__wsLab.cls=Math.max(window.__wsLab.cls,sum); } }).observe({type:"layout-shift",buffered:true}); } catch {}
"""}})
        for width,height in [(1440,900),(390,844)]:
            request(prefix + "/goog/cdp/execute", {"cmd":"Emulation.setDeviceMetricsOverride","params":{"width":width,"height":height,"deviceScaleFactor":1,"mobile":width<600}})
            for path,lang in [("/","ja"),("/en","en"),("/zh","zh-Hans")]:
                request(prefix+"/url", {"url":SITE+path})
                for _ in range(20):
                    if js("return !!document.querySelector('main') && !!document.querySelector('.official-language-switch');"): break
                    time.sleep(.25)
                time.sleep(2 if path == "/" else .5)
                result = js("""const main = document.querySelector('main');
const switcher = document.querySelector('.official-language-switch');
return {lang:main?.lang, links:[...switcher?.querySelectorAll('a') || []].length, width:innerWidth, documentWidth:document.documentElement.scrollWidth, title:document.title, labLCPms:window.__wsLab?.lcp ?? null, labCLS:window.__wsLab?.cls ?? null, navigationMs:Math.round(performance.getEntriesByType('navigation')[0]?.domContentLoadedEventEnd || 0)};""")
                print(width, path, result)
                if result["lang"] != lang or result["links"] != 3 or result["documentWidth"] > result["width"] + 4:
                    raise RuntimeError("Language or horizontal overflow check failed: " + path)
        request(prefix+"/url", {"url":SITE+"/gallery"})
        time.sleep(.8)
        # Click after React hydration. No contact form or analytics data is submitted.
        js("document.querySelector('.gallery-card-button')?.click(); return true;")
        for _ in range(20):
            if js("return !!document.querySelector('.gallery-artwork-permalink');"): break
            time.sleep(.25)
        url = js("return document.querySelector('.gallery-artwork-permalink')?.href || null;")
        if not url or not url.startswith(SITE + "/artwork/"):
            raise RuntimeError("Gallery lightbox permalink missing")
        request(prefix+"/url", {"url":url})
        if not js("return !!document.querySelector('.artwork-detail h1');"):
            raise RuntimeError("Artwork detail not rendered")
        print("Desktop, mobile, language and artwork browser checks passed")
    finally:
        if session:
            try: request("/session/" + session, method="DELETE")
            except Exception: pass
        server.terminate()

if __name__ == "__main__":
    main()
