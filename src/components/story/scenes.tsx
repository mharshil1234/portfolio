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
