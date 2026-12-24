import { SizeType, logoSize } from "@game-center/ui/theme/logo";
import { ORBIT_MOON, ORBIT_SUN } from "../lib";

export default function OrbitLogo({ size = "md" }: { size?: SizeType }) {
  return (
    <div
      className={`grid gap-0 text-black ${logoSize[size].container} rounded-sm overflow-hidden bg-white`}
      style={{ gridTemplateColumns: "1fr 1fr" }}
    >
      <div
        className={
          "grid place-content-center border bg-indigo-800/50 text-blue-800"
        }
      >
        {ORBIT_MOON.icon}
      </div>
      <div className="grid place-content-center border"></div>
      <div className="grid place-content-center border"></div>
      <div className="grid place-content-center border bg-amber-800/50 text-amber-800">
        {ORBIT_SUN.icon}
      </div>
    </div>
  );
}
