"""Verify the public website and notify IndexNow after a production deploy."""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from urllib.parse import urlparse

SITE = "https://ws-studio-wheat.vercel.app"
KEY = "6c2a0e1d31c4481aafd9f4c76e253bb9"
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
PUBLIC = re.compile(r"^/(?:$|(?:en|zh)(?:/gallery)?/?$|gallery/?$|artwork/gallery-\d+/?$)")

def read(url, headers=None, data=None):
    req = urllib.request.Request(url, data=data, headers={"User-Agent": "WS-studio-SEO-check/1.0", **(headers or {})})
    with urllib.request.urlopen(req, timeout=25) as response:
        return response.status, response.read()

def public_url(url):
    u = urlparse(url)
    return u.scheme == "https" and u.netloc == urlparse(SITE).netloc and not u.query and not u.fragment and PUBLIC.fullmatch(u.path or "/")

def main():
    # Only the site's canonical production host is contacted.
    for attempt in range(4):
        try:
            _, raw = read(SITE + "/sitemap.xml")
            root = ET.fromstring(raw)
            urls = [e.text for e in root.findall("s:url/s:loc", NS) if e.text and public_url(e.text)]
            if not urls:
                raise RuntimeError("Sitemap has no official URLs")
            _, key_body = read(SITE + "/" + KEY + ".txt")
            if key_body.decode().strip() != KEY:
                raise RuntimeError("IndexNow key not yet published")
            for route in ["/", "/en", "/zh", "/gallery"]:
                status, body = read(SITE + route)
                if status != 200 or b"WS studio" not in body:
                    raise RuntimeError("Unexpected public page: " + route)
            artwork = next((u for u in urls if "/artwork/" in u), None)
            if artwork:
                status, body = read(artwork)
                if status != 200 or b"ImageObject" not in body:
                    raise RuntimeError("Artwork structured data missing")
            break
        except (OSError, ValueError, RuntimeError, ET.ParseError) as error:
            if attempt == 3:
                raise
            print("Production check retry:", error)
            time.sleep(12)
    print("Public page smoke checks passed; sitemap URLs:", len(urls))
    selected = set(u for u in urls if "/artwork/" not in u)
    # Manual run or first rollout: all recently created artwork pages.
    if os.environ.get("INDEXNOW_FULL") == "true":
        selected.update(urls)
    else:
        sha = os.environ.get("DEPLOY_SHA", "")
        repo = os.environ.get("GITHUB_REPOSITORY", "")
        token = os.environ.get("GITHUB_TOKEN", "")
        if sha and repo and token:
            _, body = read("https://api.github.com/repos/" + repo + "/commits/" + sha, {"Authorization": "Bearer " + token, "Accept": "application/vnd.github+json"})
            changed = json.loads(body).get("files", [])
            if any(f["filename"] in (".github/workflows/seo-indexnow.yml", "scripts/seo-indexnow.py") for f in changed):
                selected.update(urls)
            else:
                for f in changed:
                    for name in (f.get("filename", ""), f.get("previous_filename", ""), f.get("patch", "")):
                        for slug in re.findall(r"gallery-\d+(?=\.webp)", name):
                            selected.add(SITE + "/artwork/" + slug)
    payload = json.dumps({"host": urlparse(SITE).netloc, "key": KEY, "keyLocation": SITE + "/" + KEY + ".txt", "urlList": sorted(u for u in selected if public_url(u))}).encode()
    try:
        status, _ = read("https://www.bing.com/indexnow", {"Content-Type": "application/json; charset=utf-8"}, payload)
    except urllib.error.HTTPError as e:
        print("IndexNow rejected:", e.code, e.read().decode("utf-8", errors="replace")[:500])
        raise
    print("IndexNow status:", status, "URLs submitted:", len(json.loads(payload)["urlList"]))
    if status not in (200, 202):
        sys.exit(1)

if __name__ == "__main__":
    main()
