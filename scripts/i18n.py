#!/usr/bin/env python3
"""Static translated copies of index.html.

  python3 scripts/i18n.py extract      -> i18n/en.json   (all translatable strings of index.html)
  python3 scripts/i18n.py build        -> /<lang>/index.html for every i18n/<lang>.json, plus hreflang + sitemap

Translations: i18n/<lang>.json = {"<id>": "<translated text>"}. Inline tags are written as <1>…</1> / <2/> placeholders.
Run "extract" again after editing index.html; ids are stable hashes of the English text, so only new or
changed strings need translating (build falls back to English for anything missing).
"""
import html, hashlib, json, os, re, sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "index.html")
DIR = os.path.join(ROOT, "i18n")
SITE = "https://yourlondonstay.com"
LANGS = {  # code: (html lang, dir, hreflang, og:locale, native name)
    "es": ("es", "ltr", "es", "es_ES", "Español"), "fr": ("fr", "ltr", "fr", "fr_FR", "Français"),
    "de": ("de", "ltr", "de", "de_DE", "Deutsch"), "pt": ("pt", "ltr", "pt", "pt_PT", "Português"),
    "ru": ("ru", "ltr", "ru", "ru_RU", "Русский"), "zh": ("zh-CN", "ltr", "zh-Hans", "zh_CN", "中文"),
    "ja": ("ja", "ltr", "ja", "ja_JP", "日本語"), "ar": ("ar", "rtl", "ar", "ar_AR", "العربية"),
    "hi": ("hi", "ltr", "hi", "hi_IN", "हिन्दी"), "id": ("id", "ltr", "id", "id_ID", "Bahasa Indonesia"),
}
VOID = {"br", "img", "input", "meta", "link", "source", "hr", "wbr", "area", "base", "col", "embed", "param", "track"}
INLINE = {"a", "b", "strong", "em", "i", "span", "small", "br", "sup", "sub", "abbr", "time", "u", "s", "mark", "wbr", "bdi"}
SKIP = {"script", "style", "svg", "noscript", "template", "code", "pre"}
ATTRS = ("alt", "aria-label", "placeholder", "title")
META_NAMES = {"description", "og:title", "og:description", "twitter:title", "twitter:description", "og:image:alt"}
KEEP_AS_IS = re.compile(r"^(Your London Stay|YourLondonStay|WhatsApp|Airbnb|Instagram|Viber|FAQ|Google Maps|[£$€]?[\d.,:–\-+ %★☆/()×]*|[\w.+-]+@[\w.-]+|https?://\S+)$")


def sid(t):
    return hashlib.sha1(t.encode()).hexdigest()[:10]


class Node:
    __slots__ = ("tag", "attrs", "start", "inner_start", "inner_end", "children", "parent", "text")

    def __init__(self, tag, attrs, start, inner_start, parent):
        self.tag, self.attrs, self.start, self.inner_start, self.parent = tag, attrs, start, inner_start, parent
        self.inner_end, self.children, self.text = None, [], []


class Tree(HTMLParser):
    def __init__(self, src):
        super().__init__(convert_charrefs=False)
        self.src = src
        self.lines = [0]
        for m in re.finditer("\n", src):
            self.lines.append(m.end())
        self.root = Node("#root", [], 0, 0, None)
        self.cur = self.root
        self.tags = []  # (start, end, tag, attrs) for every start tag (attribute translation)

    def off(self):
        l, c = self.getpos()
        return self.lines[l - 1] + c

    def handle_starttag(self, tag, attrs):
        s = self.off(); e = s + len(self.get_starttag_text())
        self.tags.append((s, e, tag, attrs))
        n = Node(tag, attrs, s, e, self.cur)
        self.cur.children.append(n)
        if tag in VOID:
            n.inner_end = e
        else:
            self.cur = n

    def handle_startendtag(self, tag, attrs):
        s = self.off(); e = s + len(self.get_starttag_text())
        self.tags.append((s, e, tag, attrs))
        n = Node(tag, attrs, s, e, self.cur); n.inner_end = e
        self.cur.children.append(n)

    def handle_endtag(self, tag):
        s = self.off()
        n = self.cur
        while n is not self.root and n.tag != tag:
            n = n.parent
        if n is self.root:
            return
        c = self.cur
        while c is not n:  # implicitly closed children
            c.inner_end = s; c = c.parent
        n.inner_end = s
        self.cur = n.parent

    def handle_data(self, d):
        s = self.off()
        self.cur.children.append(("#text", s, s + len(d)))

    def handle_entityref(self, name):
        s = self.off(); self.cur.children.append(("#text", s, s + len(name) + 2))

    def handle_charref(self, name):
        s = self.off(); self.cur.children.append(("#text", s, s + len(name) + 3))


def all_inline(n):
    for c in n.children:
        if isinstance(c, tuple):
            continue
        if c.tag not in INLINE or not all_inline(c):
            return False
    return True


def has_text(src, a, b):
    t = re.sub(r"<[^>]+>", " ", src[a:b])
    t = html.unescape(t).strip()
    return bool(t) and bool(re.search(r"[^\W\d_]", t)) and not KEEP_AS_IS.match(t)


def segments(src):
    """[(start, end)] of source ranges to translate (inner HTML of inline-only elements, or loose text runs)."""
    p = Tree(src); p.feed(src); p.close()
    out = []

    def walk(n):
        for c in n.children:
            if isinstance(c, tuple):
                continue
            if c.tag in SKIP or c.inner_end is None or c.tag in VOID:
                continue
            if all_inline(c):
                if has_text(src, c.inner_start, c.inner_end):
                    out.append((c.inner_start, c.inner_end))
            else:
                # loose text / inline runs directly inside a block element
                run = []
                def flush():
                    if run:
                        a, b = run[0], run[-1]
                        if has_text(src, a, b):
                            # trim whitespace
                            seg = src[a:b]; l = len(seg) - len(seg.lstrip()); r = len(seg.rstrip())
                            out.append((a + l, a + r))
                        run.clear()
                for k in c.children:
                    if isinstance(k, tuple):
                        run.extend([k[1], k[2]]) if not run else run.append(k[2])
                    elif k.tag in INLINE and all_inline(k):
                        if not run: run.append(k.start)
                        run.append(k.inner_end + (0 if k.tag in VOID else len(k.tag) + 3))
                    else:
                        flush()
                flush()
                walk(c)
    walk(p.root)
    return p, out


TAG = re.compile(r"<(/?)([a-zA-Z0-9]+)([^>]*)>")


def to_ph(frag):
    """Replace tags by numbered placeholders. Returns (text, [tags])."""
    tags, stack, out, i = [], [], [], 0
    for m in TAG.finditer(frag):
        out.append(frag[i:m.start()]); i = m.end()
        close, name = m.group(1), m.group(2).lower()
        if close:
            k = stack.pop() if stack else 0
            out.append(f"</{k}>")
        else:
            tags.append(m.group(0)); k = len(tags)
            if name in VOID or m.group(0).endswith("/>"):
                out.append(f"<{k}/>")
            else:
                stack.append(k); out.append(f"<{k}>")
    out.append(frag[i:])
    t = re.sub(r"\s+", " ", "".join(out)).strip()
    return t, tags


def from_ph(text, tags):
    def rep(m):
        close, k, selfc = m.group(1), int(m.group(2)), m.group(3)
        if k < 1 or k > len(tags):
            return ""
        if close:
            name = TAG.match(tags[k - 1]).group(2)
            return f"</{name}>"
        return tags[k - 1]
    return re.sub(r"<(/?)(\d+)(/?)>", rep, text)


def attr_spans(p, src):
    """[(start, end)] of attribute values to translate (value text only, between the quotes)."""
    out = []
    for s, e, tag, attrs in p.tags:
        text = src[s:e]
        names = [a for a, _ in attrs if a in ATTRS]
        if tag == "meta":
            d = dict(attrs)
            if (d.get("name") or d.get("property")) in META_NAMES:
                names.append("content")
        for a in names:
            m = re.search(r'\s' + re.escape(a) + r'\s*=\s*("([^"]*)"|\'([^\']*)\')', text)
            if not m:
                continue
            vs = s + m.start(1) + 1; ve = s + m.end(1) - 1
            if has_text(src, vs, ve):
                out.append((vs, ve))
    return out


def collect():
    src = open(SRC, encoding="utf-8").read()
    p, segs = segments(src)
    items, spans = {}, []
    for a, b in segs:
        t, tags = to_ph(src[a:b])
        k = sid(t); items[k] = t; spans.append((a, b, "seg", k, tags))
    for a, b in attr_spans(p, src):
        t = re.sub(r"\s+", " ", src[a:b]).strip()
        k = sid(t); items[k] = t; spans.append((a, b, "attr", k, None))
    spans.sort()
    # drop spans nested inside others (keep the outer one)
    clean, last = [], -1
    for sp in spans:
        if sp[0] >= last:
            clean.append(sp); last = sp[1]
    return src, items, clean


def extract():
    src, items, spans = collect()
    os.makedirs(DIR, exist_ok=True)
    used = {sp[3] for sp in spans}
    en = {k: v for k, v in items.items() if k in used}
    json.dump(en, open(os.path.join(DIR, "en.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(len(en), "strings,", sum(len(v.split()) for v in en.values()), "words")


def alternates(cur):
    rows = [f'<link rel="alternate" hreflang="en" href="{SITE}/">', f'<link rel="alternate" hreflang="x-default" href="{SITE}/">']
    rows += [f'<link rel="alternate" hreflang="{v[2]}" href="{SITE}/{k}/">' for k, v in LANGS.items() if os.path.exists(os.path.join(DIR, k + ".json"))]
    return "".join(rows)


def build():
    src, items, spans = collect()
    # English page: just (re)write the hreflang block
    def with_alts(s, canonical):
        s = re.sub(r'<!--hreflang-->.*?<!--/hreflang-->', '', s, flags=re.S)
        s = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{canonical}"><!--hreflang-->{alternates(None)}<!--/hreflang-->', s, count=1)
        return s
    open(SRC, "w", encoding="utf-8").write(with_alts(src, SITE + "/"))
    src, items, spans = collect()
    urls = [SITE + "/"]
    for code, (hl, d, hreflang, ogl, native) in LANGS.items():
        f = os.path.join(DIR, code + ".json")
        if not os.path.exists(f):
            continue
        tr = json.load(open(f, encoding="utf-8"))
        out, i, miss = [], 0, 0
        for a, b, kind, k, tags in spans:
            out.append(src[i:a]); i = b
            t = tr.get(k)
            if not t:
                miss += 1; out.append(src[a:b]); continue
            if kind == "attr":
                out.append(html.escape(html.unescape(t), quote=True))
            else:
                out.append(from_ph(t, tags))
        out.append(src[i:])
        s = "".join(out)
        s = s.replace('<html lang="en">', f'<html lang="{hl}" dir="{d}" data-page-lang="{code}">', 1)
        s = s.replace(f'<link rel="canonical" href="{SITE}/">', f'<link rel="canonical" href="{SITE}/{code}/">', 1)
        s = s.replace(f'<meta property="og:url" content="{SITE}/">', f'<meta property="og:url" content="{SITE}/{code}/"><meta property="og:locale" content="{ogl}">', 1)
        s = s.replace('<script src="/js/ui-i18n.js"></script>', '<script src="/js/ui-i18n.js"></script><script src="/js/dom-i18n.js" defer></script>', 1)
        os.makedirs(os.path.join(ROOT, code), exist_ok=True)
        open(os.path.join(ROOT, code, "index.html"), "w", encoding="utf-8").write(s)
        urls.append(f"{SITE}/{code}/")
        print(code, "missing", miss, "of", len(spans))
    # sitemap with hreflang
    alt = "".join(f'<xhtml:link rel="alternate" hreflang="{h}" href="{u}"/>' for h, u in [("en", SITE + "/"), ("x-default", SITE + "/")] + [(v[2], f"{SITE}/{k}/") for k, v in LANGS.items() if os.path.exists(os.path.join(DIR, k + ".json"))])
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    sm += "".join(f"<url><loc>{u}</loc>{alt}</url>\n" for u in urls) + f"<url><loc>{SITE}/terms/</loc></url>\n</urlset>\n"
    open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8").write(sm)


def build_all():
    build()
    import subprocess
    subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "js_i18n.py")], check=True)


if __name__ == "__main__":
    {"extract": extract, "build": build_all}[sys.argv[1]]()
