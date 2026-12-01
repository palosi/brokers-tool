window.BT = window.BT || {};

// The board shown by the Demo button. Written by tools/serve.py from a board made in the tool
// (open http://localhost:8123/capture-demo in the same browser to replace it).
BT.demoBoard = {
  "version": 1,
  "aspiration": {
    "aim": "I want my organization to plan for digital sovereignty.",
    "change": "",
    "challenge": ""
  },
  "items": [
    {
      "id": "i1",
      "kind": "observation",
      "text": "The C-suite is very reluctant when I try to start conversations on this topic",
      "x": 170,
      "y": -420,
      "hinders": "I can't get this onto any agenda, so I end up raising it in corridors, where nothing gets decided.",
      "helps": "Their reluctance has a pattern: they change the subject when cost comes up, not when risk does. That tells me which conversation to start with.",
      "types": [
        "People"
      ],
      "views": {
        "influence": {
          "x": -560,
          "y": -470
        }
      }
    },
    {
      "id": "i3",
      "kind": "observation",
      "text": "Digital sovereignty is widely discussed as a national security factor. Our C-suite is aware of this conversation.",
      "x": 170,
      "y": -760,
      "hinders": "Because they know it as a security debate between states, they hear it as someone else's problem and wait for the government to act.",
      "helps": "I don't have to introduce the idea. They already use the word, so I can ask what it would mean for us.",
      "types": [
        "Wider trends"
      ],
      "views": {
        "influence": {
          "x": 760,
          "y": 90
        }
      }
    },
    {
      "id": "i4",
      "kind": "observation",
      "text": "We are extremely dependent on Microsoft. Just last week our whole company froze when it was down, costing us millions",
      "x": -440,
      "y": -300,
      "hinders": "Everything we do runs on it, so any alternative I suggest looks like a risk to daily work, and nobody has the patience to try one.",
      "helps": "The same dependence is why last week hurt so much. People who never cared felt it themselves, so I no longer have to explain why this matters.",
      "types": [
        "Technology",
        "Money"
      ],
      "views": {
        "influence": {
          "x": -80,
          "y": -60
        }
      }
    },
    {
      "id": "i2",
      "kind": "observation",
      "text": "Our company is bad at changing the way we work",
      "x": -720,
      "y": -300,
      "hinders": "Even small changes to how we work take years here, and this one touches every team.",
      "types": [
        "Culture"
      ],
      "helps": "People are tired of big change programmes, so a plan that starts small and asks little of them has a better chance than a loud one.",
      "views": {
        "influence": {
          "x": 360,
          "y": 0
        }
      }
    },
    {
      "id": "i5",
      "kind": "observation",
      "text": "Especially Jari sets the tone for the conversations, and is extremely dismissive",
      "x": 470,
      "y": -330,
      "w": 162,
      "hinders": "When Jari waves it away, the others in the room stop asking questions, even those who have told me privately that they are worried.",
      "helps": "Because one person sets the tone, I know whose view I need to understand. I don't have to convince the whole room.",
      "types": [
        "People",
        "Culture"
      ],
      "views": {
        "influence": {
          "x": -300,
          "y": -265
        }
      }
    },
    {
      "id": "i8",
      "kind": "observation",
      "text": "I have some power over which tools my team uses",
      "x": -440,
      "y": 40,
      "hinders": "It only reaches my own team. What we choose doesn't change what the rest of the company is tied to, and it can make us look like the odd ones out.",
      "helps": "I don't need anyone's permission to try an alternative, so I can show what it is like in daily use instead of arguing in theory.",
      "types": [
        "Technology"
      ],
      "views": {
        "influence": {
          "x": -80,
          "y": -800
        }
      }
    },
    {
      "id": "i10",
      "kind": "observation",
      "text": "The old guard at the company had different values than the new employees. They are now a minority, but still hold a lot of power. Jari is one of them",
      "x": 770,
      "y": -330,
      "w": 244,
      "hinders": "The people who decide grew up with the idea that you buy from the biggest supplier and stop worrying. To them my question sounds like distrust of a choice they made.",
      "helps": "Most of my colleagues don't share that history. When I talk with them, I'm not arguing against anyone's past decisions.",
      "types": [
        "Culture",
        "People"
      ],
      "views": {
        "influence": {
          "x": -260,
          "y": 120
        }
      }
    },
    {
      "id": "i9",
      "kind": "observation",
      "text": "CTO holds a lot of power in deciding what technology to use",
      "x": 470,
      "y": -700,
      "hinders": "Everything goes through her. If she isn't interested, there is no other door for me to knock on.",
      "helps": "It also means there is one conversation that matters most, and I know who it is with.",
      "types": [
        "Structures"
      ],
      "views": {
        "influence": {
          "x": -560,
          "y": -170
        }
      }
    },
    {
      "id": "i11",
      "kind": "note",
      "text": "I'm not sure how reluctant the CTO herself is",
      "x": 690,
      "y": -740,
      "w": 140,
      "views": {
        "influence": {
          "x": -790,
          "y": -255
        }
      }
    },
    {
      "id": "i12",
      "kind": "note",
      "text": "CTO and Jari play padel every week. That might affect things",
      "x": 660,
      "y": -560,
      "w": 140,
      "views": {
        "influence": {
          "x": -790,
          "y": -95
        }
      }
    },
    {
      "id": "i15",
      "kind": "observation",
      "text": "There is no strategy in place for digital sovereignty",
      "x": -140,
      "y": -440,
      "w": 191,
      "hinders": "Nobody is responsible for this, so my questions land on no one's desk.",
      "helps": "Nothing has been decided yet, so I'm not arguing against an existing plan. Whoever writes the first page sets the direction.",
      "types": [
        "Structures"
      ],
      "views": {
        "influence": {
          "x": 280,
          "y": -640
        }
      }
    },
    {
      "id": "a1",
      "kind": "action",
      "text": "Ask the CFO which cost from last week's outage worries her most",
      "x": -200,
      "y": 500,
      "who": "The CFO. My manager, for the introduction.",
      "views": {
        "actions": {
          "x": 0.125,
          "y": 150
        }
      }
    },
    {
      "id": "a2",
      "kind": "action",
      "text": "Try one non-Microsoft tool in my team for a month and write up what daily use was like",
      "x": -140,
      "y": 500,
      "who": "My team. Someone from IT security to read the write-up.",
      "views": {
        "actions": {
          "x": 0.44,
          "y": 150
        }
      }
    },
    {
      "id": "a3",
      "kind": "action",
      "text": "Ask Jari one-to-one what worries him about this",
      "x": -80,
      "y": 500,
      "who": "Jari. A colleague he trusts, to set it up.",
      "views": {
        "actions": {
          "x": 0.326,
          "y": 150
        }
      }
    },
    {
      "id": "a4",
      "kind": "action",
      "text": "Draft a one-page outline of a strategy, with two options to choose between",
      "x": -20,
      "y": 500,
      "who": "The CTO's office. A board member who can open the door.",
      "views": {
        "actions": {
          "x": 0.625,
          "y": 150
        }
      }
    },
    {
      "id": "a5",
      "kind": "action",
      "text": "Bring the national debate into our risk review: three requirements it would mean for us",
      "x": 40,
      "y": 500,
      "who": "Risk and compliance.",
      "views": {
        "actions": {
          "x": 0.875,
          "y": 150
        }
      }
    }
  ],
  "connections": [
    {
      "id": "c1",
      "from": "i3",
      "to": "i1"
    },
    {
      "id": "c3",
      "from": "i2",
      "to": "i4",
      "arrow": "to"
    },
    {
      "id": "c6",
      "from": "i5",
      "to": "i1",
      "arrow": "to"
    },
    {
      "id": "c9",
      "from": "i8",
      "to": "i4"
    },
    {
      "id": "c11",
      "from": "i10",
      "to": "i5",
      "arrow": "to"
    },
    {
      "id": "c10",
      "from": "i9",
      "to": "i1"
    },
    {
      "id": "c2",
      "from": "i5",
      "to": "i9"
    },
    {
      "id": "k1",
      "from": "a1",
      "to": "i1"
    },
    {
      "id": "k2",
      "from": "a2",
      "to": "i8"
    },
    {
      "id": "k3",
      "from": "a2",
      "to": "i4"
    },
    {
      "id": "k4",
      "from": "a3",
      "to": "i5"
    },
    {
      "id": "k5",
      "from": "a4",
      "to": "i15"
    },
    {
      "id": "k7",
      "from": "a5",
      "to": "i3"
    },
    {
      "id": "n1",
      "from": "i11",
      "to": "i9"
    },
    {
      "id": "n2",
      "from": "i12",
      "to": "i9"
    }
  ]
};
