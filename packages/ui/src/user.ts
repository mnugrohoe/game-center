"use client";

/**
 * Who is playing and what they chose, apart from their progress. There is no sign-in yet, so everyone is a guest with
 * a code made in this browser; an account can take it over later.
 */
import { useSyncExternalStore } from "react";

export interface User {
  /** "guest" and five characters. Made at random here, so not promised to differ between devices. */
  id: string;
  /** Mark colors with patterns, for those who cannot tell them apart. */
  patterns: boolean;
}

const KEY = "game-center:user";
/** Without the ones that look alike: 0 o 1 l i. */
const LETTERS = "23456789abcdefghjkmnpqrstuvwxyz";

export const newGuest = (random: () => number = Math.random): string =>
  "guest" + Array.from({ length: 5 }, () => LETTERS[Math.floor(random() * LETTERS.length)]).join("");

/** The stored user, with anything missing or unreadable made anew. */
export function readUser(raw: string | null, random?: () => number): User {
  let stored: Partial<User> = {};
  try {
    stored = JSON.parse(raw ?? "{}") ?? {};
  } catch {
    // unreadable: a new guest
  }
  const id = typeof stored.id === "string" && /^guest[a-z0-9]{5}$/.test(stored.id) ? stored.id : newGuest(random);
  return { id, patterns: stored.patterns === true };
}

const listeners = new Set<() => void>();
let user: User | null = null;

function write(next: User) {
  user = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage blocked: the choice lasts until the page is closed
  }
}

function read(): User {
  if (!user) {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(KEY);
    } catch {
      // as above
    }
    write(readUser(raw));
  }
  return user!;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Null on the server and before the first read. */
export const useUser = (): User | null => useSyncExternalStore(subscribe, read, () => null);

export function setPatterns(patterns: boolean) {
  write({ ...read(), patterns });
  listeners.forEach((listener) => listener());
}
