"use client";

import { gsap, ScrollTrigger } from "@/lib/gsap";

/**
 * One camera language for the whole story: every push-in, pull-back and hold uses the same ease and the
 * same pacing, so the chapters feel shot by one hand. The Contact finale uses these too.
 */
export const CAMERA_EASE = "power2.inOut";
/** Scroll spent on a chapter's closing push-in (as a share of the screen height, ScrollTrigger `+=` units). */
export const CAMERA_PUSH = "+=120%";
/** Share of a push-in spent fading the chapter's content out before the camera really moves. */
export const CAMERA_FADE = 0.3;
/** Only on wide screens (the story scenes are hidden below md) and when motion is welcome. */
export const CAMERA_MEDIA = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";

export function centreOf(el: Element) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/**
 * Where a section begins on the page. One that is pinned is held on screen, then left at the end of its hold, so once
 * the reader is into it or past it its own box is further down than its start: the wrapper the pin gives it stays put.
 */
export function placeOf(section: HTMLElement) {
    return section.closest<HTMLElement>(".pin-spacer") ?? section;
}

/**
 * A chapter's closing shot: when `section` bottoms out it holds (pinned) while `content` fades away and
 * `target` is panned and zoomed so the `focus` point lands at (`atX`, `atY`) of the screen.
 *
 * The zoom is centred on the focus point (re-measured each frame, so anything else moving it, such as
 * parallax, is followed), which leaves only a translate to solve for. `onProgress` gets the eased progress,
 * for extra beats in step with the camera. Call inside a gsap.matchMedia() handler; returns a cleanup.
 */
export function pushIn({
    section,
    target,
    focus,
    content,
    zoom,
    atX = 0.5,
    atY = 0.5,
    end = CAMERA_PUSH,
    onProgress,
}: {
    section: HTMLElement;
    target: HTMLElement | SVGElement;
    focus: Element;
    content?: HTMLElement | null;
    zoom: number;
    atX?: number;
    atY?: number;
    end?: string;
    onProgress?: (eased: number, raw: number) => void;
}) {
    const ease = gsap.parseEase(CAMERA_EASE);
    const cam = { x: 0, y: 0 };
    // Transform about the focus point, in the target's own (untransformed) box, so the zoom never moves it
    const origin = () => {
        const t = target.getBoundingClientRect();
        const f = centreOf(focus);
        return { x: f.x - t.left, y: f.y - t.top };
    };
    let fixedOrigin: { x: number; y: number } | null = null;

    const apply = (p: number) => {
        const e = ease(p);
        if (!fixedOrigin) {
            gsap.set(target, { clearProps: "transform" });
            fixedOrigin = origin();
        }
        const f = centreOf(focus);
        // where the focus would be without the camera (the zoom is centred on it, so only the pan moves it)
        const bare = { x: f.x - cam.x, y: f.y - cam.y };
        cam.x = (window.innerWidth * atX - bare.x) * e;
        cam.y = (window.innerHeight * atY - bare.y) * e;
        gsap.set(target, {
            x: cam.x,
            y: cam.y,
            scale: 1 + (zoom - 1) * e,
            transformOrigin: `${fixedOrigin.x}px ${fixedOrigin.y}px`,
        });
        if (content) gsap.set(content, { autoAlpha: 1 - gsap.utils.clamp(0, 1, p / CAMERA_FADE) });
        onProgress?.(e, p);
    };

    const st = ScrollTrigger.create({
        trigger: section,
        start: "bottom bottom",
        end,
        pin: true,
        onUpdate: (self) => apply(self.progress),
        onRefreshInit: () => {
            // measure the focus point afresh after a resize
            fixedOrigin = null;
            cam.x = cam.y = 0;
        },
        onRefresh: (self) => apply(self.progress),
    });

    return () => {
        st.kill();
        gsap.set(target, { clearProps: "transform" });
        if (content) gsap.set(content, { clearProps: "opacity,visibility" });
    };
}
