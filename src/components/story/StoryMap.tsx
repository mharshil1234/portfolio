"use client";

import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { ScrollTrigger } from "@/lib/gsap";
import { chapters } from "@/data/content";
import { useIntroDone } from "@/lib/intro";
import { useStoryMode } from "@/lib/story";

const STOPS = [{ id: "hero", label: "Prologue", short: "序" }, ...chapters.map((c) => ({ id: c.id, label: c.title, short: c.kanji.replace("第", "").replace("章", "") }))];

/** Small running ninja: arms and legs swing (CSS) while the page is moving. */
function MiniNinja() {
    const limb = { stroke: "#ece6da", strokeWidth: 2.6, strokeLinecap: "round" as const };
    return (
        <svg viewBox="0 0 24 30" width="22" height="28" className="overflow-visible" aria-hidden>
            <path d="M15 5 C19 4 21 2 24 3" stroke="#c4161c" strokeWidth={1.6} fill="none" strokeLinecap="round" />
            <circle cx="12" cy="5.5" r="4" fill="#ece6da" />
            <line className="limb arm-a" x1="12" y1="11" x2="12" y2="18" {...limb} />
            <line className="limb leg-a" x1="12" y1="18.5" x2="12" y2="28" {...limb} />
            <path d="M12 9.5 L12 19" stroke="#ece6da" strokeWidth={4.2} strokeLinecap="round" />
            <line className="limb leg-b" x1="12" y1="18.5" x2="12" y2="28" {...limb} />
            <line className="limb arm-b" x1="12" y1="11" x2="12" y2="18" {...limb} />
        </svg>
    );
}

/**
 * The story's progress map, fixed at the bottom of the screen: a brush line with a stop per chapter
 * and a little ninja that runs along it as you scroll (and turns around when you scroll back).
 * Clicking a stop jumps to that chapter.
 */
export function StoryMap() {
    const story = useStoryMode();
    const introDone = useIntroDone();
    const lenis = useLenis();
    const runner = useRef<HTMLDivElement>(null);
    const fill = useRef<HTMLDivElement>(null);
    const idle = useRef<number | undefined>(undefined);
    // Where each chapter starts, as a fraction of the page (recomputed after every layout refresh).
    // Stops are drawn evenly spaced; the runner moves piecewise between them, so short chapters stay readable.
    const starts = useRef<number[]>(STOPS.map((_, i) => i / (STOPS.length - 1)));
    const [current, setCurrent] = useState(0);

    useEffect(() => {
        if (!story) return;
        const measure = () => {
            const max = ScrollTrigger.maxScroll(window) || 1;
            starts.current = STOPS.map((s, i) => {
                if (i === 0) return 0;
                const el = document.getElementById(s.id);
                if (!el) return 1;
                // A chapter "starts" at its title card, which sits right before the section
                const card = el.previousElementSibling as HTMLElement | null;
                const start = card?.getAttribute("role") === "group" ? card : el;
                const top = start.getBoundingClientRect().top + window.scrollY;
                return Math.min(1, Math.max(0, top / max));
            });
        };
        measure();
        ScrollTrigger.addEventListener("refresh", measure);
        return () => ScrollTrigger.removeEventListener("refresh", measure);
    }, [story]);

    useLenis(
        ({ progress: p, velocity, direction }) => {
            if (!story) return;
            const page = Math.min(1, Math.max(0, p || 0));
            const st = starts.current;
            let k = 0;
            while (k < st.length - 1 && page >= st[k + 1] - 0.001) k++;
            const span = k < st.length - 1 ? st[k + 1] - st[k] : 1;
            const within = k < st.length - 1 && span > 0 ? (page - st[k]) / span : 0;
            const x = (k + within) / (STOPS.length - 1);

            if (runner.current) {
                runner.current.style.left = `${x * 100}%`;
                const ninja = runner.current.firstElementChild as HTMLElement | null;
                if (ninja) {
                    if (direction) ninja.style.transform = `scaleX(${direction < 0 ? -1 : 1})`;
                    if (Math.abs(velocity) > 0.4) {
                        ninja.classList.add("is-running");
                        clearTimeout(idle.current);
                        idle.current = window.setTimeout(() => ninja.classList.remove("is-running"), 140);
                    }
                }
            }
            if (fill.current) fill.current.style.transform = `scaleX(${x})`;
            setCurrent(k);
        },
        [story],
    );

    useEffect(() => () => clearTimeout(idle.current), []);

    const jump = (id: string, i: number) => {
        const el = document.getElementById(id);
        if (!el) return;
        // Land on the chapter's title card (or the very top for the prologue)
        const card = el.previousElementSibling as HTMLElement | null;
        const target = i === 0 ? 0 : card?.getAttribute("role") === "group" ? card : el;
        if (lenis) lenis.scrollTo(target, { duration: 1.6 });
        else if (typeof target === "number") window.scrollTo({ top: 0, behavior: "smooth" });
        else target.scrollIntoView({ behavior: "smooth" });
    };

    return (
        <nav
            aria-label="Story chapters"
            className={`story-only pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-6 transition-opacity duration-700 sm:bottom-6 ${
                introDone ? "opacity-100" : "opacity-0"
            }`}
        >
            <div className="pointer-events-auto relative h-10 w-full max-w-[34rem] rounded-full border border-white/10 bg-[#050505]/60 px-6 backdrop-blur-md">
                <div className="relative h-full">
                    {/* brush track */}
                    <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-white/15" />
                    <div ref={fill} className="absolute inset-x-0 top-1/2 h-[2px] origin-left -translate-y-1/2 scale-x-0 bg-gradient-to-r from-seal via-orange-400 to-amber-200" />

                    {STOPS.map((s, i) => (
                        <button
                            key={s.id}
                            onClick={() => jump(s.id, i)}
                            className="group absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
                            style={{ left: `${(i / (STOPS.length - 1)) * 100}%` }}
                            aria-label={`Go to ${s.label}`}
                            aria-current={current === i ? "step" : undefined}
                        >
                            <span
                                className={`flex h-5 w-5 items-center justify-center rounded-[3px] font-jp text-[10px] font-black leading-none transition-all duration-300 ${
                                    i <= current ? "rotate-[-8deg] bg-seal text-paper" : "bg-[#1a1a1a] text-white/40 ring-1 ring-white/20"
                                } ${current === i ? "scale-125" : "group-hover:scale-110"}`}
                            >
                                {s.short}
                            </span>
                            <span className="pointer-events-none absolute bottom-full left-1/2 mb-3 -translate-x-1/2 whitespace-nowrap rounded-sm bg-paper px-2 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-ink opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                                {s.label}
                            </span>
                        </button>
                    ))}

                    {/* the runner */}
                    <div ref={runner} className="pointer-events-none absolute bottom-[55%] left-0 -translate-x-1/2">
                        <div className="mini-ninja transition-transform duration-200">
                            <MiniNinja />
                        </div>
                    </div>
                </div>
            </div>
        </nav>
    );
}
