/** English first. Add a language: extend Locale and every Localized object then asks for it. */
export type Locale = "en";
export type Localized<T> = Record<Locale, T>;

const locale: Locale = "en";
export const localize = <T>(texts: Localized<T>): T => texts[locale];

const messages = {
  en: {
    level: (n: number) => `Level ${n}`,
    chapter: (n: number, name: string) => `Chapter ${n}: ${name}`,
    games: "All games",
    map: "Level map",
    coins: (n: number) => `${n} coins`,
    starsOf: (n: number, all: number) => `${n} of ${all} stars`,
    stars: (n: number) => (n === 1 ? "1 star" : `${n} stars`),
    locked: "locked",
    bonus: "bonus stage",
    boss: "boss",
    moreSoon: "More chapters are on the way",
    lockedTitle: "This level is still locked",
    lockedText: (n: number) => `Win level ${n} to open it.`,
    goalBonus: "Bonus stage. Win it to get a tool.",
    goalBoss: (time: string) => `Boss. Finish within ${time}.`,
    goalNormal: "The clock starts with your first move.",
    time: "Time",
    timeLeft: "Time left",
    mistakes: "Mistakes",
    undo: "Undo",
    redo: "Redo",
    restart: "Restart",
    pause: "Pause",
    help: "How to play",
    gotIt: "Got it",
    paused: "Paused",
    pausedText: "The board is hidden until you continue.",
    resume: "Continue",
    won: "Level complete",
    score: "Score",
    earned: (n: number) => `+${n} coins`,
    gotTool: (tool: string) => `You got a tool: ${tool}`,
    next: "Next level",
    replay: "Play again",
    lostTime: "Out of time",
    lostRules: "No attempts left",
    lostText: "It is the same puzzle when you try again.",
    retry: "Try again",
    tools: {
      hint: { name: "Hint", text: "Makes one correct step for you." },
      check: { name: "Check", text: "Marks entries that have to change." },
      time: { name: "Add time", text: "Gives 60 more seconds, once per attempt." },
      solve: { name: "Auto-solve", text: "Finishes the board. The win counts for one star at most." },
    },
    toolLeft: (name: string, n: number) => `${name}, ${n} left`,
    buyTitle: (name: string) => `Buy ${name}?`,
    buy: (price: number) => `Buy for ${price} coins`,
    short: (n: number) => `You need ${n} more coins. Win levels and collect new stars to earn them.`,
    cancel: "Cancel",
    useSolve: "Use Auto-solve",
    checkFine: "Everything fits so far.",
    checkWrong: (n: number) => (n === 1 ? "1 entry has to change." : `${n} entries have to change.`),
    timeAdded: "60 seconds added.",
  },
} satisfies Localized<unknown>;

export const text = localize(messages);
