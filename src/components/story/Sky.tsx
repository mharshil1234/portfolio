"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useStoryMode } from "@/lib/story";
import { createFlightSky } from "./flightSky";
import { beginFrame, rand } from "./stage";

/** Rounded so the server's HTML and the client's style values match exactly. */
const r2 = (n: number) => Math.round(n * 100) / 100;

const STARS = Array.from({ length: 70 }, (_, i) => ({
    left: `${r2(rand(i) * 100)}%`,
    top: `${r2(rand(i + 100) * 62)}%`,
    size: `${r2(1 + rand(i + 200) * 1.8)}px`,
    delay: `${r2(rand(i + 300) * 4)}s`,
    opacity: [0.35, 0.5, 0.65, 0.8][i % 4],
}));

/**
 * The story's sky, fixed behind the whole page. Scroll position is time of night:
 * dusk with a setting sun at the top of the page, full night with stars by the end, and the moon rising from
 * behind the hills from the end of Chapter III to the epilogue.
 */
export function Sky() {
    const root = useRef<HTMLDivElement>(null);
    const story = useStoryMode();

    useGSAP(
        () => {
            if (!story) return;
            const mm = gsap.matchMedia();
            mm.add("(prefers-reduced-motion: no-preference)", () => {
                const tl = gsap.timeline({
                    defaults: { ease: "none" },
                    scrollTrigger: { trigger: document.documentElement, start: "top top", end: "bottom bottom", scrub: 0.6 },
                });
                tl.fromTo(".sky-sun", { yPercent: 0, opacity: 1 }, { yPercent: 70, opacity: 0, duration: 0.3 }, 0)
                    .fromTo(".sky-dusk", { opacity: 1 }, { opacity: 0, duration: 0.55 }, 0.1)
                    .fromTo(".sky-stars", { opacity: 0 }, { opacity: 1, duration: 0.45 }, 0.25)
                    .fromTo(".sky-far", { yPercent: 0 }, { yPercent: 18, duration: 1 }, 0)
                    .fromTo(".sky-near", { yPercent: 0 }, { yPercent: 30, duration: 1 }, 0);
                // The moon rises once the Journey chapter has passed to the epilogue: it starts below the skyline,
                // hidden behind the hills, comes up from behind them at a steady pace, and is fully up as the Contact
                // section arrives. (Not before: the village's street sits higher on screen than the hills, so a moon
                // already rising would show in the open sky under the houses.) Refreshed last, after the pinned sections on the way have added
                // their length to the page.
                // (The hills are solid, so nothing of it shows through; its glow, which spreads well past the disc,
                // comes up with it rather than lighting the sky above the hills before it has risen.)
                gsap.set(".sky-moon", { opacity: 1 });
                gsap.timeline({
                    scrollTrigger: {
                        trigger: document.getElementById("clubs"),
                        start: "bottom top",
                        endTrigger: document.getElementById("contact"),
                        end: "top 20%",
                        scrub: 0.6,
                        refreshPriority: -1,
                    },
                })
                    .fromTo(".sky-moon", { y: "85vh", scale: 0.9 }, { y: 0, scale: 1, ease: "none", duration: 1 }, 0)
                    .fromTo(".sky-moon-glow", { opacity: 0 }, { opacity: 1, ease: "power1.in", duration: 0.5 }, 0.15);
            });
            // Reduced motion: a still, moonlit night
            mm.add("(prefers-reduced-motion: reduce)", () => {
                gsap.set(".sky-dusk, .sky-sun", { opacity: 0 });
                gsap.set(".sky-stars, .sky-moon", { opacity: 1 });
            });
            return () => mm.revert();
        },
        { scope: root, dependencies: [story], revertOnUpdate: true },
    );

    /**
     * Clouds and lanterns in depth, which the camera flies through as the page scrolls; the pointer leans it a
     * little to either side. Clears out while the Journey (which has a sky of its own) is on screen.
     */
    useGSAP(
        () => {
            if (!story) return;
            const mm = gsap.matchMedia();
            mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
                const canvas = root.current!.querySelector<HTMLCanvasElement>(".sky-drift")!;
                const journey = document.querySelector("#clubs");
                const clouds = Array.from({ length: 26 }, (_, i) => {
                    const low = i % 3 !== 0;
                    return { x: (rand(i + 50) - 0.5) * 4600, y: low ? 330 + rand(i + 90) * 260 : -640 + rand(i + 90) * 330, z: -rand(i) * 6400, w: 620 + rand(i + 130) * 620 };
                });
                const lanterns = Array.from({ length: 16 }, (_, i) => ({
                    x: (i % 2 ? 1 : -1) * (560 + rand(i + 170) * 1300),
                    y: (rand(i + 210) - 0.6) * 900,
                    z: -rand(i + 250) * 6400,
                    w: 130 + rand(i + 290) * 80,
                }));
                const sky = createFlightSky(clouds, lanterns, [], rand);
                const lean = { x: 0, y: 0 };
                const toX = gsap.quickTo(lean, "x", { duration: 1.2, ease: "power3.out" });
                const toY = gsap.quickTo(lean, "y", { duration: 1.2, ease: "power3.out" });
                const move = (e: PointerEvent) => {
                    toX((e.clientX / window.innerWidth - 0.5) * 220);
                    toY((e.clientY / window.innerHeight - 0.5) * 90);
                };
                window.addEventListener("pointermove", move);
                const tick = (time: number) => {
                    const h = window.innerHeight;
                    const r = journey?.getBoundingClientRect();
                    const covered = r ? gsap.utils.clamp(0, 1, (Math.min(r.bottom, h) - Math.max(r.top, 0)) / h) : 0;
                    if (covered === 1 && canvas.style.visibility === "hidden") return;
                    canvas.style.visibility = covered === 1 ? "hidden" : "visible";
                    const f = beginFrame(canvas, 1);
                    // (a slow drift of its own, so the sky is alive while the scroll rests)
                    sky(f.ctx, { width: f.w, height: f.h, perspective: 900, x: lean.x, y: lean.y, z: window.scrollY * 0.6 + time * 14, roll: 0, reveal: 0.75 * (1 - covered), wind: 0, loop: true });
                };
                gsap.ticker.add(tick);
                return () => {
                    gsap.ticker.remove(tick);
                    window.removeEventListener("pointermove", move);
                };
            });
            return () => mm.revert();
        },
        { scope: root, dependencies: [story], revertOnUpdate: true },
    );

    return (
        <div ref={root} className="story-only pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
            {/* Night is the base; dusk fades out over it */}
            <div className="absolute inset-0 bg-[linear-gradient(180deg,#02030a_0%,#060a1a_55%,#0b1226_100%)]" />
            <div className="sky-dusk absolute inset-0 bg-[linear-gradient(180deg,#07060d_0%,#1a0f1c_45%,#3a1a1a_78%,#5a2614_100%)]" />

            {/* Setting sun on the horizon */}
            <div className="sky-sun absolute bottom-[-18vmax] left-1/2 h-[46vmax] w-[46vmax] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,138,60,0.55)_0%,rgba(196,22,28,0.25)_35%,transparent_68%)]" />

            {/* Stars */}
            <div className="sky-stars absolute inset-0 opacity-0">
                {STARS.map((s, i) => (
                    <span
                        key={i}
                        className="absolute rounded-full bg-white motion-safe:animate-pulse"
                        style={{
                            left: s.left,
                            top: s.top,
                            width: s.size,
                            height: s.size,
                            opacity: s.opacity,
                            animationDelay: s.delay,
                            animationDuration: `${3 + (i % 3)}s`,
                        }}
                    />
                ))}
            </div>

            {/* Moon (the rig is what the Contact finale moves and zooms; the moon inside rises with the page) */}
            <div className="sky-moon-rig absolute right-[9vw] top-[9vh]">
            <div className="sky-moon relative opacity-0">
                <div className="sky-moon-glow absolute -inset-24 rounded-full bg-[radial-gradient(closest-side,rgba(255,236,200,0.42)_38%,rgba(255,236,200,0.2)_52%,rgba(255,236,200,0.07)_74%,transparent)]" />
                <div className="relative h-24 w-24 rounded-full bg-[radial-gradient(circle_at_35%_35%,#fff8e6,#f1e2c0_55%,#cdb88f)] sm:h-32 sm:w-32">
                    <span className="absolute left-[22%] top-[30%] h-4 w-5 rounded-full bg-[#d9c79f]/60" />
                    <span className="absolute left-[55%] top-[55%] h-6 w-6 rounded-full bg-[#d9c79f]/50" />
                    <span className="absolute left-[58%] top-[22%] h-2.5 w-2.5 rounded-full bg-[#d9c79f]/60" />
                </div>
            </div>
            </div>

            {/* Distant mountain ranges */}
            <svg viewBox="0 0 1440 320" preserveAspectRatio="none" className="sky-far absolute inset-x-0 bottom-0 h-[34vh] w-full">
                <path
                    d="M0 230 L120 170 L210 205 L330 120 L450 190 L560 150 L690 80 L800 170 L930 130 L1040 190 L1160 110 L1290 180 L1440 140 L1440 320 L0 320 Z"
                    fill="#0d0c16"
                />
            </svg>
            <svg viewBox="0 0 1440 320" preserveAspectRatio="none" className="sky-near absolute inset-x-0 bottom-0 h-[24vh] w-full">
                <path
                    d="M0 260 C140 220 240 250 360 210 C470 175 560 240 700 225 C840 210 920 170 1060 200 C1190 228 1300 190 1440 215 L1440 320 L0 320 Z"
                    fill="#07070c"
                />
            </svg>

            <canvas className="sky-drift absolute inset-0 h-full w-full" />

            {/* Low mist */}
            <div className="absolute inset-x-0 bottom-0 h-[30vh] bg-gradient-to-t from-[#050505] via-[#050505]/60 to-transparent" />
        </div>
    );
}
