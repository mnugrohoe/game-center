"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  isFresh, isTryOf, keepStreak, payPlayOn, recordLoss, recordPlay, recordWin, reduce, spendTool, startSession, toSaved, usedTool, withSession,
  type Action, type Level, type Reward, type SaveData, type Session,
} from "@game-center/puzzle-core/game";
import type { PlayableGame } from "./definition";
import { saveStore } from "./store";

/** crypto.randomUUID is missing on plain http, for example a phone on the home network. */
export const uniqueId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;

type WithoutNow<T> = T extends unknown ? Omit<T, "now"> : never;

function resume<P, B, M>(game: PlayableGame<P, B, M>, level: Level<P>): Session<B> {
  const saved = saveStore.get()?.sessions[game.id]?.session as Session<B> | null | undefined;
  if (saved && isTryOf(saved, level)) {
    try {
      game.rules.status(level.puzzle, saved.board, level.rules);
      return saved;
    } catch {
      // The board format changed since it was saved: start over.
    }
  }
  return startSession(game.rules, level, Date.now());
}

/**
 * Runs one level and writes progress in the same step as the move that caused it. A `free` try, as in the sandbox,
 * reads and writes nothing, so its tools never run out.
 */
export function useSession<P, B, M>(game: PlayableGame<P, B, M>, level: Level<P>, free = false) {
  const [session, setSession] = useState(() => (free ? startSession(game.rules, level, Date.now()) : resume(game, level)));
  const [now, setNow] = useState(() => Date.now());
  const [reward, setReward] = useState<Reward | null>(null);
  const latest = useRef(session);

  /** False when the action did nothing, for example a tool that is not in the bag. */
  const act = useCallback(
    (action: WithoutNow<Action<M>>): boolean => {
      const at = Date.now();
      setNow(at);
      const before = latest.current;
      const after = reduce(game.rules, level, before, { ...action, now: at } as Action<M>);
      if (after === before) return false;

      let won: Reward | null = null;
      const tool = usedTool(before, after);
      // A try without a move or a tool is not written, so that only looking at a level keeps the unfinished try on another.
      const skip = free || (isFresh(after) && (action.type !== "restart" || isFresh(before)));
      const done = skip || saveStore.update((save): SaveData | null => {
        let next: SaveData | null = save;
        if (tool) next = spendTool(next, tool, uniqueId(), at);
        if (next && action.type === "playOn") next = payPlayOn(next, uniqueId(), at);
        if (!next) return null;
        if (before.phase === "lost" && after.phase === "playing") next = keepStreak(next, level.id, at);
        if (isFresh(before) && !isFresh(after)) next = recordPlay(next, level.id);
        if (after.phase === "lost" && before.phase !== "lost") next = recordLoss(next, level.id, at);
        const chapter = game.levels.filter((other) => other.chapter === level.chapter).map((other) => other.id);
        if (after.phase === "won") ({ save: next, reward: won } = recordWin(next, level, after, at, Math.random, chapter));
        return withSession(next, game.id, { at, session: after.phase === "won" ? null : toSaved(after, at) });
      });
      if (!done) return false;

      latest.current = after;
      setSession(after);
      setReward(won);
      return action.type !== "tool" || tool !== null;
    },
    [game, level, free],
  );

  const running = session.phase === "playing";
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => act({ type: "tick" }), 250);
    const pause = () => {
      if (document.visibilityState === "hidden") act({ type: "pause" });
    };
    const leave = () => void act({ type: "pause" });
    document.addEventListener("visibilitychange", pause);
    window.addEventListener("pagehide", leave);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", pause);
      window.removeEventListener("pagehide", leave);
    };
  }, [running, act]);

  // Leaving through a link inside the app keeps the time played so far.
  useEffect(() => () => void act({ type: "pause" }), [act]);

  return { session, now, reward, act };
}
