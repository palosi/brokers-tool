window.BT = window.BT || {};

// The side panel in which observations, actions and the aim are edited, and in-place typing for notes.
BT.editor = (function () {
  const C = BT.config, S = BT.state, V = BT.canvas;
  const api = {};

  let box;               // the #editor element
  // What is being edited: { target: 'item' | 'aim', id, cat, own, panel, textarea, fresh }.
  // panel is true for everything but a note, which is typed in place on the board.
  let current = null;

  function make(tag, className, textContent) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (textContent) e.textContent = textContent;
    return e;
  }

  function textArea(value, rows, placeholder, onInput, label) {
    const ta = make('textarea');
    if (label) ta.setAttribute('aria-label', label);
    ta.rows = rows;
    ta.value = value;
    ta.placeholder = placeholder;
    ta.addEventListener('input', function () { onInput(ta.value); });
    return ta;
  }

  function show(className) {
    box.className = 'editor ' + className;
    box.hidden = false;
  }

  function hide() {
    box.hidden = true;
    box.textContent = '';
    V.setKeepSelection(false);
    V.setHighlight(null);
    board().classList.remove('typing');
  }

  function board() { return document.getElementById('board'); }

  // ---- building the panel ----

  // The top of the panel: what is being edited, Delete (for a card) and a button that closes the panel.
  // Returns the part below it, where the questions go, one under another. There is no Done button:
  // everything written is kept as it is typed, and the panel closes from here or by clicking the board.
  function panelBody(title, withDelete) {
    const head = make('div', 'side-head');
    head.appendChild(make('h2', '', title));
    if (withDelete) {
      const del = make('button', 'delete', C.FACTOR_EDITOR.deleteLabel);
      del.type = 'button';
      del.setAttribute('data-delete', '1');
      del.addEventListener('click', function () { api.remove(); });
      head.appendChild(del);
    }
    const x = make('button', 'close', '\u00d7');
    x.type = 'button';
    x.setAttribute('aria-label', C.FACTOR_EDITOR.closeLabel);
    x.setAttribute('data-close', '1');
    x.addEventListener('click', function () { api.close(); });
    head.appendChild(x);
    box.appendChild(head);
    const body = make('div', 'side-body');
    box.appendChild(body);
    return body;
  }

  function block(question) {
    const s = make('section', 'block');
    s.appendChild(make('h3', '', question));
    return s;
  }

  // The observation's questions: what was observed, then its two sides, then what it relates to. Under
  // them, two buttons that each add a new observation to the board: one for what is behind this one, one
  // for what follows from it.
  function buildFactor(item) {
    const id = item.id, T = C.FACTOR_EDITOR;
    let syncAsk = function () {};
    const left = panelBody(C.FACTOR_KINDS[0].label, true), right = left;

    // The observation itself.
    const descBlock = block(T.descriptionQuestion);
    const ta = textArea(item.text, 3, '', function (v) { S.updateItem(id, { text: v }); syncAsk(); }, T.descriptionQuestion);
    descBlock.appendChild(ta);
    left.appendChild(descBlock);

    // Its two sides: what about it holds the broker back, and what about it helps.
    [['hinders', T.hindersQuestion], ['helps', T.helpsQuestion]].forEach(function (side) {
      const b = block(side[1]);
      b.appendChild(textArea(item[side[0]] || '', 3, '', function (v) {
        const patch = {};
        patch[side[0]] = v;
        S.updateItem(id, patch);
      }, side[1]));
      left.appendChild(b);
    });

    // Types: one button per type and a last one for writing your own. Any number can be chosen; clicking a
    // chosen one again takes it away. What a type means is shown under the buttons while the pointer or
    // the keyboard is on it.
    const OWN = '__own__';
    const typeBlock = block(T.typeQuestion);
    const list = make('div', 'types');
    const help = make('p', 'type-help');
    help.setAttribute('aria-live', 'polite');
    const input = make('input');
    input.type = 'text';
    input.placeholder = T.ownTypeHelp;
    input.setAttribute('aria-label', T.ownTypeHelp);
    const names = C.TYPES.map(function (t) { return t.name; });
    // The chosen types in the order they were chosen; OWN stands for the one the broker wrote.
    const chosen = [];
    (item.types || []).forEach(function (t) {
      if (names.indexOf(t) >= 0) chosen.push(t);
      else if (chosen.indexOf(OWN) < 0) { chosen.push(OWN); input.value = t; }
    });
    const rows = [];
    const refresh = function () {
      rows.forEach(function (r) {
        const on = chosen.indexOf(r.value) >= 0;
        r.el.classList.toggle('selected', on);
        r.el.setAttribute('aria-pressed', String(on));
      });
      input.hidden = chosen.indexOf(OWN) < 0;
    };
    const store = function () {
      S.updateItem(id, { types: chosen.map(function (v) { return v === OWN ? input.value : v; }) });
    };
    const addRow = function (value, name, description, colour) {
      const row = make('button', 'type');
      row.type = 'button';
      row.setAttribute('data-type', value);
      row.setAttribute('data-description', description);
      const swatch = make('i', 'swatch');
      swatch.style.background = 'var(' + colour + ')';     // the colours this type has on the card
      swatch.style.borderColor = 'var(' + colour + '-line)';
      row.appendChild(swatch);
      row.appendChild(make('strong', '', name));
      const explain = function () { help.textContent = description; };
      const clear = function () { help.textContent = ''; };
      row.addEventListener('mouseenter', explain);
      row.addEventListener('focus', explain);
      row.addEventListener('mouseleave', clear);
      row.addEventListener('blur', clear);
      row.addEventListener('click', function () {
        const at = chosen.indexOf(value);
        if (at >= 0) chosen.splice(at, 1); else chosen.push(value);
        refresh();
        store();
        if (value === OWN && at < 0) input.focus();
      });
      rows.push({ el: row, value: value });
      list.appendChild(row);
    };
    C.TYPES.forEach(function (t, i) { addRow(t.name, t.name, t.description, '--type-' + (i + 1)); });
    addRow(OWN, T.ownType, T.ownTypeHelp, '--type-own');
    input.addEventListener('input', store);
    refresh();
    typeBlock.appendChild(list);
    typeBlock.appendChild(help);
    typeBlock.appendChild(input);
    right.appendChild(typeBlock);

    // Asking on, in its own strip under the questions: each choice adds a new observation above or below this one,
    // joined by an arrow, and shows it in the panel. They wait until this observation has been described.
    // They are plain text with an arrow in front. The arrow shows where the new observation will land: above this one, or below it.
    // What this part asks depends on the stage: on the map, what else the observation makes the broker see;
    // with the action area, what to do about it. With the influence scale alone there is no such part:
    // there the card is dragged.
    const st = stageDef();
    if (st.scale && !st.columns) return ta;
    const ask = block(st.columns ? T.actHeading : T.askHeading);
    ask.classList.add('ask');
    const askRow = make('div', 'ask-buttons');
    const choice = function (arrow, label, attr, value, onClick) {
      const b = make('button');
      b.appendChild(make('i', '', arrow));
      b.appendChild(make('span', '', label));
      b.type = 'button';
      b.setAttribute(attr, value);
      b.addEventListener('click', onClick);
      askRow.appendChild(b);
      return b;
    };
    let askButtons;
    if (st.columns) {
      askButtons = [choice('\u2191', T.actButton, 'data-act', '1', function () { api.openActionFor(id); })];
    } else {
      askButtons = [['next', T.nextButton], ['why', T.whyButton]].map(function (a) {
        return choice(a[0] === 'why' ? '\u2193' : '\u2191', a[1], 'data-ask', a[0], function () { api.openAsk(id, a[0]); });
      });
    }
    syncAsk = function () { askButtons.forEach(function (b) { b.disabled = !ta.value.trim(); }); };
    syncAsk();
    ask.appendChild(askRow);
    box.appendChild(ask);     // under the questions and always in view, however long they are

    return ta;
  }

  // The entry of C.VIEWS for the stage that is showing.
  function stageDef() { return C.VIEWS.filter(function (v) { return v.id === V.getMode(); })[0] || {}; }

  // The action's questions: what the broker can do, and how long it will take (one of a few choices;
  // clicking the chosen one again clears it).
  function buildAction(item) {
    const id = item.id, T = C.ACTION_EDITOR;
    const body = panelBody(T.title, true);

    const desc = block(T.descriptionQuestion);
    const ta = textArea(item.text, 3, '', function (v) { S.updateItem(id, { text: v }); }, T.descriptionQuestion);
    desc.appendChild(ta);
    body.appendChild(desc);

    const horizon = block(T.horizonQuestion);
    const list = make('div', 'types');
    let chosen = item.horizon || '';
    const buttons = [];
    const refresh = function () {
      buttons.forEach(function (b) {
        b.el.classList.toggle('selected', b.id === chosen);
        b.el.setAttribute('aria-pressed', String(b.id === chosen));
      });
    };
    C.HORIZONS.forEach(function (h) {
      const b = make('button', 'type', h.label);
      b.type = 'button';
      b.setAttribute('data-horizon', h.id);
      b.addEventListener('click', function () {
        chosen = chosen === h.id ? '' : h.id;
        refresh();
        S.updateItem(id, { horizon: chosen });
      });
      buttons.push({ el: b, id: h.id });
      list.appendChild(b);
    });
    refresh();
    horizon.appendChild(list);
    // In the stage with the action area the period an action is in says when, so that is not asked here.
    // The panel asks who is needed for it. What the action responds to is shown on the board, by its connections.
    if (!stageDef().columns) { body.appendChild(horizon); return ta; }
    const who = block(T.whoQuestion);
    who.appendChild(textArea(item.who || '', 2, '', function (v) { S.updateItem(id, { who: v }); }, T.whoQuestion));
    body.appendChild(who);

    return ta;
  }

  // sourceId: the observation this new one was asked from, with "Why is that?" or "So what?". It gets a
  // halo on the board for as long as the new one is open.
  // fresh: the item was added just now, by the same click that opened the editor.
  // write: put the cursor in the text. Without it the card is only selected and shown, so that Delete or
  // Backspace removes the card.
  function openItem(id, own, sourceId, fresh, write) {
    const item = S.getItem(id);
    if (!item) { if (own) S.cancel(); return; }
    const cat = S.category(item.kind);
    current = { target: 'item', id: id, cat: cat, own: own, panel: cat !== 'note', textarea: null, fresh: !!fresh, focus: null };
    V.setHighlight(sourceId || null);
    V.select({ type: 'item', id: id });
    box.textContent = '';

    let focus;
    if (cat === 'note') {
      focus = textArea(item.text, 1, '', function (v) { S.updateItem(id, { text: v }); });
      current.textarea = focus;
      box.appendChild(focus);
      show('inline note');
      // While a note is being typed, its connection handle and resize grip are hidden.
      board().classList.add('typing');
    } else {
      focus = cat === 'action' ? buildAction(item) : buildFactor(item);
      show('form factor side');
      V.setKeepSelection(true);
      // The panel covers the right edge of the board; move the board if the card would be under it.
      const r = V.itemScreenRect(id), over = r ? r.left + r.width + 40 - box.getBoundingClientRect().left : 0;
      if (over > 0) V.panBy(-over, 0);
    }
    api.reposition();
    current.focus = focus;
    if (fresh || write || cat === 'note') startWriting();
    else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  // Puts the cursor at the end of the first text box of what is open.
  function startWriting() {
    const f = current && current.focus;
    if (!f) return;
    f.focus();
    if (f.tagName === 'TEXTAREA') f.setSelectionRange(f.value.length, f.value.length);
  }

  // ---- public ----

  api.isOpen = function () { return current !== null; };

  // Shows an existing item in the panel (or, for a note, starts typing in it).
  // write: also put the cursor in its text, as a double-click does.
  api.open = function (id, write) {
    if (current && current.target === 'item' && current.id === id) { if (write) startWriting(); return; }
    api.close();
    openItem(id, S.begin(), null, false, write);
  };

  // Adds an item and opens its editor. kind: 'factor', 'action' or 'note'.
  api.openNew = function (kind, x, y) {
    api.close();
    const own = S.begin();
    const id = S.addItem(kind === 'factor' ? C.DEFAULT_FACTOR_KIND : kind, x, y);
    const it = S.getItem(id);
    V.revealItem(id);
    openItem(id, own, null, true);
    return id;
  };

  // Asks on from an observation: why it is like this (mode 'why') or what follows from it (mode 'next').
  // Adds a new observation below or above it, joined by an arrow, and shows the new one in the panel as
  // an ordinary observation. A reason points at the original; the original points at what follows from it.
  // The new observation and its arrow are one undo step.
  api.openAsk = function (sourceId, mode) {
    api.close();
    const source = S.getItem(sourceId);
    if (!source || S.category(source.kind) !== 'factor' || source.kind === 'factor') return;
    const next = mode === 'next';
    const own = S.begin();
    // A reason goes straight below the observation and what follows straight above it: what lies behind
    // something is under it, here and in the depth view.
    const rect = V.itemScreenRect(sourceId);
    const p = S.whySpot(sourceId, next ? 1 : -1, rect ? rect.height / V.getZoom() : 0);
    const id = S.addItem(C.DEFAULT_FACTOR_KIND, p.x, p.y);
    if (next) S.addConnection(sourceId, id, 'to'); else S.addConnection(id, sourceId, 'to');
    const it = S.getItem(id);
    V.revealItem(id);
    openItem(id, own, sourceId, true);
  };

  // Adds an action that responds to an observation: in the action area, connected to the observation, and
  // shown in the panel. The action and its connection are one undo step.
  api.openActionFor = function (sourceId) {
    api.close();
    const source = S.getItem(sourceId);
    if (!source || S.category(source.kind) !== 'factor') return;
    const own = S.begin();
    const spot = V.newActionSpot(), p = S.freeFactorSpot();
    const id = S.addItem('action', p.x, p.y);
    S.setPlace(id, 'actions', spot);
    S.addConnection(id, sourceId);
    V.revealItem(id);
    openItem(id, own, sourceId, true);
  };

  // Opens the aim in the panel (from the heading of the page). The helping questions come first, to think with. The main question comes
  // last and stands out: its answer is the aim shown on the board.
  api.openAim = function () {
    if (current && current.target === 'aim') return;
    api.close();
    current = { target: 'aim', own: S.begin(), panel: true };
    V.select(null);
    box.textContent = '';
    const body = panelBody(C.AIM_TITLE);
    const main = C.ASPIRATION_QUESTIONS[0], helpers = C.ASPIRATION_QUESTIONS.slice(1);
    // The questions are numbered in the order they are shown: the helping questions, then the aim.
    let number = 0;
    const add = function (parent, q) {
      number += 1;
      const b = block(number + '. ' + q.text);
      const ta = textArea(S.getBoard().aspiration[q.id], 2, '', function (v) { S.setAspiration(q.id, v); }, q.text);
      b.appendChild(ta);
      parent.appendChild(b);
      return ta;
    };
    if (C.AIM_INTRO) body.appendChild(make('p', 'aim-intro', C.AIM_INTRO));
    const help = make('section', 'aim-help');
    let first = null;
    helpers.forEach(function (q) { const ta = add(help, q); if (!first) first = ta; });
    body.appendChild(help);
    const mainPart = make('section', 'aim-main');
    const mainTa = add(mainPart, main);
    mainTa.setAttribute('data-aim-answer', '1');
    body.appendChild(mainPart);
    // A broker who already has an aim comes back to change it; a new one starts with the helping questions.
    if (!first || S.getBoard().aspiration[main.id].trim()) first = mainTa;
    show('form factor side aim');
    api.reposition();
    first.focus();
    first.setSelectionRange(first.value.length, first.value.length);
  };

  // Closes the editor and keeps the changes as one undo step.
  api.close = function () {
    if (!current) return;
    const c = current;
    current = null;
    hide();
    if (c.target === 'item') {
      const item = S.getItem(c.id);
      // An observation or an action that was added just now and left without a description is removed again.
      if (item && (item.kind === 'factor' || (c.fresh && (c.cat === 'factor' || c.cat === 'action') && !item.text.trim()))) {
        if (c.own && !c.split) S.cancel();
        else { S.removeItem(c.id); if (c.own) S.commit(); }
        return;
      }
      // An empty note is removed.
      if (item && item.kind === 'note' && !item.text.trim()) S.removeItem(c.id);
    }
    if (c.own) S.commit();
  };

  // Called when a card is about to be dragged or resized on the board. What was written in the panel so
  // far becomes its own undo step, so that undoing the move does not take the writing with it.
  api.checkpoint = function () {
    if (!current || !current.own) return;
    S.commit();
    current.own = S.begin();
    current.split = true;
  };

  // Closes the editor and deletes the item it was editing, as one undo step.
  api.remove = function () {
    if (!current || current.target !== 'item') return;
    const c = current;
    current = null;
    hide();
    S.removeItem(c.id);
    if (c.own) S.commit();
  };

  // Keeps a note's text box on top of the note. Called after every state or view change.
  // The panel needs no placing: the stylesheet keeps it on the right edge.
  api.reposition = function () {
    if (!current) return;
    if (current.panel) {
      box.style.width = box.style.left = box.style.top = '';
      return;
    }
    const stage = box.parentNode.getBoundingClientRect();
    const k = V.getZoom();
    const r = V.itemScreenRect(current.id);
    if (!r) return;
    const ta = current.textarea;
    box.style.width = r.width + 'px';
    box.style.left = (r.left - stage.left) + 'px';
    box.style.top = (r.top - stage.top) + 'px';
    ta.style.fontSize = (11 * k) + 'px';
    ta.style.padding = (10 * k) + 'px';
    ta.style.height = 'auto';
    ta.style.height = Math.max(r.height, ta.scrollHeight) + 'px';
  };

  function onStateChange() {
    if (!current) return;
    if (current.target === 'item' && !S.getItem(current.id)) { current = null; hide(); return; }
    api.reposition();
  }

  api.init = function (element) {
    box = element;
    S.subscribe(onStateChange);

    // Escape closes and keeps what was written. In the panel Enter is a line break, as in any text box.
    // A note typed on the board is a quick line: there Enter closes too, and Shift+Enter is the line break.
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); api.close(); }
      else if (e.key === 'Enter' && !e.shiftKey && current && !current.panel) { e.preventDefault(); api.close(); }
    });

    // A note being typed can be moved by dragging the frame around its text box.
    // The move belongs to the same undo step as the typing.
    box.addEventListener('mousedown', function (e) { if (e.target === box) e.preventDefault(); });
    box.addEventListener('pointerdown', function (e) {
      if (e.target !== box || e.button !== 0 || !current || current.cat !== 'note') return;
      const item = S.getItem(current.id);
      if (!item) return;
      const id = current.id, x0 = item.x, y0 = item.y, sx = e.clientX, sy = e.clientY;
      const move = function (ev) {
        const k = V.getZoom();
        S.updateItem(id, { x: x0 + (ev.clientX - sx) / k, y: y0 + (ev.clientY - sy) / k });
      };
      const stop = function () {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', stop);
        window.removeEventListener('pointercancel', stop);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', stop);
      window.addEventListener('pointercancel', stop);
    });

    // Pressing outside closes the editor and keeps the changes.
    // With the panel open the board stays in use, so presses on the board are left to the board: a click
    // on another card shows that card in the panel, a click on empty board closes it, and dragging moves
    // things as usual. A note being typed stays where it is and can be connected from its handle.
    document.addEventListener('pointerdown', function (e) {
      if (!current || box.contains(e.target)) return;
      const t = e.target;
      if (t.closest) {
        if (current.panel) {
          if (t.closest('#board') && !t.closest('[data-connection-id]')) return;
        } else {
          const itemEl = t.closest('[data-item-id]');
          if (itemEl && itemEl.getAttribute('data-item-id') === current.id) { e.stopPropagation(); return; }
          const handle = t.closest('[data-handle]');
          if (handle && handle.getAttribute('data-handle') === current.id) return;
        }
      }
      api.close();
    }, true);
  };

  return api;
})();
