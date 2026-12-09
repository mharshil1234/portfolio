"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { CAMERA_EASE } from "@/lib/camera";
import { chapterFor, skills } from "@/data/content";
import { useStoryMode } from "@/lib/story";
import { Hanko, SectionHeader, Shuriken } from "@/components/ui/ninja";
import { Narration } from "@/components/story/Narration";
import { DojoScene, ThrowingNinja } from "@/components/story/scenes";

const NUMERALS = ["I", "II", "III", "IV"];
const ACCENTS = ["#fb923c", "#22d3ee", "#34d399", "#f87171"];

/** Every skill, round-robin across categories so the colours mix on the board. */
const TAGS = (() => {
    const out: { name: string; accent: string }[] = [];
    const longest = Math.max(...skills.map((g) => g.items.length));
    for (let i = 0; i < longest; i++)
        skills.forEach((g, c) => {
            if (g.items[i]) out.push({ name: g.items[i], accent: ACCENTS[c % ACCENTS.length] });
        });
    return out;
})();

/** Deterministic little tilt per tag, so the board looks hand-pinned. */
const tilt = (i: number) => ((i * 37) % 11) - 5;

/**
 * Wooden training board. As you scroll, shurikens fly in from either side and
 * pin each skill tag to the wood. Scrolling back pulls them out again.
 */
function TargetBoard() {
    const ref = useRef<HTMLDivElement>(null);
    const story = useStoryMode();

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add("(prefers-reduced-motion: no-preference)", () => {
                const tl = gsap.timeline({
                    scrollTrigger: { trigger: ref.current, start: "top 85%", end: "bottom 35%", scrub: 0.6, invalidateOnRefresh: true },
                });
                // Story mode on wide screens: a sparring ninja stands on each side and throws that side's shurikens
                const ninjas = [".ninja-left", ".ninja-right"].map((sel) => ref.current!.querySelector<HTMLElement>(sel));
                const throwerFor = (side: number) => {
                    const n = ninjas[side < 0 ? 0 : 1];
                    return story && n && n.offsetParent ? n : null;
                };
                /** Offset from a tag's pin spot to the thrower's raised hand (or off-screen when no thrower). */
                const origin = (tag: HTMLElement, side: number) => {
                    const n = throwerFor(side);
                    if (!n) return { x: side * window.innerWidth * 0.8, y: -window.innerHeight * 0.35 };
                    const hand = n.getBoundingClientRect();
                    const pin = tag.getBoundingClientRect();
                    return {
                        x: hand.left + hand.width * (side < 0 ? 0.3 : 0.7) - (pin.left + pin.width / 2),
                        y: hand.top + hand.height * 0.22 - pin.top,
                    };
                };

                // Arms pivot at the shoulder: the bottom-right corner of the arm's own box
                gsap.set(ref.current!.querySelectorAll(".throw-arm"), { transformOrigin: "100% 100%" });

                gsap.utils.toArray<HTMLElement>(".skill-tag").forEach((tag, i) => {
                    const star = tag.querySelector(".tag-star");
                    const paper = tag.querySelector(".tag-paper");
                    const side = i % 2 === 0 ? -1 : 1;
                    const t = i * 0.12;

                    // Throwing arm: wind up, then whip forward as the shuriken leaves the hand
                    const n = throwerFor(side);
                    if (n) {
                        const arm = n.querySelector(".throw-arm");
                        tl.fromTo(arm, { rotate: -35 }, { rotate: 115, duration: 0.1, ease: "power2.in" }, Math.max(0, t - 0.06)).to(
                            arm,
                            { rotate: 0, duration: 0.12 },
                            t + 0.04,
                        );
                    }

                    // Shuriken: thrown from the ninja's hand (or off-screen), spinning, lands on the pin spot
                    tl.fromTo(
                        star,
                        { x: () => origin(tag, side).x, y: () => origin(tag, side).y, rotate: 0, opacity: 1 },
                        { x: 0, y: 0, rotate: side * 1080, duration: 0.5, ease: "power1.in" },
                        t,
                    )
                        // Tag slaps onto the board where it hits
                        .fromTo(
                            paper,
                            { opacity: 0, scale: 0.6, rotate: side * 25 },
                            { opacity: 1, scale: 1, rotate: 0, duration: 0.12, ease: "back.out(3)" },
                            t + 0.46,
                        )
                        // Thud: a quick wobble on impact
                        .fromTo(
                            tag,
                            { x: 0 },
                            { keyframes: [{ x: side * -5 }, { x: side * 3 }, { x: side * -1 }, { x: 0 }], duration: 0.16 },
                            t + 0.5,
                        );
                });

                // Story mode, the closing shot: one last, bigger shuriken from the right-hand ninja (or from off
                // screen), and the camera follows it in, pushing onto the centre target as it strikes the red,
                // then settles back to the whole board.
                if (story && window.matchMedia("(min-width: 768px)").matches) {
                    const board = ref.current!.querySelector<HTMLElement>(".board")!;
                    const bull = ref.current!.querySelector<HTMLElement>(".bullseye")!;
                    const star = ref.current!.querySelector<HTMLElement>(".bull-star")!;
                    const flash = ref.current!.querySelector<HTMLElement>(".bull-flash")!;
                    /** The bullseye's centre, in the board's own box (the zoom's origin, so the target holds still). */
                    const at = () => {
                        const b = board.getBoundingClientRect();
                        const r = bull.getBoundingClientRect();
                        const s = (gsap.getProperty(board, "scale") as number) || 1;
                        return { x: (r.left + r.width / 2 - b.left) / s, y: (r.top + r.height / 2 - b.top) / s };
                    };
                    const from = () => {
                        const n = throwerFor(1);
                        const r = bull.getBoundingClientRect();
                        if (!n) return { x: window.innerWidth * 0.7, y: -window.innerHeight * 0.4 };
                        const h = n.getBoundingClientRect();
                        return { x: h.left + h.width * 0.3 - (r.left + r.width / 2), y: h.top + h.height * 0.22 - (r.top + r.height / 2) };
                    };
                    const T = TAGS.length * 0.12 + 0.6;
                    const right = throwerFor(1);
                    if (right) {
                        const arm = right.querySelector(".throw-arm");
                        tl.fromTo(arm, { rotate: -50 }, { rotate: 125, duration: 0.14, ease: "power2.in" }, T - 0.08).to(arm, { rotate: 0, duration: 0.15 }, T + 0.08);
                    }
                    tl.set(board, { transformOrigin: () => `${at().x}px ${at().y}px` }, T - 0.1)
                        .fromTo(star, { x: () => from().x, y: () => from().y, rotate: 0, opacity: 1, scale: 1.6 }, { x: 0, y: 0, rotate: -1440, scale: 1, duration: 0.6, ease: "power1.in" }, T)
                        .to(board, { scale: 1.7, duration: 0.6, ease: CAMERA_EASE }, T)
                        .fromTo(flash, { opacity: 0.9, scale: 0.2 }, { opacity: 0, scale: 2.4, duration: 0.3, ease: "power2.out" }, T + 0.6)
                        .fromTo(board, { x: 0 }, { keyframes: [{ x: 6 }, { x: -4 }, { x: 2 }, { x: 0 }], duration: 0.18 }, T + 0.6)
                        // hold on the hit, then pull back out
                        .to(board, { scale: 1, duration: 0.6, ease: CAMERA_EASE }, T + 1.1);
                }
            });
            return () => mm.revert();
        },
        { scope: ref, dependencies: [story], revertOnUpdate: true },
    );

    return (
        <div ref={ref} className="relative z-20 mx-auto max-w-6xl px-6">
            {/* Sparring ninjas (story mode, wide screens): the left one faces right, the right one is mirrored */}
            <div className="ninja-left story-only pointer-events-none absolute -left-24 bottom-8 hidden w-24 min-[1380px]:block">
                <ThrowingNinja />
            </div>
            <div className="ninja-right story-only pointer-events-none absolute -right-24 bottom-8 hidden w-24 -scale-x-100 min-[1380px]:block">
                <ThrowingNinja />
            </div>
            <div className="board relative overflow-hidden rounded-md border-[10px] border-[#24140a] px-4 py-14 sm:px-10 sm:py-16">
                {/* Ink targets painted on the wood */}
                {[
                    "left-[6%] top-[10%] h-40 w-40 sm:h-56 sm:w-56",
                    "right-[4%] bottom-[6%] h-48 w-48 sm:h-72 sm:w-72",
                    "bullseye left-[44%] top-[38%] hidden h-32 w-32 md:block",
                ].map((pos) => (
                    <svg key={pos} viewBox="0 0 100 100" className={`pointer-events-none absolute opacity-40 ${pos}`} aria-hidden>
                        {[48, 36, 24].map((r) => (
                            <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="#120a04" strokeWidth="5" style={{ filter: "url(#ink-rough)" }} />
                        ))}
                        <circle cx="50" cy="50" r="10" fill="#c4161c" style={{ filter: "url(#ink-rough)" }} />
                    </svg>
                ))}

                {/* The closing shot's shuriken, struck dead centre in the bullseye (story mode) */}
                <div className="story-only pointer-events-none absolute left-[44%] top-[38%] z-20 hidden h-32 w-32 items-center justify-center md:flex" aria-hidden>
                    <span className="bull-flash absolute h-16 w-16 rounded-full bg-[radial-gradient(circle,#fff6dc,rgba(255,138,61,0.6)_40%,transparent_70%)] opacity-0" />
                    <span className="bull-star relative text-[#e4ded2] opacity-0 drop-shadow-[0_4px_4px_rgba(0,0,0,0.7)]">
                        <Shuriken size={40} />
                    </span>
                </div>

                <ul className="relative flex flex-wrap justify-center gap-x-5 gap-y-9 sm:gap-x-7 sm:gap-y-11">
                    {TAGS.map((t, i) => (
                        <li key={t.name} style={{ transform: `rotate(${tilt(i)}deg) translateY(${(i % 3) * 4}px)` }}>
                            <div className="skill-tag relative">
                                <span
                                    className="tag-paper paper block rounded-[2px] border-l-4 px-4 py-2 text-base font-black tracking-tight text-ink shadow-[0_8px_18px_rgba(0,0,0,0.45)] sm:text-2xl"
                                    style={{ borderLeftColor: t.accent }}
                                >
                                    {t.name}
                                </span>
                                <span className="tag-star absolute -top-3 left-1/2 -ml-3 text-[#d6d0c4] drop-shadow-[0_3px_3px_rgba(0,0,0,0.6)]">
                                    <Shuriken size={24} />
                                </span>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
            <p className="mt-4 text-center font-mono text-xs uppercase tracking-[0.3em] text-white/35">Training ground</p>
        </div>
    );
}

/** A hanging scroll that unrolls downward when it scrolls into view. */
function WeaponScroll({ group, index }: { group: (typeof skills)[number]; index: number }) {
    const ref = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add("(prefers-reduced-motion: no-preference)", () => {
                const body = ref.current!.querySelector<HTMLElement>(".scroll-body")!;
                gsap.timeline({ scrollTrigger: { trigger: ref.current, start: "top 85%" }, delay: index * 0.12 })
                    .from(".scroll-body", { clipPath: "inset(0% 0% 100% 0%)", duration: 0.9, ease: "power3.inOut" }, 0)
                    .from(".scroll-bottom", { y: () => -body.offsetHeight, duration: 0.9, ease: "power3.inOut" }, 0)
                    .from(".scroll-item", { opacity: 0, y: 8, stagger: 0.03, duration: 0.3 }, 0.5);
            });
            return () => mm.revert();
        },
        { scope: ref },
    );

    return (
        <div ref={ref} className="group origin-top transition-transform duration-500 hover:rotate-[1.2deg]">
            {/* hanging cord */}
            <div className="mx-auto h-5 w-16 border-x border-t border-white/25 [border-radius:999px_999px_0_0]" />
            <div className="rod-h relative z-10 -mx-2 h-3 rounded-full" />
            <div className="scroll-body paper relative px-6 pb-8 pt-6 text-ink">
                <div className="mb-5 flex items-start justify-between">
                    <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-ink/50">Technique {NUMERALS[index]}</p>
                        <h3 className="mt-1 text-xl font-black">{group.category}</h3>
                    </div>
                    <Hanko size={34} rotate={index % 2 ? 5 : -5}>
                        {NUMERALS[index]}
                    </Hanko>
                </div>
                <ul className="flex flex-wrap gap-2">
                    {group.items.map((item) => (
                        <li key={item} className="scroll-item rounded-sm border border-ink/20 bg-ink/[0.04] px-2.5 py-1 text-sm font-medium text-ink/85">
                            {item}
                        </li>
                    ))}
                </ul>
            </div>
            <div className="scroll-bottom rod-h relative z-10 -mx-2 h-3 rounded-full" />
        </div>
    );
}

export function Skills() {
    return (
        <section id="skills" className="relative z-10 overflow-x-clip py-32 sm:py-40">
            <DojoScene />
            <div className="mx-auto mb-16 max-w-7xl px-6">
                <SectionHeader number="02" label="Arsenal" title="My arsenal." accent="#22d3ee" />
                <Narration text={chapterFor("skills").narration} className="mt-10" tilt={1.2} />
            </div>

            <TargetBoard />

            <div className="mx-auto mt-24 grid max-w-7xl items-start gap-x-8 gap-y-14 px-8 sm:grid-cols-2 lg:grid-cols-4">
                {skills.map((group, i) => (
                    <WeaponScroll key={group.category} group={group} index={i} />
                ))}
            </div>
        </section>
    );
}
