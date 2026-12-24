import { sudokuLevels } from "@game-center/sudoku/levels";
import { SudokuPlay } from "@game-center/sudoku/play";

export const dynamicParams = false;
export const generateStaticParams = () => sudokuLevels.map(({ n }) => ({ level: String(n) }));

export default async function SudokuLevelPage({ params }: PageProps<"/games/sudoku/[level]">) {
  const { level } = await params;
  return <SudokuPlay n={Number(level)} />;
}
