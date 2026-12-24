/** The icons a difficulty tier can name. Tiers are plain data, so they hold the name and not the component. */
import {
  ArrowRight, Award, BrickWall, Building2, Castle, Circle, CircleDot, CloudFog, CloudLightning, Compass, Copy, Crown, Droplets, Eclipse, Fence, Flag, Flame, Flower2, Footprints, Gem, Globe, Hand, House, Layers, LayoutGrid, Link, Map, Medal, Moon, Mountain, MountainSnow, Orbit, Route, Settings, Shield, Shuffle, Signpost, Spade, Sparkle, Sparkles, Square, SquareDashed, Star, Sunset, Sword, Swords, Telescope, Tent, TreePine, Trophy, Waves, Wheat,
  type LucideIcon,
} from "lucide-react";

export const TIER_ICONS: Record<string, LucideIcon> = {
  ArrowRight, Award, BrickWall, Building2, Castle, Circle, CircleDot, CloudFog, CloudLightning, Compass, Copy, Crown, Droplets, Eclipse, Fence, Flag, Flame, Flower2, Footprints, Gem, Globe, Hand, House, Layers, LayoutGrid, Link, Map, Medal, Moon, Mountain, MountainSnow, Orbit, Route, Settings, Shield, Shuffle, Signpost, Spade, Sparkle, Sparkles, Square, SquareDashed, Star, Sunset, Sword, Swords, Telescope, Tent, TreePine, Trophy, Waves, Wheat,
};

export default function TierIcon({ name, size = 16 }: { name: string; size?: number }) {
  const Icon = TIER_ICONS[name];
  return Icon ? <Icon size={size} aria-hidden /> : null;
}
