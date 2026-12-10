"use client";

import { useSyncExternalStore } from "react";
import { SMALL_SCREEN_QUERY, STORY_KEY, STORY_OFF_CLASS as OFF_CLASS } from "./boot";

/**
 * Story mode on/off is stored as a class on <html> (`story-off` when the story isn't playing),
 * set before first paint by a boot script so the page never flashes the wrong layout.
 * CSS hides `.story-only` / `.classic-only` elements; components can also read it with `useStoryMode`.
 *
 * Big screens: story by default, the visitor can skip it from the navbar (the choice is saved).
 * Small screens: always off, whatever was saved; crossing the breakpoint re-applies the rule.
 */
const EVENT = "story:change";

export function isStoryOn() {
    return !document.documentElement.classList.contains(OFF_CLASS);
}

function savedOn() {
    try {
        return localStorage.getItem(STORY_KEY) !== "off";
    } catch {
        return true;
    }
}

function apply(on: boolean) {
    const off = !on || window.matchMedia(SMALL_SCREEN_QUERY).matches;
    if (document.documentElement.classList.contains(OFF_CLASS) === off) return;
    document.documentElement.classList.toggle(OFF_CLASS, off);
    window.dispatchEvent(new Event(EVENT));
}

export function setStoryMode(on: boolean) {
    try {
        localStorage.setItem(STORY_KEY, on ? "on" : "off");
    } catch {
        // storage blocked: choice lasts for this page view only
    }
    apply(on);
}

// One listener for the whole page: when the screen crosses the breakpoint, re-apply the rule.
let watching = false;
function watchScreen() {
    if (watching) return;
    watching = true;
    window.matchMedia(SMALL_SCREEN_QUERY).addEventListener("change", () => apply(savedOn()));
}

function subscribe(cb: () => void) {
    watchScreen();
    window.addEventListener(EVENT, cb);
    return () => window.removeEventListener(EVENT, cb);
}

/** True while story mode is on. The server (and first hydration pass) assume on; CSS covers the gap. */
export function useStoryMode() {
    return useSyncExternalStore(subscribe, isStoryOn, () => true);
}
