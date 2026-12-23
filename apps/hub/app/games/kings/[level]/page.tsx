import { kingsLevels } from "@game-center/kings/levels";
import { KingsPlay } from "@game-center/kings/play";

export const dynamicParams = false;
export const generateStaticParams = () => kingsLevels.map(({ n }) => ({ level: String(n) }));

export default async function KingsLevelPage({ params }: PageProps<"/games/kings/[level]">) {
  const { level } = await params;
  return <KingsPlay n={Number(level)} />;
}
