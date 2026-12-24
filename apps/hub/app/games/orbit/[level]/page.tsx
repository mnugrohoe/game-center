import { orbitLevels } from "@game-center/orbit/levels";
import { OrbitPlay } from "@game-center/orbit/play";

export const dynamicParams = false;
export const generateStaticParams = () => orbitLevels.map(({ n }) => ({ level: String(n) }));

export default async function OrbitLevelPage({ params }: PageProps<"/games/orbit/[level]">) {
  const { level } = await params;
  return <OrbitPlay n={Number(level)} />;
}
