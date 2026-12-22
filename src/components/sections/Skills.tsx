"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { skills } from "@/data/content";
import { useStoryMode } from "@/lib/story";
import { Hanko, SectionHeader, Shuriken } from "@/components/ui/ninja";
import { drawNinja, ninjaAtRest, type NinjaState } from "@/components/story/ninja3d";
import { PERCH, stops, THROWER } from "@/components/ninja/stops";
import { DojoScene } from "@/components/story/scenes";
import { beginFrame, whileOnScreen } from "@/components/story/stage";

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

/** The sparring ninjas: how big they are drawn (pixels per unit), and how far above the bottom of their canvas they stand. */
const NINJA_SIZE = THROWER.size;
const NINJA_GROUND = THROWER.ground;
/** The throwing arm's angle as the shuriken leaves it. */
const RELEASE = 95;
/** Where the hand of a ninja standing like `pose` is at that moment, in pixels from the ground under it. */
const releaseHand = (pose: Partial<NinjaState>) =>
    drawNinja(document.createElement("canvas").getContext("2d")!, { ...ninjaAtRest(), ...pose, x: 0, y: 0, arm: RELEASE }, 0).hand;

/** Where an element sits inside `root`, from the layout alone: any 3D tilt on the way is ignored. */
function layoutPos(el: HTMLElement, root: HTMLElement) {
    let [x, y] = [0, 0];
    for (let e: HTMLElement | null = el; e && e !== root; e = e.offsetParent as HTMLElement | null) {
        x += e.offsetLeft;
        y += e.offsetTop;
    }
    return { x, y };
}

/**
 * Wooden training board. As you scroll, shurikens fly in from either side and
 * pin each skill tag to the wood. Scrolling back pulls them out again.
 * In story mode the board waits on screen while the ninjas throw them: one on each side, or, where there is no room
 * beside it, the story's own ninja on top of it (drawn by NinjaLeap).
 */
function TargetBoard() {
    const ref = useRef<HTMLDivElement>(null);
    const story = useStoryMode();

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add({ motion: "(prefers-reduced-motion: no-preference)", wide: "(min-width: 768px)", roomy: "(min-width: 1380px)" }, (context) => {
                const { motion, wide, roomy } = context.conditions as Record<string, boolean>;
                if (!motion) return;
                const training = story && wide;
                const perched = training && !roomy;

                // The wait: the board sticks with its foot near the bottom of the screen, its holder taller by the wait
                const hold = ref.current!;
                const stick = hold.querySelector<HTMLElement>(".board-stick")!;
                const vh = () => window.innerHeight;
                const foot = perched ? 0.97 : 0.94;
                const stickTop = () => (perched ? Math.max(vh() * foot - stick.offsetHeight, vh() * 0.2) : vh() * foot - stick.offsetHeight);
                const fit = () => {
                    stick.style.position = "sticky";
                    stick.style.top = `${stickTop()}px`;
                    hold.style.height = `${stick.offsetHeight + vh() * (perched ? 0.75 : 0.6)}px`;
                };
                if (training) {
                    fit();
                    ScrollTrigger.addEventListener("refreshInit", fit);
                }

                const tl = gsap.timeline({
                    scrollTrigger: {
                        trigger: hold,
                        // from when the ninjas have both feet on the ground until just before the story's one leaves
                        start: () => (training ? `top ${stickTop() + vh() * 0.01}px` : "top 85%"),
                        end: () => (training ? `bottom ${perched ? stickTop() + stick.offsetHeight : vh() * 0.68}px` : "bottom 60%"),
                        scrub: training ? 0.2 : 0.6,
                        invalidateOnRefresh: true,
                    },
                });
                const ninjas = [".ninja-left", ".ninja-right"].map((sel) => ref.current!.querySelector<HTMLCanvasElement>(sel));
                const throwerFor = (side: number) => {
                    const n = ninjas[side < 0 ? 0 : 1];
                    return training && roomy ? n : null;
                };
                const hands = training ? [-1, 1].map((side) => releaseHand(perched ? PERCH : { size: NINJA_SIZE, yaw: -side * THROWER.yaw })) : [];
                /**
                 * Offset from a tag's pin spot to the thrower's hand at release (or off-screen when no thrower), in the
                 * shuriken's own frame: each tag is tilted (see `tilt`), so the on-screen offset is turned back by
                 * that angle, or the far tags' shurikens would start well away from the hand.
                 */
                const origin = (tag: HTMLElement, side: number, i: number) => {
                    if (!training) return { x: side * window.innerWidth * 0.8, y: -window.innerHeight * 0.35 };
                    const n = throwerFor(side);
                    const hand = hands[side < 0 ? 0 : 1];
                    const board = hold.querySelector<HTMLElement>(".board")!;
                    const from = layoutPos(n ?? board, hold);
                    // the ground under whoever throws it
                    const ground = n ? { x: from.x + n.offsetWidth / 2, y: from.y + n.offsetHeight - NINJA_GROUND } : { x: from.x + board.offsetWidth - PERCH.inset, y: from.y + 3 };
                    const pin = layoutPos(tag, hold);
                    const dx = ground.x + hand.x - (pin.x + tag.offsetWidth / 2);
                    const dy = ground.y + hand.y - pin.y;
                    const a = (tilt(i) * Math.PI) / 180;
                    return { x: dx * Math.cos(a) + dy * Math.sin(a), y: -dx * Math.sin(a) + dy * Math.cos(a) };
                };

                // The two throwers, drawn in 3D; the timeline moves their arms
                const throwers = [-1, 1].map((side) => ({ ...ninjaAtRest(), size: NINJA_SIZE, yaw: -side * THROWER.yaw, arm: 12 }));
                const stopDrawing = ninjas.map((canvas, i) =>
                    canvas && training && roomy
                        ? whileOnScreen(canvas, (time) => {
                              if (!canvas.clientWidth) return;
                              const f = beginFrame(canvas);
                              if (i === 0) {
                                  stops.training.arm = throwers[0].arm;
                                  if (stops.training.away) return;
                              }
                              drawNinja(f.ctx, { ...throwers[i], y: f.h / 2 - NINJA_GROUND }, time + i);
                          })
                        : () => {},
                );

                // The board swings up from lying almost flat
                gsap.fromTo(
                    ".board-3d",
                    { rotationX: 52, y: 120, z: -500, transformPerspective: 1300, transformOrigin: "50% 100%" },
                    { rotationX: 0, y: 0, z: 0, ease: "power1.out", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "top 45%", scrub: 0.4 } },
                );

                gsap.utils.toArray<HTMLElement>(".skill-tag").forEach((tag, i) => {
                    const star = tag.querySelector(".tag-star");
                    const paper = tag.querySelector(".tag-paper");
                    const side = i % 2 === 0 ? -1 : 1;
                    const t = i * 0.12;

                    if (perched) {
                        // one ninja for all of them: whip, and straight back up for the next
                        tl.fromTo(stops.training, { arm: 215 }, { arm: RELEASE, duration: Math.max(0.001, Math.min(t, 0.05)), ease: "power2.in", immediateRender: false }, Math.max(0, t - 0.05))
                            .to(stops.training, { arm: i + 1 < TAGS.length ? 215 : 12, duration: 0.065, ease: "sine.inOut" }, t + 0.004);
                    }
                    // Throwing arm: wind up, whip forward to the release angle just as the shuriken leaves the hand
                    // (at `t`), follow through, then come back to rest
                    if (throwerFor(side)) {
                        const arm = throwers[side < 0 ? 0 : 1];
                        const windUp = Math.max(0, t - 0.09);
                        tl.fromTo(arm, { arm: 225 }, { arm: RELEASE, duration: Math.max(0.001, t - windUp), ease: "power2.in", immediateRender: false }, windUp)
                            .to(arm, { arm: 40, duration: 0.05, ease: "power1.out" }, t)
                            .to(arm, { arm: i + 2 < TAGS.length ? 225 : 12, duration: 0.08, ease: "sine.inOut" }, t + 0.06);
                    }

                    // Shuriken: thrown from the ninja's hand (or off-screen), spinning, lands on the pin spot.
                    // Out of sight until its throw, so the ones still to come don't pile up in the hand (hidden up
                    // front: a set at the very start of a scrubbed timeline isn't rendered before it starts playing).
                    gsap.set(star, { autoAlpha: 0 });
                    tl.set(star, { autoAlpha: 1 }, Math.max(t, 0.001)) // (past 0, so scrolling back hides the first one too)
                        .fromTo(
                            star,
                            { x: () => origin(tag, side, i).x, y: () => origin(tag, side, i).y, rotate: 0 },
                            { x: 0, y: 0, rotate: side * 1080, duration: 0.5, ease: "none" }, // full speed out of the hand
                            t,
                        )
                        // out toward the viewer and back in, tumbling, on the way
                        .fromTo(star, { scale: 1, rotationX: 0 }, { keyframes: [{ scale: 2.6, rotationX: 55 }, { scale: 1, rotationX: 0 }], duration: 0.5, ease: "sine.inOut" }, t)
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
                return () => {
                    stopDrawing.forEach((stop) => stop());
                    ScrollTrigger.removeEventListener("refreshInit", fit);
                    stick.style.position = stick.style.top = hold.style.height = "";
                    stops.training.arm = 12;
                };
            });
            return () => mm.revert();
        },
        { scope: ref, dependencies: [story], revertOnUpdate: true },
    );

    return (
        <>
        <div ref={ref} className="board-hold relative mx-auto max-w-6xl px-6">
            <div className="board-stick">
            <div className="board-3d relative">
            {/* Sparring ninjas (story mode, wide screens) */}
            {["ninja-left -left-[158px]", "ninja-right -right-[158px]"].map((c) => (
                <canvas key={c} className={`${c} story-only pointer-events-none absolute -bottom-2 z-10 hidden h-[230px] w-[220px] min-[1380px]:block`} aria-hidden />
            ))}
            {/* Not clipped, so a shuriken is in sight all the way from the thrower's hand; only the painted targets are */}
            <div className="board relative rounded-md border-[10px] border-[#24140a] px-4 py-14 sm:px-10 sm:py-16">
                {/* Ink targets painted on the wood */}
                <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
                    {[
                        "left-[6%] top-[10%] h-40 w-40 sm:h-56 sm:w-56",
                        "right-[4%] bottom-[6%] h-48 w-48 sm:h-72 sm:w-72",
                        "left-[44%] top-[38%] hidden h-32 w-32 md:block",
                    ].map((pos) => (
                        <svg key={pos} viewBox="0 0 100 100" className={`pointer-events-none absolute opacity-40 ${pos}`} aria-hidden>
                            {[48, 36, 24].map((r) => (
                                <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="#120a04" strokeWidth="5" style={{ filter: "url(#ink-rough)" }} />
                            ))}
                            <circle cx="50" cy="50" r="10" fill="#c4161c" style={{ filter: "url(#ink-rough)" }} />
                        </svg>
                    ))}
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
            </div>
            </div>
        </div>
        <p className="mt-8 text-center font-mono text-xs uppercase tracking-[0.3em] text-white/35">Training ground</p>
        </>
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
                gsap.set(ref.current, { transformPerspective: 900 });
                gsap.timeline({ scrollTrigger: { trigger: ref.current, start: "top 85%" }, delay: index * 0.12 })
                    .from(ref.current, { rotationX: -82, z: -260, transformOrigin: "50% 0%", duration: 1.3, ease: "back.out(1.4)" }, 0)
                    .from(".scroll-body", { clipPath: "inset(0% 0% 100% 0%)", duration: 0.9, ease: "power3.inOut" }, 0)
                    .from(".scroll-bottom", { y: () => -body.offsetHeight, duration: 0.9, ease: "power3.inOut" }, 0)
                    .from(".scroll-item", { opacity: 0, y: 8, stagger: 0.03, duration: 0.3 }, 0.5);
            });
            return () => mm.revert();
        },
        { scope: ref },
    );

    return (
        <div ref={ref} className="group origin-top transition-[rotate] duration-500 hover:rotate-[1.2deg]">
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
