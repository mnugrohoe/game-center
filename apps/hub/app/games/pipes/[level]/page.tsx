import { pipesLevels } from "@game-center/pipes/levels";
import { PipesPlay } from "@game-center/pipes/play";

export const dynamicParams = false;
export const generateStaticParams = () => pipesLevels.map(({ n }) => ({ level: String(n) }));

export default async function PipesLevelPage({ params }: PageProps<"/games/pipes/[level]">) {
  const { level } = await params;
  return <PipesPlay n={Number(level)} />;
}
