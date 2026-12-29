"use client";

import { effectiveMediaFile, musicLevel, sceneVoice, mixVolumeSetting } from "@/lib/game/media";

export type MusicScene = "origin" | "office" | "crisis" | "finale";

const MUSIC_KEY = "eth-vol-music";
const VOICE_KEY = "eth-vol-voice";
const FX_KEY = "eth-vol-fx";

let music: HTMLAudioElement | null = null;
let musicScene: MusicScene | null = null;
let ducked = false;
let fade = 0;
let fading: HTMLAudioElement | null = null;

function preference(key: string) {
  try { return typeof window === "undefined" ? null : localStorage.getItem(key); } catch { return null; }
}

export function readMusicVolume() {
  if (typeof window === "undefined") return 25;
  return mixVolumeSetting(preference(MUSIC_KEY), 25);
}

export function readVoiceVolume() {
  if (typeof window === "undefined") return 100;
  return mixVolumeSetting(preference(VOICE_KEY), 100);
}

export function readFxVolume() {
  if (typeof window === "undefined") return 45;
  return mixVolumeSetting(preference(FX_KEY), 45);
}

export function setMixVolume(kind: "music" | "voice" | "fx", value: number) {
  const next = Math.min(100, Math.max(0, Math.round(value)));
  const key = kind === "music" ? MUSIC_KEY : kind === "voice" ? VOICE_KEY : FX_KEY;
  try { localStorage.setItem(key, String(next)); } catch { /* optional preference */ }
  window.dispatchEvent(new Event("eth-mix"));
  if (kind === "music") applyMusicVolume();
  if (kind === "voice" && clip) clip.volume = next / 100;
}

function applyMusicVolume() {
  if (!music) return;
  music.volume = musicLevel(readMusicVolume(), ducked);
}

export function duckMusic(on: boolean) {
  ducked = on;
  applyMusicVolume();
}

export function stopMusic(immediate = false) {
  fade += 1;
  fading?.pause();
  fading = null;
  const current = music;
  music = null;
  musicScene = null;
  if (!current) return;
  if (immediate) { current.pause(); return; }
  fading = current;
  const token = fade;
  const started = current.volume;
  const steps = 8;
  let step = 0;
  const timer = window.setInterval(() => {
    step += 1;
    if (token !== fade) {
      window.clearInterval(timer);
      current.pause();
      return;
    }
    current.volume = Math.max(0, started * (1 - step / steps));
    if (step >= steps) {
      window.clearInterval(timer);
      current.pause();
      if (fading === current) fading = null;
    }
  }, 40);
}

export function setMusic(scene: MusicScene) {
  if (typeof window === "undefined") return;
  const path = effectiveMediaFile(`bed-${scene}`);
  if (!path) {
    if (music) stopMusic();
    return;
  }
  if (music && musicScene === scene) {
    applyMusicVolume();
    if (music.paused) void music.play().catch(() => undefined);
    return;
  }
  stopMusic();
  const next = new Audio(path);
  next.loop = true;
  next.volume = musicLevel(readMusicVolume(), ducked);
  music = next;
  musicScene = scene;
  void next.play().catch(() => undefined);
}

let clip: HTMLAudioElement | null = null;

export function stopSceneVoice() {
  clip?.pause();
  clip = null;
  duckMusic(false);
}

export function playSceneRecording(sceneId: string, onError: () => void, onStarted?: () => void, onEnded?: () => void) {
  const path = sceneVoice(sceneId);
  if (!path || typeof window === "undefined") return false;
  stopSceneVoice();
  duckMusic(true);
  const next = new Audio(path);
  clip = next;
  next.volume = readVoiceVolume() / 100;
  const finish = (failed: boolean) => {
    if (clip !== next) return;
    clip = null;
    next.pause();
    duckMusic(false);
    if (failed) onError();
    else onEnded?.();
  };
  next.addEventListener("ended", () => finish(false), { once: true });
  next.addEventListener("error", () => finish(true), { once: true });
  void next.play().then(() => { if (clip === next) onStarted?.(); }).catch(() => finish(true));
  return true;
}
