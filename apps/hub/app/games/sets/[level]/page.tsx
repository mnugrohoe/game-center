import { setsLevels } from "@game-center/sets/levels";
import { SetsPlay } from "@game-center/sets/play";

export const dynamicParams = false;
export const generateStaticParams = () => setsLevels.map(({ n }) => ({ level: String(n) }));

export default async function SetsLevelPage({ params }: PageProps<"/games/sets/[level]">) {
  const { level } = await params;
  return <SetsPlay n={Number(level)} />;
}
