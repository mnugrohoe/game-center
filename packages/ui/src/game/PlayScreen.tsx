"use client";

import { useCallback, useEffect, useMemo, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as m from "motion/react-m";
import { ChevronLeft, CircleQuestionMark, Coins, Pause, Redo2, RotateCcw, Undo2 } from "lucide-react";
import {
  buyTool, canUse, elapsedAt, isOpen, remainingAt, resultOf, rulesOf, TOOL_PRICE, walletOf, type Level, type Tool,
} from "@game-center/puzzle-core/game";
import { cn } from "../cn";
import { formatTime } from "../components/ui/tokens";
import type { PlayableGame } from "./definition";
import { HowTo } from "./HowTo";
import { localize, text } from "./i18n";
import { Modal } from "./Modal";
import { SaveWarning } from "./SaveWarning";
import { saveStore, useSave } from "./store";
import { textOf, TOOL_ICONS } from "./tools";
import { uniqueId, useSession } from "./useSession";
import { WinScreen } from "./WinScreen";
import coin from "../art/coin.webp";

type Open = { kind: "help" } | { kind: "buy"; tool: Tool } | { kind: "solve" } | null;
const NOTHING: ReadonlySet<string> = new Set();

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className="play-icon-button">
      {children}
    </button>
  );
}

/** A link to the map goes back to it when it is right behind, so it is not in the history twice. */
function backIfBehind(event: MouseEvent<HTMLAnchorElement>, map: string) {
  if (!("navigation" in window) || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const { navigation } = window;
  const url = navigation.entries()[(navigation.currentEntry?.index ?? 0) - 1]?.url;
  if (!url || new URL(url).pathname !== map) return;
  event.preventDefault();
  window.history.back();
}

/** A try outside the levels: every tool is free and endless, and nothing is saved. */
export interface FreePlay {
  title: string;
  onBack: () => void;
}

export function Play<P, B, M>({ game, level, free }: { game: PlayableGame<P, B, M>; level: Level<P>; free?: FreePlay }) {
  const { session, now, reward, act } = useSession(game, level, free !== undefined);
  const save = useSave();
  const texts = localize(game.texts);
  const mapHref = `/games/${game.id}`;

  const [open, setOpen] = useState<Open>(() =>
    !free && level.n === 1 && save && resultOf(save, level.id).plays === 0 ? { kind: "help" } : null,
  );
  const [message, setMessage] = useState("");
  const [wrong, setWrong] = useState(NOTHING);
  const [hintMove, setHintMove] = useState<M | null>(null);
  const [because, setBecause] = useState(NOTHING);

  const clearMarks = useCallback(() => {
    setMessage("");
    setHintMove(null);
    setBecause(NOTHING);
  }, []);
  const onMove = useCallback(
    (move: M) => {
      clearMarks();
      act({ type: "move", move });
    },
    [act, clearMarks],
  );
  const step = (type: "undo" | "redo" | "restart") => {
    clearMarks();
    if (type === "restart") setWrong(NOTHING);
    act({ type });
  };
  const show = (dialog: Open) => {
    act({ type: "pause" });
    setOpen(dialog);
  };
  const close = () => {
    setOpen(null);
    act({ type: "resume" });
  };

  // A place stays marked until it is put right.
  const { board } = session;
  const marked = useMemo(() => {
    if (wrong.size === 0) return NOTHING;
    return new Set(game.rules.wrongPlaces(level.puzzle, board).filter((place) => wrong.has(place)));
  }, [game, level, board, wrong]);

  if (!save) return null;
  // In free play a tool is never bought and never confirmed.
  const wallet = walletOf(save);
  const { phase } = session;
  const remaining = remainingAt(session, level, now);
  const last = level.n === game.levels.length;
  const rules = rulesOf(session, level);
  const byGuess = level.rules.timeLimit === undefined && level.rules.attempts !== undefined;
  const toolText = (tool: Tool) => textOf(tool, byGuess);
  const canExtend = canUse(session, level, "time");

  const applyTool = (tool: Tool) => {
    clearMarks();
    if (tool === "hint") {
      const hint = game.rules.hint(level.puzzle, board);
      if (!hint || !act({ type: "tool", tool })) return;
      setHintMove(hint.move);
      setBecause(new Set(hint.because));
      setMessage(texts.reasons[hint.reason] ?? "");
    } else if (tool === "check") {
      if (!act({ type: "tool", tool })) return;
      const places = game.rules.wrongPlaces(level.puzzle, board);
      setWrong(new Set(places));
      setMessage(texts.check?.(places.length) ?? (places.length === 0 ? text.checkFine : text.checkWrong(places.length)));
    } else if (act({ type: "tool", tool }) && tool === "time") {
      setMessage(byGuess ? text.guessAdded : text.timeAdded);
    }
  };
  const pressTool = (tool: Tool) => {
    if (free) applyTool(tool);
    else if (wallet.tools[tool] === 0) show({ kind: "buy", tool });
    else if (tool === "solve") show({ kind: "solve" });
    else applyTool(tool);
  };

  const goal =
    level.kind === "boss" && level.rules.timeLimit
      ? text.goalBoss(formatTime(level.rules.timeLimit * 1000))
      : level.kind === "bonus" && save && resultOf(save, level.id).wins === 0
        ? text.goalBonus
        : text.goalNormal;

  return (
    <div data-game={game.theme && game.id} className="play-screen flex min-h-dvh flex-col overflow-x-clip bg-linear-to-t from-theme-deep to-theme-sky">
      <SaveWarning />
      <header className="mx-auto flex w-full max-w-md items-center gap-1 px-2 pt-2">
        {free ? (
          <IconButton label={text.back} onClick={free.onBack}>
            <ChevronLeft className="size-6" aria-hidden />
          </IconButton>
        ) : (
          <Link replace href={mapHref} onClick={(event) => backIfBehind(event, mapHref)} aria-label={text.map} title={text.map} className="play-icon-button">
            <ChevronLeft className="size-6" aria-hidden />
          </Link>
        )}
        <h1 className="flex-1 font-title text-xl font-semibold">{free?.title ?? text.level(level.n)}</h1>
        {!free && (
          <span className="flex items-center gap-1 px-2 font-semibold tabular-nums">
            <Coins className="size-4 text-sunlight" aria-hidden />
            <span aria-label={text.coins(wallet.coins)}>{wallet.coins}</span>
          </span>
        )}
        <IconButton label={text.help} onClick={() => show({ kind: "help" })}>
          <CircleQuestionMark className="size-5" aria-hidden />
        </IconButton>
        <IconButton label={text.pause} onClick={() => act({ type: "pause" })} disabled={phase !== "playing"}>
          <Pause className="size-5" aria-hidden />
        </IconButton>
      </header>

      {/* A new level slides in; this screen is new for every level. */}
      <m.main
        className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 p-4"
        initial={{ x: 64, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 26 }}
      >
        <dl className="flex justify-between text-sm text-haze">
          <div>
            <dt>{remaining === null ? text.time : text.timeLeft}</dt>
            <dd
              className={cn(
                "text-2xl font-bold tabular-nums text-mist",
                remaining !== null && remaining < 30_000 && phase === "playing" && "text-dawn",
              )}
            >
              {formatTime(remaining === null ? elapsedAt(session, now) : Math.ceil(remaining / 1000) * 1000)}
            </dd>
          </div>
          <div className="text-right">
            <dt>{game.triesLeft ? text.triesLeft : text.mistakes}</dt>
            <dd className="text-2xl font-bold tabular-nums text-mist">
              {game.triesLeft?.(level.puzzle, board, rules) ?? session.mistakes}
            </dd>
          </div>
        </dl>

        <div className={cn(phase === "paused" && "invisible")}>
          <game.Board
            puzzle={level.puzzle}
            board={board}
            rules={rules}
            onMove={onMove}
            wrong={marked}
            hinted={hintMove && game.rules.placeOf(hintMove)}
            hintMove={hintMove}
            because={because}
            won={phase === "won"}
          />
        </div>

        <p role="status" className="min-h-12 text-center text-haze">
          {message || texts.answer?.(level.puzzle, board) || (phase === "ready" && `${texts.goal?.(level.rules) ?? ""} ${goal}`)}
        </p>
      </m.main>

      <footer className="mx-auto w-full max-w-md px-4 pb-6">
        <div className="mb-3 flex justify-center gap-4">
          <IconButton label={text.undo} onClick={() => step("undo")} disabled={session.past.length === 0}>
            <Undo2 className="size-5" aria-hidden />
          </IconButton>
          <IconButton label={text.redo} onClick={() => step("redo")} disabled={session.future.length === 0}>
            <Redo2 className="size-5" aria-hidden />
          </IconButton>
          <IconButton label={text.restart} onClick={() => step("restart")} disabled={phase === "ready"}>
            <RotateCcw className="size-5" aria-hidden />
          </IconButton>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {TOOL_ICONS.map(([tool, Icon]) => (
            <button
              key={tool}
              type="button"
              onClick={() => pressTool(tool)}
              disabled={!canUse(session, level, tool)}
              aria-label={free ? toolText(tool).name : text.toolLeft(toolText(tool).name, wallet.tools[tool])}
              className="play-focus relative flex flex-col items-center gap-1 rounded-2xl bg-dusk px-1 py-3 text-xs font-bold shadow-press-dark transition hover:brightness-110 active:translate-y-1 active:shadow-none disabled:opacity-40"
            >
              <Icon className="size-6 text-moonlight" aria-hidden />
              {toolText(tool).name}
              <span
                className={cn(
                  "absolute -top-1.5 right-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-bold tabular-nums",
                  free || wallet.tools[tool] > 0 ? "bg-sunlight text-night" : "bg-night text-haze",
                )}
              >
                {free ? "∞" : wallet.tools[tool]}
              </span>
            </button>
          ))}
        </div>
      </footer>

      {open?.kind === "help" ? (
        <HowTo key="help" steps={texts.howTo} onClose={close} />
      ) : open?.kind === "buy" ? (
        <Modal key="buy" title={toolText(open.tool).name} onClose={close}>
          <p>{toolText(open.tool).text}</p>
          {wallet.coins < TOOL_PRICE[open.tool] ? (
            <p className="text-haze">{text.short(TOOL_PRICE[open.tool], TOOL_PRICE[open.tool] - wallet.coins)}</p>
          ) : (
            <button
              type="button"
              className="play-button"
              onClick={() => {
                saveStore.update((data) => buyTool(data, open.tool, uniqueId(), Date.now()));
                close();
              }}
            >
              {text.buy(TOOL_PRICE[open.tool])}
            </button>
          )}
          <button type="button" className="play-button-quiet" onClick={close}>
            {text.cancel}
          </button>
        </Modal>
      ) : open?.kind === "solve" ? (
        <Modal key="solve" title={text.tools.solve.name} onClose={close}>
          <p>{text.tools.solve.text}</p>
          <button
            type="button"
            className="play-button"
            onClick={() => {
              close();
              act({ type: "tool", tool: "solve" });
            }}
          >
            {text.useSolve}
          </button>
          <button type="button" className="play-button-quiet" onClick={close}>
            {text.cancel}
          </button>
        </Modal>
      ) : phase === "paused" ? (
        <Modal key="paused" title={text.paused} onClose={() => act({ type: "resume" })}>
          <button type="button" className="play-button" onClick={() => act({ type: "resume" })}>
            {text.resume}
          </button>
          <button type="button" className="play-button-quiet" onClick={() => step("restart")}>
            {text.restart}
          </button>
          <Link replace href={mapHref} onClick={(event) => backIfBehind(event, mapHref)} className="play-button-quiet">
            {text.map}
          </Link>
        </Modal>
      ) : phase === "won" && free ? (
        <WinScreen key="free-won" game={game.id} title={text.won} praise={text.praise[3]} stars={3} pieces={game.art?.pieces} flight={game.art?.flight}>
          <p className="tabular-nums">
            {text.time} {formatTime(session.elapsedMs)} · {text.mistakes} {session.mistakes}
          </p>
          <button type="button" className="play-button" onClick={() => step("restart")}>
            {text.replay}
          </button>
          <button type="button" className="play-button-quiet text-dusk" onClick={free.onBack}>
            {text.back}
          </button>
        </WinScreen>
      ) : phase === "won" && reward ? (
        <WinScreen
          key="won"
          game={game.id}
          title={text.won}
          praise={text.praise[reward.stars]}
          stars={reward.stars}
          score={reward.score}
          scoreLabel={text.score}
          pieces={game.art?.pieces} flight={game.art?.flight}
        >
          <p className="sr-only">{text.stars(reward.stars)}</p>
          <p className="tabular-nums">
            {text.time} {formatTime(session.elapsedMs)}
          </p>
          {reward.coins > 0 && (
            <p className="flex items-center justify-center gap-2 font-title text-xl font-semibold tabular-nums">
              {/* eslint-disable-next-line @next/next/no-img-element -- a tiny WebP file */}
              <img src={coin.src} alt="" className="size-9" />
              {text.earned(reward.coins)}
            </p>
          )}
          {reward.tool && <p className="font-semibold">{text.gotTool(toolText(reward.tool).name)}</p>}
          <Link replace href={last ? mapHref : `${mapHref}/${level.n + 1}`} onClick={last ? (event) => backIfBehind(event, mapHref) : undefined} className="play-button">
            {last ? text.map : text.next}
          </Link>
          <button type="button" className="play-button-quiet text-dusk" onClick={() => step("restart")}>
            {text.replay}
          </button>
          {!last && (
            <Link replace href={mapHref} onClick={(event) => backIfBehind(event, mapHref)} className="play-button-quiet text-dusk">
              {text.map}
            </Link>
          )}
        </WinScreen>
      ) : phase === "lost" ? (
        <Modal key="lost" title={session.lostBy === "time" ? text.lostTime : text.lostRules}>
          {game.Answer && !canExtend && <game.Answer puzzle={level.puzzle} board={board} />}
          <p className="text-haze">{texts.lost ?? text.lostText}</p>
          <button type="button" className="play-button" onClick={() => step("restart")}>
            {text.retry}
          </button>
          {canExtend && (
            <button type="button" className="play-button-quiet" onClick={() => pressTool("time")}>
              {byGuess ? text.addGuess : text.addTime}
            </button>
          )}
          {game.Answer && canExtend && (
            <button type="button" className="play-button-quiet" onClick={() => act({ type: "showAnswer" })}>
              {text.showAnswer}
            </button>
          )}
          <Link replace href={mapHref} onClick={(event) => backIfBehind(event, mapHref)} className="play-button-quiet">
            {text.map}
          </Link>
        </Modal>
      ) : null}
    </div>
  );
}

/** One level, or a notice when it is still locked. `n` counts from 1. */
/**
 * The device's back button leaves a level for its map, wherever the level was opened from. The Navigation API tells
 * about going back before Next takes this screen away; a browser without it keeps its own back.
 */
function useBackToMap(map: string) {
  const router = useRouter();
  useEffect(() => {
    if (!("navigation" in window)) return;
    const leave = (event: NavigateEvent) => {
      if (event.navigationType !== "traverse" || new URL(event.destination.url).pathname === map) return;
      // Once Next has gone back itself; this stays even though the screen is gone by then.
      window.addEventListener("popstate", () => setTimeout(() => router.push(map), 0), { once: true });
    };
    const { navigation } = window;
    navigation.addEventListener("navigate", leave);
    return () => navigation.removeEventListener("navigate", leave);
  }, [router, map]);
}

export function PlayScreen<P, B, M>({ game, n }: { game: PlayableGame<P, B, M>; n: number }) {
  useBackToMap(`/games/${game.id}`);
  const save = useSave();
  const level = game.levels[n - 1];
  if (!save || !level) return <div className="play-screen min-h-dvh bg-night" aria-busy={!save} />;
  if (!isOpen(save, game.levels, n)) {
    return (
      <main className="play-screen flex min-h-dvh flex-col items-center justify-center gap-4 bg-night p-6 text-center">
        <h1 className="font-title text-2xl font-semibold">{text.lockedTitle}</h1>
        <p className="text-haze">{text.lockedText(n - 1)}</p>
        <Link href={`/games/${game.id}`} className="play-button">
          {text.map}
        </Link>
      </main>
    );
  }
  return <Play key={level.id} game={game} level={level} />;
}
