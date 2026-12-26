"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { CopyPlus, Delete, Redo2, Undo2 } from "lucide-react";
import { cn } from "@game-center/ui/cn";
import { Motif, usePatterns } from "@game-center/ui/components/ui/Motif";
import { beat, localize, type BoardProps } from "@game-center/ui/game";
import { digitsOf, shapeOf, type Shape } from "../lib/grid";
import type { SudokuLevelPuzzle } from "../lib/reason";
import { CellMarks, EdgeMarks, OutsideMarks } from "./Marks";
import { litOf, visibleOf } from "../lib/fog";
import { answerOf, conflictsOf, placeKey, type Mode, type SudokuBoard, type SudokuMove } from "../lib/rules";
import { leftoverOf, sumsOf } from "../lib/sums";

const text = localize({
  en: {
    cell: (row: number, column: number) => `Row ${row}, column ${column}`,
    empty: "empty",
    given: "given",
    notes: (digits: string) => `notes ${digits}`,
    wrong: "wrong",
    hinted: "hint",
    because: "reason for the hint",
    pad: "Digits",
    color: (n: number) => `Color ${n}`,
    colored: (n: number) => `color ${n}`,
    modes: { digit: "Number", corner: "Corner marks", center: "Center marks", color: "Color" },
    erase: "Erase",
    many: "Pick several cells",
    undo: "Undo",
    redo: "Redo",
    // Short, so that one line holds two of them and the pad stays on the screen.
    jigsaw: "Shapes, not boxes.",
    diagonal: "Diagonals count too.",
    thermo: "Thermometers rise from the bulb.",
    killer: "Cages add up, no repeats.",
    nonConsecutive: "Side by side: never 1 apart.",
    compare: "The sign points at the smaller.",
    clones: "Same color shapes, same numbers.",
    between: "Between the two circle numbers.",
    zipper: "Zipper pairs add to the middle.",
    regionSum: "Each box piece has the same sum.",
    entropic: "Any 3 in a line: low, mid, high.",
    modular: "Any 3 in a line: all rests of ÷3.",
    fog: "Right numbers clear the fog.",
    antiKnight: "A knight's step never repeats.",
    antiKing: "A king's step never repeats.",
    white: "White dot: 1 apart.",
    black: "Black: double.",
    signs: "X adds to 10, V to 5.",
    missing: "Not all are shown.",
    parity: "Circle odd, square even.",
    whisper: (gap: number) => `Line neighbours differ by ${gap}+.`,
    renban: "Purple lines: numbers in a run.",
    palindrome: "Grey lines read both ways.",
    arrow: "Arrows add up to their circle.",
    sandwich: (high: number) => `Outside: sum between 1 and ${high}.`,
    skyscraper: "Outside: heights seen from there.",
    littleKiller: "Outside: sum of the diagonal.",
    sum: (n: number) => `cage sum ${n}`,
    onThermo: (n: number) => `thermometer, step ${n}`,
    inFog: "in fog",
    onDiagonal: "diagonal",
    cages: (sums: number[], total: number, cells: number) =>
      `${sums.length > 4 ? `${sums.length} cages` : `${sums.length > 1 ? "Cages " : "Cage "}${sums.join(" + ")}`}${sums.length > 1 ? ` = ${total}` : ""}, ${cells} cells`,
    filled: (total: number, count: number) => (count > 1 ? `your ${count} numbers = ${total}` : `your number = ${total}`),
    broken: (sum: number, has: number) => `cage ${sum} has ${has}`,
    leftover: (cells: number, side: "out" | "in", sum: number, sets: string[]) =>
      `${cells > 1 ? `${cells} outlined cells` : "Outlined cell"} ${side === "out" ? "outside" : "left"} = ${sum}${sets.length > 0 && sets.length <= 4 ? `: ${sets.join(", ")}` : ""}`,
  },
});

/**
 * Cell colors of the player, light enough for a night digit. None is close to the yellow of a picked cell or the blue of
 * an equal digit. A color is a patch inside the cell, so that what the board says about the cell still shows around it.
 */
const COLORS = ["", "#f7a8c4", "#ffa25c", "#6fd68a", "#5fd4d6", "#c792ff", "#c9a27e", "#948db3", "#ff7f7f", "#cfcf3f"];
const MODES: Mode[] = ["digit", "corner", "center", "color"];
/** Where the n-th corner mark of a cell goes. */
const CORNERS = [
  "top-0.5 left-1", "top-0.5 right-1", "bottom-0.5 left-1", "bottom-0.5 right-1", "top-0.5 inset-x-0",
  "bottom-0.5 inset-x-0", "inset-y-0 left-1", "inset-y-0 right-1", "inset-0",
];

/** On a board with cages the corner marks keep clear of the dashed line and the sum. */
const CAGE_CORNERS = [
  "top-3 left-1.5", "top-3 right-1.5", "bottom-1.5 left-1.5", "bottom-1.5 right-1.5", "top-3 inset-x-0",
  "bottom-1.5 inset-x-0", "inset-y-0 left-1.5", "inset-y-0 right-1.5", "inset-0",
];

/**
 * What a variant draws in a cell, under the digits and in the color of the cell's text, so that it stays readable on
 * every background.
 */
function Lines({ shape, cell, lit }: { shape: Shape; cell: number; lit: boolean }) {
  const { size, diagonals, thermos, cages } = shape;
  const row = Math.floor(cell / size);
  const col = cell % size;
  /** From the middle of this cell half way to a neighbour. */
  const toward = (other: number) => ({ x2: 50 + 50 * ((other % size) - col), y2: 50 + 50 * (Math.floor(other / size) - row) });
  const cage = cages.find((one) => one.cells.includes(cell));
  const same = (r: number, c: number) => r >= 0 && r < size && c >= 0 && c < size && !!cage?.cells.includes(r * size + c);
  const [top, right, bottom, left] = [same(row - 1, col), same(row, col + 1), same(row + 1, col), same(row, col - 1)];
  const thermo = thermos.find((line) => line.includes(cell));
  const at = thermo?.indexOf(cell) ?? -1;
  if (!cage && !thermo && !diagonals.some((line) => line.includes(cell))) return null;
  return (
    <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" fill="none" stroke="currentColor">
      {diagonals[0]?.includes(cell) && <path d="M0 0L100 100" strokeWidth={5} opacity={0.3} />}
      {diagonals[1]?.includes(cell) && <path d="M100 0L0 100" strokeWidth={5} opacity={0.3} />}
      {thermo && (
        <g opacity={0.3} strokeWidth={22} strokeLinecap="round">
          {[thermo[at - 1], thermo[at + 1]].map((other) => other !== undefined && <line key={other} x1={50} y1={50} {...toward(other)} />)}
          {at === 0 && <circle cx={50} cy={50} r={36} fill="currentColor" stroke="none" />}
        </g>
      )}
      {cage && (
        <g strokeWidth={lit ? 2.5 : 1.25} strokeDasharray={lit ? undefined : "3 2"} opacity={lit ? 1 : 0.8}>
          {!top && <line x1={left ? 0 : 7} y1={7} x2={right ? 100 : 93} y2={7} vectorEffect="non-scaling-stroke" />}
          {!bottom && <line x1={left ? 0 : 7} y1={93} x2={right ? 100 : 93} y2={93} vectorEffect="non-scaling-stroke" />}
          {!left && <line x1={7} y1={top ? 0 : 7} x2={7} y2={bottom ? 100 : 93} vectorEffect="non-scaling-stroke" />}
          {!right && <line x1={93} y1={top ? 0 : 7} x2={93} y2={bottom ? 100 : 93} vectorEffect="non-scaling-stroke" />}
        </g>
      )}
    </svg>
  );
}

interface GridProps {
  puzzle: SudokuLevelPuzzle;
  board: SudokuBoard;
  /** The picked cells, the last one last. */
  picked?: readonly number[];
  onPick?: (cell: number, dragging: boolean) => void;
  onKey?: (event: KeyboardEvent, cell: number) => void;
  /** Under fog: the clear cells. */
  lit?: ReadonlySet<number> | null;
  wrong?: ReadonlySet<string>;
  hinted?: string | null;
  because?: ReadonlySet<string>;
  won?: boolean;
  /** The board of the guide, with smaller digits. */
  small?: boolean;
}

const NONE: ReadonlySet<string> = new Set();
/** A small mark of the digit that the picked cell holds. */
const NOTE_LIT = "bg-moonlight text-night";

/** The board alone, also used by the guide. */
export function Grid({ puzzle, board, picked = [], onPick, onKey, lit = null, wrong = NONE, hinted = null, because = NONE, won, small }: GridProps) {
  const patterns = usePatterns();
  const { size, givens } = puzzle;
  // A rule shows its red cells only once it is in sight, and so do the signs between cells.
  const inSight = lit ? visibleOf(puzzle, lit) : puzzle;
  const { marks } = puzzle;
  const shape = shapeOf(puzzle);
  const { peers, boxOf, cages, thermos, diagonals } = shape;
  const conflicts = conflictsOf(inSight, board.digits).cells;
  const selected = picked.at(-1) ?? null;
  const chosen = selected === null ? 0 : board.digits[selected];
  // With several cells picked, their neighbours are not marked.
  const near = new Set(picked.length === 1 ? peers[picked[0]] : []);
  // The cages of the picked cells are drawn solid: they are the ones the helper adds up.
  const solid = new Set(cages.filter((one) => one.cells.some((cell) => picked.includes(cell))).flatMap((one) => one.cells));
  const dragging = useRef(false);
  /** The cell under the finger: only a move to another one picks. */
  const under = useRef<number | null>(null);
  const cellAt = (event: PointerEvent): number | null => {
    const cell = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-cell]")?.dataset.cell;
    return cell === undefined ? null : Number(cell);
  };
  // Room for outside clues makes the cells small, and a tall digit would stretch its row.
  const digitSize = small || marks?.outside ? "text-lg leading-none" : size === 9 ? "text-2xl leading-none" : size === 6 ? "text-3xl leading-none" : "text-4xl leading-none";

  return (
    <div className="rounded-2xl border-2 border-dusk bg-night p-1 shadow-press-dark">
      <div className="relative">
      {marks && <OutsideMarks marks={marks} size={size} />}
      <div
        className="grid touch-none select-none overflow-hidden rounded-xl"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        onPointerDown={(event) => {
          const cell = cellAt(event);
          if (cell === null || !onPick) return;
          // A finger that stays on the grid can go on to other cells.
          (event.target as Element).releasePointerCapture?.(event.pointerId);
          dragging.current = true;
          under.current = cell;
          onPick(cell, false);
        }}
        onPointerMove={(event) => {
          const cell = dragging.current ? cellAt(event) : null;
          if (cell === null || cell === under.current) return;
          under.current = cell;
          onPick?.(cell, true);
        }}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
        onPointerLeave={() => (dragging.current = false)}
      >
        {board.digits.map((digit, i) => {
          const row = Math.floor(i / size);
          const col = i % size;
          const key = placeKey(i);
          const bad = conflicts.has(i) || wrong.has(key);
          const cage = cages.find((one) => one.cells.includes(i));
          const step = thermos.find((line) => line.includes(i))?.indexOf(i);
          const dark = lit !== null && !lit.has(i);
          const label = [
            text.cell(row + 1, col + 1),
            digit || text.empty,
            givens[i] > 0 && text.given,
            board.corner[i] + board.center[i] > 0 && text.notes(digitsOf(board.corner[i] | board.center[i]).join(" ")),
            board.colors[i] > 0 && text.colored(board.colors[i]),
            bad && text.wrong,
            hinted === key && text.hinted,
            because.has(key) && text.because,
            dark && text.inFog,
            !dark && cage && text.sum(cage.sum),
            !dark && step !== undefined && text.onThermo(step + 1),
            diagonals.some((line) => line.includes(i)) && text.onDiagonal,
          ];
          return (
            <button
              key={key}
              type="button"
              data-cell={i}
              aria-label={label.filter(Boolean).join(", ")}
              aria-pressed={onPick ? picked.includes(i) : undefined}
              tabIndex={onPick && (selected ?? 0) !== i ? -1 : 0}
              // A tap is taken on pointer down; this is for a key press, which clicks with detail 0.
              onClick={(event) => event.detail === 0 && onPick?.(i, false)}
              onKeyDown={(event) => onKey?.(event, i)}
              className={cn(
                "idle-piece play-focus relative flex aspect-square touch-manipulation items-center justify-center font-title font-semibold tabular-nums focus-visible:z-10",
                // Thin lines between cells, thick ones between boxes.
                col > 0 && (boxOf[i] !== boxOf[i - 1] ? "border-l-3 border-l-night" : "border-l border-l-night/25"),
                row > 0 && (boxOf[i] !== boxOf[i - size] ? "border-t-3 border-t-night" : "border-t border-t-night/25"),
                picked.includes(i)
                  ? "bg-sunlight text-night"
                  : bad
                    ? "bg-red-700 text-mist"
                    : chosen && digit === chosen
                      ? "bg-moonlight text-night"
                      : dark
                        ? "bg-slate-500 text-mist"
                        : near.has(i)
                          ? "bg-game-sudoku-soft text-night"
                          : givens[i] > 0
                            ? "bg-haze text-night"
                            : "bg-mist text-game-sudoku-ink",
                because.has(key) && "outline-2 -outline-offset-4 outline-night outline-dashed",
                hinted === key && "outline-3 -outline-offset-3 outline-night",
                digitSize,
              )}
              style={beat((row + col) % 9)}
            >
              {board.colors[i] > 0 && (
                <span aria-hidden className="absolute inset-1 rounded-md" style={{ backgroundColor: COLORS[board.colors[i]] }}>
                  {patterns && <Motif index={board.colors[i] - 1} className="size-full opacity-30" />}
                </span>
              )}
              {!dark && <Lines shape={shape} cell={i} lit={solid.has(i)} />}
              {!dark && marks && <CellMarks marks={marks} size={size} cell={i} />}
              {!dark && cage?.cells[0] === i && <span aria-hidden className="absolute top-0 left-0 rounded-br-md bg-inherit pr-0.5 pl-0.5 font-play text-[0.65rem] leading-3 font-bold">{cage.sum}</span>}
              {digit > 0 ? (
                <span key={digit} className={cn("relative", cages.length > 0 && "top-0.5", board.colors[i] > 0 && "text-night", won ? "animate-hop" : givens[i] ? undefined : "animate-pop")} style={won ? { animationDelay: `${(row + col) * 40}ms` } : undefined}>
                  {digit}
                </span>
              ) : (
                <span aria-hidden className="absolute inset-0 font-play text-[0.6rem] leading-3 font-bold text-night">
                  {digitsOf(board.corner[i]).map((d, n) => (
                    <span key={d} className={cn("absolute flex items-center justify-center", (cages.length > 0 ? CAGE_CORNERS : CORNERS)[n])}>
                      <span className={cn("-mx-0.5 rounded-sm px-0.5", d === chosen && NOTE_LIT)}>{d}</span>
                    </span>
                  ))}
                  <span className="absolute inset-0 flex flex-wrap content-center items-center justify-center px-0.5 tracking-tighter">
                    {digitsOf(board.center[i]).map((d) => (
                      <span key={d} className={cn(d === chosen && cn("-mx-px rounded-sm px-px", NOTE_LIT))}>
                        {d}
                      </span>
                    ))}
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </div>
      {inSight.marks && <EdgeMarks marks={inSight.marks} size={size} />}
      </div>
    </div>
  );
}

const PAD = "play-focus flex h-11 touch-manipulation items-center justify-center rounded-xl shadow-press-dark transition active:translate-y-1 active:shadow-none disabled:opacity-40 aria-disabled:opacity-40";

/** A small picture of what a mode writes. */
const ModeSign = ({ mode }: { mode: Mode }) =>
  mode === "digit" ? (
    <span className="font-title text-2xl font-semibold">1</span>
  ) : mode === "corner" ? (
    <span className="grid grid-cols-2 gap-x-3 text-[0.65rem] leading-3 font-bold"><span>1</span><span>2</span><span>3</span></span>
  ) : mode === "center" ? (
    <span className="text-xs font-bold">123</span>
  ) : (
    <span className="grid grid-cols-2 gap-0.5">
      {COLORS.slice(1, 5).map((color) => (
        <span key={color} className="size-2.5 rounded-sm" style={{ backgroundColor: color }} />
      ))}
    </span>
  );

/**
 * The player's board and its pad: pick cells, then enter a number, a corner mark, a center mark, or a color in them.
 */
export function PlayBoard({ puzzle, board, onMove, wrong, hinted, because, won, history }: BoardProps<SudokuLevelPuzzle, SudokuBoard, SudokuMove>) {
  const patterns = usePatterns();
  const { size } = puzzle;
  const [picked, setPicked] = useState<number[]>([]);
  const [mode, setMode] = useState<Mode>("digit");
  const [many, setMany] = useState(false);
  const none = picked.length === 0;
  const { marks } = puzzle;
  const kinds = new Set([...(marks?.edges ?? []).map((edge) => edge.kind), ...(marks?.lines ?? []).map((line) => line.kind)]);
  const variant = [
    puzzle.regions && text.jigsaw,
    puzzle.diagonal && text.diagonal,
    puzzle.thermos && text.thermo,
    puzzle.cages && text.killer,
    puzzle.antiKnight && text.antiKnight,
    puzzle.antiKing && text.antiKing,
    puzzle.nonConsecutive && text.nonConsecutive,
    puzzle.fog && text.fog,
    kinds.has("white") && text.white,
    kinds.has("less") && text.compare,
    marks?.clones && text.clones,
    kinds.has("between") && text.between,
    kinds.has("zipper") && text.zipper,
    kinds.has("regionSum") && text.regionSum,
    kinds.has("entropic") && text.entropic,
    kinds.has("modular") && text.modular,
    kinds.has("black") && text.black,
    (kinds.has("x") || kinds.has("v")) && text.signs,
    marks?.edges && text.missing,
    marks?.parity && text.parity,
    kinds.has("whisper") && text.whisper(Math.floor((size + 1) / 2)),
    kinds.has("renban") && text.renban,
    kinds.has("palindrome") && text.palindrome,
    marks?.arrows && text.arrow,
    marks?.outsideKind === "sandwich" && text.sandwich(size),
    marks?.outsideKind === "skyscraper" && text.skyscraper,
    marks?.outside?.some((clue) => clue.points) && text.littleKiller,
  ].filter(Boolean);

  // Under fog: the clear cells, and the puzzle as far as it is in sight.
  const answer = puzzle.fog && !won ? answerOf(puzzle) : null;
  const lit = answer ? litOf(puzzle, board.digits, answer) : null;
  const inSight = lit ? visibleOf(puzzle, lit) : puzzle;

  // With cells picked on a cage board, the line of the rule adds them up.
  const sums = inSight.cages && !won && !none ? sumsOf(inSight.cages, board.digits, picked) : null;

  const rest = sums && leftoverOf(shapeOf(inSight), sums.cages);

  const pick = (cell: number, dragging: boolean) =>
    setPicked((old) => {
      if (dragging || many) {
        // With the button for several cells, a second tap takes a cell out again.
        if (!dragging && old.includes(cell)) return old.filter((other) => other !== cell);
        return [...old.filter((other) => other !== cell), cell];
      }
      return [cell];
    });

  const enter = (value: number, cells: number[] = picked) => {
    if (cells.length > 0) onMove({ cells, mode, value });
  };

  const onKey = (event: KeyboardEvent, cell: number) => {
    const step = { ArrowUp: -size, ArrowDown: size, ArrowLeft: -1, ArrowRight: 1 }[event.key];
    const key = event.key.toLowerCase();
    const cells = picked.includes(cell) ? picked : [cell];
    if (step !== undefined) {
      event.preventDefault();
      const next = cell + step;
      // Left and right stay on their row.
      if (next < 0 || next >= size * size || (Math.abs(step) === 1 && Math.floor(next / size) !== Math.floor(cell / size))) return;
      setPicked(event.shiftKey ? [...picked.filter((other) => other !== next), next] : [next]);
      event.currentTarget.parentElement?.querySelector<HTMLElement>(`[data-cell="${next}"]`)?.focus();
    } else if (/^[1-9]$/.test(event.key) && Number(event.key) <= size) enter(Number(event.key), cells);
    else if (["Backspace", "Delete", "0"].includes(event.key)) enter(0, cells);
    else if ("zxcv".includes(key) && key.length === 1) setMode(MODES["zxcv".indexOf(key)]);
  };

  // How many of each digit are on the board: a digit that is complete needs no more.
  const used = (digit: number) => board.digits.filter((d) => d === digit).length;

  const side = (label: string, Icon: typeof Undo2, onClick: () => void, disabled: boolean) => (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className={cn(PAD, "bg-dusk")}>
      <Icon className="size-5" aria-hidden />
    </button>
  );
  const modeButton = (one: Mode) => (
    <button
      type="button"
      aria-label={text.modes[one]}
      title={text.modes[one]}
      aria-pressed={mode === one}
      onClick={() => setMode(one)}
      className={cn(PAD, mode === one ? "bg-sunlight text-night" : "bg-dusk")}
    >
      <ModeSign mode={one} />
    </button>
  );
  const digit = (n: number) => (
    <button
      key={n}
      data-digit={n}
      type="button"
      aria-label={mode === "color" ? text.color(n) : undefined}
      aria-disabled={none}
      onClick={() => enter(n)}
      // The digits fill their window, so a smaller board has larger keys.
      className={cn(PAD, "h-full bg-mist font-title font-semibold text-night", mode === "digit" || mode === "color" ? "text-2xl" : "text-base", mode === "digit" && used(n) >= size && "bg-haze/40 text-mist")}
      style={mode === "color" ? { backgroundColor: COLORS[n] } : undefined}
    >
      {mode === "color" ? patterns && <Motif index={n - 1} className="size-8 opacity-60" /> : n}
    </button>
  );

  return (
    <div className="flex flex-col gap-2">
      {/* The rule of a variant stays in sight, so that nobody needs a hint to learn it. */}
      {sums ? (
        <p aria-live="polite" className="truncate text-center text-xs font-bold text-mist tabular-nums">
          {rest ? (
            text.leftover(rest.cells.length, rest.side, rest.sum, rest.sets.map((set) => set.join("+")))
          ) : (
            <>
              {text.cages(sums.cages.map((cage) => cage.sum), sums.total, sums.cells)}
              {sums.count > 0 && ` · ${text.filled(sums.filled, sums.count)}`}
            </>
          )}
          {sums.broken.map((cage) => (
            <span key={`${cage.sum}-${cage.has}`} className="ml-1 rounded bg-red-700 px-1">{text.broken(cage.sum, cage.has)}</span>
          ))}
        </p>
      ) : (
        variant.length > 0 && <p className="text-center text-xs font-bold text-mist">{variant.join(" ")}</p>
      )}
      {/* The board gives up the height that the rule takes, so that the pad and the tools stay on the screen. */}
      <div className={cn(variant.length > 0 && "px-3", marks?.outside && "px-6 pt-6")}>
        <Grid puzzle={puzzle} board={board} picked={won ? [] : picked} onPick={pick} onKey={onKey} lit={lit} wrong={wrong} hinted={hinted} because={rest ? new Set([...because, ...rest.cells.map(placeKey)]) : because} won={won} />
      </div>
      <div role="group" aria-label={text.pad} className="grid grid-cols-5 gap-1.5">
        {side(text.undo, Undo2, () => history?.undo(), !history?.canUndo)}
        {/* Across × down: 2×2 for a 4×4 board, 2×3 for 6×6, 3×3 for 9×9. */}
        <div className={cn("col-span-3 row-span-3 grid auto-rows-fr gap-1.5", size === 9 ? "grid-cols-3" : "grid-cols-2")}>
          {Array.from({ length: size }, (_, i) => digit(i + 1))}
        </div>
        {modeButton("digit")}
        {side(text.redo, Redo2, () => history?.redo(), !history?.canRedo)}
        {modeButton("corner")}
        <button
          type="button"
          aria-label={text.many}
          title={text.many}
          aria-pressed={many}
          onClick={() => setMany((on) => !on)}
          className={cn(PAD, many ? "bg-sunlight text-night" : "bg-dusk")}
        >
          <CopyPlus className="size-5" aria-hidden />
        </button>
        {modeButton("center")}
        <button type="button" aria-label={text.erase} title={text.erase} aria-disabled={none} onClick={() => enter(0)} className={cn(PAD, "col-span-4 bg-dusk")}>
          <Delete className="size-6" aria-hidden />
        </button>
        {modeButton("color")}
      </div>
    </div>
  );
}
