"""Validate the buildless product page after the fictional demo is packaged."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'website'

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.ids = set()
    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if 'id' in values:
            assert values['id'] not in self.ids, 'Duplicate HTML id'
            self.ids.add(values['id'])
        self.links.extend(values[k] for k in ('href', 'src') if k in values)
        if tag in ('script', 'link'):
            local = values.get('src', values.get('href', ''))
            if tag == 'script' or values.get('rel') == 'stylesheet':
                assert not urlsplit(local).scheme, 'Third-party runtime dependency'

page = Page()
page.feed((SITE / 'index.html').read_text(encoding='utf-8'))
for link in page.links:
    url = urlsplit(link)
    if url.scheme:
        continue
    if not url.path:
        assert not url.fragment or url.fragment in page.ids, f'Missing anchor: {link}'
        continue
    target = (SITE / unquote(url.path)).resolve()
    assert target.is_relative_to(SITE), 'Link outside product site'
    if target.is_dir():
        target /= 'index.html'
    assert target.is_file(), f'Missing local resource: {link}'
for name in ('light', 'dark'):
    assert (SITE / f'assets/workspace-{name}.png').is_file()
assert 'prefers-reduced-motion' in (SITE / 'style.css').read_text(encoding='utf-8')
print(f'Product site passed: {len(page.links)} links, local assets, demo entry, theme previews.')
