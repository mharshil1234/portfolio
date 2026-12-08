"use client";

import { useSyncExternalStore } from "react";
import { STORY_KEY, STORY_OFF_CLASS as OFF_CLASS } from "./boot";

/**
 * Story mode on/off is stored as a class on <html> (`story-off` when the visitor skipped the story),
 * set before first paint by a boot script so the page never flashes the wrong layout.
 * CSS hides `.story-only` / `.classic-only` elements; components can also read it with `useStoryMode`.
 */
const EVENT = "story:change";

export function isStoryOn() {
    return !document.documentElement.classList.contains(OFF_CLASS);
}

export function setStoryMode(on: boolean) {
    try {
        localStorage.setItem(STORY_KEY, on ? "on" : "off");
    } catch {
        // storage blocked: choice lasts for this page view only
    }
    document.documentElement.classList.toggle(OFF_CLASS, !on);
    window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
    window.addEventListener(EVENT, cb);
    return () => window.removeEventListener(EVENT, cb);
}

/** True while story mode is on. The server (and first hydration pass) assume on; CSS covers the gap. */
export function useStoryMode() {
    return useSyncExternalStore(subscribe, isStoryOn, () => true);
}
