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
  api.confirm = function (message, okLabel, onOk) {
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

  // Shows which stage is on: the pressed step, the question it asks and the line of guidance under it,
  // the link to the next stage, and whether + Action is in the toolbar.
  function syncStage() {
    const def = stageDef();
    const all = $('view-switch').querySelectorAll('button');
    for (let i = 0; i < all.length; i++) all[i].setAttribute('aria-pressed', String(all[i].getAttribute('data-view') === def.id));
    $('view-question').textContent = def.question || '';
    $('view-how').textContent = def.how || '';
    // + Action belongs to the stage with the action area.
    $('add-action').hidden = !C.ACTION_BUTTON && !def.columns;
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
    V.setRoom(look === 'line' ? 130 : 90, look === 'rail' ? 84 : 0);
    C.VIEWS.forEach(function (v) {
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
    const go = function (id) { E.close(); V.setMode(id); syncStage(); };
    // Keep the keyboard on the board.
    $('view-caption').addEventListener('mousedown', function (e) { e.preventDefault(); });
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
  function setDemo(on) {
    E.close();
    if (on && BT.demoBoard) {
      const err = S.showDemo(BT.demoBoard);
      if (err) api.notice(err);
    } else {
      S.leaveDemo();
    }
    $('demo').setAttribute('aria-pressed', String(S.inDemo()));
    V.select(null);
    V.forgetViews();
    V.fit();
  }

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
    $('aim-title').addEventListener('click', function () { E.openAim(); });
    $('demo').textContent = C.DEMO_BUTTON;
    $('demo').hidden = !BT.demoBoard;
    $('demo').addEventListener('click', function () { setDemo(!S.inDemo()); });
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
      $('instructions-panel').hidden = !on;
      $('instructions-toggle').setAttribute('aria-expanded', String(on));
    };
    $('instructions-toggle').addEventListener('click', function () { showInstructions($('instructions-panel').hidden); });
    // A press anywhere on the board also closes them, as it does the side panel.
    $('board').addEventListener('pointerdown', function () { showInstructions(false); });
    // Save file downloads the board as one file; Open file brings such a file back, in place of the board.
    $('save-file').addEventListener('click', function () { E.close(); BT.io.saveFile(); });
    $('open-file').addEventListener('click', function () {
      E.close();
      // A file is opened as the broker's own board, not over the demo.
      if (S.inDemo()) setDemo(false);
      $('file-input').click();
    });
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
      S.setPlace(id, 'influence', p);
    };
    V.handlers.onViewChange = function () { E.reposition(); syncConnectionMenu(); };
    V.handlers.onSelectionChange = syncConnectionMenu;

    V.init($('board'));
    E.init($('editor'));
    wireConnectionMenu();
    wireViewSwitch();
    S.subscribe(syncConnectionMenu);
    document.addEventListener('keydown', onKeyDown);
    if (S.demoWasOn()) setDemo(true);     // the demo stays on over a reload

    if (!S.storageAvailable()) {
      api.notice('This browser is not saving the board. It will be lost if the page is refreshed or closed. Use Save file to keep it.');
    }
  };

  return api;
})();
