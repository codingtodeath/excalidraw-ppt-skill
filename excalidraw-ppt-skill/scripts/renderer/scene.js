import {
  convertToExcalidrawElements, exportToCanvas, getCommonBounds, restoreElements
} from "@excalidraw/excalidraw";

const live = elements => elements.filter(e => !e.isDeleted);
const uid = () => crypto.randomUUID();
const style = { strokeColor: "#343a40", strokeWidth: 2, roughness: 1, fillStyle: "hachure" };

function finite(value, name) {
  if (!Number.isFinite(value)) throw new Error("Expected a number for " + name);
  return value;
}

function sizeFromPoints(element) {
  const { points } = element;
  if (!points?.length) return;
  let [left, top] = points[0], right = left, bottom = top;
  for (const [x, y] of points) {
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  element.width = right - left;
  element.height = bottom - top;
}

function add(scene, specs) {
  if (!Array.isArray(specs) || !specs.length) throw new Error("add requires elements");
  const ids = new Set(scene.elements.map(e => e.id));
  const batch = specs.map(s => {
    if (!s.type || (s.id && ids.has(s.id))) throw new Error("Missing type or duplicate id: " + s.id);
    if (s.id) ids.add(s.id);
    const element = { ...style, ...s };
    if (s.type === "text") element.fontFamily ??= 5;
    if (s.label) element.label = { fontFamily: 5, ...s.label };
    return element;
  });
  // The converter resolves binding endpoints within the supplied batch.
  for (const s of batch) {
    for (const end of [s.start, s.end]) {
      if (end?.id && !batch.some(b => b.id === end.id)) {
        throw new Error("Put bound shapes and their connecting arrow in one add batch");
      }
    }
  }
  const elements = convertToExcalidrawElements(batch, { regenerateIds: false });
  for (const e of elements) {
    if (["line", "arrow", "freedraw"].includes(e.type)) sizeFromPoints(e);
  }
  scene.elements.push(...elements);
}

function insertLibrary(scene, op) {
  if (!op.key || scene.elements.some(e => !e.isDeleted && e.customData?.libraryInstance === op.key))
    throw new Error("library requires a unique instance key");
  const items = live(restoreElements(op.members, null, { repairBindings: true }));
  if (!items.length) throw new Error("Empty library item");
  const [x0, y0, x1] = getCommonBounds(items);
  const scale = op.width === undefined ? 1 : finite(op.width, "width") / Math.max(1, x1 - x0);
  if (scale <= 0) throw new Error("width must be positive");
  const ids = new Map(items.map(e => [e.id, uid()]));
  const groups = new Map();
  const outer = uid();
  for (const e of items) {
    e.id = ids.get(e.id);
    e.x = finite(op.x ?? 0, "x") + (e.x - x0) * scale;
    e.y = finite(op.y ?? 0, "y") + (e.y - y0) * scale;
    e.width *= scale; e.height *= scale;
    if (e.points) e.points = e.points.map(([x, y]) => [x * scale, y * scale]);
    if (e.fontSize) e.fontSize *= scale;
    for (const k of ["containerId", "frameId"]) if (e[k]) e[k] = ids.get(e[k]) ?? null;
    for (const k of ["startBinding", "endBinding"]) {
      if (e[k]) e[k] = ids.has(e[k].elementId)
        ? { ...e[k], elementId: ids.get(e[k].elementId), gap: (e[k].gap ?? 0) * scale } : null;
    }
    e.boundElements = (e.boundElements ?? []).filter(b => ids.has(b.id)).map(b => ({ ...b, id: ids.get(b.id) }));
    e.groupIds = (e.groupIds ?? []).map(id => {
      if (!groups.has(id)) groups.set(id, uid());
      return groups.get(id);
    }).concat(outer);
    e.customData = { ...e.customData, libraryInstance: op.key, librarySource: op.sourceInfo };
    // Scene ordering is assigned in the destination, independent of the library's order keys.
    delete e.index;
  }
  scene.elements.push(...items);
}

function modify(scene, op) {
  const elements = live(scene.elements);
  const targets = elements.filter(e => e.id === op.target || e.customData?.libraryInstance === op.target);
  if (!targets.length) throw new Error("Unknown target: " + op.target);
  const ids = new Set(targets.map(e => e.id));
  for (const e of elements) if (ids.has(e.containerId)) ids.add(e.id);
  const touch = e => {
    e.version = (e.version ?? 0) + 1; e.versionNonce = Math.floor(Math.random() * 2147483647);
    e.updated = Date.now();
  };
  if (op.op === "update") {
    if (targets.length !== 1) throw new Error("Use the member id to edit a library element");
    const e = targets[0], allowed = ["text","fontSize","fontFamily","strokeColor","backgroundColor","strokeWidth",
      "strokeStyle","fillStyle","roughness","opacity","angle"];
    for (const [k, v] of Object.entries(op.set ?? {})) {
      if (!allowed.includes(k)) throw new Error("Unsupported update field: " + k);
      if (["text","fontSize","fontFamily"].includes(k) && e.type !== "text") throw new Error("Use the text element id");
      e[k] = v;
    }
    if (e.type === "text") {
      if (op.set.text !== undefined) e.originalText = e.text;
      const refresh = restoreElements(elements, null, { refreshDimensions: true, repairBindings: true });
      for (const fixed of refresh.filter(f => f.id === e.id || f.id === e.containerId)) {
        const original = elements.find(f => f.id === fixed.id);
        for (const k of ["x","y","width","height","text","baseline"]) if (k in fixed) original[k] = fixed[k];
        if (original !== e) touch(original);
      }
    }
    touch(e);
    return;
  }
  if (op.op === "delete") {
    for (const e of elements) {
      if (ids.has(e.id)) { e.isDeleted = true; touch(e); continue; }
      let changed = false;
      for (const k of ["startBinding", "endBinding"]) {
        if (ids.has(e[k]?.elementId)) { e[k] = null; changed = true; }
      }
      if (ids.has(e.frameId)) { e.frameId = null; changed = true; }
      if (e.boundElements?.some(b => ids.has(b.id))) {
        e.boundElements = e.boundElements.filter(b => !ids.has(b.id)); changed = true;
      }
      if (changed) touch(e);
    }
    return;
  }
  const dx = finite(op.dx ?? 0, "dx"), dy = finite(op.dy ?? 0, "dy");
  for (const e of elements) {
    if (ids.has(e.id)) { e.x += dx; e.y += dy; touch(e); continue; }
    const start = ids.has(e.startBinding?.elementId), end = ids.has(e.endBinding?.elementId);
    if (!start && !end) continue;
    if (start && end) { e.x += dx; e.y += dy; }
    else {
      if (e.angle || e.elbowed) throw new Error("Adjust rotated or elbowed connectors together in a native scene revision");
      const points = e.points.map(([x,y], i) => {
        const shift = (start && i === 0) || (end && i === e.points.length - 1);
        return [x + (shift ? dx : 0), y + (shift ? dy : 0)];
      });
      const [ox, oy] = points[0];
      e.x += ox; e.y += oy; e.points = points.map(([x,y]) => [x-ox,y-oy]);
      sizeFromPoints(e);
    }
    touch(e);
  }
}

// Text measurements in the converter use the currently loaded browser fonts.
async function loadEditFonts(scene, operations) {
  const samples = new Map();
  const collect = (text, family = 5) => {
    if (!text) return;
    if (!samples.has(family)) samples.set(family, new Set());
    for (const char of text) samples.get(family).add(char);
  };
  for (const op of operations) {
    for (const s of op.elements ?? []) {
      collect(s.text, s.fontFamily);
      if (s.label) collect(s.label.text, s.label.fontFamily);
    }
    if (op.op === "update") {
      const e = scene.elements.find(e => e.id === op.target);
      if (e?.type === "text") collect(op.set.text ?? e.originalText ?? e.text, op.set.fontFamily ?? e.fontFamily);
    }
  }
  if (samples.size) {
    const specs = Array.from(samples, ([fontFamily, chars]) =>
      ({type:"text", x:0, y:0, fontSize:14, fontFamily, text:Array.from(chars).join("")}));
    await exportToCanvas({elements:convertToExcalidrawElements(specs), files:{}, maxWidthOrHeight:8});
  }
}

window.changeScene = async ({scene, operations}) => {
  await loadEditFonts(scene, operations);
  for (const op of operations) {
    if (op.op === "add") add(scene, op.elements);
    else if (op.op === "library") insertLibrary(scene, op);
    else if (["update","move","delete"].includes(op.op)) modify(scene, op);
    else throw new Error("Unknown operation: " + op.op);
  }
  // Keep fresh elements in file order when subsequent add batches have their own indices.
  if (operations.some(op => op.op === "add" || op.op === "library")) {
    const ordered = restoreElements(scene.elements, null);
    const indices = new Map(ordered.map(e => [e.id, e.index]));
    for (const e of scene.elements) if (indices.has(e.id)) e.index = indices.get(e.id);
  }
  return scene;
};

window.previewScene = async scene => {
  const elements = live(restoreElements(scene.elements, null, {repairBindings: true}));
  if (!elements.length) throw new Error("The scene has no visible elements");
  const canvas = await exportToCanvas({elements, files: scene.files ?? {}, exportPadding: 32, maxWidthOrHeight: 2000,
    appState: {...scene.appState, exportBackground: true, exportWithDarkMode: false}});
  return canvas.toDataURL("image/png").split(",")[1];
};
