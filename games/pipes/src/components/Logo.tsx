import { Droplets } from "lucide-react";
import { SizeType, logoSize } from "@game-center/ui/theme/logo";

export default function PipesLogo({ size = "md" }: { size?: SizeType }) {
  return (
    <div className={`grid place-items-center overflow-hidden rounded-sm bg-zinc-800 ${logoSize[size].container}`}>
      <Droplets className="size-3/5 text-game-pipes" aria-hidden />
    </div>
  );
}
