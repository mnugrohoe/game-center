import { place } from "../kit.js";
import { block, cross, crown, icon, onBoard, tray } from "../parts.js";

export const settings = {
  floor: "#211d42", rim: "#3a2c63", mark: "#3a2c63",
  icon: { body: "#ffc54a", jewel: "#f0616d", tip: "#f4effc", cushion: "#c23b6e" },
  king: { body: "#3a2c63", jewel: "#ffc54a", tip: "#ffc54a", cushion: "#65539f" },
  // Neighbours in the list differ in lightness as well as in hue.
  regions: [
    "#f7a8c4", "#5fa8a0", "#ffd66b", "#7f8cf0", "#8fe0c2", "#d9707f", "#9ccbff",
    "#c98a5a", "#c9a7ff", "#6f9e4f", "#ffa78a", "#8a7f9e", "#e9e2f5",
  ],
};
const s = settings;

export const pieces = {
  icon: icon(() => crown(s.icon)),
  tray: tray(s),
  king: onBoard(() => {
    const result = crown(s.king);
    result.scale.set(0.31, 0.31, 0.12);
    return place(result, 0, -0.2, 0.16);
  }),
  mark: onBoard(() => place(cross(0.13, 0.05, s.mark), 0, 0, 0.05)),
  ...Object.fromEntries(s.regions.map((color, i) => [`region-${i + 1}`, block(color, { height: 0.12, corner: 0.05 })])),
};
