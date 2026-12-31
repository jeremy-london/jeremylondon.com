"""Audit an Astro build. Run python3 scripts/audit-links.py after astro build.

By default this is offline. Print the external inventory with --list, review it,
then provide a file of explicitly approved public GET URLs with --external FILE.
Include approved redirect targets as separate lines. Never include secret URLs.
"""

import argparse
import json
import re
import socket
import subprocess
import sys
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from ipaddress import ip_address
from pathlib import Path
from urllib.parse import unquote, urldefrag, urljoin, urlsplit
from xml.etree import ElementTree

SITE = 'https://jeremylondon.com'
CSS_URL = re.compile(r"""url\(\s*['"]?([^'"\s)]+)""", re.I)
ASSET = re.compile(r"""['"]((?:\./|/)(?:[^'"\s<>]+)\.(?:js|css|svg|webp|wasm|woff2|tflite|task|onnx|safetensors|txt|png))['"]""")


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.refs = []
        self.style = False

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        self.style = tag == 'style'
        for key, value in attrs:
            if not value:
                continue
            if key == 'id' or (tag == 'a' and key == 'name'):
                self.ids.add(value)
            if key in ('href', 'src', 'poster', 'xlink:href', 'component-url', 'renderer-url'):
                self.refs.append(value)
            if key == 'srcset' and 'data:' not in value:
                self.refs.extend(s.split()[0] for s in value.split(',') if s.strip())
            if key == 'style':
                self.refs.extend(CSS_URL.findall(value))
        if tag == 'meta' and (data.get('property') or data.get('name')) in ('og:image', 'twitter:image'):
            self.refs.append(data['content'])

    def handle_data(self, text):
        if self.style:
            self.refs.extend(CSS_URL.findall(text))

    def handle_endtag(self, tag):
        if tag == 'style':
            self.style = False


def scan(path):
    page = Page()
    text = path.read_text(encoding='utf8')
    if path.suffix == '.html':
        page.feed(text)
    elif path.suffix == '.xml':
        for node in ElementTree.fromstring(text).iter():
            key = node.tag.split('}')[-1]
            if key in ('loc', 'link') and node.text:
                page.refs.append(node.text)
            elif key == 'encoded' and node.text:
                chunk = Page()
                chunk.feed(node.text)
                page.refs.extend(chunk.refs)
    elif path.suffix == '.webmanifest':
        page.refs.extend(icon['src'] for icon in json.loads(text)['icons'])
    elif path.suffix == '.css':
        page.refs.extend(CSS_URL.findall(text))
    elif path.suffix == '.js':
        page.refs.extend(ASSET.findall(text))
    return page


def check_remote(url, approved):
    for _ in range(6):
        if url not in approved:
            return 'REVIEW ' + url
        parts = urlsplit(url)
        if parts.scheme != 'https' or parts.username or parts.port or not parts.hostname:
            return 'SKIP non-public URL'
        try:
            addresses = socket.getaddrinfo(parts.hostname, 443, type=socket.SOCK_STREAM)
        except OSError:
            return 'DNS error'
        if not addresses or not all(ip_address(a[4][0]).is_global for a in addresses):
            return 'SKIP private address'
        # Never forward cookies, form data or credentials. Inspect every redirect.
        result = subprocess.run([
            'curl', '-q', '--proto', '=https', '--max-time', '15', '--connect-timeout', '6',
            '--silent', '--output', '/dev/null', '--write-out', '%{http_code} %{redirect_url}',
            '--', url,
        ], capture_output=True, text=True)
        if result.returncode:
            return f'curl error {result.returncode}'
        code, _, target = result.stdout.partition(' ')
        if code.startswith('3') and target:
            url = urldefrag(target).url
            continue
        if code in {'401','403','429','999'}:
            return 'BLOCKED ' + code
        return code
    return 'redirect limit'


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('dist', type=Path, default=Path('dist'), nargs='?')
    cli.add_argument('--list', action='store_true', help='Print external inventory only')
    cli.add_argument('--external', type=Path, help='Reviewed URL allowlist')
    args = cli.parse_args()
    root = args.dist.resolve()
    if not (root / 'index.html').is_file():
        cli.error('Expected a built site with index.html')
    ids, external, broken = {}, set(), defaultdict(set)
    internal = defaultdict(set)
    for path in root.rglob('*'):
        if path.suffix not in ('.html', '.xml', '.webmanifest', '.css', '.js') or not path.is_file():
            continue
        page = scan(path)
        route = '/' + path.relative_to(root).as_posix()
        if path.suffix == '.html':
            ids[path] = page.ids
            route = route.removesuffix('index.html')
        for ref in set(page.refs):
            if ref.startswith(('data:', 'blob:', 'mailto:', 'tel:')):
                continue
            url = urljoin(SITE + route, ref)
            parts = urlsplit(url)
            if parts.netloc not in ('jeremylondon.com', 'www.jeremylondon.com'):
                if parts.scheme in ('http','https'):
                    external.add(urldefrag(url).url)
                continue
            internal[(unquote(parts.path),unquote(parts.fragment))].add(route)
    # Models and terrain are also fetched dynamically using computed paths.
    public = root.parent / 'public'
    for folder in ('ml', 'peak'):
        for path in (public / folder).rglob('*'):
            if path.is_file() and not path.name.startswith('.'):
                internal[('/' + path.relative_to(public).as_posix(), '')].add('public/' + folder)
    if args.list:
        print(*sorted(external), sep='\n')
        return 0
    for (name, fragment), sources in internal.items():
        target = (root / name.lstrip('/')).resolve()
        if target.is_dir():
            target /= 'index.html'
        if not target.is_relative_to(root) or not target.is_file():
            broken[name].update(sources)
        elif fragment and target in ids and fragment not in ids[target] and fragment.lower() != 'top':
            broken[name+'#'+fragment].update(sources)
    for target, sources in sorted(broken.items()):
        print(f'MISSING {target} from {sorted(sources)[:3]} ({len(sources)} pages)')
    print(f'{len(ids)} HTML pages, {sum(p.parent.parent == root / "blog" for p in ids)} articles, '
          f'{len(internal)} unique local targets including {sum(bool(f) for _,f in internal)} fragments, '
          f'{len(broken)} missing, {len(external)} external URLs')
    unresolved = 0
    if args.external:
        approved = set(args.external.read_text().splitlines())
        with ThreadPoolExecutor(6) as workers:
            for url, result in zip(sorted(external), workers.map(lambda u: check_remote(u, approved), sorted(external))):
                print(result, url)
                unresolved += not result.startswith('2')
        print(f'{len(external)-unresolved} verified externally, {unresolved} unresolved')
    return int(bool(broken or unresolved))


if __name__ == '__main__':
    sys.exit(main())
