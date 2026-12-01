/* Sketch deck playback engine. */
(() => {
  'use strict';
  const W = 1280, H = 720, NS = 'http://www.w3.org/2000/svg';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const readJSON = id => { try { return JSON.parse($('#' + id)?.textContent || '{}'); } catch (e) { console.warn(id, e); return {}; } };
  const ICONS = readJSON('sk-icons'), LIB = readJSON('sk-lib');
  const rc = rough.svg(document.createElementNS(NS, 'svg'));
  const deck = $('.deck');
  const slides = $$('.slide', deck);
  const rootStyle = getComputedStyle(document.documentElement);

  // ---------- helpers ----------
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) % 2147483646 + 1; };
  const color = (v, el) => {
    if (!v || v === 'currentColor') return el ? getComputedStyle(el).color : rootStyle.getPropertyValue('--ink2').trim();
    if (/^[a-z]+\d?$/.test(v)) { const c = rootStyle.getPropertyValue('--' + v).trim(); if (c) return c; }
    return v;
  };
  const svgEl = (tag, attrs = {}) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const finish = (g, extra) => {
    g.querySelectorAll('path').forEach(p => {
      const s = p.getAttribute('stroke');
      // dashed strokes keep their real length (pathLength would stretch the dashes); they fade in instead of drawing
      if (s && s !== 'none' && !p.hasAttribute('stroke-dasharray')) { p.setAttribute('pathLength', '1'); p.classList.add('sk-p'); }
    });
    if (extra) for (const k in extra) g.setAttribute(k, extra[k]);
    return g;
  };
  const opts = (seed, o = {}) => Object.assign({ seed, roughness: 1, bowing: 1, strokeWidth: 2, stroke: color('ink2'), fillStyle: 'hachure', hachureAngle: -41, hachureGap: 7, fillWeight: 1.3 }, o);
  const fillOpts = (el, fallbackStyle = 'hachure') => {
    const f = el.dataset.fill;
    if (!f) return {};
    return { fill: color(f), fillStyle: el.dataset.fs || fallbackStyle };
  };
  const roundRect = (x, y, w, h, r) => {
    r = Math.min(r, w / 2, h / 2);
    return `M${x + r} ${y}L${x + w - r} ${y}Q${x + w} ${y} ${x + w} ${y + r}L${x + w} ${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}L${x + r} ${y + h}Q${x} ${y + h} ${x} ${y + h - r}L${x} ${y + r}Q${x} ${y} ${x + r} ${y}Z`;
  };
  const arrowHead = (x, y, ang, len, o) => {
    const g = svgEl('g');
    for (const s of [-1, 1]) {
      const a = ang + Math.PI + s * 0.48;
      g.appendChild(rc.line(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, Object.assign({}, o, { seed: o.seed + (s > 0 ? 7 : 3), fill: undefined })));
    }
    return g;
  };
  const stepOf = el => { const s = el.closest('[data-step]'); return s ? s.dataset.step : null; };

  // Scale an SVG path's coordinates (used to draw 24-unit icons at real pixel size, so jitter stays natural).
  const scalePath = (d, k) => {
    const ARGS = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };
    const num = /\s*,?\s*(-?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?)/y, flag = /\s*,?\s*([01])/y, cmdRe = /\s*,?\s*([MmLlHhVvCcSsQqTtAaZz])/y;
    let pos = 0, cmd = '', out = '';
    const read = re => { re.lastIndex = pos; const m = re.exec(d); if (!m) return null; pos = re.lastIndex; return m[1]; };
    while (pos < d.length) {
      const c = read(cmdRe);
      if (c) cmd = c; else if (!cmd || /^\s*$/.test(d.slice(pos))) break;
      out += (c || ' ');
      const n = ARGS[cmd.toLowerCase()];
      if (!n) { if (!c) break; continue; }
      const vals = [];
      for (let j = 0; j < n; j++) {
        const isFlag = cmd.toLowerCase() === 'a' && (j === 3 || j === 4);
        const v = read(isFlag ? flag : num);
        if (v == null) return out; // malformed tail: keep what we have
        vals.push(isFlag || (cmd.toLowerCase() === 'a' && j === 2) ? v : +v * k);
      }
      out += vals.join(' ');
    }
    return out;
  };

  // ---------- primitives drawn from SVG-like nodes ----------
  function roughNode(tag, a, k, o) {
    const n = v => (+v || 0) * k;
    switch (tag) {
      case 'rect': {
        const x = n(a.x), y = n(a.y), w = n(a.width), h = n(a.height), r = n(a.rx || a.ry);
        return r ? rc.path(roundRect(x, y, w, h, r), o) : rc.rectangle(x, y, w, h, o);
      }
      case 'circle': return rc.circle(n(a.cx), n(a.cy), n(a.r) * 2, o);
      case 'ellipse': return rc.ellipse(n(a.cx), n(a.cy), n(a.rx) * 2, n(a.ry) * 2, o);
      case 'line': return rc.line(n(a.x1), n(a.y1), n(a.x2), n(a.y2), o);
      case 'polyline': case 'polygon': {
        const pts = (a.points || '').trim().split(/[\s,]+/).map(Number); const p = [];
        for (let j = 0; j + 1 < pts.length; j += 2) p.push([pts[j] * k, pts[j + 1] * k]);
        if (tag === 'polygon') return rc.polygon(p, o);
        return a['data-curve'] !== undefined ? rc.curve(p, o) : rc.linearPath(p, o);
      }
      case 'path': return rc.path(k === 1 ? a.d : scalePath(a.d, k), o);
    }
    return null;
  }
  const attrsOf = el => { const a = {}; for (const at of el.attributes) a[at.name] = at.value; return a; };

  // ---------- icons (Lucide nodes) ----------
  function drawIcon(el, seed) {
    const nodes = ICONS[el.dataset.icon];
    const size = el.offsetWidth || 64;
    const svg = svgEl('svg', { class: 'sk-deco', 'data-sk-gen': '', viewBox: `0 0 ${size} ${size}`, width: size, height: size, 'aria-hidden': 'true' });
    if (!nodes) { console.warn('missing icon', el.dataset.icon); el.appendChild(svg); return; }
    const k = size / 24, stroke = color(el.dataset.color, el);
    const sw = +el.dataset.sw || Math.min(3.4, Math.max(1.7, k * 1.15));
    const fill = el.dataset.fill ? color(el.dataset.fill) : null;
    nodes.forEach(([tag, a], j) => {
      const closed = tag === 'circle' || tag === 'rect' || tag === 'ellipse' || tag === 'polygon' || (tag === 'path' && /z\s*$/i.test(a.d));
      const o = opts(seed + j * 13, { stroke, strokeWidth: sw, roughness: +(el.dataset.r || (size < 56 ? 0.55 : 0.8)), bowing: 0.6, disableMultiStroke: size < 48, hachureGap: Math.max(4, size / 14), fillWeight: sw * 0.55 });
      if (fill && closed) Object.assign(o, { fill, fillStyle: el.dataset.fs || 'hachure' });
      const g = roughNode(tag, a, k, o); if (g) svg.appendChild(finish(g));
    });
    el.appendChild(svg);
  }

  // ---------- Excalidraw library items ----------
  function drawLib(el) {
    const item = LIB[el.dataset.lib];
    if (!item) { console.warn('missing library item', el.dataset.lib); return; }
    const pad = 8, vw = item.w + pad * 2, vh = item.h + pad * 2;
    const svg = svgEl('svg', { class: 'sk-deco', 'data-sk-gen': '', viewBox: `${-pad} ${-pad} ${vw} ${vh}`, 'aria-hidden': 'true' });
    const mono = el.dataset.mono ? color(el.dataset.mono) : null;
    const tint = el.dataset.fill ? color(el.dataset.fill) : null;
    for (const e of item.elements) {
      if (e.isDeleted) continue;
      const stroke = mono && !/^transparent$/.test(e.strokeColor) ? mono : (e.strokeColor === 'transparent' ? 'none' : e.strokeColor);
      let fill = e.backgroundColor && e.backgroundColor !== 'transparent' ? e.backgroundColor : undefined;
      if (fill && tint) fill = tint;
      const sw = e.strokeWidth || 1;
      const o = {
        seed: e.seed || 1, roughness: e.roughness ?? 1, bowing: 1, stroke, strokeWidth: sw, fill, fillStyle: e.fillStyle || 'hachure',
        fillWeight: sw / 2, hachureGap: sw * 4, disableMultiStroke: e.strokeStyle && e.strokeStyle !== 'solid', preserveVertices: (e.roughness ?? 1) < 2,
        strokeLineDash: e.strokeStyle === 'dashed' ? [8, 8 + sw] : e.strokeStyle === 'dotted' ? [1.5, 6 + sw] : undefined,
      };
      let g = null; const { x, y, width: w, height: h } = e;
      if (e.type === 'rectangle') g = e.roundness ? rc.path(roundRect(x, y, w, h, Math.min(32, Math.min(w, h) * 0.25)), o) : rc.rectangle(x, y, w, h, o);
      else if (e.type === 'ellipse') g = rc.ellipse(x + w / 2, y + h / 2, w, h, o);
      else if (e.type === 'diamond') g = rc.polygon([[x + w / 2, y], [x + w, y + h / 2], [x + w / 2, y + h], [x, y + h / 2]], o);
      else if (e.type === 'line' || e.type === 'arrow') {
        const p = e.points.map(([px, py]) => [x + px, y + py]);
        const closed = p.length > 2 && Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 1;
        g = svgEl('g');
        g.appendChild(e.roundness && p.length > 2 ? rc.curve(p, o) : closed && fill ? rc.polygon(p.slice(0, -1), o) : rc.linearPath(p, o));
        const head = (pt, prev) => g.appendChild(arrowHead(pt[0], pt[1], Math.atan2(pt[1] - prev[1], pt[0] - prev[0]), Math.max(12, sw * 7), o));
        if (e.endArrowhead && p.length > 1) head(p.at(-1), p.at(-2));
        if (e.startArrowhead && p.length > 1) head(p[0], p[1]);
      } else if (e.type === 'freedraw' || e.type === 'draw') {
        const p = e.points.map(([px, py]) => [x + px, y + py]);
        let d = `M${p[0][0]} ${p[0][1]}`;
        for (let j = 1; j < p.length - 1; j++) d += `Q${p[j][0]} ${p[j][1]} ${(p[j][0] + p[j + 1][0]) / 2} ${(p[j][1] + p[j + 1][1]) / 2}`;
        if (p.length > 1) d += `L${p.at(-1)[0]} ${p.at(-1)[1]}`;
        g = svgEl('path', { d, fill: 'none', stroke, 'stroke-width': sw * 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      } else if (e.type === 'text') {
        g = svgEl('text', { fill: stroke, 'font-size': e.fontSize, 'text-anchor': { center: 'middle', right: 'end' }[e.textAlign] || 'start' });
        const tx = e.textAlign === 'center' ? x + w / 2 : e.textAlign === 'right' ? x + w : x;
        String(e.text).split('\n').forEach((line, j) => { const t = svgEl('tspan', { x: tx, y: y + e.fontSize * (0.88 + j * 1.25) }); t.textContent = line; g.appendChild(t); });
        g.style.fontFamily = 'var(--hand)';
      }
      if (!g) continue;
      if (e.angle) g.setAttribute('transform', `rotate(${e.angle * 180 / Math.PI} ${x + w / 2} ${y + h / 2})`);
      if (e.opacity != null && e.opacity < 100) g.setAttribute('opacity', e.opacity / 100);
      svg.appendChild(finish(g));
    }
    el.appendChild(svg);
  }

  // ---------- decorations on HTML elements ----------
  function deco(el, seed) {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    const svg = svgEl('svg', { class: 'sk-deco', 'data-sk-gen': '', width: w, height: h, 'aria-hidden': 'true' });
    const stroke = color(el.dataset.stroke || (el.matches('.ul,.circle') ? 'orange' : 'ink2'));
    const sw = +el.dataset.sw || 0;
    let g;
    if (el.matches('.ul')) g = rc.curve([[-4, h + 2], [w * 0.45, h + 5], [w + 6, h + 1]], opts(seed, { stroke, strokeWidth: sw || 3.5, roughness: 1.4 }));
    else if (el.matches('.circle')) g = rc.ellipse(w / 2, h / 2, w + 30, h + 22, opts(seed, { stroke, strokeWidth: sw || 2.6, roughness: 1.3, curveStepCount: 12 }));
    else if (el.matches('.mark')) g = rc.rectangle(-4, h * 0.42, w + 8, h * 0.56, opts(seed, { stroke: 'none', fill: color(el.dataset.fill || 'yellow'), fillStyle: 'solid', roughness: 1.6 }));
    else if (el.matches('.num')) g = rc.circle(w / 2, h / 2, Math.max(w, h), opts(seed, Object.assign({ stroke, strokeWidth: sw || 2 }, fillOpts(el))));
    else if (el.matches('.note')) g = rc.rectangle(2, 2, w - 4, h - 4, opts(seed, { stroke, strokeWidth: sw || 1.6, fill: color(el.dataset.fill || 'yellow'), fillStyle: el.dataset.fs || 'solid', roughness: 1.2 }));
    else if (el.matches('.oval')) g = rc.ellipse(w / 2, h / 2, w - 4, h - 4, opts(seed, Object.assign({ stroke, strokeWidth: sw || 2 }, fillOpts(el))));
    else if (el.matches('.pill')) g = rc.path(roundRect(1, 1, w - 2, h - 2, h / 2), opts(seed, Object.assign({ stroke, strokeWidth: sw || 1.8 }, fillOpts(el))));
    else {
      const o = opts(seed, Object.assign({ stroke, strokeWidth: sw || 2, strokeLineDash: el.dataset.dash !== undefined ? [10, 9] : undefined }, fillOpts(el)));
      g = el.classList.contains('round') ? rc.path(roundRect(2, 2, w - 4, h - 4, Math.min(28, h / 4)), o) : rc.rectangle(2, 2, w - 4, h - 4, o);
    }
    svg.appendChild(finish(g));
    el.insertBefore(svg, el.firstChild);
  }

  // ---------- svg.sk: plain SVG shapes → rough ----------
  function sketchSvg(svg, seedBase) {
    let j = 0;
    $$('rect,circle,ellipse,line,polyline,polygon,path', svg).forEach(el => {
      if (el.closest('[data-sk-gen],defs,[data-crisp]') || el.hasAttribute('data-crisp')) return;
      const a = attrsOf(el), cs = getComputedStyle(el);
      const strokeAttr = a.stroke || (cs.stroke !== 'none' ? cs.stroke : null);
      const stroke = strokeAttr === 'none' ? 'none' : color(strokeAttr, svg);
      const fillAttr = a.fill;
      const o = opts(seedBase + (j++) * 31, {
        stroke, strokeWidth: +(a['stroke-width'] || 2), roughness: +(a['data-r'] ?? 1),
        strokeLineDash: a['stroke-dasharray'] ? a['stroke-dasharray'].split(/[\s,]+/).map(Number) : undefined,
      });
      if (fillAttr && fillAttr !== 'none') Object.assign(o, { fill: color(fillAttr), fillStyle: a['data-fs'] || 'hachure', hachureGap: +(a['data-gap'] || 7) });
      const g = roughNode(el.tagName.toLowerCase(), a, 1, o);
      if (!g) return;
      const wrap = svgEl('g', { 'data-sk-gen': '' });
      wrap.appendChild(g);
      const arrow = a['data-arrow'];
      if (arrow && el.getTotalLength) {
        const L = el.getTotalLength(), d = Math.min(14, L / 3), len = Math.max(13, o.strokeWidth * 6.5);
        const tip = (at, back) => { const p = el.getPointAtLength(at), q = el.getPointAtLength(back); wrap.appendChild(arrowHead(p.x, p.y, Math.atan2(p.y - q.y, p.x - q.x), len, o)); };
        if (arrow !== 'start') tip(L, L - d);
        if (arrow === 'start' || arrow === 'both') tip(0, d);
      }
      for (const k of ['data-step', 'transform', 'opacity', 'class']) if (a[k] !== undefined) wrap.setAttribute(k, a[k]);
      finish(wrap);
      el.setAttribute('data-sk-src', '');
      el.after(wrap);
    });
  }

  // ---------- links between elements ----------
  function drawLinks(slide, layer, seedBase) {
    const s = slide.getBoundingClientRect(); const k = s.width / W || 1;
    const rect = el => { const r = el.getBoundingClientRect(); return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k }; };
    $$('.link', slide).forEach((ln, j) => {
      const A = slide.querySelector('#' + CSS.escape(ln.dataset.from)), B = slide.querySelector('#' + CSS.escape(ln.dataset.to));
      if (!A || !B) return console.warn('link endpoints missing', ln.dataset.from, ln.dataset.to);
      const a = rect(A), b = rect(B), gap = +(ln.dataset.gap || 12);
      const side = (r, name, toward) => {
        const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
        if (name === 'top') return [cx, r.y - gap]; if (name === 'bottom') return [cx, r.y + r.h + gap];
        if (name === 'left') return [r.x - gap, cy]; if (name === 'right') return [r.x + r.w + gap, cy];
        const dx = toward[0] - cx, dy = toward[1] - cy;
        const t = Math.min(Math.abs((r.w / 2 + gap) / (dx || 1e-6)), Math.abs((r.h / 2 + gap) / (dy || 1e-6)));
        return [cx + dx * t, cy + dy * t];
      };
      const ca = [a.x + a.w / 2, a.y + a.h / 2], cb = [b.x + b.w / 2, b.y + b.h / 2];
      const p1 = side(a, ln.dataset.fromSide, cb), p2 = side(b, ln.dataset.toSide, ca);
      const bend = +(ln.dataset.bend ?? 30), dx = p2[0] - p1[0], dy = p2[1] - p1[1], L = Math.hypot(dx, dy) || 1;
      const mid = [(p1[0] + p2[0]) / 2 - dy / L * bend, (p1[1] + p2[1]) / 2 + dx / L * bend];
      const stroke = color(ln.dataset.color || 'ink2');
      const o = opts(seedBase + j * 17, { stroke, strokeWidth: +(ln.dataset.sw || 2.2), roughness: 1.1, strokeLineDash: ln.dataset.dash !== undefined ? [9, 9] : undefined });
      const g = svgEl('g', { 'data-sk-gen': '' });
      g.appendChild(Math.abs(bend) < 1 ? rc.line(p1[0], p1[1], p2[0], p2[1], o) : rc.curve([p1, mid, p2], o));
      const head = ln.dataset.head || 'end', len = Math.max(14, o.strokeWidth * 6.5);
      const tan = (p, q) => Math.atan2(p[1] - q[1], p[0] - q[0]);
      const towards = (from, to) => [from[0] * 0.6 + to[0] * 0.4, from[1] * 0.6 + to[1] * 0.4];
      if (head === 'end' || head === 'both') g.appendChild(arrowHead(p2[0], p2[1], tan(p2, towards(mid, p2)), len, o));
      if (head === 'start' || head === 'both') g.appendChild(arrowHead(p1[0], p1[1], tan(p1, towards(mid, p1)), len, o));
      const step = ln.dataset.step || stepOf(ln.parentElement);
      if (step) g.setAttribute('data-step', step);
      layer.appendChild(finish(g));
      if (ln.dataset.label) {
        const lab = document.createElement('span');
        lab.className = 'link-label'; lab.setAttribute('data-sk-gen', ''); lab.textContent = ln.dataset.label;
        lab.style.left = mid[0] + (+(ln.dataset.lx || 0)) + 'px'; lab.style.top = mid[1] + (+(ln.dataset.ly || 0)) + 'px'; lab.style.color = stroke;
        if (step) lab.setAttribute('data-step', step);
        slide.appendChild(lab);
      }
    });
  }

  // ---------- paint one slide ----------
  function paint(slide) {
    $$('[data-sk-gen]', slide).forEach(n => n.remove());
    $$('[data-sk-src]', slide).forEach(n => n.removeAttribute('data-sk-src'));
    const id = slide.id || 's' + slides.indexOf(slide);
    let n = 0; const seed = () => hash(id + ':' + (n++));
    const safe = (fn, el) => { const s = seed(); try { fn(el, s); } catch (e) { console.warn('sketch failed', slide.id, el, e); } };
    $$('svg.sk', slide).forEach(svg => safe(sketchSvg, svg));
    $$('.ic[data-icon]', slide).forEach(el => safe(drawIcon, el));
    $$('.ic[data-lib]', slide).forEach(el => safe(drawLib, el));
    $$('.box,.oval,.note,.pill,.num,.ul,.circle,.mark', slide).forEach(el => safe(deco, el));
    const layer = svgEl('svg', { class: 'sk-layer', 'data-sk-gen': '', viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' });
    slide.insertBefore(layer, slide.firstChild);
    safe((l, s) => drawLinks(slide, l, s), layer);
    if (slide.dataset.folio !== 'none') {
      const f = document.createElement('span'); f.className = 'sk-folio'; f.setAttribute('data-sk-gen', '');
      f.textContent = `${slides.indexOf(slide) + 1} / ${slides.length}`; slide.appendChild(f);
    }
    slide.dataset.steps = Math.max(0, ...$$('[data-step],[data-move-step]', slide).map(e => Math.max(+e.dataset.step || 0, +e.dataset.moveStep || 0)));
    applyStep(slide, slide === slides[cur] ? at : +slide.dataset.steps, false);
  }
  const paintAll = () => slides.forEach(paint);

  // ---------- steps & navigation ----------
  let cur = 0, at = 0;
  function applyStep(slide, step, animate) {
    $$('[data-move-step]', slide).forEach(el => {
      const initial = step < Number(el.dataset.moveStep);
      el.classList.toggle('sk-moving', animate);
      el.style.setProperty('--sk-x', (initial ? Number(el.dataset.fromX) || 0 : 0) + 'px');
      el.style.setProperty('--sk-y', (initial ? Number(el.dataset.fromY) || 0 : 0) + 'px');
    });
    $$('[data-step]', slide).forEach(e => {
      const s = +e.dataset.step || 0, hide = s > step;
      e.classList.toggle('sk-hide', hide);
      if (animate && s === step) { e.classList.remove('sk-in'); void e.getBoundingClientRect(); e.classList.add('sk-in'); }
    });
  }
  function show(i, step = 0, animate = true) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    const changed = i !== cur || !slides[i].classList.contains('on');
    slides.forEach((s, j) => s.classList.toggle('on', j === i));
    cur = i; at = Math.max(0, Math.min(step, +slides[i].dataset.steps || 0));
    applyStep(slides[i], at, false);
    if (changed && animate) { const s = slides[i]; s.classList.remove('sk-enter'); void s.offsetWidth; s.classList.add('sk-enter'); setTimeout(() => s.classList.remove('sk-enter'), 1200); }
    history.replaceState(null, '', '#' + (i + 1));
    updateChrome();
  }
  const next = () => { const s = slides[cur]; if (at < (+s.dataset.steps || 0)) { at++; applyStep(s, at, true); updateChrome(); } else if (cur < slides.length - 1) show(cur + 1); };
  const prev = () => { if (at > 0) { at--; applyStep(slides[cur], at, false); updateChrome(); } else if (cur > 0) show(cur - 1, 99, false); };

  // ---------- chrome: bar, notes, overview ----------
  const bar = document.createElement('nav');
  bar.className = 'sk-bar'; bar.setAttribute('data-sk-gen', ''); bar.setAttribute('aria-label', '放映控制');
  bar.innerHTML = '<button data-a="prev" title="上一步 ←">‹</button><span class="count"></span><button data-a="next" title="下一步 →">›</button>'
    + '<button data-a="overview" title="总览 O">总览</button><button data-a="notes" title="讲稿 N">讲稿</button>'
    + '<button data-a="full" title="全屏 F">全屏</button>';
  const notes = document.createElement('div');
  notes.className = 'sk-notes'; notes.setAttribute('data-sk-gen', ''); notes.setAttribute('aria-live', 'polite');
  document.body.append(notes, bar);
  function updateChrome() {
    const steps = +slides[cur].dataset.steps || 0;
    $('.count', bar).textContent = `${cur + 1} / ${slides.length}` + (steps ? ` · ${at}/${steps}` : '');
    const n = $('aside.notes', slides[cur]);
    notes.innerHTML = n ? n.innerHTML : '<span class="small">这一页没有讲稿。</span>';
    for (const [a, cls] of [['overview', 'overview'], ['notes', 'notes-open']]) $(`[data-a=${a}]`, bar).setAttribute('aria-pressed', document.body.classList.contains(cls));
  }
  let idle;
  const wake = () => { bar.classList.add('show'); clearTimeout(idle); idle = setTimeout(() => bar.classList.remove('show'), 2200); };
  document.addEventListener('mousemove', wake);

  const fit = () => document.documentElement.style.setProperty('--k', Math.min(innerWidth / W, innerHeight / H) * 0.98);
  addEventListener('resize', fit);

  function toggleOverview(force) {
    const on = document.body.classList.toggle('overview', force);
    if (!on) { show(cur, at, false); fit(); }
    else slides[cur].scrollIntoView({ block: 'center' });
    updateChrome();
  }
  deck.addEventListener('click', e => {
    if (!document.body.classList.contains('overview')) return;
    const s = e.target.closest('.slide'); if (!s) return;
    cur = slides.indexOf(s); toggleOverview(false); show(cur);
  });

  const full = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();

  bar.addEventListener('click', e => {
    const a = e.target.closest('button')?.dataset.a; if (!a) return;
    ({ prev, next, overview: () => toggleOverview(), notes: () => { document.body.classList.toggle('notes-open'); updateChrome(); }, full })[a]();
  });
  document.addEventListener('keydown', e => {
    const t = e.target;
    if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') show(0); else if (k === 'End') show(slides.length - 1, 99, false);
    else if (k === 'o' || k === 'O' || (k === 'Escape' && document.body.classList.contains('overview'))) toggleOverview();
    else if (k === 'n' || k === 'N') { document.body.classList.toggle('notes-open'); updateChrome(); }
    else if (k === 'f' || k === 'F') full();
  });
  let tx = null;
  document.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', e => { if (tx == null) return; const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) (d < 0 ? next : prev)(); tx = null; });

  // ---------- boot ----------
  fit();
  const start = Math.max(0, (parseInt(location.hash.slice(1), 10) || 1) - 1);
  slides.forEach(s => (s.dataset.steps = 0));
  cur = Math.min(start, slides.length - 1); slides[cur].classList.add('on');
  const boot = () => { paintAll(); show(cur, 0); };
  document.fonts.ready.then(boot);
  let fontTimer;
  document.fonts.addEventListener?.('loadingdone', () => { clearTimeout(fontTimer); fontTimer = setTimeout(() => { paintAll(); applyStep(slides[cur], at, false); }, 120); });
  window.skDeck = {
    get count() { return slides.length; }, get current() { return cur; },
    go: (i, step = 99) => { document.body.classList.remove('overview'); show(i, step, false); },
    paint: i => paint(slides[i]), paintAll, slides,
  };
})();
