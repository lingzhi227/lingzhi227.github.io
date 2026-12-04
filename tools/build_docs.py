#!/usr/bin/env python3
"""Build the documentation sites from docs-src/ (needs: pip install markdown pygments).

    python3 tools/build_docs.py            both sites
    python3 tools/build_docs.py --check    also report broken internal links and unused source files

docs-src/<site>/nav.json   title, short name, repository and the pages in reading order
docs-src/<site>/<page>.md  Markdown (tables, fenced code, "!!! note" boxes, inline HTML and SVG); the first line is "# Title"
docs-src/<site>/figures/<name>.svg is put in place of {{figure:name}}
docs-src/<site>/index.html the first page, written as HTML, with its own style and script next to the generated page
Output: <site>/index.html and <site>/<page>/index.html, which are committed like everything else.
"""
import html, json, pathlib, re, sys
import markdown
from pygments import highlight
from pygments.formatters import HtmlFormatter
from pygments.lexers import get_lexer_by_name, TextLexer

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = 'https://lingzhi227.github.io'
LEXER = {'csl': 'zig', 'cpp': 'cpp', 'c++': 'cpp', 'python': 'python', 'sh': 'bash', 'json': 'json'}
TOGGLE = '''<button type="button" class="theme-toggle" data-theme-button aria-label="Switch to dark theme"><svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.6 14.2A9 9 0 0 1 9.8 3.4 9 9 0 1 0 20.6 14.2Z"/></svg><svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></svg></button>'''

def code(m):
    lang, body = m[1].strip(), m[2]
    lexer = get_lexer_by_name(LEXER[lang]) if lang in LEXER else TextLexer()
    out = highlight(body, lexer, HtmlFormatter(nowrap=True)).rstrip('\n')
    name = {'cpp': 'C++', 'csl': 'CSL', 'python': 'Python', 'sh': 'Shell', 'json': 'JSON'}.get(lang, '')
    return f'\n<div class="codebox"><div class="codehead"><span>{name}</span><button type="button" class="copy">Copy</button></div><pre tabindex="0"><code>{out}</code></pre></div>\n'

def render(text):
    boxes = []
    def keep(m): boxes.append(code(m)); return f'\n\nCODEBOX{len(boxes) - 1}ENDBOX\n\n'
    text = re.sub(r'^```(\w*)[^\n]*\n(.*?)^```[ \t]*$', keep, text, flags=re.S | re.M)
    md = markdown.Markdown(extensions=['tables', 'admonition', 'md_in_html', 'attr_list', 'toc', 'sane_lists'], extension_configs={'toc': {'permalink': False}})
    body = md.convert(text)
    body = re.sub(r'<p>CODEBOX(\d+)ENDBOX</p>', lambda m: boxes[int(m[1])], body)
    body = re.sub(r'<table>.*?</table>', lambda m: f'<div class="scroll" tabindex="0">{m[0]}</div>', body, flags=re.S)
    body = re.sub(r'<h([23]) id="([^"]+)">(.*?)</h\1>', r'<h\1 id="\2">\3<a class="anchor" href="#\2" aria-label="Link to this section">#</a></h\1>', body, flags=re.S)
    heads = [(int(t['level']), t['id'], t['name']) for t in flatten(md.toc_tokens) if t['level'] in (2, 3)]
    return body, heads

def flatten(ts):
    for t in ts:
        yield t; yield from flatten(t['children'])

def plain(s): return html.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', re.sub(r'(?s)<(script|style|svg).*?</\1>', ' ', s)))).strip()

def sidebar(nav, here, up):
    out = []
    for g in nav['groups']:
        items = ''.join(f'<li><a href="{up}{slug + "/" if slug else ""}"{" aria-current=page" if slug == here else ""}>{html.escape(t)}</a></li>' for slug, t in g['pages'])
        out.append((f'<h2>{html.escape(g["name"])}</h2>' if g['name'] else '') + f'<ul>{items}</ul>')
    return ''.join(out)

def page(site, nav, slug, title, desc, body, heads, order):
    up = '' if not slug else '../'; home = up + '../'; first = not slug
    i = order.index(slug); prev, nxt = order[i - 1] if i else None, order[i + 1] if i + 1 < len(order) else None
    names = {s: t for g in nav['groups'] for s, t in g['pages']}
    link = lambda s, cls, word: f'<a class="{cls}" href="{up}{s + "/" if s else ""}"><small>{word}</small>{html.escape(names[s])}</a>' if s is not None else '<span></span>'
    pager = f'<nav class="pager" aria-label="Reading order">{link(prev, "prev", "Previous")}{link(nxt, "next", "Next")}</nav>'
    toc = '' if first or len(heads) < 2 else '<aside class="toc" aria-label="On this page"><h2>On this page</h2><ul>' + ''.join(f'<li class="l{l}"><a href="#{a}">{n}</a></li>' for l, a, n in heads) + '</ul></aside>'
    repo = f'<a href="{nav["repo"]}">GitHub</a>' if nav.get('repo') else ''
    full = f'{nav["title"]}' if first else f'{title} · {nav["name"]}'
    url = f'{BASE}/{site}/{slug + "/" if slug else ""}'
    main = body if first else f'<article>{body}</article>'
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(full)}</title>
<meta name="description" content="{html.escape(desc, quote=True)}">
<link rel="canonical" href="{url}">
<meta property="og:title" content="{html.escape(full, quote=True)}"><meta property="og:description" content="{html.escape(desc, quote=True)}"><meta property="og:type" content="website"><meta property="og:image" content="{BASE}/{site}/{nav["image"]}">
<link rel="icon" href="{home}assets/favicon.svg" type="image/svg+xml">
<script src="{home}theme.js"></script>
<link rel="stylesheet" href="{home}docs-assets/docs.css">{f'<link rel="stylesheet" href="landing.css">' if first else ''}
</head>
<body class="{'landing' if first else 'doc'}" data-root="{up}">
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs></svg>
<a class="skip" href="#content">Skip to the content</a>
<header class="head"><button type="button" class="menu" aria-expanded="false" aria-controls="side">Menu</button><div class="name"><a href="{home}">Lingzhi Yang</a><b>/</b><a href="{up or './'}">{html.escape(nav["name"])}</a></div>
<div class="find" role="search"><input type="search" id="q" placeholder="Search" aria-label="Search these pages" autocomplete="off"><div id="hits" hidden></div></div>
<div class="right">{repo}{TOGGLE}</div></header>
<div class="frame">
<nav class="side" id="side" aria-label="Contents">{sidebar(nav, slug, up)}</nav>
<main id="content">{main}{pager}<footer>{nav["footer"]}</footer></main>
{toc}
</div>
<script src="{home}docs-assets/docs.js"></script>{''.join(f'<script src="{s}"></script>' for s in nav.get("scripts", [])) if first else ''}
</body>
</html>
'''

def build(site):
    src, out = ROOT / 'docs-src' / site, ROOT / site
    nav = json.loads((src / 'nav.json').read_text()); order = [s for g in nav['groups'] for s, _ in g['pages']]
    names = {s: t for g in nav['groups'] for s, t in g['pages']}; index = []; problems = []
    for slug in order:
        if not slug:
            body, heads, title, desc = (src / 'index.html').read_text(), [], nav['title'], nav['description']
        else:
            f = src / f'{slug}.md'
            if not f.exists(): problems.append(f'{site}: {slug}.md is missing'); continue
            text = re.sub(r'\{\{figure:([\w-]+)\}\}', lambda m: (src / 'figures' / f'{m[1]}.svg').read_text().strip(), f.read_text()); title = text.split('\n', 1)[0][2:].strip(); body, heads = render(text)
            lead = re.search(r'<p>(.*?)</p>', body, re.S); desc = plain(lead[1])[:220] if lead else nav['description']
        d = out / slug if slug else out; d.mkdir(parents=True, exist_ok=True)
        (d / 'index.html').write_text(page(site, nav, slug, title, desc, body, heads, order))
        parts = re.split(r'<h2[^>]*id="([^"]+)"[^>]*>(.*?)</h2>', body, flags=re.S)
        index.append([slug, names[slug], '', '', plain(parts[0])[:1500]])
        for a, h, t in zip(parts[1::3], parts[2::3], parts[3::3]): index.append([slug, names[slug], a, plain(h).rstrip('# '), plain(t)[:1500]])
    (out / 'search.json').write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':')))
    for f in src.glob('*.md'):
        if f.stem not in order: problems.append(f'{site}: {f.name} is not in nav.json')
    return order, problems

def check(site):
    bad = []
    for f in (ROOT / site).rglob('index.html'):
        t = f.read_text()
        for h in re.findall(r'href="([^"]+)"|src="([^"]+)"', t):
            h = h[0] or h[1]
            if re.match(r'(https?:|mailto:|data:)', h) or h == '/': continue
            p, _, a = h.partition('#'); target = (f.parent / p).resolve() if p else f
            if target.is_dir(): target = target / 'index.html'
            if not target.exists(): bad.append(f'{f.relative_to(ROOT)}: {h}')
            elif a and target.suffix == '.html' and f'id="{a}"' not in target.read_text(): bad.append(f'{f.relative_to(ROOT)}: {h} (no such section)')
    return bad

if __name__ == '__main__':
    sites = sorted(p.parent.name for p in (ROOT / 'docs-src').glob('*/nav.json')); urls = [f'{BASE}/'] + [f'{BASE}/{p.parent.name}/' for p in sorted(ROOT.glob('*/index.html')) if p.parent.name not in sites]
    for s in sites:
        order, problems = build(s); urls += [f'{BASE}/{s}/{o + "/" if o else ""}' for o in order]
        print(s, len(order), 'pages', *problems, sep='\n  ' if problems else ' ')
        if '--check' in sys.argv: print('\n'.join(check(s)) or f'  {s}: all internal links work')
    (ROOT / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join(f'<url><loc>{u}</loc></url>' for u in urls) + '</urlset>\n')
