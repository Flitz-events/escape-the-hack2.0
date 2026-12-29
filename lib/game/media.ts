export const mediaSlots = [
  { id: "mara-intro", role: "Mara", kind: "video", path: "/mara-intro.mp4", note: "Bestaande intro." },
  { id: "kade-voice", role: "KADE", kind: "stem", path: "/audio/eth-film/m1.mp3", note: "Zes opgenomen missie-introducties, inclusief de bijgewerkte missie 2. Overige scènes gebruiken de apparaatstem." },
  { id: "nora-voice", role: "NORA", kind: "stem", path: "/audio/eth-film/d1.mp3", note: "Vijf opgenomen terugkoppelingen; apparaatstem voor overige scènes." },
  { id: "bed-origin", role: "Proloog en briefing", kind: "muziek", path: "/audio/eth-film/origin-bed.mp3", note: "Originele filmische achtergrondmuziek vóór het kantoor; zachter tijdens gesproken tekst." },
  { id: "bed-office", role: "Werkvloer", kind: "muziek", path: "/audio/eth-film/office.mp3", note: "Zachte achtergrond tijdens het kantoor." },
  { id: "bed-crisis", role: "Crisis", kind: "muziek", path: "/audio/eth-film/crisis.mp3", note: "Spanning tijdens de missies." },
  { id: "bed-finale", role: "Finale", kind: "muziek", path: "/audio/eth-film/finale.mp3", note: "Eindscène." },
] as const;

export type MediaSlot = (typeof mediaSlots)[number];

// Existing optional replacement slots are distinct from the newly bundled
// recordings. Keep this accessor for callers that inspect custom overrides.
export function mediaFile(id: string) {
  return id === "mara-intro" ? "/mara-intro.mp4" : null;
}

// Bundled defaults are playable even when no custom replacement is set.
export function effectiveMediaFile(id: string) {
  return mediaFile(id) ?? mediaSlots.find((item) => item.id === id)?.path ?? null;
}

const sceneVoices: Record<string, string> = Object.fromEntries(
  ["m1", "m2", "m3", "m4", "m5", "m6", "d1", "d2", "d3", "d4", "d5", "soundcheck"].map((id) => [id, `/audio/eth-film/${id}.mp3`]),
);

// Shared inventory for the instructor's read-only availability check.
export const cinematicMedia = {
  opening: { path: "/cinematic/origin.mp4", poster: "/cinematic/campus.webp", seconds: 30, label: "Filmische openingsmontage" },
  ending: { path: "/cinematic/restored.mp4", poster: "/cinematic/restored.webp", seconds: 8, label: "Nexora na het herstel" },
} as const;

// Presentation footage is illustrative, never additional game evidence.
export const cinematicStills = ["/cinematic/campus.webp","/cinematic/racks.webp","/cinematic/response.webp","/cinematic/restored.webp"] as const;

export const releaseMedia = [
  ...Object.values(cinematicMedia).map(asset=>({label:asset.label,path:asset.path,type:"video/"})),
  { label: "Mara — introductie", path: effectiveMediaFile("mara-intro")!, type: "video/" },
  ...Object.entries(sceneVoices).map(([id, path]) => ({
    label: id === "soundcheck" ? "NORA — stemtest" : id.startsWith("m") ? `KADE — missie ${id.slice(1)}` : `NORA — terugkoppeling ${id.slice(1)}`,
    path, type: "audio/",
  })),
  ...mediaSlots.filter((slot) => slot.kind === "muziek").map((slot) => ({
    label: slot.role + " — muziek", path: slot.path, type: "audio/",
  })),
];

export function sceneVoice(id: string) {
  return sceneVoices[id] ?? null;
}

export function musicLevel(percent: number, ducked: boolean) {
  const base = Math.min(1, Math.max(0, percent / 100));
  // The soundtrack is an ambience bed, never a competing foreground source.
  return base * (ducked ? 0.06 : 0.35);
}

export function mixVolumeSetting(value: string | null, fallback: number) {
  if (value === null || value.trim() === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(100, Math.max(0, Math.round(parsed))) : fallback;
}
