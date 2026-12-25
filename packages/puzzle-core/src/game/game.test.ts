// @vitest-environment node
import { describe, expect, it } from "vitest";
import { inTier } from "./grade";
import {
  ADD_TIME_MS, buyTool, canPlayOn, canUse, elapsedAt, emptySave, hasTool, isFresh, isTryOf, isOpen, keepStreak, mergeSaves, noTools, parseSave,
  payPlayOn, recordLoss, recordWin, reduce,
  remainingAt, resultOf, rollTool, scoreOf, spendTool, starsOf, startSession, TOOL_DROP, toSaved, usedTool, walletOf,
  type Action, type GameRules, type Level, type LevelRules, type SaveData, type Session,
} from "../game";

/** Toy game: fill three slots with 1. A 2 breaks a rule. Three submits lose. */
interface Move { slot: number; value: number; submit?: boolean }
interface Board { slots: number[]; submits: number }
const rules: GameRules<null, Board, Move> = {
  createBoard: () => ({ slots: [0, 0, 0], submits: 0 }),
  applyMove: (_, board, move) => {
    if (move.submit) return { board: { ...board, submits: board.submits + 1 }, final: true };
    if (board.slots[move.slot] === move.value) return null;
    return { board: { ...board, slots: board.slots.map((v, i) => (i === move.slot ? move.value : v)) } };
  },
  placeOf: (move) => String(move.slot),
  status: (_, board, r) =>
    board.slots.every((v) => v === 1) ? "won" : board.submits >= (r.attempts ?? Infinity) ? "lost" : "playing",
  violations: (_, board) => board.slots.filter((v) => v === 2).length,
  wrongPlaces: (_, board) => board.slots.flatMap((v, i) => (v === 2 ? [String(i)] : [])),
  hint: (_, board) => ({ move: { slot: board.slots.findIndex((v) => v !== 1), value: 1 }, reason: "" }),
  solve: (_, board) => ({ ...board, slots: [1, 1, 1] }),
};
const level = (n = 1, extra: LevelRules = {}, kind: Level<null>["kind"] = "normal"): Level<null> => ({
  id: `toy-${n}`, n, chapter: 1, kind, rules: extra, par: 10, effort: 1, puzzle: null,
});
const play = (lv: Level<null>, actions: Action<Move>[], from = startSession(rules, lv)): Session<Board> =>
  actions.reduce((s, a) => reduce(rules, lv, s, a), from);
const set = (slot: number, value: number, now = 0): Action<Move> => ({ type: "move", move: { slot, value }, now });
const win = (now = 0) => [set(0, 1, now), set(1, 1, now), set(2, 1, now)];

describe("session", () => {
  it("starts the clock with the first move and stops it on a win", () => {
    const s = play(level(), [set(0, 1, 1000), set(1, 1, 2000), set(2, 1, 5000)]);
    expect(s.phase).toBe("won");
    expect(elapsedAt(s, 99_000)).toBe(4000);
  });

  it("starts the clock before the first move and stays fresh until one", () => {
    const shown = play(level(), [{ type: "start", now: 1000 }]);
    expect([shown.phase, isFresh(shown), elapsedAt(shown, 4000)]).toEqual(["playing", true, 3000]);
    const moved = play(level(), [set(0, 1, 5000)], shown);
    expect([isFresh(moved), elapsedAt(moved, 6000)]).toEqual([false, 5000]);
    const late = play(level(1, { timeLimit: 2 }), [{ type: "start", now: 0 }, { type: "tick", now: 3000 }]);
    expect([late.phase, isFresh(late)]).toEqual(["lost", false]);
  });

  it("locks the board after a win and after a loss", () => {
    const won = play(level(), win());
    for (const a of [set(0, 0), { type: "undo", now: 1 }, { type: "tool", tool: "hint", now: 1 }] as Action<Move>[])
      expect(reduce(rules, level(), won, a)).toBe(won);
    const lv = level(1, { attempts: 1 });
    const lost = play(lv, [{ type: "move", move: { slot: 0, value: 0, submit: true }, now: 0 }]);
    expect([lost.phase, lost.lostBy]).toEqual(["lost", "rules"]);
    expect(reduce(rules, lv, lost, set(0, 1))).toBe(lost);
  });

  it("undoes and redoes, but not past a final move", () => {
    let s = play(level(), [set(0, 1), set(1, 1), { type: "undo", now: 0 }]);
    expect(s.board.slots).toEqual([1, 0, 0]);
    s = play(level(), [{ type: "redo", now: 0 }], s);
    expect(s.board.slots).toEqual([1, 1, 0]);
    s = play(level(), [{ type: "move", move: { slot: 0, value: 0, submit: true }, now: 0 }], s);
    expect(reduce(rules, level(), s, { type: "undo", now: 0 })).toBe(s);
  });

  it("does not count paused time, nor time after the tab closed", () => {
    const s = play(level(), [set(0, 1, 0), { type: "pause", now: 1000 }, { type: "resume", now: 60_000 }]);
    expect(elapsedAt(s, 61_000)).toBe(2000);
    const saved = JSON.parse(JSON.stringify(toSaved(s, 61_000))) as Session<Board>;
    expect(saved.phase).toBe("paused");
    expect(elapsedAt(saved, 999_000)).toBe(2000);
  });

  it("counts a mistake only when a broken rule is left behind", () => {
    expect(play(level(), [set(0, 2), set(0, 1), set(1, 1)]).mistakes).toBe(0);
    const s = play(level(), [set(0, 2), set(1, 1), set(2, 0), set(1, 0)]);
    expect(s.mistakes).toBe(1);
  });

  it("counts a rule broken by a final move at once, and only once", () => {
    const submit: Action<Move> = { type: "move", move: { slot: 0, value: 0, submit: true }, now: 0 };
    const s = play(level(), [set(0, 2), submit]);
    expect(s.mistakes).toBe(1);
    expect(play(level(), [submit, set(1, 1), set(2, 1)], s).mistakes).toBe(1);
  });

  it("loses at the time limit and continues once with more time", () => {
    const lv = level(1, { timeLimit: 10 });
    const lost = play(lv, [set(0, 1, 0), { type: "tick", now: 10_000 }]);
    expect([lost.phase, lost.lostBy]).toEqual(["lost", "time"]);
    // a move that comes too late does not win
    expect(play(lv, [...win(0).slice(0, 2), set(2, 1, 10_001)]).phase).toBe("lost");
    const more = reduce(rules, lv, lost, { type: "tool", tool: "time", now: 20_000 });
    expect(more.phase).toBe("playing");
    expect(canUse(more, lv, "time")).toBe(false);
    const again = reduce(rules, lv, more, { type: "tick", now: 20_000 + ADD_TIME_MS });
    expect(again.phase).toBe("lost");
    expect(canUse(again, lv, "time")).toBe(false);
  });

  it("gives the full extra time even when the device slept past the limit", () => {
    const lv = level(1, { timeLimit: 10 });
    const s = play(lv, [set(0, 1, 0), { type: "tick", now: 500_000 }, { type: "tool", tool: "time", now: 600_000 }]);
    expect(remainingAt(s, lv, 600_000)).toBe(ADD_TIME_MS);
  });

  it("does not use up a tool that is pressed when the time is already over", () => {
    const lv = level(1, { timeLimit: 10 });
    const before = play(lv, [set(0, 1, 0)]);
    for (const tool of ["time", "hint"] as const) {
      const late = reduce(rules, lv, before, { type: "tool", tool, now: 10_100 });
      expect([late.phase, usedTool(before, late)]).toEqual(["lost", null]);
      expect(usedTool(before, reduce(rules, lv, before, { type: "tool", tool, now: 5000 }))).toBe(tool);
    }
  });

  it("refuses Add time without a time limit", () => {
    const s = play(level(), [set(0, 1)]);
    expect(reduce(rules, level(), s, { type: "tool", tool: "time", now: 0 })).toBe(s);
  });
});

describe("unlimited tools, for the sandbox", () => {
  const time = (now: number): Action<Move> => ({ type: "tool", tool: "time", now });

  it("adds time again and again", () => {
    const lv = level(1, { timeLimit: 10, unlimited: true });
    const s = play(lv, [set(0, 1, 0), time(1000), time(2000)]);
    expect([s.extraMs, s.tools.time, canUse(s, lv, "time")]).toEqual([120_000, 2, true]);
  });
});

describe("score", () => {
  const run = (over: Partial<Parameters<typeof scoreOf>[0]> = {}) =>
    scoreOf({ elapsedMs: 10_000, parSeconds: 10, mistakes: 0, tools: noTools(), ...over });

  it("rewards speed and charges mistakes and tools", () => {
    expect(run()).toBe(1000);
    expect(run({ elapsedMs: 40_000 })).toBe(400);
    expect(run({ mistakes: 2 })).toBe(900);
    expect(run({ tools: { ...noTools(), hint: 1 } })).toBe(850);
    expect(run({ elapsedMs: 1e9, mistakes: 99 })).toBe(100);
  });

  it("gives at most one star with Auto-solve", () => {
    expect([starsOf(1000, noTools()), starsOf(700, noTools()), starsOf(100, noTools())]).toEqual([3, 2, 1]);
    expect(starsOf(1000, { ...noTools(), solve: 1 })).toBe(1);
  });

  it("drops tools with the agreed chances", () => {
    expect(Object.values(TOOL_DROP).reduce((a, b) => a + b)).toBe(100);
    expect([0, 0.599, 0.6, 0.849, 0.85, 0.989, 0.99, 0.9999].map((r) => rollTool(() => r))).toEqual([
      "hint", "hint", "check", "check", "time", "time", "solve", "solve",
    ]);
  });
});

describe("save", () => {
  const slow = (s: Session<Board>): Session<Board> => ({ ...s, elapsedMs: 1e6 });
  const finish = (save: SaveData, lv: Level<null>, change = (s: Session<Board>) => s, now = 0) =>
    recordWin(save, lv, change(play(lv, win())), now, () => 0);

  it("pays a win once and later only for new stars", () => {
    const first = finish(emptySave(), level(), slow);
    expect(first.reward).toMatchObject({ stars: 1, coins: 15 });
    const better = finish(first.save, level());
    expect(better.reward).toMatchObject({ stars: 3, coins: 10 });
    const replay = finish(better.save, level());
    expect(replay.reward).toMatchObject({ stars: 3, coins: 0, tool: null });
    expect(walletOf(replay.save).coins).toBe(25);
    expect(resultOf(replay.save, "toy-1").wins).toBe(3);
  });

  it("drops a tool from bonus stages and bosses, first win only", () => {
    const first = finish(emptySave(), level(15, {}, "bonus"));
    expect(first.reward.tool).toBe("hint");
    expect(finish(first.save, level(15, {}, "bonus")).reward.tool).toBeNull();
    expect(finish(emptySave(), level()).reward.tool).toBeNull();
  });

  it("pays 540 coins for a perfect chapter", () => {
    let save = emptySave();
    for (let n = 1; n <= 20; n++) save = finish(save, level(n, {}, n === 20 ? "boss" : n === 15 ? "bonus" : "normal")).save;
    expect(walletOf(save).coins).toBe(540);
  });

  it("opens the next level after a win", () => {
    const levels = [level(1), level(2), level(3)];
    const save = finish(emptySave(), levels[0]).save;
    expect([1, 2, 3, 4].map((n) => isOpen(save, levels, n))).toEqual([true, true, false, false]);
  });

  it("buys and spends tools only with enough coins or stock", () => {
    let save = emptySave();
    expect(buyTool(save, "hint", "a", 0)).toBeNull();
    expect(spendTool(save, "hint", "a", 0)).toBeNull();
    save = { ...save, ledger: { gift: { id: "gift", at: 0, coins: 250 } } };
    save = buyTool(save, "hint", "a", 0)!;
    expect(walletOf(save)).toEqual({ coins: 50, gems: 0, tools: { ...noTools(), hint: 1 } });
    save = spendTool(save, "hint", "b", 0)!;
    expect(walletOf(save).tools.hint).toBe(0);
  });

  it("merges two devices the same way from both sides, without paying twice", () => {
    const base = finish(emptySave(), level(1), slow).save;
    const a = finish(finish(base, level(1)).save, level(15, {}, "bonus"), (s) => s, 5).save;
    const b = recordWin(base, level(15, {}, "bonus"), play(level(15, {}, "bonus"), win()), 3, () => 0.7).save;
    const merged = mergeSaves(a, b);
    expect(merged).toEqual(mergeSaves(b, a));
    expect(mergeSaves(merged, a)).toEqual(merged);
    expect(walletOf(merged)).toMatchObject({ coins: 50, gems: 0 });
    expect(walletOf(merged).tools.check).toBeGreaterThan(0); // b dropped first
    expect(resultOf(merged, "toy-1").stars).toBe(3);
  });

  it("rejects broken or unknown data", () => {
    expect(parseSave("{")).toBeNull();
    expect(parseSave('{"version":2}')).toBeNull();
    expect(parseSave(JSON.stringify(emptySave()))).toEqual(emptySave());
  });
});

describe("gems, playing on, and the win streak", () => {
  const finish = (save: SaveData, lv: Level<null>, chapter: string[] = []) =>
    recordWin(save, lv, play(lv, win()), 1, () => 0, chapter);

  it("pays gems for a boss once and for a perfect chapter once", () => {
    const first = finish(emptySave(), level(1, {}, "boss"), ["toy-1"]);
    expect(first.reward.gems).toBe(6);
    expect(finish(first.save, level(1, {}, "boss"), ["toy-1"]).reward.gems).toBe(0);
  });

  it("goes on after a loss again and again, without using the Add time tool", () => {
    const lv = level(1, { timeLimit: 10 });
    let s = play(lv, [set(0, 1, 0), { type: "tick", now: 10_000 }]);
    for (const now of [20_000, 200_000]) {
      expect(canPlayOn(s, lv)).toBe(true);
      s = reduce(rules, lv, s, { type: "playOn", now });
      expect([s.phase, canUse(s, lv, "time")]).toEqual(["playing", true]);
      s = reduce(rules, lv, s, { type: "tick", now: now + ADD_TIME_MS });
    }
    expect([s.playOns, s.tools.time]).toEqual([2, 0]);
  });

  it("asks for gems to play on", () => {
    expect(payPlayOn(emptySave(), "a", 0)).toBeNull();
    const rich: SaveData = { ...emptySave(), ledger: { gift: { id: "gift", at: 0, coins: 0, gems: 4 } } };
    expect(walletOf(payPlayOn(rich, "a", 0)!).gems).toBe(1);
  });

  it("gives a gift for each new level won in a row", () => {
    let save = emptySave();
    const got = [];
    for (let n = 1; n <= 6; n++) {
      const { reward, save: next } = finish(save, level(n));
      got.push([reward.streak, reward.streakTool, reward.gems]);
      save = next;
    }
    expect(got).toEqual([[1, "hint", 0], [2, null, 0], [3, "check", 0], [4, null, 0], [5, null, 1], [6, "hint", 0]]);
    expect(finish(save, level(1)).reward.streak).toBeNull();
  });

  it("ends the streak on a loss, unless that try goes on", () => {
    const won = finish(emptySave(), level(1)).save;
    const lost = recordLoss(won, "toy-2", 2);
    expect(lost.streak?.count).toBe(0);
    expect(keepStreak(lost, "toy-2", 3).streak?.count).toBe(1);
    expect(keepStreak(lost, "toy-3", 3).streak?.count).toBe(0);
    expect(recordLoss(won, "toy-1", 2).streak?.count).toBe(1); // a replay risks nothing
    expect(mergeSaves(won, lost)).toEqual(mergeSaves(lost, won));
    expect(mergeSaves(won, lost).streak?.count).toBe(0);
  });
});

describe("tools of a level", () => {
  const level = (rules: object) => ({ id: "x", n: 1, chapter: 1, kind: "normal" as const, rules, par: 0, effort: 0, puzzle: null });

  it("has Add time only with a clock or a limit on guesses", () => {
    expect(hasTool(level({}), "time")).toBe(false);
    expect(hasTool(level({ timeLimit: 60 }), "time")).toBe(true);
    expect(hasTool(level({ attempts: 8 }), "time")).toBe(true);
    expect(["hint", "check", "solve"].every((tool) => hasTool(level({}), tool as "hint"))).toBe(true);
  });
});

describe("tiers", () => {
  it("keeps any puzzle for tier 0, and only its own grade for the others", () => {
    const cuts = [40, 80, 130] as const;
    expect([inTier(null, cuts, 0), inTier(null, cuts, 1), inTier(39, cuts, 1), inTier(40, cuts, 1), inTier(40, cuts, 2), inTier(130, cuts, 4)])
      .toEqual([true, false, true, false, true, true]);
  });
});

describe("a saved try", () => {
  const level = (puzzle: unknown) => ({ id: "x-001", n: 1, chapter: 1, kind: "normal" as const, rules: {}, par: 0, effort: 0, puzzle });
  const rules = { createBoard: () => null } as unknown as Parameters<typeof startSession>[0];

  it("is resumed on its own puzzle only, and older saves without a mark still are", () => {
    const tried = startSession(rules, level([1, 2]));
    expect(isTryOf(tried, level([1, 2]))).toBe(true);
    expect(isTryOf(tried, level([2, 1]))).toBe(false);
    expect(isTryOf({ ...tried, of: undefined }, level([2, 1]))).toBe(true);
  });
});
