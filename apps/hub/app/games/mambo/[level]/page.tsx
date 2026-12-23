import { mamboLevels } from "@game-center/mambo/levels";
import { MamboPlay } from "@game-center/mambo/play";

export const dynamicParams = false;
export const generateStaticParams = () => mamboLevels.map(({ n }) => ({ level: String(n) }));

export default async function MamboLevelPage({ params }: PageProps<"/games/mambo/[level]">) {
  const { level } = await params;
  return <MamboPlay n={Number(level)} />;
}
