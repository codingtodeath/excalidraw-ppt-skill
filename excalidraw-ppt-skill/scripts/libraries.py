"""Native Excalidraw libraries shared by the drawing and slide tools."""
import hashlib
import json
import os
from pathlib import Path
import tempfile
import urllib.parse
import urllib.request

ASSETS = Path(__file__).resolve().parents[1] / "assets" / "community"
DIRECTORY = "https://libraries.excalidraw.com/"


def state_root():
    cache = Path(os.environ.get("XDG_CACHE_HOME", Path.home() / ".cache"))
    return Path(os.environ.get("EXCALIDRAW_LOOP_STATE", cache / "excalidraw-loop")).expanduser()


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8-sig"))


def atomic_write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as stream:
        tmp = Path(stream.name)
        try:
            stream.write(data)
        except Exception:
            stream.close()
            tmp.unlink(missing_ok=True)
            raise
    try:
        tmp.replace(path)
    finally:
        tmp.unlink(missing_ok=True)


def bundled():
    return read_json(ASSETS / "catalog.json")["libraries"]


def known_libraries():
    found = [(m["title"], ASSETS / m["file"], m) for m in bundled()]
    for p in sorted((state_root() / "library-downloads").glob("*.source.json")):
        m = read_json(p)
        f = p.with_name(p.name.replace(".source.json", ".excalidrawlib"))
        if f.is_file():
            found.append((m["title"], f, m))
    return found


def library_items(path):
    data = read_json(path)
    if data.get("type") != "excalidrawlib":
        raise ValueError("Expected an .excalidrawlib Download file")
    if data.get("version") == 1:
        return [("", els) for els in data["library"]]
    if data.get("version") == 2:
        return [(it.get("name") or "", it["elements"]) for it in data["libraryItems"]]
    raise ValueError("Unsupported library version")


def fetch(url):
    if urllib.parse.urlparse(url).scheme != "https":
        raise ValueError("Use an HTTPS download URL")
    with urllib.request.urlopen(url, timeout=35) as response:
        data = response.read(32 * 1024**2 + 1)
    if len(data) > 32 * 1024**2:
        raise ValueError("Library exceeds 32 MiB")
    return data


def community(query, limit=20):
    entries = json.loads(fetch(DIRECTORY + "libraries.json"))
    terms = query.casefold().split()
    return [dict(title=e["name"], author=", ".join(a["name"] for a in e["authors"]),
                 url=DIRECTORY + "libraries/" + urllib.parse.quote(e["source"]), license="MIT")
            for e in entries if all(t in " ".join([e["name"], e.get("description",""),
                       *e.get("itemNames", [])]).casefold() for t in terms)][:limit]


def resolve_library(source):
    libs = known_libraries()
    for title, path, meta in libs:
        if source.casefold() in (title.casefold(), path.stem.casefold()) or source == meta.get("url"):
            return path, meta
    if source.startswith("https://"):
        data = fetch(source)
        obj = json.loads(data)
        if obj.get("type") != "excalidrawlib" or obj.get("version") not in (1, 2):
            raise ValueError("Expected the library Download URL")
        sha = hashlib.sha256(data).hexdigest()
        path = state_root() / "library-downloads" / (sha + ".excalidrawlib")
        parts = urllib.parse.urlsplit(source)
        title = Path(urllib.parse.unquote(parts.path)).stem
        meta = dict(title=title, url=source, sha256=sha)
        if parts.netloc == "libraries.excalidraw.com" and parts.path.startswith("/libraries/"):
            for entry in json.loads(fetch(DIRECTORY + "libraries.json")):
                if "/libraries/" + entry["source"] == urllib.parse.unquote(parts.path):
                    meta.update(title=entry["name"], author=", ".join(a["name"] for a in entry["authors"]), license="MIT")
                    break
        atomic_write(path, data)
        atomic_write(path.with_suffix(".source.json"), json.dumps(meta, ensure_ascii=False).encode())
        return path, meta
    path = Path(source).expanduser()
    if path.is_file():
        meta = next((m for _, p, m in libs if p.resolve() == path.resolve()), {"title": path.stem})
        return path, meta
    raise ValueError("Unknown library. Use libraries, a local .excalidrawlib file, or an HTTPS Download URL: " + source)
