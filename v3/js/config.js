window.BT = window.BT || {};

// Everything a non-programmer may want to change between test rounds lives here.
BT.config = {
  // Sizes in board units. The middle of the board is (0, 0).
  // How far from the middle a new observation is placed. It can be dragged anywhere afterwards.
  NEW_FACTOR_R: 260,
  // How far around the middle the board shows when it is fitted to the window.
  VIEW_RADIUS: 800,
  // The width of a new card, and how narrow and how wide a card can be made by dragging its corner.
  ITEM_WIDTH: 200,
  ITEM_MIN_WIDTH: 140,
  ITEM_MAX_WIDTH: 400,

  // What is mapped around the aim. There is one kind for now: an observation, which is then explored
  // for what about it holds the broker back and what about it helps.
  FACTOR_KINDS: [
    { id: 'observation', label: 'Observation' }
  ],

  // Whether the toolbar shows + Action. Hidden for now, to keep testing on aims and observations; actions
  // already on a board still show and can be opened and deleted. Set to true to bring the button back.
  ACTION_BUTTON: false,
  // Whether the toolbar shows Export, Open board file and New board. Hidden for now.
  FILE_BUTTONS: false,
  // The button that shows the demo board (js/demo.js) and, pressed again, goes back to the broker's own board.
  DEMO_BUTTON: 'Demo',

  // The kind a new factor has until the broker chooses another.
  DEFAULT_FACTOR_KIND: 'observation',

  // The questions in the observation editor.
  FACTOR_EDITOR: {
    descriptionQuestion: 'What have you observed?',
    // The two sides of an observation. The answers are kept with it and read in its panel, not on the card.
    hindersQuestion: 'Why is this holding you back from your aim?',
    helpsQuestion: 'Why is this helping you reach your aim?',
    typeQuestion: 'What does this relate to?',
    closeLabel: 'Close',
    deleteLabel: 'Delete',
    ownType: 'Something else',
    ownTypeHelp: 'Write your own',
    // The last part of an observation's panel: one more question about this observation, and two answers
    // that each add a new observation to the board. What follows lands above this one and is shown with an
    // arrow pointing up; a reason lands below it and is shown with an arrow pointing down. It is the same
    // in the depth view: what lies behind something is under it.
    askHeading: 'What else does this make you see?',
    whyButton: 'A reason behind it',
    nextButton: 'Something that follows from it',
    // In the third stage it asks about acting. The answer adds an action to the action area above,
    // connected to this observation.
    actHeading: 'What can you do about this?',
    actButton: 'An action that responds to it'
  },

  // Three questions about influence that an observation's panel asked in the second and third stage for a
  // short while on 2026-11-26. They are not shown any more: an observation has the same panel in every
  // stage. They are kept here because boards saved then may hold answers under these ids.
  INFLUENCE_QUESTIONS: [
    { id: 'mine', text: 'What about this can you change yourself?' },
    { id: 'others', text: 'Who else has a say in it?' },
    { id: 'takes', text: 'What would it take to change it?' }
  ],

  // The name of the aim in the panel, and the questions about an action.
  AIM_TITLE: 'Aim',
  // Shown at the top of the aim editor, above the questions. The questions are numbered in the editor:
  // the helping questions first (1 to 3) and the aim question last (4). Leave it empty ('') to show nothing.
  AIM_INTRO: 'Questions 1 to 3 are for reflection. Question 4 sets your intention, and only it is shown on the board.',
  // Shown in place of the aim, as the heading of the page, until an aim is written.
  AIM_EMPTY: 'What are you aiming to achieve?',
  ACTION_EDITOR: {
    title: 'Action',
    descriptionQuestion: 'What will you do?',
    // Asked in the stage with the action area. Most of what brokers do is done with or through other people.
    whoQuestion: 'Who do you need for it?',
    horizonQuestion: 'How long will it take?'
  },

  // Suggested types, each with a short explanation. An observation can have several, and the broker can
  // also write their own.
  // A short starting list; what brokers write under "Something else" shows what is missing.
  TYPES: [
    { name: 'People', description: 'A specific person, team or organisation' },
    { name: 'Culture', description: 'Shared values, habits and unwritten expectations' },
    { name: 'Rules', description: 'Written policies, contracts, regulations and laws' },
    { name: 'Structures', description: 'How work, roles and decisions are organised' },
    { name: 'Money', description: 'Budgets, costs and markets' },
    { name: 'Technology', description: 'Tools, systems and technical change' },
    { name: 'Wider trends', description: 'A direction society, politics or the environment is moving in' }
  ],

  // How the three steps are shown. Two looks are being compared:
  //   'line': a line of text above the question, inside the board; the current step is bold and underlined.
  //   'rail': a narrow rail down the left edge of the board, with the steps under one another; the current
  //           step is bold with a heavy line beside it.
  // To see the other one without changing this, add ?steps=rail or ?steps=line to the address of the page.
  STEPS_STYLE: 'rail',

  // The stages of the work, in the order of the switch at the bottom left of the board. All of them show
  // the same board; each stage adds one thing to it.
  //   map: the broker maps observations around the aim.
  //   A stage with a `scale`: a scale appears behind the cards, running from `up` at the top to `down` at
  //   the bottom, and the broker drags each observation up or down on it. The cards start where they are
  //   on the map. Where they are put here does not move them on the map.
  //   A stage with `columns` as well: a bar appears across the top, above the observations, with one part
  //   per name, and the broker adds actions and puts each in a part. + Action shows in this stage.
  //   `question` and `how` are shown at the top left of the board while the stage is showing.
  // Change the texts freely but keep the ids: they are the names the places are saved under.
  // Earlier kinds of view (bands, two axes, depth) are no longer in the switch; their code is still in
  // js/canvas.js and their entries are kept below as comments.
  // The depth view was taken out of the switch on 2026-11-25 (see the spec, "To be designed later"). The
  // code that draws it is still in js/canvas.js; adding this entry back to VIEWS brings it back:
  //   { id: 'depth', label: 'Depth', waiting: 'No arrows',
  //         question: 'What lies underneath?',
  //         how: 'Your arrows decide the order: under each card are the reasons behind it. The lowest card in a chain is where to ask why once more.',
  //         rows: ['On the surface', 'Reasons behind it', 'Reasons behind those'] }
  VIEWS: [
    { id: 'map', label: '1  Observe',
      question: 'What do you notice around your aim?',
      how: 'Add what you observe, and connect what belongs together.' },
    { id: 'influence', label: '2  Influence',
      question: 'Are your observations within your field of influence?',
      how: 'Drag each card up or down. At the top is what you can change yourself, at the bottom what is out of your hands.',
      scale: { up: 'I can change this', down: 'Out of my hands' } },
    { id: 'actions', label: '3  Act',
      question: 'What actions can you take to reach your aim?',
      how: 'Start from what you can influence, and think beyond what you can do alone. Click on the timeline to add an action, then drag from its black arrow to the observation it is about.',
      scale: { up: 'I can change this', down: 'Out of my hands' },
      columns: ['This week', 'This quarter', 'This year', 'Later'] }
  ],
  // The view with two axes (influence and time together), used for a few hours on 2026-11-25:
  //       { id: 'matrix', label: 'Influence and time',
  //         question: 'Where can you act, and when?',
  //         how: 'Drag each card into place: higher is more in your hands, further right is further ahead.',
  //         axes: { up: 'I can change this', down: 'Out of my hands', left: 'Now', right: 'Far ahead' } }
  // Time and Influence were two separate views with bands before that. The code for bands is still in js/canvas.js; these entries bring them back:
  //       { id: 'time', label: 'Time', across: true, aimAtEnd: true, waiting: 'Not placed',
  //         question: 'What comes first, and what comes later?',
  //         how: 'Drag each card to where it belongs on the way to your aim.',
  //         bands: ['Already there', 'Happening now', 'Coming next', 'Further ahead'] },
  //       { id: 'influence', label: 'Influence', waiting: 'Not placed',
  //         question: 'Where can you act?',
  //         how: 'Drag each card to how much you can do about it.',
  //         bands: ['I can change this', 'I can influence this', 'Out of my hands'] }
  // The size of the area between the axes, in board units.
  // The height of the action area, in board units. It is as wide as the scale under it.
  ACTION_BAR_HEIGHT: 340,
  MATRIX_WIDTH: 1500,
  MATRIX_HEIGHT: 900,
  // The size of a band in board units: how wide a column is, and how tall a row is.
  BAND_COLUMN_WIDTH: 480,
  BAND_ROW_HEIGHT: 360,

  // The choices shown when a connection is selected.
  CONNECTION_MENU: { none: 'Line', one: 'One way', both: 'Both ways', reverse: 'Reverse' },

  HORIZONS: [
    { id: 'now', label: 'Now' },
    { id: 'while', label: 'Takes a while' },
    { id: 'long', label: 'Long process' }
  ],

  // The questions in the aim editor. The first is the main question: its answer is the aim shown on the
  // board. The others are helping questions, asked before it to help the broker get to that one sentence.
  // The ids are the names the answers are saved under; change the text freely but keep the ids.
  ASPIRATION_QUESTIONS: [
    { id: 'aim', text: 'In one sentence, what are you aiming to achieve?' },
    { id: 'challenge', text: 'What do you want to challenge about how things are done today?' },
    { id: 'why', text: 'Why is this important to you?' },
    { id: 'timeframe', text: 'What kind of a timeframe are we facing?' }
  ],

  // Shown in the Instructions panel, as numbered steps followed by short tips.
  INSTRUCTIONS: [
    'Write your aim. Click the heading at the top.',
    'Add observations: things you have noticed in your surroundings that affect your aim.',
    'Explore each one. The same observation can hold you back and help you.',
    'Follow each one further. Open an observation and add a reason behind it, or something that follows from it.',
    'When your map has taken shape, go on to the next stage with the switch at the bottom left: first how much you can do about each observation, then what you will do.'
  ],
  // A line at the bottom of the board. Empty for now: everything opens with a single click.
  BOARD_HINT: '',

  INSTRUCTIONS_TIPS: [
    'To connect two cards, drag from the black arrow on the right edge of one to the other.',
    'Click a connection to make it an arrow or to turn it round.',
    'Scroll to zoom. Drag empty space to move around.'
  ]
};
