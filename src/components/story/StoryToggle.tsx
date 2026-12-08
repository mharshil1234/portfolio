"use client";

import { useLenis } from "lenis/react";
import { ScrollTrigger } from "@/lib/gsap";
import { navSections } from "@/data/content";
import { setStoryMode, useStoryMode } from "@/lib/story";

/** The section nearest the middle of the screen, so a toggle keeps the reader where they were. */
function currentSection() {
    const ids = ["hero", ...navSections.map((s) => s.id)];
    let best: HTMLElement | null = null;
    for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight / 2) best = el;
    }
    return best;
}

/** Switches between story mode and the plain portfolio, keeping the current section on screen. */
export function useToggleStory() {
    const lenis = useLenis();
    const story = useStoryMode();

    return () => {
        const anchor = currentSection();
        const atTop = window.scrollY < 40;
        setStoryMode(!story);
        // Layout changes (chapter cards appear or vanish): re-measure every trigger, then jump back
        requestAnimationFrame(() => {
            ScrollTrigger.refresh();
            if (atTop || !anchor) return;
            const top = anchor.getBoundingClientRect().top + window.scrollY;
            if (lenis) {
                // Lenis caches the page height; re-measure so the jump isn't clamped to the old layout
                lenis.resize();
                lenis.scrollTo(top, { immediate: true, force: true });
            } else {
                window.scrollTo(0, top);
            }
            ScrollTrigger.update();
        });
    };
}

export function StoryToggle({ className = "", onToggle }: { className?: string; onToggle?: () => void }) {
    const story = useStoryMode();
    const toggle = useToggleStory();

    return (
        <button
            onClick={() => {
                onToggle?.();
                toggle();
            }}
            aria-pressed={!story}
            className={className}
            title={story ? "Show the plain portfolio, no story" : "Turn the story back on"}
        >
            {story ? "Skip the story" : "Play the story"}
        </button>
    );
}
