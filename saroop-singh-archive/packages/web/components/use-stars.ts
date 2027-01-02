"use client";

import { useCallback, useSyncExternalStore } from "react";

const KEY = "saroop-starred";
const listeners = new Set<() => void>();
const none: string[] = [];
let known: { text: string; ids: string[] } = { text: "", ids: none };

/** The pictures starred on this device. Nothing is sent anywhere. */
function read(): string[] {
  let text = "";
  try {
    text = window.localStorage.getItem(KEY) || "";
  } catch {
    return known.ids;
  }
  if (text !== known.text) known = { text, ids: text ? text.split(" ") : none };
  return known.ids;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useStars() {
  const starred = useSyncExternalStore(subscribe, read, () => none);
  const toggle = useCallback((id: string) => {
    const now = read();
    const ids = now.includes(id) ? now.filter(item => item !== id) : [...now, id];
    known = { text: ids.join(" "), ids };
    try {
      if (ids.length) window.localStorage.setItem(KEY, known.text);
      else window.localStorage.removeItem(KEY);
    } catch {
      // A private window keeps no stars. They last until the page is closed.
    }
    listeners.forEach(listener => listener());
  }, []);
  return { starred, toggle };
}
