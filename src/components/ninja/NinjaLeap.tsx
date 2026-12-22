"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { CAMERA_MEDIA } from "@/lib/camera";
import { useStoryMode } from "@/lib/story";
import { drawNinja, ninjaAtRest, PALE, type NinjaLook, type NinjaState } from "@/components/story/ninja3d";
import { beginFrame } from "@/components/story/stage";
import { heroView } from "./HeroNinja";
import { finalFrame, stance } from "./ninjaScene";
import { sparring, THROWER } from "./sparring";

const { clamp, interpolate } = gsap.utils;

/** A value over the scroll: [at, value, ease into it] stops, held before the first and after the last. */
type Stop = [number, number, string?];
const along = (at: number, stops: Stop[]) => {
    const i = stops.findIndex(([t]) => at < t);
    if (i === 0) return stops[0][1];
    if (i < 0) return stops[stops.length - 1][1];
    const [[t0, a], [t1, b, ease = "none"]] = [stops[i - 1], stops[i]];
    return a + (b - a) * gsap.parseEase(ease)((at - t0) / (t1 - t0));
};

/** The ninja's colours, going dark against the low sun (0 to 1) until they match the cliff's silhouette. */
const DARK = "#07070c";
const dusk = (k: number): NinjaLook => {
    const mix = (c: string) => interpolate(c, DARK, k);
    const pair = ([a, b]: readonly [string, string]) => [mix(a), mix(b)] as const;
    return { cloth: pair(PALE.cloth), wrap: pair(PALE.wrap), dark: pair(PALE.dark), red: pair(PALE.red), gold: pair(PALE.gold), line: mix(PALE.line), skin: mix(PALE.skin) };
};

/**
 * A leap and a flight away from us through the next chapter's gate, by `u`: takes off at 0.16, somersaults at 0.42,
 * swoops in close at 0.8 and is a speck in the gateway at 1.5. `side` -1 mirrors the path.
 */
const flight = (u: number, from: { x: number; y: number; size: number; yaw: number; tilt: number }, W: number, H: number, side: 1 | -1): NinjaState => ({
    ...ninjaAtRest(),
    x: along(u, [[0.16, from.x], [0.42, side * W * 0.2, "sine.out"], [0.8, -side * W * 0.16, "sine.inOut"], [1.12, side * W * 0.12, "sine.inOut"], [1.5, 0, "sine.inOut"]]),
    y: along(u, [[0.16, from.y], [0.42, -H * 0.16, "power2.out"], [0.8, H * 0.24, "sine.inOut"], [1.5, H * 0.2, "sine.out"]]),
    size: along(u, [[0.16, from.size], [0.42, H * 0.3, "sine.out"], [0.72, H * 0.5, "sine.inOut"], [1.5, H * 0.03, "power2.out"]]),
    yaw: along(u, [[0.14, from.yaw], [0.7, -side * 180, "sine.inOut"]]),
    tilt: along(u, [[0.16, from.tilt], [0.5, 0]]),
    ground: along(u, [[0.16, 1], [0.28, 0, "sine.out"]]),
    leap: along(u, [[0.15, 0], [0.26, 1, "power2.out"], [0.55, 1], [0.76, 0]]),
    fly: along(u, [[0.52, 0], [0.78, 1, "sine.inOut"]]),
    pitch: along(u, [[0.52, 0], [0.78, 64, "sine.inOut"]]),
    flip: along(u, [[0.24, 0], [0.62, 360, "sine.inOut"]]),
    bank: along(u, [[0.6, 0], [0.82, -side * 26, "sine.inOut"], [1.12, side * 24, "sine.inOut"], [1.45, 0, "sine.inOut"]]),
    spin: along(u, [[1.1, 0], [1.46, side * 360, "power1.inOut"]]),
    wind: along(u, [[0.14, 0], [0.4, 0.5], [0.78, 1]]),
});
const fade = (u: number) => along(u, [[1.48, 1], [1.56, 0]]);

/**
 * Story mode: the hero's ninja carries the reader through the first two chapters. As the page scrolls it pulls its
 * sword out of the ground, leaps, somersaults toward us and flies ahead through Chapter I's gate; on the other side
 * it drops toward the cliff in About, darkening against the low sun, and settles there as the silhouette the closing
 * shot pushes in on. It opens its eyes, springs off the cliff and through Chapter II's gate, and comes down beside
 * the board in Skills as the left of the two ninjas training there (or, with no room for them, on top of the board).
 *
 * Everything is worked out from the scroll position each frame, so it plays the same in both directions.
 */
export function NinjaLeap() {
    const ref = useRef<HTMLCanvasElement>(null);
    const story = useStoryMode();

    useGSAP(
        () => {
            if (!story) return;
            const mm = gsap.matchMedia();
            mm.add(CAMERA_MEDIA, () => {
                const canvas = ref.current!;
                const hero = document.getElementById("hero");
                const about = document.getElementById("about");
                const skills = document.getElementById("skills");
                const seat = about?.querySelector(".origin-seat");
                const sitter = about?.querySelector<SVGGElement>(".origin-ninja");
                // About's closing shot pins the section inside this wrapper, which keeps scrolling
                const wrap = about?.closest(".about-wrap");
                const thrower = skills?.querySelector<HTMLElement>(".ninja-left");
                const board = skills?.querySelector(".board");
                if (!hero || !about || !seat || !sitter || !wrap || !thrower || !board) return;
                // this ninja plays the whole scene, so the cliff's flat one stays out of it
                sitter.style.display = "none";
                let blank = true;

                /** Out of the ground at the hero, and off. */
                const leaveHero = (s: number, W: number, H: number): NinjaState => {
                    const from = finalFrame(true);
                    const spot = stance(from, hero.clientWidth, hero.clientHeight);
                    // (on the ground it moves with the page)
                    const y = spot.y + hero.clientHeight / 2 - H / 2 - Math.min(s, 0.16) * H;
                    return {
                        ...flight(s, { ...spot, y, yaw: from.ninja.yaw, tilt: from.cam.el }, W, H, 1),
                        kneel: along(s, [[0.13, 1], [0.24, 0, "power2.out"]]),
                        // out of the ground, then up over the head; sheathed on its back mid-somersault
                        sword:
                            s < 0.44
                                ? {
                                      ...from.ninja.sword,
                                      gripY: along(s, [[0, 0.44], [0.13, 0.62, "power2.in"], [0.26, 0.95, "power2.out"]]),
                                      gripZ: along(s, [[0.13, from.ninja.sword.gripZ], [0.26, 0.2, "power2.out"]]),
                                      angle: along(s, [[0.13, -90], [0.32, 120, "power2.inOut"]]),
                                      heat: along(s, [[0.1, 1], [0.44, 0]]),
                                  }
                                : undefined,
                    };
                };

                /**
                 * Down onto the cliff: one long glide, measured from the seat so it touches down softly however the
                 * cliff moves, folding into the sitting pose and going dark on the way.
                 */
                const sitDown = (e: number, at: { x: number; y: number; size: number }, W: number, H: number): NinjaState => {
                    const left = 1 - gsap.parseEase("sine.out")(clamp(0, 1, (e + 0.84) / 0.78));
                    return {
                        ...ninjaAtRest(),
                        x: at.x - (at.x + W * 0.06) * left,
                        y: at.y - H * 2.05 * left,
                        size: at.size + (H * 0.42 - at.size) * left,
                        yaw: along(e, [[-0.7, 70], [-0.1, -14, "sine.inOut"]]),
                        ground: along(e, [[-0.55, 0], [-0.12, 1, "sine.inOut"]]),
                        flip: along(e, [[-0.84, 0], [-0.34, 360, "sine.inOut"]]),
                        leap: along(e, [[-0.5, 1], [-0.16, 0, "sine.inOut"]]),
                        sit: along(e, [[-0.42, 0], [-0.07, 1, "sine.inOut"], [1.13, 1], [1.26, 0, "sine.inOut"]]),
                        crouch: along(e, [[1.13, 0], [1.26, 1, "sine.inOut"]]), // gathering itself for the next leap
                        eyes: along(e, [[0.92, 0], [1.02, 1]]), // as the closing shot (1.2 screens long) ends
                        wind: along(e, [[-0.5, 0.6], [-0.05, 0, "sine.inOut"]]),
                    };
                };

                /** Off the cliff, on the beats of Chapter II's gate, back in the light. */
                const cliffLeap = (e: number) => along(e, [[1.26, 0.16], [1.5, 0.42], [1.82, 0.8], [2.05, 1.12], [2.29, 1.5], [2.33, 1.56]]);
                const leaveCliff = (e: number, at: { x: number; y: number; size: number }, W: number, H: number): NinjaState => {
                    const u = cliffLeap(e);
                    // (the seat keeps rising with the page; the leap starts from where it was)
                    return {
                        ...flight(u, { ...at, y: at.y + (e - 1.26) * H, yaw: -14, tilt: 0 }, W, H, -1),
                        crouch: along(u, [[0.16, 1], [0.28, 0, "power2.out"]]),
                        eyes: along(u, [[0.16, 1], [0.4, 0]]),
                    };
                };

                /** Down into the dojo; `p` runs from 0 (above the screen) to 1 (landed). */
                const joinTraining = (p: number, at: { x: number; y: number; size: number }, perch: boolean, W: number, H: number): NinjaState => {
                    const left = 1 - gsap.parseEase("sine.out")(p);
                    return {
                        ...ninjaAtRest(),
                        x: at.x + W * (perch ? 0.04 : -0.045) * left, // clear of the board all the way down
                        y: at.y - H * (perch ? 1.55 : 2.03) * left,
                        size: at.size + (H * 0.42 - at.size) * left,
                        yaw: along(p, [[0.1, perch ? -120 : 125], [0.8, perch ? -58 : THROWER.yaw, "sine.inOut"]]),
                        ground: along(p, [[0.4, 0], [0.92, 1, "sine.inOut"]]),
                        flip: along(p, [[0, 0], [0.66, 360, "sine.inOut"]]),
                        leap: along(p, [[0.5, 1], [0.86, 0, "sine.inOut"]]),
                        crouch: along(p, [[0.55, 0], [0.86, 0.75, "sine.inOut"], [1, perch ? 0.9 : 0, "sine.inOut"]]),
                        wind: along(p, [[0.4, 0.6], [0.95, 0, "sine.inOut"]]),
                        // the throwing arm comes down into whatever the training ninja's is doing
                        arm: perch ? undefined : along(p, [[0.55, 150], [1, sparring.arm, "sine.inOut"]]),
                    };
                };

                const tick = (time: number) => {
                    const [W, H] = [window.innerWidth, window.innerHeight];
                    const s = window.scrollY / H; // screens scrolled
                    const e = -(wrap.getBoundingClientRect().top + about.offsetHeight - H) / H; // the same, from where About's closing shot begins
                    heroView.away = s > 0.001;

                    // leaping off the cliff toward us, it is in front of it
                    canvas.style.zIndex = e > 1.26 && e < 2.4 ? "11" : "";

                    let n: NinjaState | undefined;
                    let look = PALE;
                    let alpha = 1;
                    let landed = false;

                    if (e < 2.4) {
                        // the seat, followed live: it rises with the page, and the closing shot zooms it
                        const r = seat.getBoundingClientRect();
                        const at = { x: r.left + r.width / 2 - W / 2, y: r.top - H / 2, size: r.width * 0.98 };
                        if (e > 1.26) {
                            n = leaveCliff(e, at, W, H);
                            alpha = fade(cliffLeap(e));
                            look = dusk(along(e, [[1.26, 0.96], [1.56, 0, "sine.inOut"]]));
                        } else if (e > -0.84) {
                            n = sitDown(e, at, W, H);
                            look = dusk(along(e, [[-0.62, 0], [-0.16, 0.96, "sine.inOut"]]));
                        } else if (s > 0.001) {
                            n = leaveHero(s, W, H);
                            alpha = fade(s);
                        }
                    } else {
                        const perch = !thrower.offsetParent; // no room for the training ninjas beside the board
                        const r = (perch ? board : thrower).getBoundingClientRect();
                        const p = clamp(0, 1, perch ? (1.1 - r.top / H) / 0.6 : (1.66 - r.bottom / H) / 0.68);
                        landed = p === 1;
                        const at = perch
                            ? { x: r.right - 110 - W / 2, y: r.top + 3 - H / 2, size: 84 }
                            : { x: r.left + r.width / 2 - W / 2, y: r.bottom - THROWER.ground - H / 2, size: THROWER.size };
                        // (once beside the board, Skills draws it)
                        if (p > 0 && (perch ? r.top > 0 : !landed)) n = joinTraining(p, at, perch, W, H);
                    }
                    sparring.away = !landed;

                    if (!n || alpha <= 0) {
                        if (!blank) beginFrame(canvas);
                        blank = true;
                        return;
                    }
                    blank = false;
                    const { ctx } = beginFrame(canvas);
                    ctx.globalAlpha = alpha;
                    drawNinja(ctx, n, time, look);
                };
                gsap.ticker.add(tick);
                return () => {
                    gsap.ticker.remove(tick);
                    beginFrame(canvas);
                    canvas.style.zIndex = "";
                    heroView.away = sparring.away = false;
                    sitter.style.display = "";
                };
            });
            return () => mm.revert();
        },
        { dependencies: [story], revertOnUpdate: true },
    );

    // Over the hero's ground but under its text, the chapters' gates, the cliff and the board
    return <canvas ref={ref} className="story-only pointer-events-none fixed inset-0 h-full w-full" aria-hidden />;
}
