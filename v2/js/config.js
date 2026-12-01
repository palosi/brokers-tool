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
    // that each add a new observation to the board. The first lands above this one and is shown with an
    // arrow pointing up; the second lands below it and is shown with an arrow pointing down.
    askHeading: 'What else does this make you see?',
    whyButton: 'A reason behind it',
    nextButton: 'Something that follows from it'
  },

  // The name of the aim in the panel, and the questions about an action.
  AIM_TITLE: 'Aim',
  // Shown in place of the aim, as the heading of the page, until an aim is written.
  AIM_EMPTY: 'What are you aiming to achieve?',
  ACTION_EDITOR: {
    title: 'Action',
    descriptionQuestion: 'What can you do?',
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
    'Follow each one further. Open an observation and add a reason behind it, or something that follows from it.'
  ],
  // A line at the bottom of the board. Empty for now: everything opens with a single click.
  BOARD_HINT: '',

  INSTRUCTIONS_TIPS: [
    'To connect two cards, drag from the black arrow on the right edge of one to the other.',
    'Click a connection to make it an arrow or to turn it round.',
    'Scroll to zoom. Drag empty space to move around.'
  ]
};
