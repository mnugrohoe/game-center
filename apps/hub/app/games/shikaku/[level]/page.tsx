import { shikakuLevels } from "@game-center/shikaku/levels";
import { ShikakuPlay } from "@game-center/shikaku/play";

export const dynamicParams = false;
export const generateStaticParams = () => shikakuLevels.map(({ n }) => ({ level: String(n) }));

export default async function ShikakuLevelPage({ params }: PageProps<"/games/shikaku/[level]">) {
  const { level } = await params;
  return <ShikakuPlay n={Number(level)} />;
}
