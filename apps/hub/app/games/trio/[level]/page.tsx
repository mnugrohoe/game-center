import { trioLevels } from "@game-center/trio/levels";
import { TrioPlay } from "@game-center/trio/play";

export const dynamicParams = false;
export const generateStaticParams = () => trioLevels.map(({ n }) => ({ level: String(n) }));

export default async function TrioLevelPage({ params }: PageProps<"/games/trio/[level]">) {
  const { level } = await params;
  return <TrioPlay n={Number(level)} />;
}
