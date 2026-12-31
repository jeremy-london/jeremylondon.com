"""Check public discovery files against the rendered site before Pages deployment."""
import json
import re
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree

SITE = "https://jeremylondon.com"
ROOT = Path("dist")


def locations(file):
    return [entry.text for entry in ElementTree.parse(file).findall(".//{*}loc")]


def check():
    index = ROOT / "sitemap.xml"
    assert index.read_bytes() == (ROOT / "sitemap-index.xml").read_bytes()
    assert f"Sitemap: {SITE}/sitemap.xml" in (ROOT / "robots.txt").read_text()
    urls = []
    for child in locations(index):
        assert child.startswith(SITE + "/sitemap-"), child
        urls.extend(locations(ROOT / child.removeprefix(SITE + "/")))
    pages = set()
    for path in ROOT.rglob("index.html"):
        html = path.read_text()
        if 'content="noindex' in html:
            continue
        url = SITE + "/" + str(path.relative_to(ROOT)).removesuffix("index.html")
        assert f'rel="canonical" href="{url}"' in html, url
        pages.add(url)
        route = url[len(SITE):]
        kind = {"/": "WebSite", "/about/": "ProfilePage"}.get(route)
        if route.startswith("/blog/") and route != "/blog/":
            kind = "BlogPosting"
        if kind:
            data = re.search(r'<script type="application/ld\+json"[^>]*>(.*?)</script>', html, re.S)
            assert data, url
            obj = json.loads(data[1])
            assert obj["@type"] == kind and obj["url"] == url, url
    assert pages == set(urls) and len(pages) == len(urls), pages.symmetric_difference(urls)
    directory = (ROOT / "llms.txt").read_text()
    for _, link, group, _ in json.loads((ROOT / "find.json").read_text()):
        if group == "Model lab" or link.startswith("/blog/"):
            parsed = urlsplit(link)
            target = SITE + parsed.path.rstrip("/") + "/"
            assert target in pages, link
            if parsed.query:
                target += "?" + parsed.query
            assert f"({target})" in directory, link
    for text in [directory, (ROOT / "home.md").read_text()]:
        for target in re.findall(r"\]\((https://[^)]+)\)", text):
            assert target.startswith(SITE + "/"), target
            assert target.split("?")[0] in pages or (ROOT / urlsplit(target).path[1:]).is_file(), target
    print(f"Verified {len(pages)} canonical pages, sitemap, structured data and directory links")


if __name__ == "__main__":
    check()
