"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import type { Chapter } from "@/data/content";
import { Hanko } from "@/components/ui/ninja";
import { drawNinja, ninjaAtRest } from "@/components/story/ninja3d";
import { ToriiGate } from "@/components/story/scenes";
import { beginFrame, rand, whileOnScreen } from "@/components/story/stage";

/**
 * Full-screen chapter title that holds the screen while you scroll through it, in 3D: the narrator's lines come
 * out of the depths and pass the camera while a torii gate rises from the distance, with the ninja flying ahead
 * of us through it. The chapter's name assembles in the gateway; then the camera follows the ninja through, the
 * letters scattering past, and the chapter opens on the other side. (`ninja={false}`: something else flies it.)
 */
export function ChapterCard({ chapter, ninja = true }: { chapter: Chapter; ninja?: boolean }) {
    const ref = useRef<HTMLDivElement>(null);
    const n = chapter.lines.length;

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add("(prefers-reduced-motion: no-preference)", () => {
                const el = ref.current!;
                const canvas = el.querySelector<HTMLCanvasElement>(".ch-ninja")!;
                const stroke = el.querySelector<SVGPathElement>(".cc-brush")!;
                const len = stroke.getTotalLength();
                const H = () => window.innerHeight;
                const W = () => window.innerWidth;
                const nj = { ...ninjaAtRest(), yaw: 180, pitch: 64, ground: 0, fly: 1, wind: 1, alpha: 0 };

                const tl = gsap.timeline({
                    defaults: { ease: "none" },
                    scrollTrigger: { trigger: el, start: "top 35%", end: "bottom bottom", scrub: 0.5, invalidateOnRefresh: true },
                });

                // the lines: from far away, a beat to read, then past the camera
                gsap.utils.toArray<HTMLElement>(".cc-line").forEach((line, i) => {
                    tl.fromTo(line, { opacity: 0, z: -1800, rotationX: 40 }, { opacity: 1, z: 0, rotationX: 0, duration: 1, ease: "power2.out" }, i * 1.6)
                        .to(line, { z: 620, y: -160, opacity: 0, duration: 0.7, ease: "power2.in" }, i * 1.6 + 1.35);
                });

                const t = n * 1.6 + 0.2;
                // the gate, and the ninja: over our shoulder, down the middle and through it
                tl.fromTo(".ch-gate", { z: -7000, opacity: 0 }, { z: 0, duration: t + 0.7, ease: "sine.inOut" }, 0)
                    .to(".ch-gate", { opacity: 1, duration: 0.8 }, 0.1)
                    .to(nj, { alpha: 1, duration: 0.15 }, 0.25)
                    .fromTo(nj, { x: () => -W() * 0.42, bank: -34 }, { x: () => W() * 0.14, bank: 26, duration: t * 0.5, ease: "sine.inOut" }, 0.2)
                    .to(nj, { x: 0, bank: 0, duration: t * 0.5, ease: "sine.inOut" }, 0.2 + t * 0.5)
                    .fromTo(nj, { y: () => H() * 0.62, size: () => H() * 0.62 }, { y: () => H() * 0.2, size: () => H() * 0.03, duration: t, ease: "power2.out" }, 0.2)
                    .fromTo(nj, { spin: 0 }, { spin: 360, duration: t * 0.45, ease: "power1.inOut" }, 0.2 + t * 0.4)
                    .to(nj, { alpha: 0, duration: 0.25 }, t);

                // the name, letter by letter out of the gateway
                tl.fromTo(".cc-numeral", { opacity: 0, letterSpacing: "0.9em" }, { opacity: 1, letterSpacing: "0.35em", duration: 0.8 }, t + 0.2)
                    .fromTo(
                        ".cc-char",
                        { z: -1500, y: 60, rotationY: -120, rotationX: 40, opacity: 0 },
                        { z: 0, y: 0, rotationY: 0, rotationX: 0, opacity: 1, duration: 0.9, stagger: { amount: 0.5 }, ease: "power3.out" },
                        t + 0.2,
                    )
                    // (the gap is a little longer than the line, so its round end cap doesn't show as a dot before it paints)
                    .fromTo(stroke, { strokeDasharray: `${len} ${len + 12}`, strokeDashoffset: len + 12 }, { strokeDashoffset: 0, duration: 0.8, ease: "power2.inOut" }, t + 1)
                    .fromTo(".cc-seal", { z: 700, opacity: 0, rotation: -60 }, { z: 0, opacity: 1, rotation: 0, duration: 0.35, ease: "power3.in" }, t + 1.5);

                // through the gate: everything flies past the camera
                const P = t + 2.7;
                tl.to(".cc-under > *, .cc-numeral", { z: 500, opacity: 0, duration: 0.5, ease: "power2.in" }, P)
                    .to(
                        ".cc-char",
                        {
                            z: (i) => 560 + rand(i) * 240,
                            x: (i, _, all) => ((i + 0.5) / all.length - 0.5) * W() * 0.5,
                            y: (i) => (rand(i + 40) - 0.5) * H() * 0.8,
                            rotationX: (i) => (rand(i + 80) - 0.5) * 220,
                            rotationY: (i) => (rand(i + 120) - 0.5) * 260,
                            opacity: 0,
                            duration: 0.9,
                            stagger: { amount: 0.15, from: "center" },
                            ease: "power2.in",
                        },
                        P,
                    )
                    .to(".ch-gate", { z: 590, duration: 1.15, ease: "power2.in" }, P + 0.05)
                    .to(".ch-gate", { opacity: 0, duration: 0.2 }, P + 1);

                if (!ninja) return;
                const stop = whileOnScreen(el, (time) => {
                    if (nj.alpha <= 0.01 && !canvas.dataset.drawn) return;
                    const { ctx } = beginFrame(canvas);
                    canvas.style.opacity = String(nj.alpha);
                    canvas.dataset.drawn = nj.alpha > 0.01 ? "1" : "";
                    if (nj.alpha > 0.01) drawNinja(ctx, nj, time);
                });
                return stop;
            });
            return () => mm.revert();
        },
        { scope: ref, dependencies: [ninja] },
    );

    const words = chapter.title.split(" ");
    return (
        <div ref={ref} className="story-only relative z-10 -mb-[30svh] motion-reduce:mb-0" style={{ height: `${160 + n * 45}svh` }} aria-label={`${chapter.numeral}: ${chapter.title}`} role="group">
            <div className="sticky top-0 h-[100svh] overflow-hidden" style={{ perspective: 900 }}>
                <div className="absolute inset-0 [transform-style:preserve-3d]">
                    <div className="ch-gate absolute left-1/2 top-[57%] w-[min(94vw,150vh)] -translate-x-1/2 -translate-y-1/2" aria-hidden>
                        <ToriiGate span={760} className="w-full [mask-image:linear-gradient(#000_75%,transparent)]" />
                        <div className="absolute left-1/2 top-[5%] flex h-[30%] w-[7.5%] -translate-x-1/2 items-center justify-center rounded-[2px] border-2 border-[#c9973f] bg-[#100c12]">
                            <span className="select-none font-jp text-[min(2.7vw,4.3vh)] font-black leading-none text-[#ffd9a8] [writing-mode:vertical-rl]">{chapter.kanji}</span>
                        </div>
                    </div>

                    {/* Narrator lead-in lines, stacked in the same spot */}
                    {chapter.lines.map((line, i) => (
                        <p
                            key={i}
                            className="cc-line pointer-events-none absolute inset-x-6 top-[34%] text-center font-mono text-lg italic text-white/90 opacity-0 motion-reduce:hidden sm:text-3xl"
                        >
                            {line}
                        </p>
                    ))}

                    <div className="absolute inset-x-0 top-[50%] flex flex-col items-center text-center [transform-style:preserve-3d]">
                        <p className="cc-numeral pl-[0.35em] font-mono text-xs uppercase tracking-[0.35em] text-white/75 sm:text-sm">{chapter.numeral}</p>
                        <h2
                            className="mt-4 whitespace-nowrap text-[clamp(2.75rem,min(6.4vw,11vh),7rem)] font-black leading-none tracking-tight [transform-style:preserve-3d]"
                            aria-label={chapter.title}
                        >
                            {words.map((word, wi) => (
                                <span key={wi} aria-hidden className="inline-block [transform-style:preserve-3d]">
                                    {word.split("").map((ch, ci) => (
                                        <span key={ci} className="cc-char extrude inline-block opacity-0 motion-reduce:opacity-100">
                                            {ch}
                                        </span>
                                    ))}
                                    {wi < words.length - 1 && <span className="inline-block">&nbsp;</span>}
                                </span>
                            ))}
                        </h2>
                        <div className="cc-under mt-6 flex items-center gap-5 [transform-style:preserve-3d]">
                            <svg viewBox="0 0 400 20" className="h-4 w-48 overflow-visible sm:w-72" aria-hidden>
                                <path
                                    className="cc-brush"
                                    d="M4 13 C60 5 140 17 220 9 S360 12 396 7"
                                    fill="none"
                                    stroke="#fb923c"
                                    strokeWidth={6}
                                    strokeLinecap="round"
                                    style={{ filter: "url(#ink-rough)" }}
                                />
                            </svg>
                            <span className="cc-seal">
                                <Hanko size={44} rotate={-8}>
                                    HM
                                </Hanko>
                            </span>
                        </div>
                    </div>
                </div>
                <canvas className="ch-ninja pointer-events-none absolute inset-0 h-full w-full opacity-0" aria-hidden />
            </div>
        </div>
    );
}
