"use client";

import { useEffect, useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useStoryMode } from "@/lib/story";
import { createFlightSky } from "./flightSky";
import { paintMoon, paintPines, paintRidges, paintSky, paintStars, type MoodName } from "./paint";
import { beginFrame, rand } from "./stage";

/** Rounded so the server's HTML and the client's style values match exactly. */
const r2 = (n: number) => Math.round(n * 100) / 100;

const STARS = Array.from({ length: 26 }, (_, i) => ({
    left: `${r2(rand(i) * 100)}%`,
    top: `${r2(rand(i + 100) * 62)}%`,
    size: `${r2(1 + rand(i + 200) * 1.8)}px`,
    delay: `${r2(rand(i + 300) * 4)}s`,
    opacity: [0.35, 0.5, 0.65, 0.8][i % 4],
}));

/**
 * The story's sky, fixed behind the whole page. Scroll position is time of night:
 * dusk with a setting sun at the top of the page, violet twilight over the training, deep night with the Milky Way
 * for the Journey and the Missions, and at last a moonlit sky, the moon rising from behind the hills from the end of
 * the Journey to Contact.
 */
export function Sky() {
    const root = useRef<HTMLDivElement>(null);
    const story = useStoryMode();

    // Paint it: what the page opens on first, the rest one at a time after that, so none of it holds the page up
    useEffect(() => {
        if (!story) return;
        const find = (sel: string) => root.current!.querySelector<HTMLCanvasElement>(sel)!;
        const box = () => [Math.min(1920, window.innerWidth), window.innerHeight] as const;
        const land = () => {
            const [w, h] = box();
            paintRidges(find(".sky-ridges-dusk"), w, Math.round(h * 0.46), { far: "#5c2434", near: "#120a14", mist: "#a8442f", rim: "#ff9a5c" });
            paintPines(find(".sky-near"), w, Math.round(h * 0.26), "#06060b");
            paintRidges(find(".sky-ridges-night"), w, Math.round(h * 0.46), { far: "#13294c", near: "#060a16", mist: "#2c5478", rim: "#8fb8e0" });
            paintStars(find(".sky-starfield"), w, h);
        };
        const jobs = [
            ...(["dusk", "twilight", "night", "moonlit"] as MoodName[]).map((mood) => () => paintSky(find(`[data-mood="${mood}"]`), mood)),
            () => paintMoon(find(".sky-moon-face")),
        ];
        jobs.shift()!();
        land();
        let timer = window.setTimeout(function next() {
            jobs.shift()?.();
            if (jobs.length) timer = window.setTimeout(next, 60);
        }, 60);
        // (phones change height as their address bar comes and goes: only a new width needs new mountains)
        let width = window.innerWidth;
        let settle = 0;
        const resize = () => {
            if (window.innerWidth === width) return;
            width = window.innerWidth;
            window.clearTimeout(settle);
            settle = window.setTimeout(land, 200);
        };
        window.addEventListener("resize", resize);
        return () => {
            window.clearTimeout(timer);
            window.clearTimeout(settle);
            window.removeEventListener("resize", resize);
        };
    }, [story]);

    useGSAP(
        () => {
            if (!story) return;
            const mm = gsap.matchMedia();
            mm.add("(prefers-reduced-motion: no-preference)", () => {
                // Each change of light belongs to a stretch of the page: from where one section is to where another is.
                // (measured after the pinned sections have added their length to the page)
                // (looked up in the whole page: here, selectors only reach inside the sky)
                const find = (sel: string) => document.querySelector(sel);
                const during = (from: [string, string], to: [string, string]) =>
                    gsap.timeline({
                        defaults: { ease: "none" },
                        scrollTrigger: { trigger: find(from[0]), start: from[1], endTrigger: find(to[0]), end: to[1], scrub: 0.6, refreshPriority: -2 },
                    });
                during(["html", "top top"], ["html", "bottom bottom"])
                    .fromTo(".sky-far", { yPercent: 0 }, { yPercent: 18, duration: 1 }, 0)
                    .fromTo(".sky-near", { yPercent: 0 }, { yPercent: 30, duration: 1 }, 0);
                during(["html", "top top"], ["#clubs", "top bottom"]).fromTo(".sky-sun", { yPercent: 0, opacity: 1 }, { yPercent: 70, opacity: 0 }, 0);
                during(["#skills", "top bottom"], ["#clubs", "top top"]).fromTo(".sky-stars", { opacity: 0 }, { opacity: 1 }, 0);
                // (and each sky out of the way until the one over it starts to go)
                during(["#about", "top 50%"], ["#skills", "top 50%"])
                    .fromTo(".sky-twilight-wait, .sky-ridges-night", { visibility: "hidden" }, { visibility: "visible", duration: 0.001 }, 0)
                    .fromTo(".sky-dusk, .sky-ridges-dusk", { autoAlpha: 1 }, { autoAlpha: 0, duration: 1 }, 0.02);
                during(["#clubs", "top 190%"], ["#clubs", "top top"])
                    .fromTo(".sky-night-wait", { visibility: "hidden" }, { visibility: "visible", duration: 0.001 }, 0)
                    .fromTo(".sky-twilight", { autoAlpha: 1 }, { autoAlpha: 0, duration: 1 }, 0.02);
                during(["#contact", "top 290%"], ["#contact", "top 70%"])
                    .fromTo(".sky-moonlit-wait", { visibility: "hidden" }, { visibility: "visible", duration: 0.001 }, 0)
                    .fromTo(".sky-night", { autoAlpha: 1 }, { autoAlpha: 0, duration: 1 }, 0.02);
                // The moon rises once the Journey has passed: it starts below the skyline,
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
                gsap.set(".sky-dusk, .sky-ridges-dusk, .sky-twilight, .sky-sun", { autoAlpha: 0 });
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
                const journey = document.querySelector(".journey");
                const skills = document.getElementById("skills")!;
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
                // In the air: petals at dusk, fireflies once it is dark
                const motes = Array.from({ length: 34 }, (_, i) => ({ x: rand(i + 400), y: rand(i + 440), deep: 0.35 + rand(i + 480) * 0.65, turn: rand(i + 520) * 6.28 }));
                const glow = document.createElement("canvas");
                glow.width = glow.height = 48;
                const g = glow.getContext("2d")!;
                const light = g.createRadialGradient(24, 24, 0, 24, 24, 24);
                light.addColorStop(0, "rgba(255,244,190,1)");
                light.addColorStop(0.16, "rgba(255,206,110,0.75)");
                light.addColorStop(1, "rgba(255,170,60,0)");
                g.fillStyle = light;
                g.fillRect(0, 0, 48, 48);
                const air = (ctx: CanvasRenderingContext2D, w: number, h: number, time: number, shown: number) => {
                    const night = gsap.utils.clamp(0, 1, 1 - skills.getBoundingClientRect().top / h);
                    const wrap = (v: number, n: number) => ((v % n) + n) % n;
                    motes.forEach((m, i) => {
                        const up = window.scrollY * 0.22 * m.deep;
                        if (night < 1 && i < 22) {
                            const x = wrap(m.x * w - time * (26 + 40 * m.deep), w + 60) - 30 - w / 2;
                            const y = wrap(m.y * h + time * (14 + 16 * m.deep) + Math.sin(time * 0.9 + m.turn) * 22 - up, h + 60) - 30 - h / 2;
                            ctx.save();
                            ctx.translate(x, y);
                            ctx.rotate(time * (0.5 + m.deep) + m.turn);
                            // (turning over as it falls)
                            ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(time * 1.3 + m.turn)));
                            ctx.globalAlpha = (0.35 + 0.5 * m.deep) * (1 - night) * shown;
                            ctx.fillStyle = i % 3 ? "#f6b7c6" : "#ffd9e0";
                            const s = 7 * m.deep;
                            ctx.beginPath();
                            ctx.moveTo(-s, 0);
                            ctx.quadraticCurveTo(-s * 0.1, -s * 0.95, s, -s * 0.18);
                            ctx.lineTo(s * 0.7, 0);
                            ctx.lineTo(s, s * 0.18);
                            ctx.quadraticCurveTo(-s * 0.1, s * 0.95, -s, 0);
                            ctx.fill();
                            ctx.restore();
                        }
                        if (night > 0) {
                            const x = wrap(m.x * w + Math.sin(time * 0.23 + m.turn) * 120, w) - w / 2;
                            const y = h * (0.52 + 0.46 * m.y) + Math.sin(time * 0.41 + m.turn * 2) * 34 - h / 2;
                            const s = 15 * m.deep;
                            ctx.globalAlpha = Math.max(0, Math.sin(time * (0.7 + m.deep * 0.5) + m.turn * 3)) * 0.85 * night * shown;
                            ctx.drawImage(glow, x - s, y - s, s * 2, s * 2);
                        }
                    });
                };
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
                    air(f.ctx, f.w, f.h, time, 1 - covered);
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
            {/* The night's skies, last at the bottom: each fades away to show the next (painted below) */}
            <div className="absolute inset-0 bg-[linear-gradient(180deg,#02030a_0%,#060a1a_55%,#0b1226_100%)]" />
            {(["moonlit", "night", "twilight", "dusk"] as const).map((mood) => (
                <div key={mood} className={`sky-${mood}-wait absolute inset-0`}>
                    <canvas data-mood={mood} className={`sky-${mood} absolute inset-0 h-full w-full`} />
                </div>
            ))}

            {/* Setting sun on the horizon */}
            <div className="sky-sun absolute bottom-[-12vmax] left-1/2 h-[46vmax] w-[46vmax] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,170,90,0.6)_0%,rgba(232,84,40,0.3)_30%,transparent_66%)]" />

            {/* Stars */}
            <div className="sky-stars absolute inset-0 opacity-0">
                <canvas className="sky-starfield absolute inset-0 h-full w-full" />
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
                <canvas className="sky-moon-face relative block h-24 w-24 rounded-full bg-[#f1e2c0] sm:h-32 sm:w-32" />
            </div>
            </div>

            {/* Mountain ranges in the mist, and the pines nearest us. The dusk's lie over the night's and fade off them,
                so they stay solid throughout. */}
            <div className="sky-far absolute inset-x-0 bottom-0 h-[46vh]">
                <canvas className="sky-ridges-night absolute inset-0 h-full w-full" />
                <canvas className="sky-ridges-dusk absolute inset-0 h-full w-full" />
            </div>
            <canvas className="sky-near absolute inset-x-0 bottom-0 h-[26vh] w-full" />

            <canvas className="sky-drift absolute inset-0 h-full w-full" />

            {/* Low mist */}
            <div className="absolute inset-x-0 bottom-0 h-[16vh] bg-gradient-to-t from-[#050505] to-transparent" />
            {/* The edges of the picture, a little darker */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_80%_at_50%_48%,transparent_45%,rgba(2,2,8,0.55))]" />
        </div>
    );
}
