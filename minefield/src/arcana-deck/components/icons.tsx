import {
  Anchor, Anvil, AudioWaveform, Asterisk, Bird, BookOpen, Castle, Circle, CircleDashed, CircleDot, Clock, CloudFog, CloudMoon,
  Coins, Compass, Copy, Crown, Dice5, Dices, Eye, Feather, Flag, FlaskConical, Flame, FlameKindling, FlipHorizontal2, Flower2, Footprints,
  Gem, Ghost, Globe, Hammer, Hand, Heart, HeartCrack, Hourglass, Infinity as InfinityIcon, Key, Lamp, Leaf, Library, Map, Moon, Orbit,
  Pentagon, PenTool, PiggyBank, Repeat, Torus, Award, RotateCcw, Scale, Scroll, Shell, Shield, ShoppingBag, Skull, Sparkles, Sprout, Star, Sun,
  Swords, Tally5, Trees, Triangle, VenetianMask, VolumeX, WandSparkles, Waves, Wind, Wine, Zap, type LucideIcon,
} from "lucide-react";
import type { ModifierId, Suit } from "../types/card";

/** Icons named in the data files. */
export const ICONS: Record<string, LucideIcon> = {
  anchor: Anchor, anvil: Anvil, bird: Bird, "book-open": BookOpen, castle: Castle, circle: Circle,
  "circle-dot": CircleDot, clock: Clock, "cloud-fog": CloudFog, coins: Coins, compass: Compass, crown: Crown, "dice-5": Dice5,
  dices: Dices, eye: Eye, feather: Feather, flag: Flag, "flask-conical": FlaskConical, flame: Flame, "flame-kindling": FlameKindling,
  footprints: Footprints, gem: Gem, globe: Globe, hammer: Hammer, hand: Hand, heart: Heart, "heart-crack": HeartCrack,
  hourglass: Hourglass, infinity: InfinityIcon, key: Key, lamp: Lamp, leaf: Leaf, library: Library, map: Map, moon: Moon, orbit: Orbit,
  "pen-tool": PenTool, "piggy-bank": PiggyBank, repeat: Repeat, torus: Torus, award: Award, "rotate-ccw": RotateCcw, scale: Scale, scroll: Scroll,
  shell: Shell, shield: Shield, "shopping-bag": ShoppingBag, skull: Skull, sparkles: Sparkles, sprout: Sprout, star: Star, sun: Sun,
  swords: Swords, "tally-5": Tally5, trees: Trees, "venetian-mask": VenetianMask, "volume-x": VolumeX, "wand-sparkles": WandSparkles,
  waves: Waves, wind: Wind, wine: Wine, zap: Zap,
};

export function Icon({ name, className }: { name: string; className?: string }) {
  const Component = ICONS[name] ?? Sparkles;
  return <Component className={className} aria-hidden="true" />;
}

export const MODIFIER_ICONS: Record<ModifierId, LucideIcon> = {
  double: Copy, echo: Repeat, wild: Sparkles, mirror: FlipHorizontal2, void: CircleDashed, chaos: Dices, ember: Flame, tide: Waves,
  bloom: Flower2, gloom: CloudMoon, anchor: Anchor, lantern: Lamp, thorn: Swords, prism: Triangle, ritual: Pentagon, keystone: Key,
  phantom: Ghost, spark: Zap, resonance: AudioWaveform, omen: Eye, rune: Asterisk,
};

/** The four element glyphs, drawn in a 100 × 100 box. */
const GLYPHS: Record<Suit, string> = {
  flame:
    "M50 4c6 18 26 30 26 56 0 20-12 34-26 34S22 82 22 62c0-14 7-24 14-31 0 11 4 18 10 21-3-16 0-34 4-48Zm0 58c-4 6-10 10-10 18 0 6 4 10 10 10s10-4 10-10c0-8-6-12-10-18Z",
  wave: "M50 6C64 26 80 44 80 64a30 30 0 0 1-60 0C20 44 36 26 50 6Zm-16 60c0 10 7 17 16 18-6-4-9-10-9-18 0-6 2-11 5-16-7 3-12 9-12 16Z",
  nature:
    "M86 10C46 12 18 34 16 68c0 6 1 12 3 18 6-22 22-40 44-50C44 50 32 66 26 88c4 1 8 2 12 2 32-2 48-34 48-80Z",
  shadow: "M60 6a44 44 0 1 0 34 64A36 36 0 0 1 60 6Zm14 24 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z",
};

export function SuitGlyph({ suit, className }: { suit: Suit; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <path d={GLYPHS[suit]} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
