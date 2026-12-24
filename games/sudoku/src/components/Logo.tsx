import { SizeType, logoSize } from "@game-center/ui/theme/logo";

export default function SudokuLogo({ size = "md" }: { size?: SizeType }) {
  return (
    <div className={`grid grid-cols-2 overflow-hidden rounded-sm bg-lime-100 font-bold text-black ${logoSize[size].container}`}>
      {["1", "", "", "2"].map((digit, i) => (
        <div key={i} className="grid place-content-center border">{digit}</div>
      ))}
    </div>
  );
}
