import { trailLevels } from "@game-center/trail/levels";
import { TrailPlay } from "@game-center/trail/play";

export const dynamicParams = false;
export const generateStaticParams = () => trailLevels.map(({ n }) => ({ level: String(n) }));

export default async function TrailLevelPage({ params }: PageProps<"/games/trail/[level]">) {
  const { level } = await params;
  return <TrailPlay n={Number(level)} />;
}
