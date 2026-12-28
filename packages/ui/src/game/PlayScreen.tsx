"use client";

import { useCallback, useEffect, useMemo, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as m from "motion/react-m";
import { ChevronLeft, CircleQuestionMark, Pause, Redo2, RotateCcw, Undo2, X } from "lucide-react";
import {
  buyTool, canPlayOn, canUse, elapsedAt, hasTool, isFresh, isOpen, remainingAt, resultOf, rulesOf, PLAY_ON_GEMS, TOOL_PRICE, walletOf, type Level, type Tool,
} from "@game-center/puzzle-core/game";
import { gradeOf } from "@game-center/puzzle-core/game/grade";
import { cn } from "../cn";
import { formatTime } from "../components/ui/tokens";
import type { PlayableGame } from "./definition";
import { Balance } from "./Balance";
import { GRADE_LOOK, gradeNames } from "./grades";
import { HowTo } from "./HowTo";
import { useIdle } from "./idle";
import { LoseScreen } from "./LoseScreen";
import { localize, text } from "./i18n";
import { Modal } from "./Modal";
import { SaveWarning } from "./SaveWarning";
import { StreakTrack } from "./StreakTrack";
import { saveStore, useSave } from "./store";
import { textOf, TOOL_ICONS } from "./tools";
import { uniqueId, useSession } from "./useSession";
import { WinScreen } from "./WinScreen";
import coin from "../art/coin.webp";
import gemArt from "../art/gem.webp";
import giftArt from "../art/gift.webp";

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
  /** Another puzzle of the same params, made from a new random seed. */
  next: { run: () => void; stop: () => void; busy: boolean; note: string };
}

/** The round button on the corner of the win panel, and the button that plays the level again. */
const CLOSE = "play-focus flex size-11 items-center justify-center rounded-full border-4 border-mist bg-ribbon text-mist shadow-press-dark active:translate-y-1";
const AGAIN = "play-focus flex min-h-12 items-center justify-center rounded-2xl bg-theme-sky px-4 font-title text-lg font-semibold text-mist shadow-press-dark transition hover:brightness-110 active:translate-y-1 active:shadow-none";

const QUIET = "play-focus flex min-h-11 items-center justify-center rounded-full px-6 font-semibold underline underline-offset-4";

export function Play<P, B, M>({ game, level, free }: { game: PlayableGame<P, B, M>; level: Level<P>; free?: FreePlay }) {
  const { session, now, reward, act } = useSession(game, level, free !== undefined);
  const save = useSave();
  const texts = localize(game.texts);
  const mapHref = `/games/${game.id}`;
  const grade = gradeOf(level.effort, game.grades);

  const [open, setOpen] = useState<Open>(() =>
    !free && level.n === 1 && save && resultOf(save, level.id).plays === 0 ? { kind: "help" } : null,
  );
  const [message, setMessage] = useState("");
  const [wrong, setWrong] = useState(NOTHING);
  const [hintMove, setHintMove] = useState<M | null>(null);
  const [because, setBecause] = useState(NOTHING);
  /** After a win: the board looked at in place of the result, and whether the result was left for it once. */
  const [look, setLook] = useState<"final" | "before" | null>(null);
  const [looked, setLooked] = useState(false);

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
    if (type === "restart") {
      setWrong(NOTHING);
      setLook(null);
      setLooked(false);
    }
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

  // The clock starts as soon as the board is in view. A timeout, so that React's development double mount,
  // which pauses in between, does not leave a new level paused.
  useEffect(() => {
    if (session.phase !== "ready" || open) return;
    const timer = setTimeout(() => act({ type: "start" }));
    return () => clearTimeout(timer);
  }, [session.phase, open, act]);

  // The pieces stir only while the player is looking at an open board.
  const idle = useIdle((session.phase === "ready" || session.phase === "playing") && !open);

  if (!save) return null;
  // In free play a tool is never bought and never confirmed.
  const wallet = walletOf(save);
  const { phase } = session;
  const lookAt = () => {
    // The search would swap the board while it is looked at.
    free?.next.stop();
    setLook("final");
    setLooked(true);
  };
  // A move that ends for good, such as a submitted guess, leaves nothing to compare with.
  const before = session.past.at(-1);
  const looking = phase === "won" ? look : null;
  const shown = looking === "before" && before !== undefined ? before : board;
  const remaining = remainingAt(session, level, now);
  const last = level.n === game.levels.length;
  // The next level that still pays out a tool (only its first win does), and how far the way from the last such level has come.
  const gift = game.levels.find((other) => other.n > level.n && other.kind !== "normal" && (!save || resultOf(save, other.id).wins === 0));
  const since = game.levels.findLast((other) => other.n < (gift?.n ?? 0) && other.n <= level.n && other.kind !== "normal")?.n ?? 0;
  const giftPart = gift ? (level.n - since) / (gift.n - since) : 0;
  const rules = rulesOf(session, level);
  const word = game.tryWord ?? "guess";
  const byTry = level.rules.timeLimit === undefined && level.rules.attempts !== undefined ? word : null;
  const toolText = (tool: Tool) => textOf(tool, byTry);
  const canExtend = canUse(session, level, "time");
  const goOn = canPlayOn(session, level);
  const streak = save.streak?.count ?? 0;
  const atStake = save.streak?.broken?.levelId === level.id ? save.streak.broken.count : 0;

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
      setMessage(byTry ? text.tryAdded(byTry) : text.timeAdded);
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
    <div data-game={game.theme && game.id} data-grade={free ? undefined : grade} className="play-screen flex min-h-dvh flex-col overflow-x-clip bg-linear-to-t from-theme-deep to-theme-sky">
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
        <h1 className="flex flex-1 flex-col items-start font-title text-xl font-semibold">
          {free?.title ?? text.level(level.n)}
          {!free && <span className={cn("rounded-full px-2 text-xs font-bold text-night", GRADE_LOOK[grade].fill)}>{gradeNames[grade]}</span>}
        </h1>
          {!free && <Balance coins={wallet.coins} gems={wallet.gems} className="gap-2 px-1 text-sm" />}
        <IconButton label={text.help} onClick={() => show({ kind: "help" })}>
          <CircleQuestionMark className="size-5" aria-hidden />
        </IconButton>
        <IconButton label={text.pause} onClick={() => act({ type: "pause" })} disabled={phase !== "playing"}>
          <Pause className="size-5" aria-hidden />
        </IconButton>
      </header>

      {/* A new level slides in; this screen is new for every level. */}
      <m.main
        className={cn("mx-auto flex w-full max-w-md flex-1 flex-col justify-center", game.ownPad ? "gap-2 px-3 py-1" : "gap-4 p-4")}
        initial={{ x: 64, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 26 }}
      >
        <dl className="flex justify-between text-sm text-haze">
          <div className={cn(game.ownPad && "flex items-baseline gap-2")}>
            <dt>{remaining === null ? text.time : text.timeLeft}</dt>
            <dd
              className={cn(
                "font-bold tabular-nums text-mist",
                game.ownPad ? "text-lg" : "text-2xl",
                remaining !== null && remaining < 30_000 && phase === "playing" && "text-dawn",
              )}
            >
              {formatTime(remaining === null ? elapsedAt(session, now) : Math.ceil(remaining / 1000) * 1000)}
            </dd>
          </div>
          <div className={cn("text-right", game.ownPad && "flex items-baseline gap-2")}>
            <dt>{game.triesLeft ? text.triesLeft(word) : text.mistakes}</dt>
            <dd className={cn("font-bold tabular-nums text-mist", game.ownPad ? "text-lg" : "text-2xl")}>
              {game.triesLeft?.(level.puzzle, board, rules) ?? session.mistakes}
            </dd>
          </div>
        </dl>

        <div data-idle={idle ? game.id : undefined} inert={looking !== null} className={cn(phase === "paused" && "invisible")}>
          <game.Board
            puzzle={level.puzzle}
            board={shown}
            rules={rules}
            onMove={onMove}
            wrong={marked}
            hinted={hintMove && game.rules.placeOf(hintMove)}
            hintMove={hintMove}
            because={because}
            won={phase === "won" && looking !== "before"}
            history={{
              undo: () => step("undo"),
              redo: () => step("redo"),
              canUndo: session.past.length > 0,
              canRedo: session.future.length > 0,
            }}
          />
        </div>

        <p role="status" className={cn("text-center text-haze", game.ownPad ? "min-h-10 text-sm" : "min-h-12")}>
          {message || texts.answer?.(level.puzzle, board) || (isFresh(session) && `${texts.goal?.(level.rules) ?? ""} ${goal}`)}
        </p>
      </m.main>

      {looking && (
        // One row, as low as the tool bar it stands in for, so that a tall board still fits.
        <footer className="mx-auto flex w-full max-w-md gap-2 px-3 pb-2">
          {before !== undefined &&
            (["before", "final"] as const).map((which) => (
              <button
                key={which}
                type="button"
                aria-pressed={looking === which}
                onClick={() => setLook(which)}
                className={cn("play-focus min-h-11 flex-1 rounded-xl px-2 text-sm font-semibold", looking === which ? "bg-sunlight text-night" : "bg-dusk")}
              >
                {which === "before" ? text.boardBefore : text.boardFinal}
              </button>
            ))}
          <button type="button" className="play-button min-h-11 flex-1" onClick={() => setLook(null)}>
            {text.backToResult}
          </button>
        </footer>
      )}
      <footer hidden={looking !== null} className={cn("mx-auto w-full max-w-md", game.ownPad ? "px-3 pb-2" : "px-4 pb-6")}>
        <div className={cn("mb-3 flex justify-center gap-4", game.ownPad && "hidden")}>
          <IconButton label={text.undo} onClick={() => step("undo")} disabled={session.past.length === 0}>
            <Undo2 className="size-5" aria-hidden />
          </IconButton>
          <IconButton label={text.redo} onClick={() => step("redo")} disabled={session.future.length === 0}>
            <Redo2 className="size-5" aria-hidden />
          </IconButton>
          <IconButton label={text.restart} onClick={() => step("restart")} disabled={isFresh(session)}>
            <RotateCcw className="size-5" aria-hidden />
          </IconButton>
        </div>
        <div className="grid auto-cols-fr grid-flow-col gap-2">
          {TOOL_ICONS.filter(([tool]) => hasTool(level, tool)).map(([tool, Icon]) => (
            <button
              key={tool}
              type="button"
              onClick={() => pressTool(tool)}
              disabled={!canUse(session, level, tool)}
              aria-label={free ? toolText(tool).name : text.toolLeft(toolText(tool).name, wallet.tools[tool])}
              className={cn(
                "play-focus relative flex flex-col items-center rounded-2xl bg-dusk px-1 text-xs font-bold shadow-press-dark transition hover:brightness-110 active:translate-y-1 active:shadow-none disabled:opacity-40",
                game.ownPad ? "gap-0.5 py-1" : "gap-1 py-3",
              )}
            >
              <Icon className={cn("text-moonlight", game.ownPad ? "size-5" : "size-6")} aria-hidden />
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
      ) : phase === "won" && free && !looking ? (
        <WinScreen
          key="free-won"
          seen={looked}
          onLook={lookAt}
          game={game.id}
          title={text.won}
          sign={free.title}
          praise={text.praise[3]}
          stars={3}
          pieces={game.art?.pieces}
          flight={game.art?.flight}
          close={
            <button type="button" data-close aria-label={text.back} onClick={free.onBack} className={CLOSE}>
              <X className="size-6" aria-hidden />
            </button>
          }
          actions={
            <>
              <button
                type="button"
                className={AGAIN}
                onClick={() => {
                  free.next.stop();
                  step("restart");
                }}
              >
                {text.again}
              </button>
              <button type="button" data-onward className="play-button" onClick={free.next.busy ? free.next.stop : free.next.run}>
                {free.next.busy ? text.stop : text.onwards}
              </button>
              <button type="button" className={cn(QUIET, "col-span-2")} onClick={free.onBack}>
                {text.back}
              </button>
            </>
          }
        >
          <p className="tabular-nums">
            {text.time} {formatTime(session.elapsedMs)} · {text.mistakes} {session.mistakes}
          </p>
          <p role="status" className="min-h-5 text-sm font-semibold tabular-nums">
            {free.next.note}
          </p>
        </WinScreen>
      ) : phase === "won" && reward && !looking ? (
        <WinScreen
          key="won"
          seen={looked}
          onLook={lookAt}
          game={game.id}
          title={text.won}
          footer={<StreakTrack count={streak} />}
          sign={text.level(level.n)}
          praise={text.praise[reward.stars]}
          stars={reward.stars}
          score={reward.score}
          scoreLabel={text.score}
          pieces={game.art?.pieces}
          flight={game.art?.flight}
          close={
            <Link data-close replace href={mapHref} onClick={(event) => backIfBehind(event, mapHref)} aria-label={text.map} className={CLOSE}>
              <X className="size-6" aria-hidden />
            </Link>
          }
          actions={
            <>
              <button type="button" className={AGAIN} onClick={() => step("restart")}>
                {text.again}
              </button>
              <Link
                data-onward
                replace
                href={last ? mapHref : `${mapHref}/${level.n + 1}`}
                onClick={last ? (event) => backIfBehind(event, mapHref) : undefined}
                className="play-button"
              >
                {last ? text.toMap : text.onwards}
              </Link>
            </>
          }
        >
          <p className="text-sm font-semibold tabular-nums">
            {text.time} {formatTime(session.elapsedMs)} · {text.best} {formatTime(resultOf(save, level.id).bestMs ?? session.elapsedMs)}
          </p>
          {(reward.coins > 0 || reward.gems > 0 || reward.tool || reward.streakTool || gift) && (
            <div className="flex w-full items-center gap-3 rounded-2xl bg-night/5 p-2 text-left">
              {/* The game's own piece stands where a mascot would. */}
              {game.art && (
                // eslint-disable-next-line @next/next/no-img-element -- a small WebP file
                <img src={game.art.cover.src} alt="" className="size-16" />
              )}
              <div className="flex flex-1 flex-col gap-1 text-sm font-semibold">
                {reward.coins > 0 && (
                  <p className="flex items-center gap-1.5 font-title text-lg tabular-nums">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a tiny WebP file */}
                    <img src={coin.src} alt="" className="size-7" />
                    {text.earned(reward.coins)}
                  </p>
                )}
                {reward.gems > 0 && (
                  <p className="flex items-center gap-1.5 font-title text-lg tabular-nums">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a tiny WebP file */}
                    <img src={gemArt.src} alt="" className="size-7" />
                    {text.earnedGems(reward.gems)}
                  </p>
                )}
                {reward.streakTool && <p>{text.streakTool(toolText(reward.streakTool).name)}</p>}
                {reward.tool ? (
                  <p>{text.gotTool(toolText(reward.tool).name)}</p>
                ) : (
                  gift && (
                    <>
                      <p>{gift.n === level.n + 1 ? text.giftNext : text.giftIn(gift.n - level.n)}</p>
                      <span aria-hidden className="h-2.5 overflow-hidden rounded-full bg-night/15">
                        <span className="block h-full rounded-full bg-theme-sky" style={{ width: `${giftPart * 100}%` }} />
                      </span>
                    </>
                  )
                )}
              </div>
              {gift && !reward.tool && (
                // eslint-disable-next-line @next/next/no-img-element -- as above
                <img src={giftArt.src} alt="" className="size-12" />
              )}
            </div>
          )}
          <p className="sr-only">{text.stars(reward.stars)}</p>
        </WinScreen>
      ) : phase === "lost" ? (
        <LoseScreen
          key="lost"
          game={game.id}
          title={session.lostBy === "time" ? text.lostTime : text.lostRules(word)}
          sign={free ? free.title : text.level(level.n)}
          balance={!free && <Balance coins={wallet.coins} gems={wallet.gems} className="rounded-full bg-night px-4 py-1.5" />}
          footer={!free && <StreakTrack count={streak || atStake} />}
          close={
            free ? (
              <button type="button" data-close aria-label={text.back} onClick={free.onBack} className={CLOSE}>
                <X className="size-6" aria-hidden />
              </button>
            ) : (
              <Link data-close replace href={mapHref} onClick={(event) => backIfBehind(event, mapHref)} aria-label={text.map} className={CLOSE}>
                <X className="size-6" aria-hidden />
              </Link>
            )
          }
        >
          {game.Answer && !goOn && (
            <div className="w-full rounded-2xl bg-night p-3 text-mist">
              <game.Answer puzzle={level.puzzle} board={board} />
            </div>
          )}
          <p className="text-sm font-semibold">{texts.lost ?? text.lostText}</p>
          {goOn && (
            <>
              <p className="font-title text-xl font-semibold">{text.playOnMore(byTry)}</p>
              <button
                type="button"
                disabled={!free && wallet.gems < PLAY_ON_GEMS}
                className="play-button min-h-14 w-full gap-2 text-xl disabled:opacity-50"
                onClick={() => act({ type: "playOn" })}
              >
                {text.playOn}
                {!free && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element -- a tiny WebP file */}
                    <img src={gemArt.src} alt="" className="size-7" />
                    <span aria-label={text.gems(PLAY_ON_GEMS)}>{PLAY_ON_GEMS}</span>
                  </>
                )}
              </button>
              {!free && wallet.gems < PLAY_ON_GEMS && <p className="text-sm">{text.needGems(PLAY_ON_GEMS - wallet.gems)}</p>}
            </>
          )}
          {canExtend && (
            <button type="button" className={QUIET} onClick={() => pressTool("time")}>
              {byTry ? text.addTry(byTry) : text.addTime}
            </button>
          )}
          <button type="button" className={cn(AGAIN, "w-full")} onClick={() => step("restart")}>
            {text.again}
          </button>
          {!free && atStake > 0 && goOn && <p className="text-sm">{text.streakAtStake(atStake)}</p>}
          {game.Answer && goOn && (
            <button type="button" className={QUIET} onClick={() => act({ type: "showAnswer" })}>
              {text.showAnswer}
            </button>
          )}
        </LoseScreen>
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
