/** The studio's wordmark, in one place so it's easy to rename */
export const STUDIO = ["MMB", "GAMES"] as const;

export interface Clip {
  /** Folder name under public/games/<slug>/, without extension */
  file: string;
  title: string;
  caption: string;
  /** Width / height of the recording */
  aspect: number;
}

export interface Game {
  id: string;
  title: string;
  status: "In development" | "Play now" | "Archive";
  tags: string[];
  desc: string;
  img: string;
  /** Where the game itself lives */
  play?: string;
  stats: [string, string][];
  /** Only games with a page of their own have these */
  page?: {
    accent: string;
    /** Fills the bars around a portrait clip, matching the game's own background */
    backdrop: string;
    tagline: string;
    pitch: string;
    hero: string;
    platforms: string[];
    clips: Clip[];
    features: [string, string][];
    controls: [string[], string][];
    facts: [string, string][];
  };
}

const wide = 16 / 9;
const tall = 760 / 814;
const nfWide = 1280 / 714;
const nfTall = 680 / 714;

export const games: Game[] = [
  {
    id: "ninefold",
    title: "Ninefold",
    status: "In development",
    tags: ["Auto-battler", "Strategy", "Web + Android"],
    desc: "A fantasy auto-battler where your warband is a 3×3 grid instead of a row. Recruit heroes, arrange the grid, and watch them fight across an island that changes under your feet.",
    img: "/images/games/ninefold.png",
    stats: [
      ["Heroes", "559"],
      ["Biomes", "47"],
      ["Bosses", "45"],
    ],
    page: {
      accent: "#ffd23f",
      backdrop: "#24232c",
      tagline: "Recruit nine heroes. Arrange the grid. Watch them fight.",
      pitch:
        "Ninefold is a fantasy auto-battler where your warband is a 3×3 grid instead of a row. Every column is a lane, the front row takes the hits, and where a hero stands matters as much as who they are. Land on a new island every run, march inland toward its bosses, and watch the map itself change while you're off fighting.",
      hero: "battle",
      platforms: ["Web", "Android", "Coming soon"],
      clips: [
        {
          file: "battle",
          title: "Nine against nine",
          caption:
            "A late-run fight: every lane swings at once, abilities chain off each other, and the front line folds forward as heroes fall.",
          aspect: nfTall,
        },
        {
          file: "map",
          title: "A new island every run",
          caption:
            "Coastline, biomes and roads are generated fresh each run. The road you take decides who you fight and who you can recruit.",
          aspect: nfWide,
        },
        {
          file: "shop",
          title: "The shop",
          caption:
            "Ten gold a turn. Recruit locals, drop them on the grid, reroll for better ones, and merge copies to level them up.",
          aspect: nfTall,
        },
        {
          file: "commanders",
          title: "Pick a commander",
          caption:
            "Sixteen commanders, each with one power that bends the whole run: free rerolls, a banner on the centre square, a hero that won't stay dead.",
          aspect: nfWide,
        },
        {
          file: "first-battle",
          title: "Your first fight",
          caption:
            "Four heroes, one rival warband, and the first of many lessons about empty lanes.",
          aspect: nfTall,
        },
        {
          file: "title",
          title: "The title screen",
          caption:
            "Every piece of art is a hand-drawn 10×10 sprite, and every sound is synthesized in the browser.",
          aspect: nfWide,
        },
      ],
      features: [
        [
          "A grid, not a row",
          "Each column is a lane, the front unit of every lane attacks at once, and empty lanes get ganged up on.",
        ],
        [
          "559 heroes",
          "Wizards, knights, necromancers, crab mercenaries, a hill that gets up and walks. Each biome has its own locals.",
        ],
        [
          "The land fights back",
          "Eighteen cataclysms: tsunamis, eruptions, eclipses, the Kraken. A road to a boss always stays open.",
        ],
        [
          "Synergies that react",
          "Heroes trigger off what allies do: getting hurt, healed, summoned, frozen or slain.",
        ],
        [
          "Daily island",
          "Everyone gets the same island, commander and rivals each day. Beat your best on today's map.",
        ],
        [
          "Veterans and legacies",
          "Heroes rank up after battles, and a retired veteran passes its record to the next recruit.",
        ],
      ],
      controls: [
        [["Drag"], "Move a hero from the shop onto the grid"],
        [["Tap", "Tap"], "Or tap a hero, then tap a square"],
        [["Drop on a copy"], "Merge: 3 copies make Lv2, 6 make Lv3"],
        [["Fight!"], "Lock in your warband and watch"],
      ],
      facts: [
        ["Heroes", "559"],
        ["Biomes", "47"],
        ["Dungeons", "94"],
        ["Bosses", "45"],
        ["Commanders", "16"],
        ["Cataclysms", "18"],
      ],
    },
  },
  {
    id: "project-22",
    title: "Project 22",
    status: "Play now",
    tags: ["Arcade", "Web"],
    desc: "Steer a never-stopping square into the coin. Every turn costs HP, and every coin makes you faster. A TypeScript rebuild of my 24-hour GameMaker game.",
    img: "/images/games/project-22.png",
    play: "https://project22.matthewmacraebovell.com",
    stats: [
      ["Genre", "Arcade"],
      ["Made in", "24 hrs"],
      ["Controls", "1 tap"],
    ],
    page: {
      accent: "#6ee8ff",
      backdrop: "#0b1630",
      tagline: "Every turn costs. Every coin is faster.",
      pitch:
        "Steer a square that never stops into a spinning coin. Every turn costs 10 HP, HP drains while you play, and each coin makes you a little faster. Each coin has a par, the cheapest way to reach it, so it's not about luck: it's about when you tap. Started life as a 24-hour GameMaker jam game, rebuilt from scratch in TypeScript.",
      hero: "classic",
      platforms: ["Browser", "Phone", "Gamepad", "Free"],
      clips: [
        {
          file: "classic",
          title: "Perfect turns",
          caption:
            "Turn on the exact tick you cross the coin's line for +3 HP and a speed boost. Chain them and the streak counter, the music and the sparks all climb.",
          aspect: wide,
        },
        {
          file: "drift",
          title: "Drift mode",
          caption:
            "The coin slides and wraps the screen like you do. The guide leads it, so you turn where you'll meet it.",
          aspect: wide,
        },
        {
          file: "chain",
          title: "Chain mode",
          caption:
            "A ghost shows where the next coin lands. Come into each coin already lined up for the next one.",
          aspect: wide,
        },
        {
          file: "title",
          title: "Seven ways to play",
          caption:
            "Classic, Drift, Chain, Fuse, Walls and two experimental modes, each with its own colours and its own best.",
          aspect: wide,
        },
        {
          file: "game-over",
          title: "One more run",
          caption:
            "Slow motion on the killing blow, then your at-par %, perfect turns, best streak and a tip for next time.",
          aspect: wide,
        },
      ],
      features: [
        [
          "One-tap controls",
          "A single tap turns you toward the coin. The whole game is about when you tap.",
        ],
        [
          "Par, not luck",
          "Every coin refunds its par plus 4 HP, so a perfect coin is worth the same wherever it lands.",
        ],
        [
          "Forgiving input",
          "A turn pressed a few ticks early is held and applied on the line, so near-misses still count.",
        ],
        [
          "Streaks",
          "A ×N PAR counter, a warmer field, bigger bursts and a beat that adds layers as you keep it up.",
        ],
        [
          "Seven modes",
          "Drifting coins, chained coins, fuses, walls you can bounce off and a tail you can't cross.",
        ],
        [
          "Plays anywhere",
          "Keyboard, touch, swipe or gamepad. No install, no account.",
        ],
      ],
      controls: [
        [["Tap", "Space"], "Turn 90° toward the coin"],
        [["←", "→", "↑", "↓"], "Arrow controls, if you'd rather steer"],
        [["Swipe"], "On a phone"],
        [["LB", "RB"], "Flip through modes on a gamepad"],
      ],
      facts: [
        ["Turn cost", "10 HP"],
        ["Perfect turn", "+3 HP"],
        ["Modes", "7"],
        ["Original jam", "24 hrs"],
      ],
    },
  },
  {
    id: "connect-fources",
    title: "Connect Fources",
    status: "Play now",
    tags: ["Strategy", "Web"],
    desc: "Four in a row, except on your turn you can bend gravity and send every disc on the board sliding. Play a friend or the computer.",
    img: "/images/games/connect-fources.png",
    play: "https://connectfources.matthewmacraebovell.com",
    stats: [
      ["Genre", "Strategy"],
      ["Players", "1–2"],
      ["Gravity", "Yours"],
    ],
    page: {
      accent: "#ff6b57",
      backdrop: "#f4f1ea",
      tagline: "Four in a row. Gravity is optional.",
      pitch:
        "On your turn, either drop a disc or tip the whole board sideways so every disc slides somewhere new. A shift can win you the game, hand it to your opponent, or finish four for both of you at once. Look before you tilt.",
      hero: "match",
      platforms: ["Browser", "Phone", "Offline", "Free"],
      clips: [
        {
          file: "match",
          title: "Tilt the board",
          caption:
            "Spend your turn turning gravity, and every disc on the board slides with it.",
          aspect: tall,
        },
        {
          file: "crumble",
          title: "Crumble mode",
          caption:
            "The original 2018 rule: every disc shatters after 20 turns, and the rest fall into the gap.",
          aspect: tall,
        },
        {
          file: "vs-cpu",
          title: "Against the computer",
          caption:
            "Easy, Medium or Hard. Hard runs an alpha-beta search in a Web Worker, so the board never stutters while it thinks.",
          aspect: tall,
        },
        {
          file: "menu",
          title: "Pick your fight",
          caption:
            "Pass-and-play with a friend on one device, or take on the CPU.",
          aspect: tall,
        },
      ],
      features: [
        [
          "Drop or shift",
          "Every turn is a choice: add a disc, or move all of them.",
        ],
        [
          "Three CPU levels",
          "From a gentle Easy to a Hard opponent that searches ahead with alpha-beta pruning.",
        ],
        ["Pass-and-play", "Two players, one device, no accounts."],
        [
          "Crumble",
          "Turn on the original rule and discs shatter after 20 turns.",
        ],
        [
          "Undo and hints",
          "Take a move back, or ask the strongest search what it would do.",
        ],
        [
          "Plays offline",
          "An installable app that works without a connection.",
        ],
      ],
      controls: [
        [["Tap"], "Aim and drop a disc"],
        [["←", "→"], "Aim with the keyboard"],
        [["Enter"], "Drop"],
        [["Shift", "+ arrow"], "Shift gravity (or W A S D)"],
      ],
      facts: [
        ["Board", "7 × 6"],
        ["Gravity", "4 ways"],
        ["CPU levels", "3"],
        ["Crumble", "20 turns"],
      ],
    },
  },
  {
    id: "hello",
    title: "hello.",
    status: "Archive",
    tags: ["Bullet Hell", "Action"],
    desc: "A fast-paced bullet hell where reflexes are everything and every second counts.",
    img: "/images/hello.gif",
    stats: [
      ["Genre", "Bullet hell"],
      ["Pace", "Frantic"],
      ["Mercy", "None"],
    ],
  },
  {
    id: "last-light",
    title: "Last Light",
    status: "Archive",
    tags: ["Narrative", "Platformer"],
    desc: "A narrative platformer following a journey through light and darkness.",
    img: "/images/lastlight.gif",
    stats: [
      ["Genre", "Platformer"],
      ["Story", "Yes"],
      ["Light", "Running out"],
    ],
  },
];

export const clipUrl = (id: string, file: string, ext: "mp4" | "jpg") =>
  `/videos/games/${id}/${file}.${ext}`;
