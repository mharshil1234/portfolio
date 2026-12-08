"use client";

import { useRef, type RefObject } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/**
 * Story-mode backdrops, one per chapter. All are decorative silhouettes in the same ink as the sky's
 * mountains, sit behind their section's content and are hidden when the story is skipped.
 */

const SILHOUETTE = "#07070c";
const MOTION_OK = "(prefers-reduced-motion: no-preference)";

/** Small running ninja: arms and legs swing (CSS) while the page is moving. */
export function MiniNinja({ width = 22 }: { width?: number }) {
    const limb = { stroke: "#ece6da", strokeWidth: 2.6, strokeLinecap: "round" as const };
    return (
        <svg viewBox="0 0 24 30" width={width} height={(width * 28) / 22} className="overflow-visible" aria-hidden>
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

/** Rooftops for the village skyline: [x, width, height, tiers] in a 1440-wide frame. */
const VILLAGE = [
    [0, 170, 90, 1], [150, 120, 140, 2], [260, 190, 70, 1], [430, 110, 190, 3], [530, 200, 95, 1],
    [720, 140, 130, 2], [850, 210, 80, 1], [1050, 120, 170, 3], [1160, 170, 100, 1], [1320, 140, 125, 2],
] as const;

/** A curved pagoda roof (eaves flick up at both ends) over a block, repeated per tier. */
function pagoda([x, w, h, tiers]: (typeof VILLAGE)[number]) {
    const base = 300;
    let d = `M${x + w * 0.12} ${base} L${x + w * 0.12} ${base - h * 0.45} L${x + w * 0.88} ${base - h * 0.45} L${x + w * 0.88} ${base} Z `;
    for (let t = 0; t < tiers; t++) {
        const y = base - h * 0.45 - t * (h * 0.55) / tiers;
        const inset = t * w * 0.12;
        const l = x + inset - 8;
        const r = x + w - inset + 8;
        const peak = y - (h * 0.4) / tiers;
        d += `M${l} ${y - 6} C${l + 14} ${y} ${l + w * 0.2} ${peak + 4} ${(l + r) / 2} ${peak} C${r - w * 0.2} ${peak + 4} ${r - 14} ${y} ${r} ${y - 6} L${r - 10} ${y + 4} L${l + 10} ${y + 4} Z `;
    }
    return d;
}

/**
 * Chapter III: a village at night. A string of lanterns crosses the sky and lights up one by one as you
 * scroll, and a ninja walks the rooftops from one clan's banner to the next.
 */
export function VillageScene() {
    const ref = useRef<HTMLDivElement>(null);
    const LANTERNS = 9;

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MOTION_OK, () => {
                const st = { trigger: ref.current, start: "top 75%", end: "bottom 60%", scrub: 0.6 };
                gsap.fromTo(".vil-glow", { opacity: 0.12 }, { opacity: 1, stagger: 0.25, ease: "power2.out", scrollTrigger: st });
                gsap.fromTo(".vil-walker", { left: "4%" }, { left: "92%", ease: "none", scrollTrigger: { trigger: ref.current, start: "top 60%", end: "bottom 40%", scrub: 0.5 } });
                gsap.fromTo(".vil-roofs", { yPercent: 12 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom bottom", scrub: true } });
            });
            mm.add("(prefers-reduced-motion: reduce)", () => {
                gsap.set(".vil-glow", { opacity: 1 });
            });
            return () => mm.revert();
        },
        { scope: ref },
    );

    return (
        <div
            ref={ref}
            className="story-only pointer-events-none absolute inset-0 -z-10 hidden overflow-hidden [mask-image:linear-gradient(to_bottom,#000_93%,transparent)] md:block"
            aria-hidden
        >
            {/* lantern string across the top */}
            <svg viewBox="0 0 1440 160" preserveAspectRatio="none" className="absolute inset-x-0 top-6 h-40 w-full">
                <path d="M-20 20 Q720 150 1460 20" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" fill="none" vectorEffect="non-scaling-stroke" />
            </svg>
            {Array.from({ length: LANTERNS }, (_, i) => {
                const f = (i + 1) / (LANTERNS + 1);
                // follow the rope's curve (quadratic, sagging to the middle)
                const sag = 4 * f * (1 - f);
                return (
                    <span key={i} className="absolute -translate-x-1/2" style={{ left: `${f * 100}%`, top: `calc(1.5rem + ${0.125 + sag * 0.56} * 10rem)` }}>
                        <span className="mx-auto block h-3 w-px bg-white/25" />
                        <span className="relative block h-7 w-5 rounded-[45%] bg-[#3a0f0a]">
                            <span className="vil-glow absolute inset-0 rounded-[45%] bg-gradient-to-b from-[#ff8a3d] to-[#c4161c] opacity-[0.12] shadow-[0_0_28px_rgba(255,120,50,0.7)]" />
                        </span>
                    </span>
                );
            })}

            {/* rooftops along the bottom, with the walker on the street in front */}
            <div className="vil-roofs absolute inset-x-0 bottom-0 h-[38%]">
                <svg viewBox="0 0 1440 300" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                    {/* moonlit rim on the roof edges, then the solid silhouette */}
                    <path d={VILLAGE.map(pagoda).join(" ")} fill="none" stroke="rgba(255,236,200,0.16)" strokeWidth="3" />
                    <path d={VILLAGE.map(pagoda).join(" ")} fill={SILHOUETTE} />
                    <rect x="0" y="296" width="1440" height="4" fill={SILHOUETTE} />
                </svg>
                <div className="vil-walker absolute bottom-[1%] left-[4%]">
                    <div className="mini-ninja is-running">
                        <MiniNinja width={34} />
                    </div>
                </div>
            </div>
        </div>
    );
}

/**
 * Chapter IV: a rooftop run. Two skyline layers (castle towers far away, a continuous tiled roof up close)
 * that the Missions section scrolls sideways at different speeds. The section drives the motion
 * (see Projects.tsx); this only draws it.
 */
export function RooftopScene() {
    // far skyline: the village rooftops, taller and repeated
    const far = VILLAGE.map(pagoda).join(" ");
    return (
        <div className="story-only pointer-events-none absolute inset-0 -z-10 hidden overflow-hidden md:block" aria-hidden>
            <div className="roof-far absolute bottom-[14vh] left-0 flex h-[34vh] w-[250vw] opacity-70">
                {[0, 1, 2].map((i) => (
                    <svg key={i} viewBox="0 0 1440 300" preserveAspectRatio="none" className="h-full w-[84vw] shrink-0">
                        <path d={far} fill="none" stroke="rgba(255,236,200,0.1)" strokeWidth="3" />
                        <path d={far} fill="#0a0a12" />
                    </svg>
                ))}
            </div>
            <div className="roof-near absolute bottom-0 left-0 flex h-[16vh] w-[400vw]">
                {[0, 1, 2, 3].map((i) => (
                    <svg key={i} viewBox="0 0 1440 120" preserveAspectRatio="none" className="h-full w-[100vw] shrink-0">
                        <path
                            d={`M0 30 L1440 30 L1440 120 L0 120 Z ${Array.from({ length: 8 }, (_, k) => `M${k * 180 + 70} 30 L${k * 180 + 90} 14 L${k * 180 + 110} 30 Z`).join(" ")}`}
                            fill={SILHOUETTE}
                        />
                        <path d="M0 30 L1440 30" stroke="rgba(255,236,200,0.18)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                        {Array.from({ length: 24 }, (_, k) => (
                            <path key={k} d={`M${k * 60 + 30} 34 L${k * 60 + 30} 120`} stroke="rgba(255,255,255,0.035)" strokeWidth="2" />
                        ))}
                    </svg>
                ))}
            </div>
        </div>
    );
}

/**
 * Epilogue: the highest roof in the village, at the far right, with the ninja standing on its ridge
 * looking up at the moon, sword on the back and headband streaming in the wind.
 */
export function EpilogueScene() {
    const ref = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MOTION_OK, () => {
                gsap.fromTo(
                    ".epi-tower",
                    { yPercent: 25 },
                    { yPercent: 0, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "center center", scrub: true } },
                );
                gsap.to(".epi-tail", { rotate: -8, transformOrigin: "100% 50%", duration: 0.45, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: 0.15 });
            });
            return () => mm.revert();
        },
        { scope: ref },
    );

    const rim = "rgba(255,236,200,0.18)";
    return (
        <div ref={ref} className="story-only pointer-events-none absolute inset-0 -z-10 hidden overflow-hidden md:block" aria-hidden>
            <svg viewBox="0 0 260 640" preserveAspectRatio="xMaxYMax meet" className="epi-tower absolute bottom-0 right-[2vw] h-[58%] w-auto">
                {/* three-tier tower: walls, then flared roofs */}
                <g fill={SILHOUETTE}>
                    <path d="M40 640 L40 470 L220 470 L220 640 Z" />
                    <path d="M62 432 L62 330 L198 330 L198 432 Z" />
                    <path d="M84 294 L84 210 L176 210 L176 294 Z" />
                </g>
                {/* roofs catch the moonlight on their top edges */}
                <g fill={SILHOUETTE} stroke={rim} strokeWidth="2">
                    <path d="M8 476 C40 470 70 440 130 432 C190 440 220 470 252 476 L236 488 L24 488 Z" />
                    <path d="M30 336 C60 330 86 300 130 294 C174 300 200 330 230 336 L216 348 L44 348 Z" />
                    <path d="M54 216 C80 210 104 180 130 172 C156 180 180 210 206 216 L192 228 L68 228 Z" />
                </g>
                {/* the ninja on the ridge, facing up toward the moon (up and to the right) */}
                <g fill={SILHOUETTE} stroke={rim} strokeWidth="1.5">
                    {/* katana strapped across the back, drawn first so the body hides it: only the wrapped hilt (over
                        the shoulder, behind the head) and the scabbard's end (below the far hip) show */}
                    <path d="M138 133 L117.5 101.5" fill="none" strokeWidth="6" strokeLinecap="round" />
                    <path d="M138 133 L117.5 101.5" fill="none" stroke={SILHOUETTE} strokeWidth="3.6" strokeLinecap="round" />
                    <ellipse cx="116.6" cy="99.8" rx="3.8" ry="1.4" transform="rotate(-57 116.6 99.8)" strokeWidth="1" />
                    <path d="M115.8 98.4 L111.2 91.2" fill="none" stroke="#2a1d14" strokeWidth="3.2" strokeLinecap="round" />
                    <path d="M114.6 96.4 L113.3 95.8 M113.3 94.3 L112 93.7" fill="none" stroke="#7a1015" strokeWidth="1" />
                    {/* far arm, mostly behind the body: sleeve and fist */}
                    <path d="M120 97 C116 103 115 112 116 120.5 L120.6 120.5 C120.6 112 121.6 105 124.5 99.5 Z" />
                    <circle cx="118.3" cy="122.6" r="3" />
                    {/* legs in a steady stance: the far one planted back, the near one forward, wrapped shins and tabi */}
                    <path d="M122 132 L130.5 132 L128.6 150 C127.9 156 126.8 162 126 168 L119.4 168 C120.2 162 121 156 121.4 150 Z" />
                    <path d="M118.6 167 L126.4 167 L127.2 172 L115.8 172 C116 169.6 117 168 118.6 167 Z" />
                    <path d="M131.5 132 L142.5 132 L143 150 C143.4 156 143.4 162 143 168 L136.8 168 C136.8 162 136.2 156 135.6 150 Z" />
                    <path d="M136.6 167 L143.2 167 C145.4 168 147.6 169.6 148.6 172 L136 172 Z" />
                    <path d="M120.6 158 L127.4 158 M120 162.4 L126.8 162.4 M136.4 158 L143.4 158 M136.6 162.4 L143.4 162.4" fill="none" strokeWidth="0.7" opacity="0.6" />
                    {/* gi: broad shoulders, drawn in at the waist, flaring to the hem */}
                    <path d="M128 92.5 C123.5 93.5 119.6 95.6 118.8 100.5 L121.2 121 C120.4 125.4 119.4 129.6 118.2 134 L144.2 134 C143.2 129.6 142 125.4 141 121 L143.2 100.5 C142.4 95.6 138.6 93.5 134 92.5 Z" />
                    {/* the collar crossing the chest */}
                    <path d="M130 93.5 L136.5 107 L141.4 101" fill="none" strokeWidth="0.8" opacity="0.7" />
                    {/* red sash, knotted at the side */}
                    <path d="M120.8 120.6 L141.4 120.6 L141.8 125 L120.4 125 Z" fill="#7a1015" strokeWidth="0.8" />
                    <path d="M122 125 C121 128 119.6 130 118.4 131.4 M123.6 125 C123.2 128.2 122.6 130.4 121.8 132" fill="none" stroke="#7a1015" strokeWidth="1.6" strokeLinecap="round" />
                    {/* hooded head, with the eye slit catching the moonlight */}
                    <circle cx="133" cy="84" r="8.5" />
                    <path d="M135.6 82.2 L140.6 81.2" fill="none" strokeWidth="1" />
                    {/* throwing arm, resting at the side (pointing 76deg, down and a little forward): rotates about the
                        shoulder (138,102), the centre of its invisible pivot box */}
                    <g className="epi-arm">
                        <rect x="76" y="40" width="124" height="124" fill="none" stroke="none" />
                        <path d="M135 97.5 C140.6 98.6 143.6 103.4 144 111 L146 121 L141.4 121.8 L139.6 113 C138.8 108.4 136.4 105.4 133.6 103.4 Z" />
                        <circle className="epi-hand" cx="143.6" cy="123.6" r="3.2" />
                        {/* the kunai it catches, held by the handle, point outward along the arm */}
                        <g className="epi-held" opacity="0" stroke="none" transform="translate(143.5 123.5) rotate(76) scale(0.5) translate(-31 -15)">
                            <KunaiShape />
                        </g>
                    </g>
                </g>
                {/* the point the Contact finale centres and zooms on: the ninja's chest */}
                <circle className="epi-focus" cx="130" cy="128" r="1" fill="none" />
                <path className="epi-tail" d="M126 82 C114 80 102 86 88 82" stroke="#c4161c" strokeWidth="2.6" fill="none" strokeLinecap="round" />
                <path className="epi-tail" d="M126 85 C116 88 106 94 92 94" stroke="#c4161c" strokeWidth="2" fill="none" strokeLinecap="round" />
            </svg>
        </div>
    );
}

/**
 * A kunai with the sent letter rolled up and tied around its handle, pointing right in a 100x30 box
 * (handle centre at x=31). Parts for the packing animation: `.k-steel`, `.k-scroll`, `.k-tie`.
 */
export function KunaiShape() {
    return (
        <>
            <g className="k-steel">
                <circle cx="10" cy="15" r="6" fill="none" stroke="#9aa3ad" strokeWidth="3" />
                <rect x="16" y="12" width="30" height="6" rx="1" fill="#2a1d14" />
                {[19, 25, 31, 37].map((x) => (
                    <path key={x} d={`M${x} 12 L${x + 4} 18`} stroke="#7a1015" strokeWidth="1.5" />
                ))}
                <polygon points="46,15 60,5 99,15 60,25" fill="#aeb7c0" />
                <polygon points="46,15 60,5 99,15" fill="#e8edf2" />
                <path d="M49 15 L96 15" stroke="#7d8790" strokeWidth="1" />
            </g>
            <g className="k-scroll">
                <rect x="21" y="6" width="20" height="18" rx="3" fill="#ece6da" />
                <rect x="21" y="7" width="20" height="4" rx="2" fill="#fffaf0" opacity="0.8" />
                <ellipse cx="21.5" cy="15" rx="2.5" ry="9" fill="#cbbfa8" />
            </g>
            <rect className="k-tie" x="29" y="5" width="4" height="20" rx="1" fill="#c4161c" />
        </>
    );
}
