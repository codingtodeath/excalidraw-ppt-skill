"""Create, inspect, preview and revise native .excalidraw files using the official renderer."""
import argparse
import base64
from contextlib import contextmanager
import hashlib
from io import BytesIO
import json
from pathlib import Path
import shutil
import subprocess
import sys
from urllib.parse import unquote, urlsplit

from libraries import atomic_write, bundled, community, library_items, read_json, resolve_library, state_root

RENDERER = Path(__file__).resolve().parent / "renderer"
RUNTIME_FILES = ("package.json", "package-lock.json", "scene.js", "build.mjs")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def runtime_dir():
    key = hashlib.sha256()
    for name in RUNTIME_FILES:
        key.update((RENDERER / name).read_bytes())
    return state_root() / "renderer" / key.hexdigest()[:16]


def setup():
    from filelock import FileLock
    target = runtime_dir()
    target.mkdir(parents=True, exist_ok=True)
    with FileLock(str(target / "setup.lock"), timeout=600):
        if not (target / "ready").exists():
            node, npm = shutil.which("node"), shutil.which("npm.cmd" if sys.platform == "win32" else "npm")
            if not npm or not node:
                raise ValueError("Install Node.js 20.19+ with npm, then rerun setup")
            for name in RUNTIME_FILES:
                shutil.copyfile(RENDERER / name, target / name)
            subprocess.run([npm, "ci", "--no-audit", "--no-fund"], cwd=target, check=True)
            subprocess.run([node, "build.mjs"], cwd=target, check=True)
            (target / "ready").touch()
    return {"ready": True, "renderer": str(target)}


@contextmanager
def renderer():
    from playwright.sync_api import sync_playwright
    target = runtime_dir()
    if not (target / "ready").exists():
        raise ValueError("Run python scripts/excalidraw.py setup first")
    fonts = (target / "node_modules/@excalidraw/excalidraw/dist/prod/fonts").resolve()
    origin = "http://localhost"
    def serve(route):
        url = urlsplit(route.request.url)
        path = unquote(url.path)
        if url.netloc != "localhost":
            return route.abort()
        if path == "/":
            return route.fulfill(content_type="text/html", body=(
                '<meta charset="utf-8"><script>window.EXCALIDRAW_ASSET_PATH="/"</script>'
                '<script type="module" src="/runtime.js"></script>'))
        if path == "/runtime.js":
            return route.fulfill(content_type="text/javascript", path=str(target / "runtime.js"))
        if path.startswith("/fonts/"):
            file = (fonts / path[7:]).resolve()
            if file.is_relative_to(fonts) and file.is_file() and file.suffix == ".woff2":
                return route.fulfill(content_type="font/woff2", path=str(file))
        return route.abort()
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        try:
            page = browser.new_page()
            page.route("**/*", serve)
            page.goto(origin)
            page.wait_for_function("typeof window.previewScene === 'function'")
            yield page
        finally:
            browser.close()


def load_scene(data):
    scene = json.loads(data)
    if scene.get("type") != "excalidraw" or not isinstance(scene.get("elements"), list):
        raise ValueError("Expected a native .excalidraw JSON scene")
    return scene


def drawing_path(name):
    path = Path(name).expanduser().resolve()
    if path.suffix.lower() != ".excalidraw":
        raise ValueError("Use a native .excalidraw output path")
    return path


def inspect(path):
    data = path.read_bytes()
    scene = load_scene(data)
    fields = ("id","type","text","x","y","width","height","fontSize","containerId","startBinding","endBinding","customData")
    return {"revision": digest(data), "elements": [{k: e[k] for k in fields if k in e}
            for e in scene["elements"] if not e.get("isDeleted")]}


def prepare(operations):
    if not isinstance(operations, list):
        raise ValueError("Expected an operations array")
    for op in operations:
        if op.get("op") != "library":
            continue
        path, meta = resolve_library(op["source"])
        items = library_items(path)
        i = op["index"]
        if type(i) is not int or not 0 <= i < len(items):
            raise ValueError("Library index out of range")
        op["members"] = items[i][1]
        images = {e.get("fileId") for e in op["members"] if e.get("type") == "image" and not e.get("isDeleted")}
        if images:
            library = read_json(path)
            files = library.get("files", {})
            if library.get("version") == 2:
                files = {**files, **library["libraryItems"][i].get("files", {})}
            if not images <= files.keys():
                raise ValueError("Library item is missing embedded image data. Choose a complete item.")
            op["images"] = {file_id:files[file_id] for file_id in images}
        op["sourceInfo"] = {k:meta[k] for k in ("title","author","url","license") if k in meta}
        op["sourceInfo"]["index"] = i
    return operations


def png(page, scene):
    if not any(not e.get("isDeleted") for e in scene["elements"]):
        from PIL import Image
        stream = BytesIO()
        Image.new("RGB", (640, 360), scene.get("appState", {}).get("viewBackgroundColor") or "white").save(stream, "PNG")
        return stream.getvalue()
    return base64.b64decode(page.evaluate("s => window.previewScene(s)", scene))


def render(path, output):
    from filelock import FileLock
    if output.suffix.lower() != ".png":
        raise ValueError("Use a .png preview path")
    data = path.read_bytes()
    with renderer() as page:
        preview = png(page, load_scene(data))
    with FileLock(str(path) + ".lock", timeout=15):
        if path.read_bytes() != data:
            raise ValueError("Drawing changed during render. Render the latest revision.")
        atomic_write(output, preview)
    return {"revision": digest(data), "preview": str(output)}


def change(path, request, create):
    from filelock import FileLock
    path.parent.mkdir(parents=True, exist_ok=True)
    previous = None if create else path.read_bytes()
    if create and path.exists():
        raise ValueError("Drawing already exists")
    if not create and request.get("base_revision") != digest(previous):
        raise ValueError("Revision conflict. Inspect the latest drawing before revising.")
    scene = ({"type":"excalidraw","version":2,"source":"https://excalidraw.com",
              "elements":[], "appState":{"viewBackgroundColor":"#ffffff"}, "files":{}}
             if create else load_scene(previous))
    operations = prepare(request["operations"])
    for op in operations:
        for file_id, image in op.pop("images", {}).items():
            files = scene.setdefault("files", {})
            if file_id in files and files[file_id].get("dataURL") != image.get("dataURL"):
                raise ValueError("Conflicting embedded image id")
            files.setdefault(file_id, image)
    with renderer() as page:
        result = page.evaluate("args => window.changeScene(args)", {"scene":scene,"operations":operations})
        data = (json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False) + "\n").encode()
        preview = png(page, result)
    history = state_root() / "history" / digest(str(path).encode())
    history.mkdir(parents=True, exist_ok=True)
    output = path.with_suffix(".png")
    with FileLock(str(path) + ".lock", timeout=15):
        if (path.read_bytes() if path.exists() else None) != previous:
            raise ValueError("Revision conflict. Inspect the latest drawing before revising.")
        snapshot = None
        if previous is not None:
            snapshot = history / (digest(previous) + ".excalidraw")
            atomic_write(snapshot, previous)
        atomic_write(path, data)
        atomic_write(output, preview)
    return {"source": str(path), "revision": digest(data), "preview": str(output),
            "previous": str(snapshot) if snapshot else None}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="cmd", required=True)
    commands.add_parser("setup")
    commands.add_parser("libraries")
    p = commands.add_parser("community")
    p.add_argument("--query", required=True)
    p.add_argument("--limit", type=int, default=20)
    p = commands.add_parser("items")
    p.add_argument("source")
    commands.add_parser("inspect").add_argument("drawing")
    p = commands.add_parser("render")
    p.add_argument("drawing")
    p.add_argument("--out", type=Path)
    for name in ("create", "patch"):
        p = commands.add_parser(name)
        p.add_argument("drawing")
        p.add_argument("request", type=Path)
    args = parser.parse_args()
    if args.cmd == "setup":
        result = setup()
    elif args.cmd == "libraries":
        result = bundled()
    elif args.cmd == "community":
        result = community(args.query, args.limit)
    elif args.cmd == "items":
        path, meta = resolve_library(args.source)
        result = [{"index":i, "name":name, "elements":len(els)}
                  for i,(name,els) in enumerate(library_items(path)) if str(i) not in meta.get("duplicates", {})]
    else:
        path = drawing_path(args.drawing)
        if args.cmd == "inspect":
            result = inspect(path)
        elif args.cmd == "render":
            result = render(path, args.out or path.with_suffix(".png"))
        else:
            result = change(path, read_json(args.request), args.cmd == "create")
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    try:
        main()
    except (ValueError, OSError, KeyError, subprocess.CalledProcessError) as exc:
        sys.exit(str(exc))

