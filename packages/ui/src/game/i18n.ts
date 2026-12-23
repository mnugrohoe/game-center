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
    map: "Back to map",
    coins: (n: number) => `${n} coins`,
    starsOf: (n: number, all: number) => `${n} of ${all} stars`,
    stars: (n: number) => (n === 1 ? "1 star" : `${n} stars`),
    locked: "locked",
    bonus: "bonus stage",
    boss: "boss",
    moreSoon: "More chapters coming soon",
    lockedTitle: "Level locked",
    lockedText: (n: number) => `Win level ${n} first.`,
    goalBonus: "Bonus: win a free tool.",
    goalBoss: (time: string) => `Boss: finish within ${time}.`,
    goalNormal: "Time starts on your first move.",
    time: "Time",
    timeLeft: "Time left",
    mistakes: "Mistakes",
    undo: "Undo",
    redo: "Redo",
    restart: "Restart",
    pause: "Pause",
    help: "How to play",
    gotIt: "Play",
    notSaved: "Your progress is not being saved. Storage is blocked or full.",
    paused: "Paused",
    resume: "Continue",
    won: "Level complete",
    score: "Score",
    earned: (n: number) => `+${n} coins`,
    gotTool: (tool: string) => `New tool: ${tool}`,
    next: "Next level",
    replay: "Play again",
    lostTime: "Out of time",
    lostRules: "No attempts left",
    lostText: "The puzzle stays the same.",
    retry: "Try again",
    tools: {
      hint: { name: "Hint", text: "Makes one correct move." },
      check: { name: "Check", text: "Marks wrong entries." },
      time: { name: "Add time", text: "Adds 60 seconds, once per try." },
      solve: { name: "Auto-solve", text: "Finishes the board for 1 star at most." },
    },
    toolLeft: (name: string, n: number) => `${name}, ${n} left`,
    buy: (price: number) => `Buy for ${price} coins`,
    short: (price: number, missing: number) => `Costs ${price} coins. You need ${missing} more.`,
    cancel: "Cancel",
    useSolve: "Use Auto-solve",
    checkFine: "No wrong entries.",
    checkWrong: (n: number) => (n === 1 ? "1 wrong entry." : `${n} wrong entries.`),
    addTime: "Add 60 seconds",
    timeAdded: "60 seconds added.",
  },
} satisfies Localized<unknown>;

export const text = localize(messages);
