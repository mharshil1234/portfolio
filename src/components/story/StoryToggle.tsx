"use client";

import { useLenis } from "lenis/react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { CAMERA_EASE } from "@/lib/camera";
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

/**
 * A cut between the two layouts, shot like the rest of the story: the screen irises shut on the seal,
 * `swap` runs behind the black, then it irises open on the other layout.
 */
function irisCut(swap: () => void) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return swap();
    // a ring of black (a huge shadow round a see-through circle) that closes in on the middle of the screen
    const iris = document.createElement("div");
    iris.setAttribute("aria-hidden", "true");
    iris.style.cssText = "position:fixed;inset:0;z-index:200;pointer-events:none;overflow:hidden";
    iris.innerHTML =
        '<div style="position:absolute;left:50%;top:50%;width:160vmax;height:160vmax;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 0 200vmax #050505"></div>' +
        '<span style="position:absolute;left:50%;top:50%;margin:-36px 0 0 -36px;display:flex;width:72px;height:72px;align-items:center;justify-content:center;border-radius:8px;background:#c4161c;color:#f3ebdd;font-weight:900;font-size:22px;opacity:0;filter:url(#ink-rough)">HM</span>';
    document.body.appendChild(iris);
    const [ring, seal] = Array.from(iris.children) as HTMLElement[];
    gsap.timeline({ onComplete: () => iris.remove() })
        .to(ring, { width: 0, height: 0, duration: 0.5, ease: CAMERA_EASE })
        .fromTo(seal, { scale: 2.4, opacity: 0, rotate: -30 }, { scale: 1, opacity: 1, rotate: -8, duration: 0.22, ease: "power4.in" })
        .add(swap)
        .to(seal, { opacity: 0, duration: 0.15 }, "+=0.25")
        .to(ring, { width: "160vmax", height: "160vmax", duration: 0.6, ease: CAMERA_EASE });
}

/** Switches between story mode and the plain portfolio, keeping the current section on screen. */
export function useToggleStory() {
    const lenis = useLenis();
    const story = useStoryMode();

    return () => irisCut(() => {
        const anchor = currentSection();
        const atTop = window.scrollY < 40;
        setStoryMode(!story);
        // Layout changes (the story's scenes appear or vanish): re-measure every trigger, then jump back
        requestAnimationFrame(() => {
            ScrollTrigger.refresh();
            // The scenes just switched on were added last, so the sections below them were measured without the scroll
            // their pins take up: put every trigger in page order, and measure again
            ScrollTrigger.sort();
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
    });
}

export function StoryToggle({ className = "" }: { className?: string }) {
    const story = useStoryMode();
    const toggle = useToggleStory();

    return (
        <button
            onClick={toggle}
            aria-pressed={!story}
            className={className}
            title={story ? "Show the plain portfolio, no story" : "Turn the story back on"}
        >
            {story ? "Skip the story" : "Play the story"}
        </button>
    );
}
