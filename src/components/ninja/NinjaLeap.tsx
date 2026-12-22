"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { CAMERA_MEDIA } from "@/lib/camera";
import { useStoryMode } from "@/lib/story";
import { drawNinja, ninjaAtRest, PALE, type NinjaLook, type NinjaState } from "@/components/story/ninja3d";
import { beginFrame } from "@/components/story/stage";
import { heroView } from "./HeroNinja";
import { finalFrame, stance } from "./ninjaScene";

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
    return { cloth: pair(PALE.cloth), wrap: pair(PALE.wrap), dark: pair(PALE.dark), red: pair(PALE.red), line: mix(PALE.line), skin: mix(PALE.skin) };
};

/**
 * Story mode: the hero's ninja carries the reader into Chapter I. As the page scrolls it pulls its sword out of
 * the ground, leaps, somersaults toward us and flies ahead through the chapter's gate; on the other side it drops
 * onto the cliff in About and sits, where the low sun turns it into the silhouette the closing shot pushes in on.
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
                const seat = about?.querySelector(".origin-seat");
                const sitter = about?.querySelector<SVGGElement>(".origin-ninja");
                // About's closing shot pins the section inside this wrapper, which keeps scrolling
                const wrap = about?.closest(".about-wrap");
                if (!hero || !about || !seat || !sitter || !wrap) return;
                let blank = true;

                const tick = (time: number) => {
                    const [W, H] = [window.innerWidth, window.innerHeight];
                    const s = window.scrollY / H; // screens scrolled
                    const e = -(wrap.getBoundingClientRect().top + about.offsetHeight - H) / H; // the same, from where About's closing shot begins
                    heroView.away = s > 0.001;
                    const swap = clamp(0, 1, (e - 0.3) / 0.08);
                    sitter.style.opacity = String(swap);

                    const flying = s > 0.001 && s < 1.56;
                    const landing = e > -0.84 && swap < 1;
                    if (!flying && !landing) {
                        if (!blank) beginFrame(canvas);
                        blank = true;
                        return;
                    }
                    blank = false;
                    const { ctx } = beginFrame(canvas);

                    if (!landing) {
                        const from = finalFrame(true);
                        const spot = stance(from, hero.clientWidth, hero.clientHeight);
                        // on the ground it moves with the page
                        const x0 = spot.x;
                        const y0 = spot.y + hero.clientHeight / 2 - H / 2 - Math.min(s, 0.16) * H;
                        const n: NinjaState = {
                            ...from.ninja,
                            x: along(s, [[0.16, x0], [0.42, W * 0.2, "sine.out"], [0.8, -W * 0.16, "sine.inOut"], [1.12, W * 0.12, "sine.inOut"], [1.5, 0, "sine.inOut"]]),
                            y: along(s, [[0.16, y0], [0.42, -H * 0.16, "power2.out"], [0.8, H * 0.24, "sine.inOut"], [1.5, H * 0.2, "sine.out"]]),
                            size: along(s, [[0.16, spot.size], [0.42, H * 0.3, "sine.out"], [0.72, H * 0.5, "sine.inOut"], [1.5, H * 0.03, "power2.out"]]),
                            yaw: along(s, [[0.14, from.ninja.yaw], [0.7, -180, "sine.inOut"]]),
                            tilt: along(s, [[0.16, from.cam.el], [0.5, 0]]),
                            ground: along(s, [[0.16, 1], [0.28, 0, "sine.out"]]),
                            kneel: along(s, [[0.13, 1], [0.24, 0, "power2.out"]]),
                            leap: along(s, [[0.15, 0], [0.26, 1, "power2.out"], [0.55, 1], [0.76, 0]]),
                            fly: along(s, [[0.52, 0], [0.78, 1, "sine.inOut"]]),
                            pitch: along(s, [[0.52, 0], [0.78, 64, "sine.inOut"]]),
                            flip: along(s, [[0.24, 0], [0.62, 360, "sine.inOut"]]),
                            bank: along(s, [[0.6, 0], [0.82, -26, "sine.inOut"], [1.12, 24, "sine.inOut"], [1.45, 0, "sine.inOut"]]),
                            spin: along(s, [[1.1, 0], [1.46, 360, "power1.inOut"]]),
                            wind: along(s, [[0.14, 0], [0.4, 0.5], [0.78, 1]]),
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
                        ctx.globalAlpha = along(s, [[1.48, 1], [1.56, 0]]);
                        drawNinja(ctx, n, time);
                        return;
                    }

                    // the seat, followed live: it rises with the page, and the closing shot zooms it
                    const r = seat.getBoundingClientRect();
                    const at = { x: r.left + r.width / 2 - W / 2, y: r.top - H / 2, size: r.width * 0.98 };
                    const t = clamp(0, 1, (e + 0.84) / 0.64); // the drop
                    const fall = t ** 1.6;
                    const n: NinjaState = {
                        ...ninjaAtRest(),
                        x: interpolate(-W * 0.06, at.x, gsap.parseEase("sine.out")(t)),
                        y: interpolate(-H * 0.98, at.y, fall),
                        size: interpolate(H * 0.42, at.size, gsap.parseEase("sine.out")(t)),
                        yaw: along(e, [[-0.5, 70], [-0.06, -14, "sine.inOut"]]),
                        ground: along(e, [[-0.36, 0], [-0.2, 1]]),
                        flip: along(e, [[-0.76, 0], [-0.27, 360, "sine.inOut"]]),
                        leap: along(e, [[-0.32, 1], [-0.21, 0]]),
                        crouch: along(e, [[-0.26, 0], [-0.19, 1, "power2.out"], [-0.12, 0.7]]),
                        sit: along(e, [[-0.15, 0], [-0.03, 1, "sine.inOut"]]),
                        wind: along(e, [[-0.3, 0.6], [-0.1, 0]]),
                    };
                    ctx.globalAlpha = 1 - swap;
                    drawNinja(ctx, n, time, dusk(clamp(0, 1, (e - 0.04) / 0.24)));
                };
                gsap.ticker.add(tick);
                return () => {
                    gsap.ticker.remove(tick);
                    beginFrame(canvas);
                    heroView.away = false;
                    sitter.style.opacity = "";
                };
            });
            return () => mm.revert();
        },
        { dependencies: [story], revertOnUpdate: true },
    );

    // Over the hero's ground but under its text, the chapter's gate and the cliff
    return <canvas ref={ref} className="story-only pointer-events-none fixed inset-0 h-full w-full" aria-hidden />;
}
