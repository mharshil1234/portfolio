"use client";

import { useRef, type RefObject } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/**
 * Story-mode backdrops, one per chapter. All are decorative silhouettes in the same ink as the sky's
 * mountains, sit behind their section's content and are hidden when the story is skipped.
 */

const SILHOUETTE = "#07070c";
const MOTION_OK = "(prefers-reduced-motion: no-preference)";

/** Cherry petals drifting right to left across a scene, forever. */
function usePetals(scope: RefObject<HTMLElement | null>) {
    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MOTION_OK, () => {
                gsap.utils.toArray<SVGElement>(".petal").forEach((el, i) => {
                    gsap.fromTo(
                        el,
                        { x: () => gsap.utils.random(0, 300), y: () => gsap.utils.random(-40, 120), rotate: 0 },
                        {
                            keyframes: { opacity: [0, 1, 1, 0] },
                            x: () => -gsap.utils.random(900, 1400),
                            y: () => `+=${gsap.utils.random(80, 220)}`,
                            rotate: () => gsap.utils.random(-360, 360),
                            duration: () => gsap.utils.random(9, 15),
                            ease: "none",
                            repeat: -1,
                            repeatRefresh: true,
                            delay: i * 1.7,
                        },
                    );
                });
            });
            return () => mm.revert();
        },
        { scope },
    );
}

/**
 * Chapter I: a cliff edge at dusk, a ninja meditating at the brink with the sword laid down beside them.
 * The cliff rises into place and the low sun sinks behind it as the chapter scrolls by.
 */
export function OriginScene() {
    const ref = useRef<HTMLDivElement>(null);
    usePetals(ref);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MOTION_OK, () => {
                const st = { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true };
                gsap.fromTo(".origin-cliff", { yPercent: 18 }, { yPercent: 0, ease: "none", scrollTrigger: st });
                gsap.fromTo(".origin-sun", { y: -60 }, { y: 60, ease: "none", scrollTrigger: st });
                gsap.to(".origin-tail", { rotate: 7, transformOrigin: "0% 50%", duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: 0.2 });
                // slow breathing
                gsap.to(".origin-torso", { scaleY: 1.03, transformOrigin: "50% 100%", duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
            });
            return () => mm.revert();
        },
        { scope: ref },
    );

    return (
        <div ref={ref} className="story-only pointer-events-none absolute inset-0 -z-10 hidden overflow-hidden [mask-image:linear-gradient(to_bottom,#000_55%,transparent_92%)] md:block" aria-hidden>
            <svg viewBox="0 0 1440 420" preserveAspectRatio="xMaxYMax slice" className="absolute inset-x-0 bottom-0 h-[55%] w-full">
                <defs>
                    <radialGradient id="origin-sun-g">
                        <stop offset="0" stopColor="#ff9a4a" stopOpacity="0.55" />
                        <stop offset="0.45" stopColor="#c4161c" stopOpacity="0.18" />
                        <stop offset="1" stopColor="#c4161c" stopOpacity="0" />
                    </radialGradient>
                </defs>
                <g className="origin-sun">
                    <circle cx="1290" cy="250" r="190" fill="url(#origin-sun-g)" />
                    <circle cx="1290" cy="250" r="62" fill="#ff8a3d" opacity="0.35" />
                </g>

                <g className="origin-cliff" fill={SILHOUETTE}>
                    {/* the cliff, jutting in from the right */}
                    <path d="M1440 420 L1440 248 L1240 250 C1200 251 1150 252 1120 262 L1104 280 L1118 300 L1090 330 L1108 360 L1080 420 Z" />
                    {/* grass tufts at the edge */}
                    <path d="M1126 262 l4 -12 l3 12 M1236 250 l3 -10 l4 10 M1300 249 l2 -9 l3 9" stroke={SILHOUETTE} strokeWidth="2" fill="none" />

                    {/* meditating ninja */}
                    <path d="M1148 252 C1152 238 1206 238 1214 252 Z" />
                    <path className="origin-torso" d="M1168 244 C1165 224 1170 209 1181 205 C1192 209 1196 224 1193 244 Z" />
                    <circle cx="1181" cy="195" r="9.5" />
                    <path className="origin-tail" d="M1189 192 C1200 189 1210 184 1224 186" stroke={SILHOUETTE} strokeWidth="3" fill="none" strokeLinecap="round" />
                    <path className="origin-tail" d="M1189 195 C1199 196 1209 199 1220 205" stroke={SILHOUETTE} strokeWidth="2.4" fill="none" strokeLinecap="round" />
                    <path d="M1172 214 L1161 236" stroke={SILHOUETTE} strokeWidth="6" strokeLinecap="round" />
                    <path d="M1190 214 L1201 236" stroke={SILHOUETTE} strokeWidth="6" strokeLinecap="round" />

                    {/* sword laid down beside them */}
                    <path d="M1222 249 L1290 247" stroke={SILHOUETTE} strokeWidth="3.4" strokeLinecap="round" />
                    <path d="M1232 244 L1232 253" stroke={SILHOUETTE} strokeWidth="3" strokeLinecap="round" />
                </g>

                {/* drifting petals */}
                <g fill="#f3b6c4" opacity="0.75">
                    {Array.from({ length: 7 }, (_, i) => (
                        <g key={i} transform={`translate(${1200 + (i % 3) * 60} ${120 + (i % 4) * 30})`}>
                            <path className="petal" d="M0 0 C3 -4 8 -3 9 0 C8 3 3 4 0 0 Z" opacity={0} />
                        </g>
                    ))}
                </g>
            </svg>
        </div>
    );
}

/**
 * Chapter II: the dojo. Paper lanterns hang from a beam and sway; the board below is where the training happens.
 */
export function DojoScene() {
    const ref = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MOTION_OK, () => {
                gsap.utils.toArray<HTMLElement>(".dojo-lantern").forEach((el, i) => {
                    gsap.fromTo(
                        el,
                        { rotate: -3 - i },
                        { rotate: 3 + i, transformOrigin: "50% 0%", duration: 2.6 + i * 0.5, ease: "sine.inOut", yoyo: true, repeat: -1 },
                    );
                });
                gsap.fromTo(
                    ".dojo-beam",
                    { yPercent: -60 },
                    { yPercent: 0, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "top 30%", scrub: true } },
                );
            });
            return () => mm.revert();
        },
        { scope: ref },
    );

    const lanterns = [
        { left: "56%", rope: 70, size: 1 },
        { left: "73%", rope: 120, size: 1.25 },
        { left: "89%", rope: 50, size: 0.9 },
    ];

    return (
        <div ref={ref} className="story-only pointer-events-none absolute inset-x-0 top-0 -z-10 hidden h-[360px] md:block" aria-hidden>
            <div className="dojo-beam rod-h absolute inset-x-0 top-0 h-5" />
            {lanterns.map((l, i) => (
                <div key={i} className="dojo-lantern absolute top-5 flex flex-col items-center" style={{ left: l.left, transform: `scale(${l.size})`, transformOrigin: "50% 0%" }}>
                    <span className="w-px bg-white/30" style={{ height: l.rope }} />
                    <span className="relative flex h-16 w-11 items-center justify-center rounded-[45%] bg-gradient-to-b from-[#d8371f] via-[#ff6a2b] to-[#c4161c] shadow-[0_0_50px_rgba(255,106,43,0.55)]">
                        <span className="absolute inset-x-0 top-0 h-2 rounded-t-sm bg-[#2a170a]" />
                        <span className="absolute inset-x-0 bottom-0 h-2 rounded-b-sm bg-[#2a170a]" />
                        <span className="font-jp text-sm font-black text-[#2a0a06]/70">{["道", "場", "忍"][i]}</span>
                    </span>
                </div>
            ))}
        </div>
    );
}

/**
 * A sparring ninja beside the training board, facing right, mid-throw. The throwing arm (`.throw-arm`,
 * pivoting at the shoulder, the bottom-right corner of its box) is swung by the board's own scroll timeline.
 */
export function ThrowingNinja({ className = "" }: { className?: string }) {
    const ink = "#ece6da";
    const limb = { fill: "none", stroke: ink, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
    return (
        <svg viewBox="0 0 120 200" className={`overflow-visible ${className}`} aria-hidden>
            <g style={{ filter: "url(#ink-rough)" }}>
                <path d="M51 120 L32 160 L22 196" {...limb} strokeWidth={12} />
                <path d="M62 120 L84 158 L94 196" {...limb} strokeWidth={12} />
                <path d="M44 124 C40 100 46 78 58 72 C70 76 74 100 68 124 Z" fill={ink} />
                <circle cx="60" cy="58" r="11" fill={ink} />
                <path className="throw-tail" d="M51 54 C42 50 36 44 24 46" {...limb} strokeWidth={3} stroke="#c4161c" />
                {/* guide arm, pointing at the board */}
                <path d="M64 82 L88 88 L108 84" {...limb} strokeWidth={8} />
                {/* throwing arm */}
                <path className="throw-arm" d="M56 80 L40 64 L30 46" {...limb} strokeWidth={8} />
            </g>
        </svg>
    );
}
