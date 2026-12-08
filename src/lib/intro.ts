"use client";

import { useSyncExternalStore } from "react";
import { INTRO_DONE_CLASS as DONE_CLASS, INTRO_SEEN_KEY } from "./boot";

/**
 * Intro state is stored as a class on <html>:
 *  - set before first paint by an inline script when the intro was already seen this session
 *    (or the visitor prefers reduced motion),
 *  - set by the intro itself when it finishes or is skipped.
 */
const EVENT = "intro:done";

export function isIntroDone() {
    return document.documentElement.classList.contains(DONE_CLASS);
}

export function markIntroDone() {
    try {
        sessionStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch {
        // storage blocked: intro will simply play again next load
    }
    document.documentElement.classList.add(DONE_CLASS);
    window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
    window.addEventListener(EVENT, cb);
    return () => window.removeEventListener(EVENT, cb);
}

/** True once the landing intro has finished (or was skipped / already seen). */
export function useIntroDone() {
    return useSyncExternalStore(subscribe, isIntroDone, () => false);
}
