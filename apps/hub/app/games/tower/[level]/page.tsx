import { towerLevels } from "@game-center/tower/levels";
import { TowerPlay } from "@game-center/tower/play";

export const dynamicParams = false;
export const generateStaticParams = () => towerLevels.map(({ n }) => ({ level: String(n) }));

export default async function TowerLevelPage({ params }: PageProps<"/games/tower/[level]">) {
  const { level } = await params;
  return <TowerPlay n={Number(level)} />;
}
