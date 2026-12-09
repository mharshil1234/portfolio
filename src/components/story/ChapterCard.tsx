"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import type { Chapter } from "@/data/content";
import { Hanko } from "@/components/ui/ninja";

/**
 * Full-screen chapter title card that holds the screen while you scroll through it:
 * the narrator's lead-in lines fade through one by one, then the chapter kanji is brushed in
 * top to bottom, the title rises, the brush line paints across and the seal stamps.
 * At the end the camera pushes through the kanji into the chapter.
 */
export function ChapterCard({ chapter }: { chapter: Chapter }) {
    const ref = useRef<HTMLDivElement>(null);
    const n = chapter.lines.length;

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add("(prefers-reduced-motion: no-preference)", () => {
                const stroke = ref.current!.querySelector<SVGPathElement>(".cc-brush")!;
                const len = stroke.getTotalLength();
                const tl = gsap.timeline({
                    defaults: { ease: "none" },
                    scrollTrigger: { trigger: ref.current, start: "top 35%", end: "bottom bottom", scrub: 0.7 },
                });

                gsap.utils.toArray<HTMLElement>(".cc-line").forEach((line, i) => {
                    tl.fromTo(line, { opacity: 0, y: 30, filter: "blur(8px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 1, ease: "power2.out" }, i * 1.6)
                        .to(line, { opacity: 0, y: -30, filter: "blur(8px)", duration: 0.8, ease: "power2.in" }, i * 1.6 + 1.3);
                });

                const t = n * 1.6 + 0.2;
                tl.fromTo(".cc-kanji", { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "power2.inOut" }, t)
                    .fromTo(".cc-numeral", { opacity: 0, letterSpacing: "0.8em" }, { opacity: 1, letterSpacing: "0.35em", duration: 1 }, t + 0.4)
                    .fromTo(".cc-char", { yPercent: 115, rotate: 8 }, { yPercent: 0, rotate: 0, duration: 1, stagger: 0.06, ease: "expo.out" }, t + 0.6)
                    // (the gap is a little longer than the line, so its round end cap doesn't show as a dot before it paints)
                    .fromTo(stroke, { strokeDasharray: `${len} ${len + 12}`, strokeDashoffset: len + 12 }, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" }, t + 1.1)
                    .fromTo(".cc-seal", { scale: 2.6, opacity: 0, rotate: -30 }, { scale: 1, opacity: 1, rotate: 0, duration: 0.35, ease: "power4.in" }, t + 1.9)
                    // hold, then the camera pushes through the kanji: the title falls away while the brushed
                    // character rushes at the screen until one stroke fills it, and the chapter opens behind it
                    .to(".cc-words", { yPercent: -30, opacity: 0, filter: "blur(10px)", duration: 0.8, ease: "power2.in" }, t + 3.4)
                    .to(".cc-kanji", { scale: 34, duration: 1.6, ease: "power3.in" }, t + 3.4)
                    .to(".cc-kanji", { opacity: 0, duration: 0.45, ease: "power1.in" }, t + 4.55);
            });
            return () => mm.revert();
        },
        { scope: ref },
    );

    return (
        <div ref={ref} className="story-only relative z-10" style={{ height: `${170 + n * 55}svh` }} aria-label={`${chapter.numeral}: ${chapter.title}`} role="group">
            <div className="sticky top-0 flex h-[100svh] items-center justify-center overflow-hidden px-6">
                {/* Narrator lead-in lines, stacked in the same spot */}
                <div className="pointer-events-none absolute inset-0 text-center motion-reduce:hidden">
                    {chapter.lines.map((line, i) => (
                        <p
                            key={i}
                            className="cc-line absolute inset-x-6 opacity-0 top-1/2 -translate-y-1/2 font-mono text-lg italic text-white/80 sm:text-2xl"
                        >
                            {line}
                        </p>
                    ))}
                </div>

                <div className="cc-title relative flex items-center gap-6 sm:gap-10">
                    <span
                        className="cc-kanji relative z-10 select-none font-jp text-5xl font-black leading-none text-seal [filter:url(#ink-rough)] [writing-mode:vertical-rl] sm:text-7xl"
                        aria-hidden
                    >
                        {chapter.kanji}
                    </span>
                    <div className="cc-words">
                        <p className="cc-numeral font-mono text-xs uppercase tracking-[0.35em] text-white/60 sm:text-sm">{chapter.numeral}</p>
                        <h2 className="mt-3 text-6xl font-black leading-[0.9] tracking-tight sm:text-8xl lg:text-9xl" aria-label={chapter.title}>
                            {chapter.title.split(" ").map((word, wi) => (
                                <span key={wi} aria-hidden className="inline-block overflow-hidden whitespace-nowrap pb-[0.08em] align-bottom">
                                    {word.split("").map((ch, ci) => (
                                        <span key={ci} className="cc-char inline-block">
                                            {ch}
                                        </span>
                                    ))}
                                    {wi < chapter.title.split(" ").length - 1 && <span className="inline-block">&nbsp;</span>}
                                </span>
                            ))}
                        </h2>
                        <div className="mt-4 flex items-center gap-5">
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
            </div>
        </div>
    );
}
