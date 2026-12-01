"""Build and check hand-drawn (Excalidraw-style) HTML slide decks.

new          create a starter deck
build        refresh engine, embed used Lucide icons and subset handwriting fonts (offline single file)
icons        search Lucide icon names by keyword
lib-preview  contact sheet of an Excalidraw library (.excalidrawlib path, URL or downloaded title)
lib-add      copy one library item into a deck as data-lib="<name>"
check        screenshot every slide, build an overview sheet and flag dense / repeated / icon-less pages
"""
from __future__ import annotations

import argparse
import base64
import difflib
import hashlib
import html
import io
import json
import os
from pathlib import Path
import re
import sys
import urllib.parse
import urllib.request
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from libraries import atomic_write, library_items, known_libraries, read_json, resolve_library, state_root

SKILL_DIR = Path(__file__).resolve().parent.parent
ENGINE_DIR = SKILL_DIR / "assets" / "sketch-deck"
EXCALIDRAW_NPM = "@excalidraw/excalidraw@0.18.0"
LUCIDE_NPM = "lucide-static@1.82.0"
JSDELIVR = "https://cdn.jsdelivr.net/npm/"
UA = {"User-Agent": "Excalidraw-Loop/deck"}
PUNCT = "，。、；：？！“”‘’（）《》〈〉【】—…·～「」『』①②③④⑤⑥⑦⑧⑨⑩→←↑↓×÷±≈≤≥°%‰✓✗"
CHROME_TEXT = "放映控制上一步下一步总览讲稿全屏这一页没有讲稿。"


def fetch(url: str, timeout=60) -> bytes:
    urls = [url]
    m = re.match(r"https://raw\.githubusercontent\.com/([^/]+)/([^/]+)/([^/]+)/(.+)", url)
    if m:  # GitHub raw is often slow from mainland networks; jsDelivr mirrors the same file
        urls.append(f"https://cdn.jsdelivr.net/gh/{m[1]}/{m[2]}@{m[3]}/{m[4]}")
    last = None
    for u in urls:
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=timeout) as r:
                return r.read()
        except Exception as error:  # try the mirror
            last = error
    raise RuntimeError(f"download failed: {url}: {last}")


# ---------------- blocks inside the HTML ----------------

def set_block(doc: str, tag: str, block_id: str, content: str, where: str, attrs: str = "") -> str:
    pattern = re.compile(rf'<{tag}[^>]*\bid="{block_id}"[^>]*>.*?</{tag}>', re.S)
    block = f'<{tag} id="{block_id}"{attrs}>{content}</{tag}>'
    if pattern.search(doc):
        return pattern.sub(lambda _: block, doc, count=1)
    anchor = {"head": "</head>", "head-start": None, "body": "</body>"}[where]
    if where == "head-start":
        m = re.search(r"<head[^>]*>", doc)
        return doc[:m.end()] + "\n" + block + doc[m.end():]
    i = doc.rfind(anchor)
    return doc[:i] + block + "\n" + doc[i:]


def get_json_block(doc: str, block_id: str) -> dict:
    m = re.search(rf'<script[^>]*\bid="{block_id}"[^>]*>(.*?)</script>', doc, re.S)
    if not m or not m.group(1).strip():
        return {}
    return json.loads(m.group(1))


def json_text(value) -> str:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


# ---------------- icons ----------------

def lucide_dir() -> Path:
    folder = state_root() / "icons" / LUCIDE_NPM.replace("@", "-")
    folder.mkdir(parents=True, exist_ok=True)
    for name in ("icon-nodes.json", "tags.json"):
        if not (folder / name).exists():
            (folder / name).write_bytes(fetch(JSDELIVR + LUCIDE_NPM + "/" + name, timeout=120))
    return folder


def icon_nodes() -> dict:
    return read_json(lucide_dir() / "icon-nodes.json")


def search_icons(query: str, limit: int):
    tags = read_json(lucide_dir() / "tags.json")
    terms = query.casefold().split()
    scored = []
    for name, words in tags.items():
        hay = [name] + list(words)
        score = 0
        for t in terms:
            if t == name or t in name.split("-"):
                score += 3
            elif any(t == w for w in hay):
                score += 2
            elif any(t in w for w in hay):
                score += 1
            else:
                score = -1
                break
        if score > 0:
            scored.append((-score, len(name), name))
    return [n for _, _, n in sorted(scored)[:limit]]


# ---------------- fonts ----------------

def font_dir() -> Path:
    folder = state_root() / "fonts" / "excalidraw-0.18.0"
    folder.mkdir(parents=True, exist_ok=True)
    kai_marker = folder / "wenkai-lite-1.7.0-ready"
    if not kai_marker.exists():
        with ZipFile(ENGINE_DIR / "vendor/wenkai-lite-regular.zip") as chunks:
            for name in chunks.namelist():
                if not re.fullmatch(r"WenKai-\d+\.woff2", name):
                    raise ValueError("Invalid bundled font chunk")
                atomic_write(folder / name, chunks.read(name))
        kai_marker.touch()
    marker = folder / "complete"
    if not marker.is_file():
        # A native renderer installation already contains both complete font families.
        for ready in (state_root() / "renderer").glob("*/ready"):
            fonts = ready.parent / "node_modules/@excalidraw/excalidraw/dist/prod/fonts"
            if all(list((fonts / family).glob("*.woff2")) for family in ("Xiaolai", "Excalifont")):
                for family in ("Xiaolai", "Excalifont"):
                    for chunk in (fonts / family).glob("*.woff2"):
                        if not (folder / chunk.name).exists():
                            atomic_write(folder / chunk.name, chunk.read_bytes())
                marker.touch()
                return folder
        tree = json.loads(fetch(f"https://data.jsdelivr.com/v1/packages/npm/{EXCALIDRAW_NPM}?structure=flat"))
        names = [f["name"] for f in tree["files"] if "/prod/fonts/" in f["name"] and re.search(r"/(Xiaolai|Excalifont)/", f["name"])]
        print(f"downloading {len(names)} handwriting font chunks (once) ...", file=sys.stderr)
        from concurrent.futures import ThreadPoolExecutor

        def get(name):
            target = folder / name.rsplit("/", 1)[1]
            if not target.exists():
                atomic_write(target, fetch(JSDELIVR + EXCALIDRAW_NPM + name, timeout=120))
        if not names:
            raise ValueError("Font package has no Excalifont or Xiaolai files")
        with ThreadPoolExecutor(12) as pool:
            list(pool.map(get, names))
        marker.touch()
    return folder


def font_index(folder: Path) -> dict:
    index_file = folder / "cmap-index.json"
    files = sorted(p.name for p in folder.glob("*.woff2"))
    if index_file.exists():
        index = read_json(index_file)
        if sorted(index) == files:
            return index
    from fontTools.ttLib import TTFont
    index = {}
    for name in files:
        with TTFont(folder / name) as font:
            index[name] = sorted(font.getBestCmap())
    atomic_write(index_file, json.dumps(index).encode("utf-8"))
    return index


def visible_text(doc: str) -> str:
    body = re.sub(r"<(script|style)\b.*?</\1>", " ", doc, flags=re.S)
    attrs = " ".join(re.findall(r'(?:data-label|title|aria-label|alt|placeholder)="([^"]*)"', doc))
    text = html.unescape(re.sub(r"<[^>]+>", " ", body)) + " " + html.unescape(attrs)
    for item in get_json_block(doc, "sk-lib").values():
        text += " ".join(str(e.get("text", "")) for e in item.get("elements", []))
    return text


def font_css(doc: str) -> tuple[str, int]:
    from fontTools import subset
    folder = font_dir()
    index = font_index(folder)
    wanted = {ord(c) for c in visible_text(doc) + PUNCT + CHROME_TEXT if not c.isspace()} | set(range(0x20, 0x7F))
    rules, total = [], 0
    for name, cps in index.items():
        family = "Notebook Kai" if name.startswith("WenKai-") else "Excalifont" if name.startswith("Excalifont") else "Xiaolai"
        hit = wanted.intersection(cps)
        if not hit:
            continue
        options = subset.Options()
        if family == "Notebook Kai":
            options.drop_tables += ["FFTM", "feat", "morx"]
        options.flavor = "woff2"
        options.layout_features = ["*"]
        font = subset.load_font(str(folder / name), options)
        sub = subset.Subsetter(options)
        sub.populate(unicodes=hit)
        sub.subset(font)
        buf = io.BytesIO()
        subset.save_font(font, buf, options)
        font.close()
        data = buf.getvalue()
        total += len(data)
        ranges = ",".join(f"U+{c:X}" for c in sorted(hit))
        rules.append(f'@font-face{{font-family:"{family}";src:url(data:font/woff2;base64,{base64.b64encode(data).decode()}) format("woff2");font-display:block;unicode-range:{ranges}}}')
    # Excalifont first so Latin glyphs come from it; Xiaolai covers CJK
    rules.sort(key=lambda r: 0 if '"Excalifont"' in r else 1)
    license_text = (ENGINE_DIR / "vendor/wenkai.LICENSE").read_text("utf-8")
    return "\n/*\n" + license_text + "\n*/\n" + "\n".join(rules) + "\n", total


# ---------------- build ----------------

def build(path: Path, fonts=True) -> dict:
    doc = path.read_text(encoding="utf-8")
    names = sorted(set(re.findall(r'data-icon="([a-z0-9-]+)"', doc)))
    nodes = icon_nodes() if names else {}
    missing = [n for n in names if n not in nodes]
    if missing:
        hints = {n: difflib.get_close_matches(n, nodes.keys(), 4, 0.5) for n in missing}
        raise SystemExit(f"unknown Lucide icons: {json.dumps(hints, ensure_ascii=False)}  (search: deck.py icons <word>)")
    doc = set_block(doc, "style", "sk-engine-css", "\n" + (ENGINE_DIR / "engine.css").read_text(encoding="utf-8"), "head-start")
    doc = set_block(doc, "script", "sk-icons", json_text({n: nodes[n] for n in names}), "body", ' type="application/json"')
    if not re.search(r'id="sk-lib"', doc):
        doc = set_block(doc, "script", "sk-lib", "{}", "body", ' type="application/json"')
    doc = set_block(doc, "script", "sk-rough", "\n" + (ENGINE_DIR / "vendor" / "rough.js").read_text(encoding="utf-8") + "\n", "body")
    doc = set_block(doc, "script", "sk-engine", "\n" + (ENGINE_DIR / "engine.js").read_text(encoding="utf-8"), "body")
    size = 0
    if fonts:
        css, size = font_css(doc)
        doc = set_block(doc, "style", "sk-fonts", css, "head-start")
    notices = {name: (ENGINE_DIR / "vendor" / (name + ".LICENSE")).read_text("utf-8")
               for name in ("rough", "lucide", "fonts")}
    if get_json_block(doc, "sk-lib"):
        notices["community"] = (SKILL_DIR / "assets/community/LICENSE").read_text("utf-8")
    doc = set_block(doc, "script", "sk-notices", json_text(notices), "body", ' type="application/json"')
    path.write_text(doc, encoding="utf-8")
    return {"deck": str(path), "icons": names, "font_bytes": size, "deck_bytes": path.stat().st_size}


STARTER = """<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<style>
/* deck-specific layout: one block per data-layout you use */
.cover .hero{{position:absolute;left:96px;top:190px;width:640px}}
.cover .art{{position:absolute;right:90px;top:150px}}
.closing{{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:34px}}
</style>
</head>
<body>
<main class="deck">

<section class="slide cover" id="cover" data-layout="cover" data-folio="none">
  <p class="label c-gray abs" style="left:100px;top:120px">日期 · 场合</p>
  <h1 class="hero"><span class="ul">{title}</span></h1>
  <div class="art"><i class="ic" data-icon="presentation" style="--s:300px"></i></div>
  <aside class="notes">讲稿写在这里，不放到画面上。</aside>
</section>

<section class="slide closing" id="closing" data-layout="closing" data-folio="none">
  <i class="ic" data-icon="sparkles" style="--s:120px;color:var(--orange)"></i>
  <h2 class="hero" style="font-size:76px">一句话收尾</h2>
  <p class="lead c-gray">谢谢</p>
</section>

</main>
</body>
</html>
"""


# ---------------- Excalidraw libraries ----------------

KEEP = ("type", "x", "y", "width", "height", "angle", "strokeColor", "backgroundColor", "fillStyle", "strokeWidth", "strokeStyle",
        "roughness", "opacity", "seed", "points", "startArrowhead", "endArrowhead", "text", "fontSize", "textAlign")


def normalize_item(elements):
    live = [e for e in elements if not e.get("isDeleted") and e.get("type") != "image"]
    if not live:
        raise ValueError("This item has no vector elements for HTML export")
    xs, ys = [], []
    for e in live:
        if e.get("points"):
            xs += [e["x"] + p[0] for p in e["points"]]
            ys += [e["y"] + p[1] for p in e["points"]]
        xs += [e["x"], e["x"] + e.get("width", 0)]
        ys += [e["y"], e["y"] + e.get("height", 0)]
    x0, y0 = min(xs), min(ys)
    out = []
    for e in live:
        n = {k: e[k] for k in KEEP if k in e and e[k] is not None}
        n["x"] = round(e["x"] - x0, 2)
        n["y"] = round(e["y"] - y0, 2)
        if e.get("roundness") or e.get("strokeSharpness") == "round":
            n["roundness"] = 1
        if "points" in n:
            n["points"] = [[round(p[0], 2), round(p[1], 2)] for p in n["points"]]
        out.append(n)
    return {"w": round(max(xs) - x0, 2), "h": round(max(ys) - y0, 2), "elements": out}


def lib_add(deck: Path, name: str, source: str, index: int) -> dict:
    lib_path, meta = resolve_library(source)
    items = library_items(lib_path)
    if not 0 <= index < len(items):
        raise SystemExit(f"index {index} out of range 0..{len(items) - 1}")
    item = normalize_item(items[index][1])
    item["source"] = {k: meta.get(k) for k in ("title", "author", "license", "url") if meta.get(k)}
    item["source"]["index"] = index
    doc = deck.read_text(encoding="utf-8")
    lib = get_json_block(doc, "sk-lib")
    lib[name] = item
    doc = set_block(doc, "script", "sk-lib", json_text(lib), "body", ' type="application/json"')
    deck.write_text(doc, encoding="utf-8")
    return {"deck": str(deck), "name": name, "source": item["source"], "elements": len(item["elements"]), "use": f'<i class="ic" data-lib="{name}" style="--s:160px"></i>'}


# ---------------- browser checks ----------------

def browser():
    from playwright.sync_api import sync_playwright
    pw = sync_playwright().start()
    return pw, pw.chromium.launch()


def open_deck(page, path: Path):
    page.goto(path.resolve().as_uri())
    page.wait_for_function("window.skDeck && document.fonts.status === 'loaded'", timeout=30000)
    page.wait_for_timeout(400)


def lib_preview(source: str, out: Path | None, offset: int, limit: int) -> dict:
    lib_path, meta = resolve_library(source)
    if offset < 0 or not 1 <= limit <= 18:
        raise ValueError("Use --offset >= 0 and --limit 1..18 for each contact sheet")
    items = library_items(lib_path)[offset:offset + limit]
    if not items:
        raise ValueError("No items at that offset")
    lib = {f"i{offset + j}": normalize_item(els) for j, (_, els) in enumerate(items) if any(not e.get("isDeleted") and e.get("type") != "image" for e in els)}
    cells = "".join(
        f'<div class="cell"><i class="ic" data-lib="{k}"></i><span class="small">{k[1:]} {html.escape(items[int(k[1:]) - offset][0][:22])}</span></div>'
        for k in lib)
    doc = STARTER.format(title="library preview").split("<main")[0] + (
        '<main class="deck"><section class="slide" id="sheet" data-folio="none" style="padding:24px;display:grid;'
        'grid-template-columns:repeat(6,1fr);gap:8px;align-content:start">' + cells + "</section></main></body></html>")
    doc = doc.replace("</style>", ".cell{display:flex;flex-direction:column;align-items:center;justify-content:end;height:216px;border:1px dashed #dee2e6}"
                      ".cell .ic{width:150px;max-height:170px}.cell .ic svg{max-height:170px}</style>")
    tmp = state_root() / "deck-previews" / (hashlib.sha1(str(lib_path).encode()).hexdigest()[:12] + f"-{offset}.html")
    tmp.parent.mkdir(parents=True, exist_ok=True)
    doc = set_block(doc, "script", "sk-lib", json_text(lib), "body", ' type="application/json"')
    tmp.write_text(doc, encoding="utf-8")
    build(tmp, fonts=False)
    out = out or tmp.with_suffix(".png")
    pw, b = browser()
    try:
        page = b.new_page(viewport={"width": 1280, "height": 720})
        open_deck(page, tmp)
        page.locator(".slide.on").screenshot(path=str(out))
    finally:
        b.close()
        pw.stop()
    return {"library": meta.get("title"), "file": str(lib_path), "items_total": len(library_items(lib_path)),
            "shown": f"{offset}..{offset + len(items) - 1}", "preview": str(out),
            "next": f"deck.py lib-add DECK.html NAME \"{source}\" INDEX"}


REPORT_JS = r"""
(i) => {
  const s = window.skDeck.slides[i];
  const own = el => !el.closest('[data-sk-gen]') && !el.closest('aside.notes');
  const textOf = el => [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').replace(/\s+/g, '');
  let chars = 0, small = [], overflow = [];
  const sr = s.getBoundingClientRect();
  s.querySelectorAll('*').forEach(el => {
    if (!own(el) || el.closest('svg.sk') && el.tagName.toLowerCase() !== 'text') return;
    const t = textOf(el);
    if (!t) return;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') return;
    chars += t.length;
    const px = parseFloat(cs.fontSize);
    if (px < 21 && t.length > 6 && !el.matches('.src')) small.push(t.slice(0, 18));
    const r = el.getBoundingClientRect();
    if (r.right > sr.right + 2 || r.bottom > sr.bottom + 2 || r.left < sr.left - 2 || r.top < sr.top - 2) overflow.push(t.slice(0, 18));
    if (el.scrollWidth > el.clientWidth + 3 && cs.overflow !== 'visible') overflow.push(t.slice(0, 18));
  });
  const visuals = s.querySelectorAll('.ic, svg.sk, table').length;
  const fonts = [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/"/g, ''));
  const embeddedFonts = [...new Set([...document.fonts].map(f => f.family.replace(/"/g, '')))];
  return { index: i + 1, id: s.id, layout: s.dataset.layout || '', chars, small, overflow, visuals,
           table: !!s.querySelector('table'), embeddedFonts, steps: +s.dataset.steps || 0, fonts: [...new Set(fonts)] };
}
"""


def ink_mask(png: bytes):
    from PIL import Image, ImageFilter
    img = Image.open(io.BytesIO(png)).convert("L").resize((64, 36))
    img = img.point(lambda v: 255 if v < 225 else 0).filter(ImageFilter.MaxFilter(3))
    return [1 if v else 0 for v in img.tobytes()]


def jaccard(a, b):
    inter = sum(x & y for x, y in zip(a, b))
    union = sum(x | y for x, y in zip(a, b))
    return inter / union if union else 0


def check(path: Path, out: Path | None) -> dict:
    from PIL import Image
    out = out or path.with_name(path.stem + "-check")
    out.mkdir(parents=True, exist_ok=True)
    pw, b = browser()
    shots, pages = [], []
    try:
        page = b.new_page(viewport={"width": 1280, "height": 720})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: m.type in ("warning", "error") and errors.append(m.text))
        open_deck(page, path)
        count = page.evaluate("skDeck.count")
        for i in range(count):
            page.evaluate(f"skDeck.go({i}, 99)")
            page.wait_for_timeout(250)
            png = page.locator(".slide.on").screenshot(animations="disabled")
            (out / f"p{i + 1:02d}.png").write_bytes(png)
            shots.append(png)
            pages.append(page.evaluate(REPORT_JS, i))
    finally:
        b.close()
        pw.stop()
    # overview sheet
    cols, tw, th, pad = 4, 400, 225, 14
    rows = (len(shots) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (tw + pad) + pad, rows * (th + pad) + pad), "#e9e8e3")
    for i, png in enumerate(shots):
        im = Image.open(io.BytesIO(png)).convert("RGB").resize((tw, th))
        sheet.paste(im, (pad + (i % cols) * (tw + pad), pad + (i // cols) * (th + pad)))
    sheet.save(out / "overview.png")
    # warnings
    masks = [ink_mask(p) for p in shots]
    warnings = []
    seen = {}
    for p in pages:
        n = p["index"]
        if p["layout"]:
            if p["layout"] in seen:
                warnings.append(f"p{n}: data-layout \"{p['layout']}\" 与 p{seen[p['layout']]} 重复，换一种构图或合并")
            seen.setdefault(p["layout"], n)
        else:
            warnings.append(f"p{n}: 缺少 data-layout")
        if p["chars"] > 110 and not p["table"]:
            warnings.append(f"p{n}: 画面文字 {p['chars']} 字，偏多；把解释移到讲稿")
        if len(p["small"]) > 2:
            warnings.append(f"p{n}: {len(p['small'])} 段小字解释 {p['small'][:3]}，删掉或并入标签")
        if p["visuals"] == 0:
            warnings.append(f"p{n}: 没有图标或手绘图")
        if p["overflow"]:
            warnings.append(f"p{n}: 可能溢出 {p['overflow'][:3]}")
    for i in range(len(masks)):
        for j in range(i + 1, len(masks)):
            sim = jaccard(masks[i], masks[j])
            if sim > 0.62:
                warnings.append(f"p{i + 1} 与 p{j + 1}: 构图相似度 {sim:.2f}，检查是否重复排版")
    fonts = set(pages[0]["embeddedFonts"]) if pages else set()
    if not {"Excalifont", "Notebook Kai", "Xiaolai"} <= fonts:
        warnings.append("缺少离线手写字体；运行 deck.py build")
    if errors:
        warnings.append(f"浏览器报错：{errors[:5]}")
    report = {"deck": str(path), "pages": len(pages), "overview": str(out / "overview.png"), "shots": str(out),
              "warnings": warnings, "detail": pages}
    (out / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    return report


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("new"); p.add_argument("out", type=Path); p.add_argument("--title", default="标题")
    p = sub.add_parser("build"); p.add_argument("deck", type=Path); p.add_argument("--no-fonts", action="store_true")
    p = sub.add_parser("icons"); p.add_argument("query", nargs="+"); p.add_argument("--limit", type=int, default=24)
    p = sub.add_parser("lib-preview"); p.add_argument("source"); p.add_argument("--out", type=Path)
    p.add_argument("--offset", type=int, default=0); p.add_argument("--limit", type=int, default=18)
    p = sub.add_parser("lib-add"); p.add_argument("deck", type=Path); p.add_argument("name"); p.add_argument("source"); p.add_argument("index", type=int)
    p = sub.add_parser("check"); p.add_argument("deck", type=Path); p.add_argument("--out", type=Path)
    a = ap.parse_args()
    if a.cmd == "new":
        if a.out.exists():
            raise SystemExit(f"{a.out} exists; choose a new path")
        a.out.parent.mkdir(parents=True, exist_ok=True)
        a.out.write_text(STARTER.format(title=html.escape(a.title)), encoding="utf-8")
        result = build(a.out)
    elif a.cmd == "build":
        result = build(a.deck, fonts=not a.no_fonts)
    elif a.cmd == "icons":
        result = {"query": " ".join(a.query), "icons": search_icons(" ".join(a.query), a.limit),
                  "use": '<i class="ic" data-icon="NAME" style="--s:72px"></i>'}
    elif a.cmd == "lib-preview":
        result = lib_preview(a.source, a.out, a.offset, a.limit)
    elif a.cmd == "lib-add":
        result = lib_add(a.deck, a.name, a.source, a.index)
    else:
        result = check(a.deck, a.out)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
