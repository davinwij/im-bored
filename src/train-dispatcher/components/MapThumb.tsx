import Image, { type StaticImageData } from "next/image";
import coastal from "../assets/map-coastal-city.webp";
import industrial from "../assets/map-industrial-city.webp";
import megacity from "../assets/map-megacity.webp";
import metropolis from "../assets/map-metropolis.webp";
import smallTown from "../assets/map-small-town.webp";
import type { MapDef } from "../types";

const ART: Record<MapDef["id"], StaticImageData> = {
  "small-town": smallTown,
  "coastal-city": coastal,
  "industrial-city": industrial,
  metropolis,
  megacity,
};

/** A map's cover art, for the menu. Imported statically so the service worker caches it. */
export function MapThumb({ map }: { map: MapDef }) {
  return <Image className="td-thumb" src={ART[map.id]} alt="" unoptimized />;
}
