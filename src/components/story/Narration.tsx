"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/**
 * Manga-style narrator caption: a paper box with an ink border that pops in at a slight angle,
 * then reveals its words in a quick ripple. Only shown in story mode.
 */
export function Narration({ text, className = "", tilt = -1.5 }: { text: string; className?: string; tilt?: number }) {
    const ref = useRef<HTMLElement>(null);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add("(prefers-reduced-motion: no-preference)", () => {
                gsap.timeline({ scrollTrigger: { trigger: ref.current, start: "top 85%" } })
                    .from(ref.current, { scale: 0.6, opacity: 0, rotate: tilt * 4, duration: 0.45, ease: "back.out(2.2)" })
                    .from(".nar-word", { opacity: 0, y: 6, duration: 0.25, stagger: 0.025, ease: "power2.out" }, 0.15);
            });
            return () => mm.revert();
        },
        { scope: ref },
    );

    return (
        <aside
            ref={ref}
            className={`story-only relative max-w-md ${className}`}
            style={{ transform: `rotate(${tilt}deg)` }}
            aria-label="Narration"
        >
            <div className="paper relative border-[3px] border-ink px-5 py-4 text-ink shadow-[6px_6px_0_#14110f]">
                <span className="absolute -top-3 left-4 bg-ink px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.3em] text-paper">
                    Narrator
                </span>
                <p className="font-mono text-sm leading-relaxed sm:text-[15px]">
                    {text.split(" ").map((w, i) => (
                        <span key={i} className="nar-word inline-block mr-[0.35em]">
                            {w}
                        </span>
                    ))}
                </p>
            </div>
        </aside>
    );
}
