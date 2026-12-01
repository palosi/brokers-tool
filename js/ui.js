window.BT = window.BT || {};

// Toolbar, Instructions panel, notices, the confirmation dialog and keyboard shortcuts.
BT.ui = (function () {
  const C = BT.config, S = BT.state, V = BT.canvas, E = BT.editor;
  const api = {};
  const $ = function (id) { return document.getElementById(id); };
  let onConfirm = null;

  // ---- notices and confirmation ----

  // Shows a one-line message under the toolbar. An empty message hides it.
  api.notice = function (message) {
    $('notice-text').textContent = message || '';
    $('notice').hidden = !message;
  };

  // Asks a yes/no question inside the page. onOk runs only if the user agrees.
  // With offerSave, a third button saves the board as a file and leaves the question open.
  api.confirm = function (message, okLabel, onOk, offerSave) {
    $('dialog-save').hidden = !offerSave;
    $('dialog-text').textContent = message;
    $('dialog-ok').textContent = okLabel;
    onConfirm = onOk;
    $('dialog').hidden = false;
    $('dialog-cancel').focus();
  };

  function closeDialog(agreed) {
    const fn = onConfirm;
    onConfirm = null;
    $('dialog').hidden = true;
    if (agreed && fn) fn();
  }

  // ---- panels ----

  function buildInstructions() {
    const fill = function (listId, lines) {
      lines.forEach(function (line) {
        const li = document.createElement('li');
        li.textContent = line;
        $(listId).appendChild(li);
      });
    };
    fill('instructions-list', C.INSTRUCTIONS);
    fill('instructions-tips', C.INSTRUCTIONS_TIPS);
    $('board-hint').textContent = C.BOARD_HINT;
    // Who to write to, if an address is given.
    fillContact($('instructions-contact'));
  }

  // Writes who to write to (C.CONTACT) into `p`: the sentence, each address as a link and, if there is one,
  // the telephone number. Leaves `p` hidden if there is no address.
  function fillContact(p) {
    const K = C.CONTACT;
    p.hidden = !(K && K.emails && K.emails.length);
    if (p.hidden) return;
    const link = function (href, text) {
      const a = document.createElement('a');
      a.href = href; a.textContent = text;
      p.appendChild(a);
    };
    const lead = document.createElement('strong');
    lead.textContent = K.text;
    p.appendChild(lead);
    // The details on one line under it, with a dot between them (they wrap where the line is too short).
    p.appendChild(document.createElement('br'));
    const dot = function (i) { if (i) p.appendChild(document.createTextNode('  \u00b7  ')); };
    K.emails.forEach(function (e, i) { dot(i); link('mailto:' + e, e); });
    if (K.phone) { dot(1); link('tel:' + K.phone.replace(/[^+0-9]/g, ''), K.phone); }
  }

  // ---- connection menu ----

  function selectedConnection() {
    const sel = V.getSelection();
    if (!sel || sel.type !== 'connection') return null;
    return S.getBoard().connections.filter(function (c) { return c.id === sel.id; })[0] || null;
  }

  // Shows the arrow choices at the middle of the selected connection, and hides them otherwise.
  function syncConnectionMenu() {
    const menu = $('connection-menu'), c = selectedConnection();
    const mid = c ? V.connectionScreenMid(c.id) : null;
    menu.hidden = !mid;
    if (!mid) return;
    const stage = menu.parentNode.getBoundingClientRect();
    menu.style.left = (mid.x - stage.left) + 'px';
    menu.style.top = (mid.y - stage.top) + 'px';
    const state = !c.arrow ? 'none' : c.arrow === 'both' ? 'both' : 'one';
    const buttons = menu.querySelectorAll('button');
    for (let i = 0; i < buttons.length; i++) {
      const name = buttons[i].getAttribute('data-arrow');
      if (name === 'reverse') buttons[i].disabled = state !== 'one';
      else buttons[i].setAttribute('aria-pressed', String(name === state));
    }
  }

  function wireConnectionMenu() {
    const menu = $('connection-menu');
    const buttons = menu.querySelectorAll('button');
    for (let i = 0; i < buttons.length; i++) buttons[i].textContent = C.CONNECTION_MENU[buttons[i].getAttribute('data-arrow')];
    // Keep the keyboard on the board, so Delete still removes the selected connection.
    menu.addEventListener('mousedown', function (e) { e.preventDefault(); });
    menu.addEventListener('click', function (e) {
      const button = e.target.closest('button'), c = selectedConnection();
      if (!button || !c) return;
      const name = button.getAttribute('data-arrow');
      if (name === 'none') S.setConnectionArrow(c.id, '');
      else if (name === 'both') S.setConnectionArrow(c.id, 'both');
      else if (name === 'one') S.setConnectionArrow(c.id, c.arrow === 'from' ? 'from' : 'to');
      else if (name === 'reverse') S.setConnectionArrow(c.id, c.arrow === 'to' ? 'from' : 'to');
    });
  }

  // ---- the switch between views, at the bottom left of the board ----

  // The entry of C.VIEWS for the stage that is showing.
  function stageDef() { return C.VIEWS.filter(function (v) { return v.id === V.getMode(); })[0]; }

  // Whether the first step, Reflect, is showing: the questions about the aim, in place of the board.
  let reflecting = false;
  // Whether the last step, Carry on, is showing: its page, likewise in place of the board.
  let carrying = false;
  // Shows a step by its id; set once the steps are built.
  let goStep = function () {};
  // The step that is showing: 'reflect', 'carry' or the id of one of C.VIEWS.
  api.step = function () { return reflecting ? C.REFLECT.id : carrying ? C.CARRY.id : V.getMode(); };
  api.go = function (id) { goStep(id); };

  // What the panel shows when nothing else is open in it: in Reflect the questions about the aim, in the
  // stage with analyses the analysis that is showing (also when another one has been chosen meanwhile).
  function restPanel() {
    const def = stageDef();
    if (reflecting) { if (!E.isOpen()) E.openAim(); return; }
    if (carrying) { if (!E.isOpen()) E.openCarry(); return; }
    if (def && def.scale && !def.columns && (!E.isOpen() || E.showsAnalysis())) E.openAnalysis();
  }

  // Shows which stage is on: the pressed step, the question it asks and the line of guidance under it,
  // the link to the next stage, and whether + Action is in the toolbar.
  function syncStage() {
    const def = stageDef();
    const page = reflecting ? C.REFLECT : carrying ? C.CARRY : null;
    const on = page ? page.id : def.id;
    const all = $('view-switch').querySelectorAll('button');
    for (let i = 0; i < all.length; i++) all[i].setAttribute('aria-pressed', String(all[i].getAttribute('data-view') === on));
    // In the Reflect step the page of questions is shown in place of the board, and nothing is added to the board.
    document.body.classList.toggle('reflecting', !!page);
    $('add-factor').disabled = $('add-note').disabled = !!page;
    // Every step's opening sentence is in the same place, the top left corner; Reflect's too, over its page.
    $('view-question').textContent = page ? page.question : def.question || '';
    $('view-how').textContent = page ? page.how || '' : def.how || '';
    // + Action belongs to the stage with the action area.
    $('add-action').hidden = !C.ACTION_BUTTON && !def.columns;
    $('analysis-bar').hidden = !!page || !def.scale || !!def.columns;
    syncLenses();
  }

  // ---- the row of analyses, under the question in the stage with a scale ----

  let menuOpen = false;

  function buildLenses() {
    // The analyses, as a row of buttons: one for each, then one that adds another, then one that removes
    // the one that is showing. Each analysis keeps its own scales and its own arrangement of the cards.
    const tabs = document.createElement('div');
    tabs.id = 'analysis-tabs';
    tabs.addEventListener('click', function (e) {
      const b = e.target.closest('button');
      if (!b) return;
      E.close();
      if (b.hasAttribute('data-analysis')) { menuOpen = false; S.showAnalysis(b.getAttribute('data-analysis')); }
      else if (b.id === 'analysis-add') { menuOpen = !menuOpen; syncLenses(); }
      else if (b.hasAttribute('data-remove')) {
        const id = b.getAttribute('data-remove');
        api.confirm(C.ANALYSIS.removeQuestion, C.ANALYSIS.remove, function () { S.removeAnalysis(id); });
      }
    });
    $('analysis-bar').appendChild(tabs);
    // What + New analysis offers: the ready-made analyses, then the broker's own choice of lenses.
    const menu = document.createElement('div');
    menu.id = 'analysis-menu';
    menu.hidden = true;
    C.PRESETS.concat([C.PRESET_OPEN]).forEach(function (p) {
      if (p.hidden) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-preset', p.id || '');
      const t = document.createElement('strong'), d = document.createElement('span');
      t.textContent = p.title; d.textContent = p.summary;
      b.appendChild(t); b.appendChild(d);
      menu.appendChild(b);
    });
    menu.addEventListener('click', function (e) {
      const b = e.target.closest('button');
      if (!b) return;
      menuOpen = false;
      S.addAnalysis(b.getAttribute('data-preset') || null);
      V.fit();
    });
    $('analysis-bar').appendChild(menu);
    S.subscribe(syncLenses);
  }

  // What an analysis is called on its button: the names of its scales. One the broker named themselves
  // goes by the words at its ends.
  function lensName(l) { return S.lensName(l); }

  function syncLenses() {
    const tabs = $('analysis-tabs');
    if (!tabs) return;
    const all = S.getAnalyses(), now = S.currentAnalysis();
    tabs.textContent = '';
    const button = function (label, attrs) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      Object.keys(attrs).forEach(function (k) { b.setAttribute(k, attrs[k]); });
      tabs.appendChild(b);
    };
    const presetTitle = function (id) { const p = C.PRESETS.filter(function (x) { return x.id === id; })[0]; return p ? p.title : ''; };
    // Two analyses of the same kind are told apart by a number: the second is "… 2", the third "… 3".
    const seen = {};
    all.forEach(function (a) {
      const name = presetTitle(a.preset) || lensName(a.v) + (a.h ? ' \u00d7 ' + lensName(a.h) : '');
      seen[name] = (seen[name] || 0) + 1;
      const label = seen[name] > 1 ? name + ' ' + seen[name] : name;
      // An analysis and the cross that removes it are one box. The last analysis cannot be removed, and has none.
      const box = document.createElement('span');
      box.className = 'analysis' + (a.id === now ? ' on' : '');
      tabs.appendChild(box);
      const part = function (text, attrs) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = text;
        Object.keys(attrs).forEach(function (k) { b.setAttribute(k, attrs[k]); });
        box.appendChild(b);
      };
      part(label, { 'data-analysis': a.id, 'aria-pressed': String(a.id === now) });
      if (all.length > 1) part('\u00d7', { 'data-remove': a.id, 'aria-label': C.ANALYSIS.remove + ': ' + label });
    });
    button(C.ANALYSIS.add, { id: 'analysis-add' });
    $('analysis-menu').hidden = !menuOpen;
    $('analysis-add').setAttribute('aria-expanded', String(menuOpen));
    // The corner keeps the step's own sentence and guidance and the row of analyses. Everything else about
    // the analysis that is showing, the choice of the broker's own lenses included, is in the side panel
    // (E.openAnalysis), which is there whenever no card is open.
    restPanel();
  }

  function wireViewSwitch() {
    const box = $('view-switch');
    // The look of the steps: from the address of the page if it says, otherwise from the config.
    const asked = /[?&]steps=(line|rail)\b/.exec(window.location.search);
    const look = asked ? asked[1] : C.STEPS_STYLE;
    document.body.classList.add('steps-' + look);
    // As a line, the steps sit above the question, inside the board, and the board needs more room under
    // them. As a rail, they run down the left edge of the board.
    if (look === 'line') $('view-caption').insertBefore(box, $('view-caption').firstChild);
    else $('stage').appendChild(box);
    const roomTop = look === 'line' ? 130 : 90, roomLeft = look === 'rail' ? 84 : 0;
    V.setRoom(roomTop, roomLeft);
    [C.REFLECT].concat(C.VIEWS, [C.CARRY]).forEach(function (v) {
      if (v.hidden) return;
      const b = document.createElement('button');
      b.type = 'button';
      // The number and the name are separate, so that the rail can put one under the other.
      const parts = /^(\d+)\s+(.*)$/.exec(v.label) || [null, '', v.label];
      const num = document.createElement('b'), name = document.createElement('span');
      num.textContent = parts[1];
      name.textContent = parts[2];
      b.appendChild(num);
      b.appendChild(document.createTextNode(' '));
      b.appendChild(name);
      b.setAttribute('data-view', v.id);
      box.appendChild(b);
    });
    const go = goStep = function (id) {
      reflecting = carrying = false;
      E.close();
      if (id === C.REFLECT.id) {
        reflecting = true;
        syncStage();
        E.openAim();
        return;
      }
      if (id === C.CARRY.id) {
        carrying = true;
        syncStage();
        E.openCarry();
        return;
      }
      // In the stage with analyses the corner has the row of them under its text, and the side panel stays open.
      const to = C.VIEWS.filter(function (v) { return v.id === id; })[0] || {};
      const analysing = to.scale && !to.columns;
      V.setRoom(roomTop + (analysing ? 50 : 0), roomLeft, analysing ? 400 : 0);
      V.setMode(id);
      syncStage();
    };
    // Keep the keyboard on the board.
    $('view-caption').addEventListener('mousedown', function (e) { if (!e.target.closest('#analysis-bar')) e.preventDefault(); });
    buildLenses();
    // Whatever closes the page of questions while Reflect is on (Escape, Undo, Demo, opening a file), it
    // comes back, showing the board's aim as it is then.
    E.onIdle = restPanel;
    box.addEventListener('mousedown', function (e) { e.preventDefault(); });
    box.addEventListener('click', function (e) {
      const b = e.target.closest('button');
      if (b) go(b.getAttribute('data-view'));
    });
    // The rail can be put away and brought back with the arrow at the bottom left of the board.
    const toggle = $('rail-toggle');
    toggle.hidden = look !== 'rail';
    const syncRail = function () {
      const away = document.body.classList.contains('rail-away');
      toggle.textContent = away ? '\u203a' : '\u2039';
      toggle.setAttribute('aria-label', away ? 'Show the steps' : 'Hide the steps');
    };
    toggle.addEventListener('mousedown', function (e) { e.preventDefault(); });
    toggle.addEventListener('click', function () { document.body.classList.toggle('rail-away'); syncRail(); });
    syncRail();
    syncStage();
  }

  // ---- toolbar ----

  // The middle of the view, nudged until no item sits exactly there.
  function freeCentre() {
    let p = V.viewCentre();
    const taken = function (q) {
      return S.getBoard().items.some(function (it) { return Math.abs(it.x - q.x) < 2 && Math.abs(it.y - q.y) < 2; });
    };
    while (taken(p)) p = { x: p.x + 24, y: p.y + 24 };
    return p;
  }

  // The Demo button shows the demo board; pressed again it brings back the broker's own board.
  // `board`: the board to show as the demo; BT.demoBoard if left out (the walkthrough shows parts of it).
  function setDemo(on, board) {
    E.close();
    if (on && (board || BT.demoBoard)) {
      const err = S.showDemo(board || BT.demoBoard);
      if (err) api.notice(err);
    } else {
      S.leaveDemo();
    }
    $('demo').setAttribute('aria-pressed', String(S.inDemo()));
    $('demo').textContent = S.inDemo() ? C.DEMO_BUTTON_ON : C.DEMO_BUTTON;
    // The demo board is not the broker's to clear.
    $('clear-board').disabled = S.inDemo();
    V.select(null);
    V.forgetViews();
    V.fit();
    // A page of questions (Reflect, Articulate) that was open shows the answers of the board that is now showing.
    if (reflecting || carrying) goStep(api.step());
  }
  api.setDemo = setDemo;

  // Runs `fn` once the window about the beta is closed; at once if it is not showing. (The tour's own
  // window waits for it.)
  let afterBeta = [];
  api.afterBeta = function (fn) { if ($('beta-notice').hidden) fn(); else afterBeta.push(fn); };

  // After the whole board has been replaced (a file opened, the board cleared): the step that is showing is
  // drawn again from the new board, so that a page of questions or the analysis panel does not go on
  // showing what the board before it had. (Iida, 2026-12-01: after Open file on Reflect the answers stayed
  // as they were, as if the file had not opened.)
  api.boardReplaced = function () {
    // A text that is still being written is left first, so that its box is not taken away from under it.
    const active = document.activeElement;
    if (active && $('editor').contains(active)) active.blur();
    V.select(null);
    V.forgetViews();
    goStep(api.step());
    V.fit();
  };

  function wireToolbar() {
    // The aim is the heading of the page: the one-sentence aim, or the question while there is none.
    // Clicking it opens the aim in the panel.
    $('aim-label').textContent = C.AIM_TITLE;
    const syncAim = function () {
      const aim = (S.getBoard().aspiration[C.ASPIRATION_QUESTIONS[0].id] || '').trim();
      $('aim-text').textContent = aim || C.AIM_EMPTY;
      $('aim-title').classList.toggle('empty', !aim);
    };
    S.subscribe(syncAim);
    syncAim();
    // The aim is written in the first step.
    $('aim-title').addEventListener('click', function () { document.querySelector('#view-switch [data-view="' + C.REFLECT.id + '"]').click(); });
    $('demo').textContent = C.DEMO_BUTTON;
    // The tag that says the tool is in beta, with more about it while the pointer or the keyboard is on it.
    $('beta').hidden = !(C.BETA && C.BETA.label);
    if (C.BETA) { $('beta-label').textContent = C.BETA.label; $('beta-info').textContent = C.BETA.info || ''; }
    // The window that says the tool is in beta and which version: by itself the first time this version is
    // opened in a browser, and again whenever the Beta tag is pressed.
    const N = C.BETA && C.BETA.notice, SEEN = 'brokers-tool-beta-seen';
    const showBeta = function (on) {
      $('beta-notice').hidden = !on;
      // After the page behind it has settled, so that the keyboard is not left in one of its texts.
      if (on) setTimeout(function () { if (!$('beta-notice').hidden) $('beta-notice-ok').focus(); }, 80);
      else { const run = afterBeta; afterBeta = []; run.forEach(function (fn) { fn(); }); }
    };
    if (N) {
      $('beta-notice-label').textContent = N.label + ' ' + C.BETA.version;
      $('beta-notice-title').textContent = N.title;
      N.text.forEach(function (t) {
        const li = document.createElement('p'), b = document.createElement('strong');
        b.textContent = t.lead;
        li.appendChild(b);
        if (t.text) li.appendChild(document.createTextNode(' ' + t.text));
        $('beta-notice-text').appendChild(li);
      });
      fillContact($('beta-notice-contact'));
      $('beta-notice-ok').textContent = N.ok;
      $('beta-notice-ok').addEventListener('click', function () { showBeta(false); });
      // A press beside the window closes it, and so does Escape; the other keys do nothing meanwhile.
      $('beta-notice').addEventListener('mousedown', function (e) { if (e.target === $('beta-notice')) showBeta(false); });
      document.addEventListener('keydown', function (e) {
        if ($('beta-notice').hidden) return;
        if (e.key === 'Escape') showBeta(false);
        if (e.key === 'Tab') { e.preventDefault(); $('beta-notice-ok').focus(); }
        if (e.key !== 'Enter' && e.key !== ' ') e.stopImmediatePropagation();
      }, true);
      $('beta').style.cursor = 'pointer';
      $('beta').addEventListener('click', function () { showBeta(true); });
      let seen = true;
      try { seen = window.localStorage.getItem(SEEN) === C.BETA.version; } catch (e) { seen = true; }
      if (!seen) {
        try { window.localStorage.setItem(SEEN, C.BETA.version); } catch (e) { /* shown again next time */ }
        showBeta(true);
      }
    }
    $('demo').hidden = !BT.demoBoard;
    // The button shows the example board, with the tour on offer in the strip (js/tour.js); pressed again it
    // goes back to the broker's own board.
    $('demo').addEventListener('click', function () { if (S.inDemo()) BT.tour.leave(); else BT.tour.explore(); });
    $('file-buttons').hidden = !C.FILE_BUTTONS;
    $('add-action').hidden = !C.ACTION_BUTTON;
    $('undo').addEventListener('click', function () { E.close(); S.undo(); });
    $('redo').addEventListener('click', function () { E.close(); S.redo(); });
    // Also on while something is being edited: Undo then closes the panel and takes that editing back.
    const syncUndo = function () {
      $('undo').disabled = !S.canUndo() && !S.inTransaction();
      $('redo').disabled = !S.canRedo();
    };
    S.subscribe(syncUndo);
    syncUndo();
    $('add-factor').addEventListener('click', function () {
      E.close();
      const p = S.freeFactorSpot();
      E.openNew('factor', p.x, p.y);
    });
    $('add-action').addEventListener('click', function () {
      E.close();
      const p = freeCentre();
      // In the stage with the action area a new action goes into its first column.
      if (stageDef().columns) {
        const spot = V.newActionSpot();
        const id = E.openNew('action', p.x, p.y);
        S.setPlace(id, 'actions', spot);
        V.revealItem(id);
        return;
      }
      E.openNew('action', p.x, p.y);
    });
    $('add-note').addEventListener('click', function () {
      E.close();
      const p = freeCentre();
      E.openNew('note', p.x, p.y);
    });
    // Instructions are closed until asked for; the toolbar button opens and closes them.
    const showInstructions = function (on) {
      // The panel hangs from the Instructions button itself, over the aim and whatever is under it.
      const r = $('instructions-toggle').getBoundingClientRect(), panel = $('instructions-panel');
      panel.style.top = (r.bottom - 1) + 'px';
      panel.style.right = (window.innerWidth - r.right) + 'px';
      panel.style.maxHeight = 'calc(100% - ' + (r.bottom + 23) + 'px)';
      $('instructions-panel').hidden = !on;
      $('instructions-toggle').setAttribute('aria-expanded', String(on));
    };
    $('instructions-toggle').addEventListener('click', function () { showInstructions($('instructions-panel').hidden); });
    // A press anywhere on the board also closes them, as it does the side panel.
    $('board').addEventListener('pointerdown', function () { showInstructions(false); });
    // Save opens a small menu: the board as one file that can be opened again and edited, or a PDF that
    // cannot. Open file brings such a file back, in place of the board.
    const showSave = function (on) {
      $('save-menu').hidden = !on;
      $('save-file').setAttribute('aria-expanded', String(on));
    };
    $('save-file').textContent = C.SAVE_MENU.button;
    C.SAVE_MENU.options.forEach(function (o) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-save', o.id);
      const t = document.createElement('strong'), d = document.createElement('span');
      t.textContent = o.title; d.textContent = o.text;
      b.appendChild(t); b.appendChild(d);
      $('save-menu').appendChild(b);
    });
    $('save-file').addEventListener('click', function () { showSave($('save-menu').hidden); });
    $('save-menu').addEventListener('click', function (e) {
      const b = e.target.closest('button');
      if (!b) return;
      showSave(false);
      E.close();
      if (b.getAttribute('data-save') === 'pdf') BT.io.savePdf(); else BT.io.saveFile();
    });
    // A press anywhere else closes the menu, and so does Escape.
    document.addEventListener('pointerdown', function (e) { if (!e.target.closest('#save-wrap')) showSave(false); }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') showSave(false); }, true);
    $('open-file').addEventListener('click', function () {
      E.close();
      // A file is opened as the broker's own board, not over the demo.
      if (S.inDemo()) setDemo(false);
      $('file-input').click();
    });
    // Clear board empties the broker's own board, aim included, after asking; the board can be saved from the question.
    $('clear-board').addEventListener('click', function () {
      E.close();
      api.confirm('Clear everything on the board, including the aim? Save a file first if you want to keep it.', 'Clear board', function () {
        S.newBoard();
        api.boardReplaced();
      }, true);
    });
    $('dialog-save').addEventListener('click', function () { BT.io.saveFile(); });
    $('export').addEventListener('click', function () { E.close(); BT.io.exportBoard(); });
    $('open').addEventListener('click', function () { E.close(); $('file-input').click(); });
    $('file-input').addEventListener('change', function () {
      const file = $('file-input').files[0];
      $('file-input').value = '';
      if (file) BT.io.openFile(file);
    });
    $('new').addEventListener('click', function () {
      E.close();
      api.confirm('Clear the whole board, including the aim, and start again?', 'Clear board', function () {
        S.newBoard();
        V.fit();
      });
    });
    $('notice-close').addEventListener('click', function () { api.notice(''); });
    $('dialog-cancel').addEventListener('click', function () { closeDialog(false); });
    $('dialog-ok').addEventListener('click', function () { closeDialog(true); });
  }

  // ---- keyboard ----

  function onKeyDown(e) {
    if (!$('dialog').hidden) {
      if (e.key === 'Escape') closeDialog(false);
      e.stopImmediatePropagation();     // while a question is open, the keys do nothing else (js/tour.js listens too)
      return;
    }
    const tag = e.target && e.target.tagName;
    // In a text field the keys keep their usual meaning, including Cmd/Ctrl+Z for undoing typing.
    if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      E.close();
      if (e.shiftKey) S.redo(); else S.undo();
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      if (!V.getSelection()) return;
      e.preventDefault();
      E.close();
      V.deleteSelection();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      E.close();
    }
  }

  // ---- start-up ----

  api.init = function () {
    let store = null;
    try { store = window.localStorage; } catch (e) { store = null; }
    S.init(store);

    buildInstructions();
    wireToolbar();

    // A click on an observation or an action selects it and shows it in the panel, without putting the cursor
    // in its text, so that Delete or Backspace removes the card. A double-click starts writing. A note is
    // typed in place, on a double-click.
    V.handlers.onItemClick = function (id) {
      const it = S.getItem(id);
      if (it && S.category(it.kind) !== 'note') E.open(id);
    };
    V.handlers.onEditItem = function (id) { E.open(id, true); };
    // A click on empty board closes the panel. In the action area, when no panel is open, it adds an action
    // at that spot instead, ready to be written: the area is clicked where the action belongs in time.
    V.handlers.onBackgroundClick = function (p) {
      if (E.isOpen() || !p || !V.inActionArea(p)) { E.close(); return; }
      const spot = S.freeFactorSpot();
      const id = E.openNew('action', spot.x, spot.y);
      S.setPlace(id, 'actions', V.toActionArea(p));
    };
    V.handlers.onGestureStart = function () { E.checkpoint(); };
    // In another view than the map the new observation gets a free spot on the map, and, in a view with
    // bands, the place that was double-clicked.
    V.handlers.onBackgroundDoubleClick = function (p) {
      if (V.getMode() === 'map') { E.openNew('factor', p.x, p.y); return; }
      const spot = S.freeFactorSpot();
      // In the action area one click has already added an action there.
      if (V.inActionArea(p)) return;
      const id = E.openNew('factor', spot.x, spot.y);
      S.setPlace(id, S.currentAnalysis(), p);
    };
    V.handlers.onViewChange = function () { E.reposition(); syncConnectionMenu(); };
    V.handlers.onSelectionChange = syncConnectionMenu;

    V.init($('board'));
    E.init($('editor'));
    wireConnectionMenu();
    wireViewSwitch();
    S.subscribe(syncConnectionMenu);
    document.addEventListener('keydown', onKeyDown);
    if (BT.startExample || S.demoWasOn()) setDemo(true);     // the demo stays on over a reload
    BT.tour.init({ example: !!BT.startExample });
    // An example asked for in the address opens in its own stage.
    if (BT.startExample && BT.startExample.stage !== 'map') {
      const step = document.querySelector('#view-switch [data-view="' + BT.startExample.stage + '"]');
      if (step) step.click();
    }

    // A board with no aim yet starts at the first step.
    if (!(S.getBoard().aspiration[C.ASPIRATION_QUESTIONS[0].id] || '').trim()) {
      document.querySelector('#view-switch [data-view="' + C.REFLECT.id + '"]').click();
    }

    if (!S.storageAvailable()) {
      api.notice('This browser is not saving the board. It will be lost if the page is refreshed or closed. Use Save to keep it.');
    }
  };

  return api;
})();
