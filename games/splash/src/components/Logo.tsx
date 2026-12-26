import { PaintBucket } from "lucide-react";
import { SizeType, logoSize } from "@game-center/ui/theme/logo";

export default function SplashLogo({ size = "md" }: { size?: SizeType }) {
  return (
    <div className={`grid place-items-center overflow-hidden rounded-sm bg-zinc-800 ${logoSize[size].container}`}>
      <PaintBucket className="size-3/5 text-sunlight" aria-hidden />
    </div>
  );
}
