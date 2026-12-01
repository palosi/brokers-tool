window.BT = window.BT || {};

// Draws the board in SVG and handles pan, zoom, select, drag and connect.
// It reads the board from BT.state and redraws everything after each change.
BT.canvas = (function () {
  const C = BT.config, S = BT.state;
  const NS = 'http://www.w3.org/2000/svg';
  const PAD = 18, LINE_H = 19, LABEL_H = 22, TEXT_SIZE = 13;
  const LABEL_SIZE = 9, LABEL_SPACING = 1.5, TAG_SIZE = 10;
  const NOTE_SIZE = 11, NOTE_LINE_H = 16;
  const WHY_SIZE = 11, ARROW_GAP = 5;     // the gap keeps an arrowhead clear of the card's outline
  const BAR_H = 24, BAR_PAD = 10, BAR_SPACING = 1;     // the strip of types along the bottom of an observation

  // handlers are set by ui.js: onItemClick(id), onEditItem(id) (a double-click), onBackgroundClick(),
  // onGestureStart() (a drag or a resize is about to begin), onBackgroundDoubleClick({x, y}),
  // onViewChange(), onSelectionChange()
  const api = { handlers: {} };

  let svg, viewport, measureCtx;
  const layers = {};
  let style = {};
  let view = { x: 0, y: 0, k: 1 };      // screen = board * k + (x, y)
  let selection = null;                 // { type: 'item' | 'connection', id }
  let sizes = {};                       // item id -> { w, h } in board units
  let gesture = null;                   // the pointer gesture in progress
  let tempLine = null;                  // the line shown while dragging out a connection
  let lastClick = null;
  let pressCount = 0;                   // every pointer press anywhere on the page
  let highlight = null;                 // the id of a card with a grey halo behind it, or null
  let keepSelection = false;            // set while the side panel is open: a press on empty board does not deselect

  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function call(name, arg) {
    if (typeof api.handlers[name] === 'function') api.handlers[name](arg);
  }

  // Style values come from the CSS variables in styles.css and are written onto the SVG
  // elements as attributes, so an exported image looks the same as the board.
  function readStyle() {
    const cs = getComputedStyle(document.documentElement);
    const v = function (name) { return cs.getPropertyValue(name).trim(); };
    style = {
      ink: v('--ink'), muted: v('--muted'), paper: v('--paper'), wash: v('--halo'), font: v('--font'),
      typeOwn: { fill: v('--type-own'), line: v('--type-own-line') },
      types: C.TYPES.map(function (t, i) {
        return { fill: v('--type-' + (i + 1)), line: v('--type-' + (i + 1) + '-line') };
      }),
      line: parseFloat(v('--line')), heavy: parseFloat(v('--line-heavy'))
    };
  }

  // Splits text into lines no wider than maxWidth. Line breaks typed by the user are kept.
  function wrap(str, maxWidth, fontSize, italic) {
    measureCtx.font = (italic ? 'italic ' : '') + fontSize + 'px ' + style.font;
    const out = [];
    String(str).split('\n').forEach(function (para) {
      let line = '';
      para.split(' ').forEach(function (word) {
        const trial = line ? line + ' ' + word : word;
        if (line && measureCtx.measureText(trial).width > maxWidth) { out.push(line); line = word; }
        else line = trial;
      });
      out.push(line);
    });
    return out;
  }

  function text(parent, str, x, y, size, opts) {
    const t = el('text', {
      x: x, y: y, 'font-family': style.font, 'font-size': size,
      fill: opts.fill || style.ink, 'text-anchor': opts.anchor || 'start'
    }, parent);
    if (opts.weight) t.setAttribute('font-weight', opts.weight);
    if (opts.spacing) t.setAttribute('letter-spacing', opts.spacing);
    if (opts.italic) t.setAttribute('font-style', 'italic');
    t.textContent = str;
    return t;
  }

  // ---- drawing ----

  function horizonLabel(id) {
    for (let i = 0; i < C.HORIZONS.length; i++) if (C.HORIZONS[i].id === id) return C.HORIZONS[i].label;
    return '';
  }

  // A type's colours: a very light fill and a vivid line of the same colour for each listed type, grey for
  // a type the broker wrote. Used for the strip of types along the bottom of an observation.
  function typeColour(type) {
    if (!type) return { fill: style.paper, line: style.ink };
    for (let i = 0; i < C.TYPES.length; i++) if (C.TYPES[i].name === type) return style.types[i] || style.typeOwn;
    return style.typeOwn;
  }

  // What an item shows and how big it is.
  function layout(item) {
    const cat = S.category(item.kind);
    const w = item.w || C.ITEM_WIDTH;
    // A note is written smaller and in italics, to set it apart from factors and actions.
    const size = cat === 'note' ? NOTE_SIZE : TEXT_SIZE, lineH = cat === 'note' ? NOTE_LINE_H : LINE_H;
    const lines = wrap(item.text, w - PAD * 2, size, cat === 'note');
    // Only an action is labelled. An observation is the ordinary card.
    const label = cat === 'action' ? item.kind.toUpperCase() : '';
    let tag = cat === 'action' ? horizonLabel(item.horizon) : '';
    // The tag shares the top row with the label, so a long one is cut to fit.
    if (tag) {
      measureCtx.font = LABEL_SIZE + 'px ' + style.font;
      const room = w - PAD * 2 - 12 - measureCtx.measureText(label).width - label.length * LABEL_SPACING;
      measureCtx.font = TAG_SIZE + 'px ' + style.font;
      if (room < 30) tag = '';     // a narrow card has no room for it
      else if (measureCtx.measureText(tag).width > room) {
        while (tag.length > 1 && measureCtx.measureText(tag + '\u2026').width > room) tag = tag.slice(0, -1);
        tag = tag.trim() + '\u2026';
      }
    }
    // What holds back and what helps are not shown on the card; they are read in the observation's panel.
    let h = PAD * 2 + (label || tag ? LABEL_H : 0) + lines.length * lineH;
    // An observation's types sit in a strip along its bottom edge, one named, coloured section each.
    // The sections share the width of the card; when they do not fit side by side the strip gets another row.
    const bar = [];
    if (cat === 'factor' && item.types && item.types.length) {
      measureCtx.font = LABEL_SIZE + 'px ' + style.font;
      // The names are in capitals, spaced out, to set them apart from what the broker wrote on the card.
      const width = function (str) { return measureCtx.measureText(str).width + str.length * BAR_SPACING; };
      let row = [], used = 0;
      item.types.forEach(function (name) {
        let str = name.toUpperCase();
        if (width(str) > w - BAR_PAD * 2) {
          while (str.length > 1 && width(str + '\u2026') > w - BAR_PAD * 2) str = str.slice(0, -1);
          str = str.trim() + '\u2026';
        }
        const need = Math.ceil(width(str)) + BAR_PAD * 2;
        if (row.length && used + need > w) { bar.push(row); row = []; used = 0; }
        row.push({ name: name, str: str, need: need });
        used += need;
      });
      bar.push(row);
      h += bar.length * BAR_H;
    }
    return { cat: cat, lines: lines, label: label, tag: tag, bar: bar, w: w, h: h, size: size, lineH: lineH };
  }

  function renderItems() {
    const g = layers.items;
    g.textContent = '';
    sizes = {};
    S.getBoard().items.forEach(function (item) {
      const L = layout(item);
      sizes[item.id] = { w: L.w, h: L.h };
      const selected = selection && selection.type === 'item' && selection.id === item.id;
      const node = el('g', {
        'data-item-id': item.id, cursor: 'move',
        transform: 'translate(' + (item.x - L.w / 2) + ' ' + (item.y - L.h / 2) + ')'
      }, g);
      // The card a new observation was asked from has a grey halo behind it while the new one is written.
      if (item.id === highlight) {
        el('rect', { x: -9, y: -9, width: L.w + 18, height: L.h + 18, fill: style.wash, stroke: 'none', 'data-halo': '1' }, node);
      }
      // Every card is white with a dark outline. Actions have rounded corners, notes a dotted outline.
      const box = {
        fill: style.paper, stroke: style.ink,
        'stroke-width': selected ? style.heavy : style.line, 'stroke-linejoin': 'round'
      };
      box.x = 0; box.y = 0; box.width = L.w; box.height = L.h;
      if (L.cat === 'action') box.rx = 16;
      if (L.cat === 'note') { box['stroke-dasharray'] = '1 5'; box['stroke-linecap'] = 'round'; }
      el('rect', box, node);

      // The strip of types is part of the card's frame: each section is a cell with a pale tint of its
      // type's colour, divided from the card and from its neighbours by the same thin line as the outline.
      if (L.bar.length) {
        let by = L.h - L.bar.length * BAR_H;
        L.bar.forEach(function (row) {
          const spare = (L.w - row.reduce(function (sum, s) { return sum + s.need; }, 0)) / row.length;
          let bx = 0;
          row.forEach(function (s) {
            const sw = s.need + spare, c = typeColour(s.name);
            const seg = el('g', { 'data-type-section': s.name }, node);
            el('rect', { x: bx, y: by, width: sw, height: BAR_H, fill: c.fill, stroke: 'none' }, seg);
            text(seg, s.str, bx + sw / 2 + BAR_SPACING / 2, by + 15.5, LABEL_SIZE, { anchor: 'middle', spacing: BAR_SPACING });
            if (bx > 0) el('line', { x1: bx, y1: by, x2: bx, y2: by + BAR_H, stroke: style.ink, 'stroke-width': style.line }, node);
            bx += sw;
          });
          el('line', { x1: 0, y1: by, x2: L.w, y2: by, stroke: style.ink, 'stroke-width': style.line }, node);
          by += BAR_H;
        });
        el('rect', Object.assign({}, box, { fill: 'none' }), node);
      }

      let y = PAD;
      // Top row: an action's label on the left and its time horizon on the right; an observation's types.
      const small = style.muted;
      if (L.label || L.tag) {
        if (L.label) text(node, L.label, PAD, y + 9, LABEL_SIZE, { spacing: LABEL_SPACING, fill: small });
        if (L.tag && L.label) text(node, L.tag, L.w - PAD, y + 9, TAG_SIZE, { anchor: 'end', fill: small });
        else if (L.tag) text(node, L.tag, PAD, y + 9, TAG_SIZE, { fill: small });
        y += LABEL_H;
      }
      L.lines.forEach(function (ln) { text(node, ln, PAD, y + L.size, L.size, { italic: L.cat === 'note' }); y += L.lineH; });

      // The connection handle also shows while the pointer is over the card, so that it is found without
      // selecting the card first. (A selected card has its handle drawn in the overlay; see renderOverlay.)
      if (!selected) handle(el('g', { 'class': 'hover-handle' }, node), item.id, L.w + 4, L.h / 2);
    });
  }

  // Where the straight line from (fromX, fromY) to the centre of `item` meets the edge of its card.
  function edgePoint(item, fromX, fromY) {
    const L = layout(item);
    const dx = fromX - item.x, dy = fromY - item.y;
    if (!dx && !dy) return { x: item.x, y: item.y };
    const hw = L.w / 2 + ARROW_GAP, hh = L.h / 2 + ARROW_GAP;
    const t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
    return { x: item.x + dx * Math.min(1, t), y: item.y + dy * Math.min(1, t) };
  }

  function renderConnections() {
    const g = layers.connections;
    g.textContent = '';
    S.getBoard().connections.forEach(function (c) {
      const a = S.getItem(c.from), b = S.getItem(c.to);
      if (!a || !b) return;
      const selected = selection && selection.type === 'connection' && selection.id === c.id;
      const ends = { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
      // An arrowhead sits where the line meets the card it points at. The visible line stops inside the
      // arrowhead, so that the tip of the arrowhead is also the end of the line.
      const len = selected ? 16 : 13, half = selected ? 7 : 5.5;
      const shown = { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
      const heads = [];
      const head = function (target, other, xKey, yKey) {
        const tip = edgePoint(target, other.x, other.y);
        const ang = Math.atan2(target.y - other.y, target.x - other.x);
        const bx = tip.x - Math.cos(ang) * len, by = tip.y - Math.sin(ang) * len;
        const px = -Math.sin(ang) * half, py = Math.cos(ang) * half;
        heads.push([tip.x, tip.y, bx + px, by + py, bx - px, by - py]);
        shown[xKey] = tip.x - Math.cos(ang) * len * 0.6;
        shown[yKey] = tip.y - Math.sin(ang) * len * 0.6;
      };
      if (c.arrow === 'to' || c.arrow === 'both') head(b, a, 'x2', 'y2');
      if (c.arrow === 'from' || c.arrow === 'both') head(a, b, 'x1', 'y1');
      el('line', Object.assign({ stroke: style.ink, 'stroke-width': selected ? style.heavy : style.line }, shown), g);
      heads.forEach(function (pts) {
        el('polygon', { points: pts.map(function (n) { return n.toFixed(1); }).join(' '), fill: style.ink, stroke: 'none' }, g);
      });
      // A wide invisible line on top makes the connection easy to click.
      el('line', Object.assign({ stroke: 'transparent', 'stroke-width': 14, 'data-connection-id': c.id, cursor: 'pointer' }, ends), g);
    });
  }

  // The connection handle: a black dot on a card's right edge with a white arrow pointing away from the
  // card. Dragging from it draws a connection.
  function handle(parent, id, x, y) {
    const h = el('g', { 'data-handle': id, cursor: 'crosshair', transform: 'translate(' + x + ' ' + y + ')' }, parent);
    el('circle', { cx: 0, cy: 0, r: 12, fill: style.ink, stroke: style.paper, 'stroke-width': 2 }, h);
    el('path', {
      d: 'M-6 0H5M1 -4.5L5.5 0L1 4.5', fill: 'none', stroke: style.paper, 'stroke-width': 1.8,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    }, h);
  }

  function renderOverlay() {
    const g = layers.overlay;
    g.textContent = '';
    if (selection && selection.type === 'item') {
      const it = S.getItem(selection.id), sz = sizes[selection.id];
      if (it && sz) handle(el('g', { 'class': 'selected-handle' }, g), it.id, it.x + sz.w / 2 + 4, it.y);
    }
    // The resize grip: a small square on the bottom right corner of the selected card.
    // Dragging it sideways changes the card's width; the height follows the text.
    if (selection && selection.type === 'item') {
      const it = S.getItem(selection.id), sz = sizes[selection.id];
      if (it && sz) {
        el('rect', {
          x: it.x + sz.w / 2 - 6, y: it.y + sz.h / 2 - 6, width: 12, height: 12,
          fill: style.ink, stroke: style.paper, 'stroke-width': 2, 'data-resize': it.id, cursor: 'ew-resize'
        }, g);
      }
    }
    if (tempLine) {
      el('line', Object.assign({
        stroke: style.ink, 'stroke-width': style.line, 'stroke-dasharray': '4 4', 'pointer-events': 'none'
      }, tempLine), g);
    }
  }

  function render() {
    if (selection) {
      const b = S.getBoard();
      const list = selection.type === 'item' ? b.items : b.connections;
      const id = selection.id;
      if (!list.some(function (x) { return x.id === id; })) selection = null;
    }
    renderConnections();
    renderItems();
    renderOverlay();
  }

  // ---- view ----

  function applyView() {
    viewport.setAttribute('transform', 'translate(' + view.x + ' ' + view.y + ') scale(' + view.k + ')');
    call('onViewChange');
  }

  function toBoard(clientX, clientY) {
    const r = svg.getBoundingClientRect();
    return { x: (clientX - r.left - view.x) / view.k, y: (clientY - r.top - view.y) / view.k };
  }

  // Board coordinates to page (client) coordinates.
  api.toScreen = function (x, y) {
    const r = svg.getBoundingClientRect();
    return { x: r.left + view.x + x * view.k, y: r.top + view.y + y * view.k };
  };

  api.getZoom = function () { return view.k; };

  // The board point in the middle of the visible area.
  api.viewCentre = function () {
    const r = svg.getBoundingClientRect();
    return toBoard(r.left + r.width / 2, r.top + r.height / 2);
  };

  // The box around the middle of the board, the space around it, and every item, in board units.
  api.contentBounds = function () {
    const R = C.VIEW_RADIUS;
    let x1 = -R, y1 = -R, x2 = R, y2 = R;
    S.getBoard().items.forEach(function (it) {
      const sz = sizes[it.id] || { w: C.ITEM_WIDTH, h: 60 };
      x1 = Math.min(x1, it.x - sz.w / 2); x2 = Math.max(x2, it.x + sz.w / 2);
      y1 = Math.min(y1, it.y - sz.h / 2); y2 = Math.max(y2, it.y + sz.h / 2);
    });
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  };

  // Zooms and pans so the middle of the board and every item are visible.
  api.fit = function () {
    const r = svg.getBoundingClientRect(), b = api.contentBounds(), m = 20;
    const k = Math.min((r.width - m * 2) / b.w, (r.height - m * 2) / b.h);
    view.k = Math.max(0.1, Math.min(2, k));
    view.x = r.width / 2 - (b.x + b.w / 2) * view.k;
    view.y = r.height / 2 - (b.y + b.h / 2) * view.k;
    applyView();
  };

  // Makes sure the board point is in view, with some room around it. If it already is, nothing moves;
  // otherwise the board moves only as far as it takes, so that what was on screen stays on screen.
  api.reveal = function (x, y) {
    const r = svg.getBoundingClientRect(), p = api.toScreen(x, y);
    const mx = Math.min(140, r.width / 4), my = Math.min(90, r.height / 4);
    const dx = p.x < r.left + mx ? r.left + mx - p.x : p.x > r.right - mx ? r.right - mx - p.x : 0;
    const dy = p.y < r.top + my ? r.top + my - p.y : p.y > r.bottom - my ? r.bottom - my - p.y : 0;
    if (dx || dy) api.panBy(dx, dy);
  };

  // Moves the view by a number of screen pixels.
  api.panBy = function (dx, dy) {
    view.x += dx; view.y += dy;
    applyView();
  };

  // Puts a grey halo behind one card, or behind none (null).
  api.setHighlight = function (id) { highlight = id || null; render(); };

  // While on, pressing empty board moves the view without deselecting. Used while the side panel is open.
  api.setKeepSelection = function (on) { keepSelection = !!on; };

  function zoomAt(clientX, clientY, factor) {
    const p = toBoard(clientX, clientY), r = svg.getBoundingClientRect();
    view.k = Math.max(0.15, Math.min(3, view.k * factor));
    view.x = clientX - r.left - p.x * view.k;
    view.y = clientY - r.top - p.y * view.k;
    applyView();
  }

  // ---- selection ----

  api.getSelection = function () { return selection; };

  // sel: { type: 'item' | 'connection', id } or null.
  api.select = function (sel) { selection = sel; render(); call('onSelectionChange'); };

  // The middle of a connection on the page, in client pixels, or null.
  api.connectionScreenMid = function (id) {
    const c = S.getBoard().connections.filter(function (x) { return x.id === id; })[0];
    const a = c && S.getItem(c.from), b = c && S.getItem(c.to);
    if (!a || !b) return null;
    return api.toScreen((a.x + b.x) / 2, (a.y + b.y) / 2);
  };

  // Deletes the selected item or connection. Returns false if nothing was selected.
  api.deleteSelection = function () {
    if (!selection) return false;
    const s = selection;
    selection = null;
    if (s.type === 'item') S.removeItem(s.id); else S.removeConnection(s.id);
    return true;
  };

  // Where an item is on the page: { left, top, width, height } in client pixels, or null.
  api.itemScreenRect = function (id) {
    const it = S.getItem(id), sz = sizes[id];
    if (!it || !sz) return null;
    const p = api.toScreen(it.x - sz.w / 2, it.y - sz.h / 2);
    return { left: p.x, top: p.y, width: sz.w * view.k, height: sz.h * view.k };
  };

  // ---- pointer gestures ----

  function itemIdAt(clientX, clientY) {
    const at = document.elementFromPoint(clientX, clientY);
    const node = at && at.closest ? at.closest('[data-item-id]') : null;
    return node ? node.getAttribute('data-item-id') : null;
  }

  function onPointerDown(e) {
    if (e.button !== 0) return;
    const t = e.target;
    const handle = t.closest('[data-handle]');
    const itemEl = t.closest('[data-item-id]');
    const connEl = t.closest('[data-connection-id]');
    const grip = t.closest('[data-resize]');
    if (grip) {
      // The card keeps its centre, so both sides move: the corner follows the pointer.
      const id = grip.getAttribute('data-resize');
      const it = S.getItem(id), p = toBoard(e.clientX, e.clientY);
      gesture = { mode: 'resize', id: id, extra: (it.w || C.ITEM_WIDTH) - 2 * (p.x - it.x), sx: e.clientX, sy: e.clientY, moved: false, own: false };
    } else if (handle) {
      gesture = { mode: 'connect', from: handle.getAttribute('data-handle'), sx: e.clientX, sy: e.clientY };
    } else if (itemEl) {
      const id = itemEl.getAttribute('data-item-id');
      const it = S.getItem(id), p = toBoard(e.clientX, e.clientY);
      api.select({ type: 'item', id: id });
      gesture = { mode: 'drag', id: id, dx: it.x - p.x, dy: it.y - p.y, sx: e.clientX, sy: e.clientY, moved: false, own: false };
    } else if (connEl) {
      api.select({ type: 'connection', id: connEl.getAttribute('data-connection-id') });
      return;
    } else {
      if (!keepSelection) api.select(null);
      gesture = { mode: 'pan', sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false };
    }
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  }

  function onPointerMove(e) {
    if (!gesture) return;
    const far = Math.hypot(e.clientX - gesture.sx, e.clientY - gesture.sy) >= 4;
    if (gesture.mode === 'pan') {
      if (far) gesture.moved = true;
      view.x = gesture.vx + e.clientX - gesture.sx;
      view.y = gesture.vy + e.clientY - gesture.sy;
      applyView();
    } else if (gesture.mode === 'drag') {
      if (!gesture.moved) {
        if (!far) return;
        gesture.moved = true;
        call('onGestureStart');
        gesture.own = S.begin();     // the whole drag is one undo step
        svg.classList.add('busy');   // no hover handles while dragging
      }
      const p = toBoard(e.clientX, e.clientY);
      S.updateItem(gesture.id, { x: p.x + gesture.dx, y: p.y + gesture.dy });
    } else if (gesture.mode === 'resize') {
      if (!gesture.moved) {
        if (!far) return;
        gesture.moved = true;
        call('onGestureStart');
        gesture.own = S.begin();     // the whole resize is one undo step
        svg.classList.add('busy');
      }
      const it = S.getItem(gesture.id);
      if (!it) return;
      S.updateItem(gesture.id, { w: 2 * (toBoard(e.clientX, e.clientY).x - it.x) + gesture.extra });
    } else if (gesture.mode === 'connect') {
      const it = S.getItem(gesture.from);
      if (!it) return;
      const p = toBoard(e.clientX, e.clientY);
      tempLine = { x1: it.x, y1: it.y, x2: p.x, y2: p.y };
      svg.classList.add('busy');
      renderOverlay();
    }
  }

  function onPointerUp(e) {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    const g = gesture;
    gesture = null;
    svg.classList.remove('busy');
    if (!g) return;
    if (g.mode === 'connect') {
      tempLine = null;
      const target = itemIdAt(e.clientX, e.clientY);
      if (target && target !== g.from) S.addConnection(g.from, target);
      render();
      return;
    }
    if ((g.mode === 'drag' || g.mode === 'resize') && g.moved && g.own) S.commit();
    if (g.mode === 'resize') return;
    if (g.moved) return;
    // A press without movement is a click: on a card, or on empty board.
    const where = g.mode === 'drag' ? 'item:' + g.id : 'board';
    // A click on a card can move the board (to keep the card clear of the panel), so the second click of a
    // double-click may land on empty board. That one is not a click on the board.
    const stray = where === 'board' && lastClick && lastClick.where !== 'board' &&
      lastClick.press === pressCount - 1 && Date.now() - lastClick.t < 400;
    if (g.mode === 'drag') call('onItemClick', g.id);
    else if (!stray) call('onBackgroundClick');
    if (!stray) detectDoubleClick(e, where);
  }

  // Two clicks in the same place within 400 ms. Done by hand because the board is redrawn
  // between the clicks, which makes the browser's own dblclick event unreliable here.
  function detectDoubleClick(e, where) {
    const now = Date.now();
    // The second click must be the very next press after the first, so a click elsewhere in between does not count.
    const isSecond = lastClick && now - lastClick.t < 400 && lastClick.press === pressCount - 1 &&
      lastClick.where === where && Math.hypot(e.clientX - lastClick.x, e.clientY - lastClick.y) < 6;
    if (!isSecond) { lastClick = { t: now, x: e.clientX, y: e.clientY, press: pressCount, where: where }; return; }
    lastClick = null;
    const at = document.elementFromPoint(e.clientX, e.clientY);
    if (!at || !svg.contains(at)) return;
    const itemEl = at.closest('[data-item-id]');
    if (itemEl) { call('onEditItem', itemEl.getAttribute('data-item-id')); return; }
    if (at.closest('[data-connection-id]') || at.closest('[data-handle]')) return;
    call('onBackgroundDoubleClick', toBoard(e.clientX, e.clientY));
  }

  function onWheel(e) {
    e.preventDefault();
    // A trackpad pinch arrives as a wheel event with ctrlKey set and small deltas.
    zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
  }

  // ---- export ----

  // The whole board as a standalone SVG: { svg: string, width, height }. Nothing is shown as selected.
  api.exportSvg = function () {
    const keep = selection;
    selection = null;
    render();
    const b = api.contentBounds(), m = 40;
    // The aim is the heading of the page, not part of the board, so it is written above the board here.
    const aim = (S.getBoard().aspiration[C.ASPIRATION_QUESTIONS[0].id] || '').trim();
    const w = Math.ceil(b.w + m * 2);
    const aimLines = aim ? wrap(aim, w - m * 2, 30) : [];
    const top = aim ? 70 + aimLines.length * 40 : 0;
    const h = Math.ceil(b.h + m * 2) + top;
    const out = el('svg', { width: w, height: h, viewBox: (b.x - m) + ' ' + (b.y - m - top) + ' ' + w + ' ' + h });
    el('rect', { x: b.x - m, y: b.y - m - top, width: w, height: h, fill: style.paper }, out);
    if (aim) {
      text(out, C.AIM_TITLE.toUpperCase(), b.x, b.y - m - top + 44, 14, { weight: 'bold', spacing: 2 });
      aimLines.forEach(function (ln, i) { text(out, ln, b.x, b.y - m - top + 86 + i * 40, 30, {}); });
      el('line', { x1: b.x - m, y1: b.y - m - 2, x2: b.x - m + w, y2: b.y - m - 2, stroke: style.ink, 'stroke-width': 3 }, out);
    }
    ['connections', 'items'].forEach(function (name) { out.appendChild(layers[name].cloneNode(true)); });
    const buttons = out.querySelectorAll('.hover-handle, [data-halo]');
    for (let i = 0; i < buttons.length; i++) buttons[i].parentNode.removeChild(buttons[i]);
    const str = new XMLSerializer().serializeToString(out);
    selection = keep;
    render();
    return { svg: str, width: w, height: h };
  };

  // ---- start-up ----

  api.init = function (svgElement) {
    svg = svgElement;
    readStyle();
    measureCtx = document.createElement('canvas').getContext('2d');
    viewport = el('g', {}, svg);
    ['connections', 'items', 'overlay'].forEach(function (name) { layers[name] = el('g', {}, viewport); });
    document.addEventListener('pointerdown', function () { pressCount += 1; }, true);
    svg.addEventListener('pointerdown', onPointerDown);
    // A press on the board does not take the cursor out of the panel's text box.
    svg.addEventListener('mousedown', function (e) { e.preventDefault(); });
    svg.addEventListener('wheel', onWheel, { passive: false });
    S.subscribe(render);
    render();
    api.fit();
  };

  return api;
})();
