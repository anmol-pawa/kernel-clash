"use client";
/**
 * Sound preferences. Kept apart from the game save: they belong to the device,
 * and wiping or importing progress shouldn't suddenly make a phone noisy.
 */
import { useSyncExternalStore } from "react";

export interface AudioSettings {
  music: boolean;
  sfx: boolean;
}

export const AUDIO_KEY = "kernel-clash-audio-v1";
export const DEFAULT_AUDIO: AudioSettings = { music: true, sfx: true };

export function parseAudio(raw: string | null): AudioSettings {
  try {
    const d = JSON.parse(raw ?? "") as Partial<AudioSettings> | null;
    return { music: d?.music !== false, sfx: d?.sfx !== false };
  } catch {
    return DEFAULT_AUDIO;
  }
}

let cache: AudioSettings | null = null;
const listeners = new Set<() => void>();

export function getAudio(): AudioSettings {
  if (typeof window === "undefined") return DEFAULT_AUDIO;
  if (!cache) {
    try {
      cache = parseAudio(localStorage.getItem(AUDIO_KEY));
    } catch {
      cache = DEFAULT_AUDIO;
    }
  }
  return cache;
}

export function setAudio(patch: Partial<AudioSettings>) {
  cache = { ...getAudio(), ...patch };
  try {
    localStorage.setItem(AUDIO_KEY, JSON.stringify(cache));
  } catch {
    /* storage unavailable: the choice lasts until the page closes */
  }
  listeners.forEach((l) => l());
}

export function onAudioChange(cb: () => void) {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

export const useAudio = (): AudioSettings => useSyncExternalStore(onAudioChange, getAudio, () => DEFAULT_AUDIO);
