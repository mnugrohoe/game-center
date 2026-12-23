import type { GameMetadata } from "@game-center/ui/types";
import pkg from "../package.json";
import MamboLogo from "./components/MamboLogo";

export const meta: GameMetadata = {
  id: "mambo",
  name: "Mambo",
  description:
    "Isi papan grid genap dengan komponen Matahari (Sun) dan Bulan (Moon). Jaga keseimbangan jumlah komponen di setiap baris dan kolom, hindari deretan beruntun, serta patuhi batasan hubungan antar sel.",
  version: pkg.version,
  tags: [
    "puzzle",
    "logic",
    "grid-based",
    "binary-puzzle",
    "constraint-satisfaction",
  ],
  icon: MamboLogo,
  rules: [
    "Setiap baris dan kolom harus memiliki jumlah Matahari (Sun) dan Bulan (Moon) yang sama rata (tepat setengah dari ukuran grid).",
    "Tidak boleh ada lebih dari dua komponen yang sama berderet secara berurutan (maksimal 2 in a row), baik secara horizontal maupun vertikal.",
    "Patuhi tanda pembatas (constraint) antar kotak: gunakan simbol Hubungan untuk memastikan dua kotak yang bertetangga bernilai sama (=) atau berlawanan (x).",
  ],
};
