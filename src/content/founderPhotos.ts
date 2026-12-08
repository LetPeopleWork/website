import BenjiImage from "@/assets/Benji.png";
import PeterImage from "@/assets/Peter.png";
import foundersData from "@/content/founders.json";

// The founders' photos, by the name used on a page. The file name and the alt
// text come from founders.json, the same record the home page uses.
const FILES: Record<string, string> = { "Peter.png": PeterImage, "Benji.png": BenjiImage };

export interface FounderPhoto {
  src: string;
  alt: string;
}

export const founderPhoto = (name: string): FounderPhoto | undefined => {
  const founder = foundersData.find((entry) => entry.name === name);
  const src = founder ? FILES[founder.photo] : undefined;
  return founder && src ? { src, alt: founder.alt } : undefined;
};
